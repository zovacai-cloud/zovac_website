import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

const now = Date.parse('2026-12-14T03:00:00Z');
class FixedDate extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
let records = [], events = [], emails = [], failMail = false, failCalendar = false, pendingMeet = false, remainingMailQuota = 100, calendarReads = 0;
const publicCache = new Map();
const context = vm.createContext({
  Date: FixedDate, console,
  CacheService: {getScriptCache:()=>({get:key=>publicCache.get(key)||null,put:(key,value)=>publicCache.set(key,value),remove:key=>publicCache.delete(key)})},
  PropertiesService: { getScriptProperties: () => ({getProperty: () => null}) },
  ContentService: { MimeType:{JSON:'json'}, createTextOutput: text => ({text,setMimeType(){return this;}}) },
  LockService: { getScriptLock: () => ({waitLock() {},releaseLock() {}}) },
  Utilities: { getUuid: randomUUID, formatDate(date, zone, pattern) {
    if (pattern === 'Z') return '+0530';
    if (pattern === 'yyyy-MM-dd') return new Date(date.getTime()+330*60000).toISOString().slice(0,10);
    return new Intl.DateTimeFormat('en-GB', {timeZone:zone,dateStyle:'medium',timeStyle:'short'}).format(date);
  } },
  ScriptApp: { getService: () => ({getUrl: () => 'https://script.google.com/macros/s/mock/exec'}) },
  MailApp: { getRemainingDailyQuota:()=>remainingMailQuota, sendEmail(m) { if(failMail) throw new Error('Quota temporarily exceeded'); emails.push(m); } },
  Calendar: { Calendars:{get:()=>({id:"primary"})}, Events: {
    list() { calendarReads++; if(failCalendar) throw new Error('Calendar unavailable'); return {items:structuredClone(events)}; },
    get(calendar,id) { const e=events.find(e=>e.id===id); if(!e) throw new Error('404 Not Found'); return structuredClone(e); },
    insert(e) { const result={...structuredClone(e), ...(pendingMeet ? {} : {hangoutLink:'https://meet.google.com/mock-meet'})};events.push(result);return structuredClone(result); },
    patch(e,calendar,id) { const i=events.findIndex(e=>e.id===id);assert.ok(i>=0);events[i]={...events[i],...structuredClone(e)};return structuredClone(events[i]); }
  } }
});
vm.runInContext(readFileSync('apps-script/meetings/Code.gs','utf8'),context);
context.rows_ = () => structuredClone(records);
context.save_ = b => {run('clearPublicView_');const i=records.findIndex(r=>r.id===b.id);if(i<0)records.push(structuredClone(b));else records[i]=structuredClone(b);};
const run = (name,...args) => context[name](...args);
const visitor = b => ({id:b.id,token:b.visitorToken,admin:false});
const owner = b => ({id:b.id,token:b.adminToken,admin:true});
const request = (slot,email='visitor@example.com') => ({requestId:randomUUID(),slot,name:'Small team founder',email,company:'Example SME',example:'Orders run late'});
let checks=0;
function check(name, fn) { fn();checks++;console.log('✓ '+name); }
let slots=run('getMeetingView',{}).slots;
check('notice, weekday and office-hour boundaries use India time',()=>{
 assert.ok(slots.length>0);
 slots.forEach(s=>{assert.ok(Date.parse(s)>=now+86400000);const local=new Date(Date.parse(s)+330*60000);assert.ok([1,2,3,4,5].includes(local.getUTCDay()));assert.ok(local.getUTCHours()>=10 && local.getUTCHours()<17);});
});
let first=request(slots[0]);run('requestMeeting',{},first);let b=records[0];
check('initial request emails only owner and holds slot',()=>{assert.equal(emails.length,1);assert.equal(emails[0].to,'zovac.ai@gmail.com');assert.ok(!run('getMeetingView',{}).slots.includes(first.slot));assert.equal(events.length,0);});
check('duplicate initial submission is idempotent',()=>{run('requestMeeting',{},first);assert.equal(records.length,1);assert.equal(emails.length,1);});
check('another visitor cannot request held slot',()=>assert.throws(()=>run('requestMeeting',{},request(first.slot,'other@example.com')),/no longer available/));
check('wrong tokens do not expose private details',()=>assert.throws(()=>run('getMeetingView',{id:b.id,token:'wrong'}),/invalid/));
check('public page cannot perform an owner approval',()=>assert.throws(()=>run('reviewMeeting',visitor(b),'approve','',b.revision),/Only ZOVAC/));
check('GET review does not mutate booking or send email',()=>{run('getMeetingView',owner(b));assert.equal(emails.length,1);assert.equal(events.length,0);});
run('reviewMeeting',owner(b),'approve','',b.revision);b=records[0];
check('approval creates one Meet event and two confirmations',()=>{assert.equal(events.length,1);assert.equal(emails.length,3);assert.equal(b.status,'confirmed');assert.ok(b.meet);assert.equal(b.requested,null);});
let previous=b.confirmed;let replacement=run('getMeetingView',visitor(b)).slots[5];
run('requestMeeting',visitor(b),{revision:b.revision,slot:replacement});b=records[0];
check('reschedule keeps original meeting until approval',()=>{assert.equal(events[0].start.dateTime,previous);assert.equal(b.confirmed,previous);assert.equal(emails.length,4);});
run('reviewMeeting',owner(b),'approve','',b.revision);b=records[0];
check('approved reschedule updates original event and keeps Meet link',()=>{assert.equal(events.length,1);assert.equal(events[0].start.dateTime,replacement);assert.equal(b.meet,'https://meet.google.com/mock-meet');});
let oldOwner=owner(b), oldRevision=b.revision;
replacement=run('getMeetingView',visitor(b)).slots[7];
run('requestMeeting',visitor(b),{revision:b.revision,slot:replacement});b=records[0];
check('old owner link cannot approve newer request',()=>assert.throws(()=>run('reviewMeeting',oldOwner,'approve','',oldRevision),/invalid/));
events.push({id:'external',start:{dateTime:replacement},end:{dateTime:run('end_',replacement)}});
check('conflict added after request blocks approval',()=>assert.throws(()=>run('reviewMeeting',owner(b),'approve','',b.revision),/conflict/));
events.pop();
let suggested=run('getMeetingView',owner(b)).slots[8];
run('reviewMeeting',owner(b),'suggest',suggested,b.revision);b=records[0];
check('owner suggestion emails visitor and holds slot',()=>{assert.equal(b.status,'suggested');assert.equal(emails.at(-1).to,b.email);assert.ok(!run('getMeetingView',{}).slots.includes(suggested));});
run('requestMeeting',visitor(b),{revision:b.revision,slot:suggested});b=records[0];
check('accepting suggestion still needs owner approval',()=>{assert.equal(b.status,'pending');assert.equal(emails.at(-1).to,'zovac.ai@gmail.com');assert.equal(events[0].start.dateTime,b.confirmed);});
check('stale page revision is rejected',()=>assert.throws(()=>run('reviewMeeting',owner(b),'decline','',b.revision-1),/changed/));
run('reviewMeeting',owner(b),'decline','',b.revision);b=records[0];
check('declining reschedule preserves confirmed event',()=>{assert.equal(b.status,'confirmed');assert.equal(events.length,1);assert.equal(events[0].start.dateTime,b.confirmed);});
failMail=true;
let next=request(run('getMeetingView',{}).slots[10],'mail@example.com');run('requestMeeting',{},next);
check('mail failure preserves saved request and retryable outbox',()=>{assert.equal(records.length,2);assert.equal(records[1].mail[0].sent,false);});
failMail=false;run('retryMeetingMail');
check('mail retry delivers outstanding notification once',()=>{let count=emails.length;assert.equal(records[1].mail[0].sent,true);run('retryMeetingMail');assert.equal(emails.length,count);});
let expired=records[1];expired.holdUntil=new Date(now-1000).toISOString();run('clearPublicView_');
check('expired holds release slots and cannot be approved',()=>{assert.ok(run('getMeetingView',{}).slots.includes(expired.requested));assert.throws(()=>run('reviewMeeting',owner(expired),'approve','',expired.revision),/expired/);});
run('clearPublicView_');failCalendar=true;
check('calendar failure fails closed',()=>assert.throws(()=>run('getMeetingView',{}),/Calendar unavailable/));
failCalendar=false;
run('clearPublicView_');events.push({id:'all-day',start:{date:'2026-12-16'},end:{date:'2026-12-17'}});
check('all-day events block the full local day',()=>assert.ok(!run('getMeetingView',{}).slots.some(s=>new Date(Date.parse(s)+330*60000).toISOString().startsWith('2026-12-16'))));
events.pop();run('clearPublicView_');
next=request(run('getMeetingView',{}).slots[12],'pending@example.com');run('requestMeeting',{},next);b=records.at(-1);pendingMeet=true;
check('delayed Meet generation preserves one recoverable event',()=>{assert.throws(()=>run('reviewMeeting',owner(b),'approve','',b.revision),/still being created/);assert.ok(records.at(-1).eventId);});
b=records.at(-1);events.find(e=>e.id===b.eventId).hangoutLink='https://meet.google.com/recovered';let count=events.length;pendingMeet=false;
run('reviewMeeting',owner(b),'approve','',b.revision);
check('approval retry reuses event after delayed Meet creation',()=>{assert.equal(events.length,count);assert.equal(records.at(-1).status,'confirmed');});
check('email links open the native website with private tokens in fragments',()=>{
 const url=new URL(run('url_',records[0],false));
 assert.equal(url.origin,'https://zovac.netlify.app');assert.equal(url.pathname,'/meeting/');assert.equal(url.search,'');assert.ok(url.hash.includes('token='));
 assert.ok(!emails.some(m=>m.htmlBody.includes('script.google.com')));
});
const post=data=>JSON.parse(run('doPost',{postData:{contents:JSON.stringify(data)}}).text);
check('direct API serves only anonymous availability without booking credentials',()=>{
 const result=post({action:'view'});assert.equal(result.ok,true);assert.equal(result.data.booking,null);
 assert.ok(!JSON.stringify(result).includes('visitor@example.com'));
});
check('direct API enforces per-booking tokens and owner authority',()=>{
 assert.equal(post({action:'view',context:{id:records[0].id,token:'wrong'}}).ok,false);
 const before=JSON.stringify(records);
 assert.equal(post({action:'review',context:visitor(records[0]),decision:'approve',revision:records[0].revision}).ok,false);
 assert.equal(JSON.stringify(records),before);
});
check('GET never reads private details or performs an action',()=>{
 const before=JSON.stringify(records),mailCount=emails.length;
 const result=JSON.parse(run('doGet',{parameter:{action:'review',id:records[0].id,token:records[0].adminToken}}).text);
 assert.equal(result.ok,false);assert.equal(JSON.stringify(records),before);assert.equal(emails.length,mailCount);
});
check('backend API rejects malformed, oversized and unknown requests',()=>{
 assert.equal(JSON.parse(run('doPost',{postData:{contents:'not json'}}).text).ok,false);
 assert.equal(JSON.parse(run('doPost',{postData:{contents:'x'.repeat(12001)}}).text).ok,false);
 const before=JSON.stringify(records);assert.equal(post({action:'delete'}).ok,false);assert.equal(JSON.stringify(records),before);
});
check('public availability cache reduces Calendar reads and holds invalidate it',()=>{
 run('clearPublicView_');let before=calendarReads;
 run('getMeetingView',{});run('getMeetingView',{});assert.equal(calendarReads,before+1);
 context.save_(records[0]);run('getMeetingView',{});assert.equal(calendarReads,before+2);
});
check('private records bypass the public cache',()=>{
 const publicView=run('getMeetingView',{});assert.equal(publicView.booking,null);
 const privateView=run('getMeetingView',visitor(records[0]));assert.equal(privateView.booking.email,records[0].email);
 assert.equal(JSON.parse(publicCache.get('meeting-public-view')).booking,null);
});
check('requests always recheck live Calendar despite a cached free slot',()=>{
 const slot=run('getMeetingView',{}).slots[15];
 events.push({id:'external-after-cache',start:{dateTime:slot},end:{dateTime:run('end_',slot)}});
 assert.equal(post({action:'request',input:request(slot,'conflict@example.com')}).ok,false);
 events.pop();run('clearPublicView_');
});
check('exhausted email allowance queues work until it can be delivered',()=>{
 remainingMailQuota=0;const input=request(run('getMeetingView',{}).slots[16],'quota@example.com');
 const result=post({action:'request',input});assert.equal(result.ok,true);const queued=records.at(-1);
 assert.equal(queued.mail[0].sent,false);remainingMailQuota=100;run('retryMeetingMail');assert.equal(records.at(-1).mail[0].sent,true);
 assert.ok(!('html' in records.at(-1).mail[0]));
});
check('public intake cap bounds new-request email load',()=>{
 const original=structuredClone(records);
 while(records.length<20)records.push({...structuredClone(original[0]),id:randomUUID(),created:now});
 const before=records.length;
 const result=post({action:'request',input:request(slots[20],'limit@example.com')});
 assert.equal(result.ok,false);assert.match(result.message,/full today/);assert.equal(records.length,before);
 records=original;run('clearPublicView_');
});
console.log(`${checks} meeting checks passed.`);
