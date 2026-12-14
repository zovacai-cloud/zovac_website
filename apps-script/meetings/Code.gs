/* Standalone ZOVAC Meetings project. Do not combine with the contact project.
 * All mutations run under a script lock. Website email links only open a review page.
 * Enable the Advanced Calendar service and run setupMeetings before deploying. */
var MEETING = {
  inbox: 'zovac.ai@gmail.com', calendar: 'primary',
  website: 'https://zovac.netlify.app/meeting/',
  busyCalendars: ['primary'], zone: 'Asia/Kolkata',
  weekdays: [1, 2, 3, 4, 5], startHour: 10, endHour: 17,
  minutes: 20, buffer: 10, noticeHours: 24, horizonDays: 30, holdHours: 24,
  maxNewRequestsPerDay: 20 // Public intake cap; approved/rescheduled meetings still work.
};

function requireCalendar_() {
  if (typeof Calendar === 'undefined' || !Calendar.Calendars || !Calendar.Events) {
    throw new Error('Google Calendar API is not enabled. In the Apps Script editor, click + beside Services, select Google Calendar API, choose v3, keep Identifier as Calendar, and click Add. Then save and run setupMeetings again.');
  }
}

function setupMeetings() {
  // Check dependencies before creating a workbook or installing a trigger.
  requireCalendar_();
  Array.from(new Set([MEETING.calendar].concat(MEETING.busyCalendars))).forEach(function(id) {
    try { Calendar.Calendars.get(id); }
    catch (err) { throw new Error('Could not access calendar "' + id + '". Check the calendar ID and permissions. If this script uses a standard Google Cloud project, enable Google Calendar API there too. Details: ' + err.message); }
  });
  return locked_(function() {
    var p = PropertiesService.getScriptProperties();
    if (!p.getProperty('MEETING_SHEET_ID')) {
      var book = SpreadsheetApp.create('ZOVAC Meeting Requests');
      book.getSheets()[0].setName('Requests').appendRow(['ID', 'Booking JSON (private)']);
      p.setProperty('MEETING_SHEET_ID', book.getId());
    }
    if (!ScriptApp.getProjectTriggers().some(function(t) { return t.getHandlerFunction() === 'retryMeetingMail'; })) {
      ScriptApp.newTrigger('retryMeetingMail').timeBased().everyMinutes(5).create();
    }
    console.log('Setup complete. Calendar access verified; private request sheet and email retry trigger are ready.');
    console.log('Private workbook: ' + SpreadsheetApp.openById(p.getProperty('MEETING_SHEET_ID')).getUrl());
  });
}

// Backend JSON API only. All pages are hosted on the ZOVAC website.
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ok:false,message:'Use the ZOVAC website to request or manage a meeting.'}); }
function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 12000) throw new Error('Please keep your example brief.');
    var data = JSON.parse(e.postData.contents);
    if (!data || typeof data !== 'object') throw new Error('Please check your request.');
    var ctx = data.context || {};
    ctx = {id:String(ctx.id || ''), token:String(ctx.token || ''), admin:ctx.admin === true};
    var result;
    if (data.action === 'view') result = getMeetingView(ctx);
    else if (data.action === 'request') result = requestMeeting(ctx,data.input || {});
    else if (data.action === 'review') result = reviewMeeting(ctx,data.decision,data.slot,data.revision);
    else throw new Error('Unknown meeting action.');
    return json_({ok:true,data:result});
  } catch (err) { return json_({ok:false,message:String(err.message || 'Unable to process the meeting request.')}); }
}

function sheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('MEETING_SHEET_ID');
  if (!id) throw new Error('Meeting requests are not configured yet. Please email ZOVAC.');
  return SpreadsheetApp.openById(id).getSheetByName('Requests');
}
function rows_() {
  var s = sheet_();
  return s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow()-1, 2).getValues().map(function(row, i) {
    var b = JSON.parse(row[1]); b.row = i+2; return b;
  });
}
function save_(b) {
  var s = sheet_();
  if (!b.row) b.row = s.getLastRow()+1;
  s.getRange(b.row, 1, 1, 2).setValues([[b.id, JSON.stringify(b)]]);
  SpreadsheetApp.flush();
  clearPublicView_();
}
function locked_(work) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return work(); } finally { lock.releaseLock(); }
}
function token_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function find_(ctx, all) {
  var b = all.filter(function(x) { return x.id === ctx.id; })[0];
  if (!b || !ctx.token || ctx.token !== (ctx.admin ? b.adminToken : b.visitorToken)) throw new Error('This link is invalid or has expired. Please contact ZOVAC.');
  return b;
}
function url_(b, admin) {
  return MEETING.website + '#id=' + encodeURIComponent(b.id) + '&token=' + encodeURIComponent(admin ? b.adminToken : b.visitorToken) + (admin ? '&admin=1' : '');
}
function esc_(s) { return String(s || '').replace(/[&<>"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function label_(iso) { return Utilities.formatDate(new Date(iso), MEETING.zone, "EEE, d MMM yyyy, h:mm a") + ' (' + MEETING.zone + ')'; }
function end_(start) { return new Date(new Date(start).getTime() + MEETING.minutes*60000).toISOString(); }
function active_(b) { return !!b.requested && new Date(b.holdUntil).getTime() > Date.now(); }

// Convert local calendar wall time into UTC, including timezone offset changes.
function localTime_(date, hour, minute) {
  var guess = new Date(date + 'T' + ('0'+hour).slice(-2) + ':' + ('0'+minute).slice(-2) + ':00Z');
  for (var i=0; i<3; i++) {
    var offset = Utilities.formatDate(guess, MEETING.zone, 'Z');
    guess = new Date(date + 'T' + ('0'+hour).slice(-2) + ':' + ('0'+minute).slice(-2) + ':00' + offset.slice(0,3)+':'+offset.slice(3));
  }
  return guess;
}
function candidateSlots_() {
  var today = Utilities.formatDate(new Date(), MEETING.zone, 'yyyy-MM-dd');
  var result = [];
  for (var d=0; d<MEETING.horizonDays; d++) {
    var date = new Date(today+'T12:00:00Z'); date.setUTCDate(date.getUTCDate()+d);
    if (MEETING.weekdays.indexOf(date.getUTCDay()) < 0) continue;
    var key = date.toISOString().slice(0,10);
    for (var m=MEETING.startHour*60; m+MEETING.minutes<=MEETING.endHour*60; m+=MEETING.minutes+MEETING.buffer) {
      var slot = localTime_(key, Math.floor(m/60), m%60);
      if (slot.getTime() >= Date.now()+MEETING.noticeHours*3600000) result.push(slot.toISOString());
    }
  }
  return result;
}
function busy_(from, to, ownEvent) {
  requireCalendar_();
  var result = [];
  Array.from(new Set([MEETING.calendar].concat(MEETING.busyCalendars))).forEach(function(calendar) {
    var page;
    do {
      var options = {timeMin: from, timeMax: to, singleEvents: true, maxResults: 2500};
      if (page) options.pageToken = page;
      var events = Calendar.Events.list(calendar, options);
      (events.items || []).forEach(function(e) {
        if (e.status === 'cancelled' || e.transparency === 'transparent' || (calendar === MEETING.calendar && e.id === ownEvent)) return;
        if ((e.attendees || []).some(function(a) { return a.self && a.responseStatus === 'declined'; })) return;
        var start = e.start.dateTime || localTime_(e.start.date, 0, 0).toISOString();
        var end = e.end.dateTime || localTime_(e.end.date, 0, 0).toISOString();
        result.push([new Date(start).getTime(), new Date(end).getTime()]);
      });
      page = events.nextPageToken;
    } while (page);
  });
  return result;
}
function available_(all, b) {
  var slots = candidateSlots_();
  if (!slots.length) return [];
  var busy = busy_(new Date(new Date(slots[0]).getTime()-86400000).toISOString(), new Date(new Date(slots[slots.length-1]).getTime()+86400000).toISOString(), b && (b.eventId || b.id.replace(/-/g,''))); 
  all.forEach(function(x) {
    if ((!b || x.id !== b.id) && active_(x)) busy.push([new Date(x.requested).getTime(), new Date(end_(x.requested)).getTime()]);
  });
  var buffer = MEETING.buffer*60000;
  return slots.filter(function(iso) {
    var start = new Date(iso).getTime(), end = new Date(end_(iso)).getTime();
    return (!b || iso !== b.confirmed) && !busy.some(function(range) { return start < range[1]+buffer && end+buffer > range[0]; });
  });
}
function view_(b, ctx, all) {
  return {
    zone: MEETING.zone, slots: available_(all, b),
    booking: b ? {name:b.name, email:b.email, company:b.company, example:b.example, revision:b.revision,
      status: active_(b) ? b.status : b.requested ? 'expired' : b.status,
      requested:b.requested || null, confirmed:b.confirmed || null, meet:b.meet || '', admin:!!ctx.admin} : null
  };
}
// Cache only anonymous availability, never a private record or authorization.
// Actual requests and approvals always check live Calendar/holds under the lock.
function clearPublicView_() {
  try { CacheService.getScriptCache().remove('meeting-public-view'); } catch (err) { /* Cache is optional. */ }
}
function getMeetingView(ctx) {
  return locked_(function() {
    if (!ctx.id) {
      try { var cached = CacheService.getScriptCache().get('meeting-public-view'); if (cached) return JSON.parse(cached); } catch (err) { /* Read live if cache unavailable. */ }
    }
    var all = rows_(), b = ctx.id ? find_(ctx, all) : null;
    var result = view_(b, ctx, all);
    if (!b) {
      try { CacheService.getScriptCache().put('meeting-public-view', JSON.stringify(result), 30); } catch (err) { /* Do not fail the calendar if cache is full. */ }
    }
    return result;
  });
}
function queue_(b, key, to, subject, html) {
  b.mail = b.mail || [];
  if (!b.mail.some(function(m) {return m.key === key;})) b.mail.push({key:key, to:to, subject:subject, html:html, sent:false});
}
function flush_(b) {
  (b.mail || []).forEach(function(m) {
    if (m.sent) return;
    try {
      if (MailApp.getRemainingDailyQuota() < 1) { m.error = 'Daily email allowance reached; queued for retry.'; save_(b); return; }
      MailApp.sendEmail({to:m.to, subject:m.subject, body:'Open this message in an HTML-capable mail reader to review your ZOVAC meeting.', htmlBody:m.html, name:'ZOVAC', replyTo:MEETING.inbox});
      m.sent = true; delete m.error; delete m.html;
    } catch (e) { m.error = String(e.message).slice(0,300); }
    save_(b);
  });
}
function retryMeetingMail() { locked_(function() { rows_().forEach(flush_); }); }
function button_(text, href) { return '<p><a style="display:inline-block;padding:12px 20px;background:#e53935;color:white;border-radius:24px;text-decoration:none" href="'+esc_(href)+'">'+esc_(text)+'</a></p>'; }
function details_(b) {
  return '<p>'+esc_(b.name)+' · '+esc_(b.company)+'</p><p>'+esc_(b.email)+'</p><p>'+esc_(b.example)+'</p>';
}
function requestMail_(b) {
  queue_(b, 'request-'+b.revision, MEETING.inbox, 'Review meeting request: '+b.name,
    '<h2>A 20-minute conversation with ZOVAC</h2>'+details_(b)+'<p>Requested: '+esc_(label_(b.requested))+'</p><p>Review within '+MEETING.holdHours+' hours. The visitor has not been sent a confirmation.</p>'+button_('Review: approve or suggest another time',url_(b,true)));
}
function requestMeeting(ctx, input) {
  return locked_(function() {
    var all = rows_(), b = ctx.id ? find_(ctx, all) : null;
    if (ctx.admin) throw new Error('Use the review actions below.');
    if (b && input.revision !== b.revision) throw new Error('This request has changed. Reload before continuing.');
    if (!b) {
      if (!/^[a-f0-9-]{36}$/i.test(input.requestId || '')) throw new Error('Reload the form and try again.');
      var existing = all.filter(function(x) {return x.id === input.requestId;})[0];
      if (existing) return {message:'Your request is already saved. ZOVAC will review it and email you.'};
      var name = String(input.name || '').trim(), email = String(input.email || '').trim().toLowerCase();
      if (!name || name.length>120 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length>254) throw new Error('Enter a valid name and email.');
      if (String(input.company || '').length>160 || String(input.example || '').length>2000 || input.website) throw new Error('Please check the form.');
      if (all.filter(function(x) {return Date.now()-x.created<86400000;}).length >= MEETING.maxNewRequestsPerDay) throw new Error('Online meeting requests are full today. Please email ZOVAC to arrange a time.');
      if (all.filter(function(x) {return x.email===email && Date.now()-x.created<86400000;}).length >= 3) throw new Error('You already have recent requests. Please wait or email ZOVAC.');
      b = {id:input.requestId, name:name, email:email, company:String(input.company || '').trim(), example:String(input.example || '').trim(), created:Date.now(), revision:0, visitorToken:token_(), adminToken:token_(), mail:[]};
    }
    if (active_(b) && b.status === 'pending') throw new Error('Your request is awaiting review. Please wait for ZOVAC’s response.');
    if (b.confirmed && new Date(b.confirmed).getTime() < Date.now()) throw new Error('This meeting has passed. Please send a new request.');
    if (available_(all,b).indexOf(input.slot)<0) throw new Error('That time is no longer available. Refresh the available times and choose another.');
    b.requested=input.slot; b.holdUntil=new Date(Date.now()+MEETING.holdHours*3600000).toISOString();
    b.status='pending'; b.revision++; b.adminToken=token_();
    requestMail_(b); save_(b); flush_(b);
    return {message:'Request received. ZOVAC will review your time and email you after approval. Your meeting is not confirmed yet.'};
  });
}
function reviewMeeting(ctx, action, slot, revision) {
  return locked_(function() {
    var all=rows_(), b=find_(ctx,all);
    if (!ctx.admin) throw new Error('Only ZOVAC can approve requests.');
    if (revision !== b.revision) throw new Error('This request has changed. Reload the page.');
    if (action === 'approve') {
      if (!active_(b) || b.status !== 'pending') throw new Error('This request expired or has already been handled. Suggest a fresh time instead.');
      if (available_(all,b).indexOf(b.requested)<0) throw new Error('A calendar conflict appeared. Please suggest another time.');
      var eventId=b.eventId || b.id.replace(/-/g,'').toLowerCase();
      var resource={summary:'ZOVAC · '+b.name+' · 20-minute conversation',description:b.example,
        start:{dateTime:b.requested,timeZone:MEETING.zone},end:{dateTime:end_(b.requested),timeZone:MEETING.zone}};
      var event;
      if (b.eventId) {
        // Update the original event only after approval. Pending requests leave it untouched.
        event=Calendar.Events.patch(resource, MEETING.calendar, eventId, {sendUpdates:'none'});
      } else {
        resource.id=eventId;
        resource.conferenceData={createRequest:{requestId:eventId,conferenceSolutionKey:{type:'hangoutsMeet'}}};
        // Deterministic ID makes retries safe if Calendar succeeds but the script times out.
        try { event=Calendar.Events.get(MEETING.calendar,eventId); }
        catch (err) {
          if (!/404|not found/i.test(String(err))) throw err;
          event=Calendar.Events.insert(resource,MEETING.calendar,{conferenceDataVersion:1,sendUpdates:'none'});
        }
      }
      b.eventId=eventId; save_(b);
      var meet=event.hangoutLink || ((event.conferenceData || {}).entryPoints || []).filter(function(x){return x.entryPointType==='video';}).map(function(x){return x.uri;})[0];
      if (!meet) throw new Error('Google Meet is still being created. Please try approval again shortly.');
      b.eventId=eventId; b.meet=meet; b.confirmed=b.requested; b.requested=null; b.status='confirmed'; b.revision++;
      var content='<h2>Your conversation with ZOVAC is confirmed</h2><p>'+esc_(label_(b.confirmed))+' · '+MEETING.minutes+' minutes</p>'+button_('Join Google Meet',meet)+'<p>Bring one real example of what you want to fix.</p>'+button_('Request a reschedule',url_(b,false))+'<p>A change needs ZOVAC’s approval. Your existing meeting stays confirmed until a new time is approved.</p>';
      queue_(b,'confirmed-'+b.revision,b.email,'Confirmed: your 20-minute ZOVAC conversation',content);
      queue_(b,'owner-confirmed-'+b.revision,MEETING.inbox,'Confirmed: '+b.name,details_(b)+content+button_('Manage meeting',url_(b,true)));
    } else if (action === 'suggest') {
      if (available_(all,b).indexOf(slot)<0) throw new Error('That time is no longer available. Choose another.');
      b.requested=slot; b.holdUntil=new Date(Date.now()+MEETING.holdHours*3600000).toISOString(); b.status='suggested'; b.revision++;
      queue_(b,'suggested-'+b.revision,b.email,'ZOVAC suggests a different meeting time', '<h2>Would this time work for you?</h2><p>'+esc_(label_(slot))+'</p>'+button_('Review this time or request another',url_(b,false))+'<p>Please respond within '+MEETING.holdHours+' hours. Your choice comes back to ZOVAC for approval. Any existing confirmed meeting remains in place.</p>');
    } else if (action === 'decline') {
      b.requested=null; b.status=b.confirmed ? 'confirmed' : 'declined'; b.revision++;
      queue_(b,'declined-'+b.revision,b.email,'Please choose another time for ZOVAC', '<p>We could not approve the requested time. Please choose another available time.</p>'+button_('Request another time',url_(b,false))+'<p>Any previously confirmed meeting remains unchanged.</p>');
    } else throw new Error('Unknown action.');
    save_(b); flush_(b);
    return {message:'Saved. Email delivery is queued; any temporary mail failures are retried automatically.'};
  });
}

// Editor-only operational summary. It is never exposed through doGet/doPost.
function meetingHealth() {
  var result = locked_(function() {
    var all = rows_();
    return {requests:all.length, activeRequests:all.filter(active_).length,
      queuedEmails:all.reduce(function(sum,b) {return sum+(b.mail || []).filter(function(m) {return !m.sent;}).length;},0),
      remainingEmailRecipients:MailApp.getRemainingDailyQuota()};
  });
  console.log(JSON.stringify(result));
  return result;
}
