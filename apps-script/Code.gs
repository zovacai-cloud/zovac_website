const CONTACT_INBOX = 'zovac.ai@gmail.com';
const CONTACT_SERVICES = [
  'Workflow automation',
  'Custom software & web development',
  'Website development',
  'Product demo videos',
  'ZOVAC Media Production (coming soon)',
  'Not Sure — Need Consultation',
];

function doPost(e) {
  let contact;
  try {
    contact = parseContact_(e && e.postData && e.postData.contents);
  } catch {
    return contactResponse_({ ok: false, code: 'invalid' });
  }

  if (isTestContact_(contact)) return contactResponse_({ ok: false, code: 'test_entry' });
  let record;
  try {
    record = saveContact_(contact);
  } catch (error) {
    console.error('Sheet save failed: %s', error && error.stack ? error.stack : String(error));
    return contactResponse_({ ok: false, code: 'save_failed' });
  }
  if (record.notified) return contactResponse_({ ok: true });
  try {
    sendContactEmail_(contact);
    record.sheet.getRange(record.row, 10).setValue('sent');
  } catch (error) {
    console.error('Contact saved; email failed: %s', error.name);
    record.sheet.getRange(record.row, 10).setValue('failed');
  }
  return contactResponse_({ ok: true });
}

function isTestContact_(contact) {
  const excluded = ['swayamswarupbiswal@gmail.com', 'infonyxfire@gmail.com', 'pknssb@gmail.com'];
  return excluded.includes(contact.email.toLowerCase()) ||
    /\b(test|testing|trial)\b/i.test([contact.name, contact.company, contact.message].join(' '));
}

// Run once in the editor. Reuses the bound sheet or creates a dedicated workbook.
function setupContactSheet() {
  const props = PropertiesService.getScriptProperties();
  const existing = props.getProperty('CONTACT_SHEET_ID');
  const book = existing ? SpreadsheetApp.openById(existing) :
    (SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('ZOVAC Website Enquiries'));
  props.setProperty('CONTACT_SHEET_ID', book.getId());
  const sheet = book.getSheetByName('Website enquiries') || book.insertSheet('Website enquiries');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Received UTC', 'Name', 'Email', 'Company', 'Services', 'Message', 'Page', 'Referrer host', 'Submission ID', 'Email status']);
    sheet.setFrozenRows(1);
  }
  console.log(book.getUrl());
  return sheet;
}

function sheetText_(value) {
  return /^[=+@-]/.test(value) ? "'" + value : value;
}

function saveContact_(contact) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = setupContactSheet();
    if (contact.submissionId && sheet.getLastRow() > 1) {
      const match = sheet.getRange(2, 9, sheet.getLastRow() - 1, 1)
        .createTextFinder(contact.submissionId).matchEntireCell(true).findNext();
      if (match) return { sheet, row: match.getRow(), notified: sheet.getRange(match.getRow(), 10).getValue() === 'sent' };
    }
    sheet.appendRow([new Date().toISOString(), ...[
      contact.name, contact.email, contact.company, contact.services.join(', '),
      contact.message, contact.page, contact.referrer, contact.submissionId
    ].map(sheetText_), 'pending']);
    SpreadsheetApp.flush();
    return { sheet, row: sheet.getLastRow(), notified: false };
  } finally {
    lock.releaseLock();
  }
}

function parseContact_(body) {
  if (typeof body !== 'string' || body.length > 35000) throw new Error('Invalid body');
  const data = JSON.parse(body);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid data');

  const contact = {
    submissionId: contactField_(data.submissionId, 80, false),
    page: contactField_(data.page, 250, false),
    referrer: contactField_(data.referrer, 250, false),
    name: contactField_(data.name, 120, true),
    email: contactField_(data.email, 254, true),
    company: contactField_(data.company, 160, false),
    services: contactServices_(data.services, data.service),
    message: contactField_(data.message, 5000, false),
  };
  const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
  if (!emailPattern.test(contact.email)) throw new Error('Invalid email');
  return contact;
}

function contactServices_(services, legacyService) {
  if (services == null) {
    // Accept submissions from the previous single-select form during deployment.
    return legacyService == null ? [] : [contactField_(legacyService, 160, false)].filter(Boolean);
  }
  if (!Array.isArray(services) || services.length > CONTACT_SERVICES.length) throw new Error('Invalid services');
  const selected = services.map((service) => contactField_(service, 160, true));
  if (new Set(selected).size !== selected.length || selected.some((service) => !CONTACT_SERVICES.includes(service))) {
    throw new Error('Invalid services');
  }
  return selected;
}

function contactField_(value, maxLength, required) {
  if (value == null && !required) return '';
  if (typeof value !== 'string') throw new Error('Invalid field');
  const trimmed = value.trim();
  if ((required && !trimmed) || trimmed.length > maxLength) throw new Error('Invalid field length');
  return trimmed;
}

function sendContactEmail_(contact) {
  const details = [
    ['Name', contact.name],
    ['Email', contact.email],
    ['Company', contact.company || 'Not provided'],
    ['Services of interest', contact.services.length ? contact.services.join(', ') : 'Not selected'],
    ['Received (UTC)', new Date().toISOString()],
  ];
  const rows = details.map(([label, value]) => `
    <tr>
      <th scope="row" style="padding:7px 16px 7px 0;text-align:left;vertical-align:top;color:#555">${label}</th>
      <td style="padding:7px 0;overflow-wrap:anywhere">${escapeContactHtml_(value)}</td>
    </tr>`).join('');
  const subject = `Zovac website enquiry from ${contact.name.replace(/\s+/g, ' ')}`;
  const replySubject = encodeURIComponent('Re: Your Zovac website enquiry');
  const replyAddress = encodeURIComponent(contact.email).replace('%40', '@');
  const replyLink = `mailto:${replyAddress}?subject=${replySubject}`;
  const message = contact.message || 'Not provided';
  const messageHtml = escapeContactHtml_(message).replace(/\r\n|\r|\n/g, '<br>');

  MailApp.sendEmail({
    to: CONTACT_INBOX,
    name: 'Zovac Website',
    replyTo: contact.email,
    subject,
    body: ['New website enquiry', ...details.map(([label, value]) => `${label}: ${value}`), '', 'Message', message].join('\n'),
    htmlBody: `
      <div style="max-width:600px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;font-family:Arial,sans-serif;color:#171717">
        <div style="padding:22px 24px;border-radius:11px 11px 0 0;background:#141414;color:#fff">
          <p style="margin:0;font-size:13px;letter-spacing:2px">ZOVAC</p>
          <h1 style="margin:8px 0 0;font-size:24px">New website enquiry</h1>
        </div>
        <div style="padding:20px 24px 26px">
          <table style="border-collapse:collapse;width:100%;font-size:14px">${rows}</table>
          <h2 style="margin:22px 0 8px;font-size:16px">Message</h2>
          <p style="margin:0 0 24px;line-height:1.6;overflow-wrap:anywhere">${messageHtml}</p>
          <a href="${escapeContactHtml_(replyLink)}" style="display:inline-block;padding:12px 18px;border-radius:6px;background:#b3261e;color:#fff;font-weight:bold;text-decoration:none">Reply to enquiry</a>
        </div>
      </div>`,
  });
}

function escapeContactHtml_(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function contactResponse_(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// Run from the Apps Script editor to authorize MailApp and preview the email before deployment.
function sendTestContactEmail() {
  sendContactEmail_({
    name: 'Test Visitor',
    email: 'visitor@example.com',
    company: 'Example Company',
    services: ['Workflow automation', 'Website development'],
    message: 'This is a sample enquiry from the Zovac contact form.\nThis is the second line.',
  });
}
