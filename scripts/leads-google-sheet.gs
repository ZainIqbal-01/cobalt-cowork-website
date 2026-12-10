/**
 * Cobalt Cowork: website leads -> Google Sheet ("Cobalt Leads").
 * Setup (5 minutes) is in scripts/LEADS.md:
 *   1. New Google Sheet > Extensions > Apps Script > paste this whole file > Save.
 *   2. Run `setup` once (it builds the Leads and Summary tabs) and allow access.
 *   3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *   4. Copy the web app URL into LEADS_URL in website/index.html.
 */

// Who gets an email for every new lead. Empty = the Google account that owns this script.
const NOTIFY_EMAIL = '';
const TZ = 'Asia/Karachi';

const TYPES = {
  seat: 'Co-working seat (PKR 9,999)', tour: 'Co-working tour', class: 'Free AI class', incubation: 'Incubation application',
  packages: 'Incubation packages', registration: 'Company registration', bootcamp: 'Bootcamp', course: 'AI Product Engineer course'
};
// Product line for each form, so the sheet and emails say which part of Cobalt the lead is for.
// Course leads normally go to the "Cobalt Course Leads" sheet; `course` stays here only as a fallback.
const PRODUCT = {
  seat: 'Co-working', tour: 'Co-working', class: 'Free AI class', incubation: 'Incubation', packages: 'Incubation',
  registration: 'Incubation', bootcamp: 'Courses', course: 'Courses'
};
const PRODUCTS = ['Co-working', 'Incubation', 'Free AI class', 'Courses'];
const STATUSES = ['New', 'Contacted', 'Tour booked', 'Visited', 'Paid', 'Not interested'];
const DETAIL_LABELS = {
  role: 'Is a', start: 'Start', seats: 'Seats', day: 'Tour day', time: 'Time', session: 'Class',
  idea: 'Idea', stage: 'Stage', team: 'Team', service: 'Needs', program: 'Program', note: 'Note'
};
// Sheet columns, in order. A-H are what you work from; the rest is for ads tracking.
const HEAD = ['Received (PKT)', 'Status', 'Wants', 'Name', 'Phone', 'WhatsApp', 'Details', 'Follow-up notes',
  'Is a', 'Start', 'Seats', 'Tour day', 'Time', 'Class', 'Idea', 'Stage', 'Team', 'Needs', 'Program', 'Note',
  'Source', 'Medium', 'Campaign', 'Came from', 'Type code', 'Product'];

/** Run once from the editor. Safe to run again. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone(TZ);
  if (book.getName() === 'Untitled spreadsheet') book.rename('Cobalt Leads');

  const sh = book.getSheetByName('Leads') || book.insertSheet('Leads', 0);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0E12F0').setVerticalAlignment('middle');
  sh.setFrozenRows(1); sh.setFrozenColumns(4); sh.setRowHeight(1, 34);
  sh.getRange('A:A').setNumberFormat('dd mmm yyyy, h:mm am/pm');
  sh.getRange('E:E').setNumberFormat('@');                                   // keep +92 as text
  [150, 120, 170, 150, 130, 95, 320, 240].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.getRange('G:H').setWrap(true);

  // fill the Product column for leads saved before it existed
  if (sh.getLastRow() > 1) {
    const r = sh.getRange(2, 25, sh.getLastRow() - 1, 2), v = r.getValues();
    r.setValues(v.map(x => [x[0], x[1] || PRODUCT[x[0]] || '']));
  }
  styleStatus(sh);
  if (sh.getFilter() && sh.getFilter().getRange().getNumColumns() < HEAD.length) sh.getFilter().remove();
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).createFilter();

  const sum = book.getSheetByName('Summary') || book.insertSheet('Summary', 1);
  sum.clear();
  const rows = [['Cobalt leads at a glance', ''], ['', ''], ['Leads today', '=COUNTIFS(Leads!A:A,">="&TODAY())'],
    ['Leads this week', '=COUNTIFS(Leads!A:A,">="&TODAY()-WEEKDAY(TODAY(),3))'], ['All leads', '=MAX(0,COUNTA(Leads!D:D)-1)'],
    ['Not contacted yet', '=COUNTIF(Leads!B:B,"New")'], ['Paid', '=COUNTIF(Leads!B:B,"Paid")'], ['', ''], ['By product', '']];
  PRODUCTS.forEach(x => rows.push([x, `=COUNTIF(Leads!Z:Z,"${x}")`]));
  rows.push(['', ''], ['By what they want', '']);
  Object.keys(TYPES).forEach(k => rows.push([TYPES[k], `=COUNTIF(Leads!Y:Y,"${k}")`]));
  rows.push(['', ''], ['By status', '']);
  STATUSES.forEach(s => rows.push([s, `=COUNTIF(Leads!B:B,"${s}")`]));
  sum.getRange(1, 1, rows.length, 2).setValues(rows);
  sum.getRange('A1').setFontSize(16).setFontWeight('bold').setFontColor('#0E12F0');
  const bA = 11 + PRODUCTS.length, bS = bA + Object.keys(TYPES).length + 2;
  sum.getRangeList(['A3:A7', 'A9', 'A' + bA, 'A' + bS]).setFontWeight('bold');
  sum.getRange('B3:B').setFontWeight('bold').setHorizontalAlignment('left');
  sum.setColumnWidth(1, 240); sum.setColumnWidth(2, 90);

  const blank = book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && book.getSheets().length > 2) book.deleteSheet(blank);
  book.setActiveSheet(sh);
}

/** Status dropdown and colours from row 2 down. Re-applied per lead: a row inserted at the top falls outside the old ranges. */
function styleStatus(sh) {
  const status = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  sh.getRange(2, 2, sh.getMaxRows() - 1, 1).setDataValidation(status);
  const col = sh.getRange('B2:B');
  const rule = (txt, bg, fg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(txt).setBackground(bg).setFontColor(fg).setRanges([col]).build();
  sh.setConditionalFormatRules([
    rule('New', '#ED622A', '#FFFFFF'), rule('Contacted', '#FCF1DB', '#12133A'), rule('Tour booked', '#DCE0FF', '#0E12F0'),
    rule('Visited', '#C9CEFF', '#0E12F0'), rule('Paid', '#1E8E3E', '#FFFFFF'), rule('Not interested', '#E8E8E8', '#777777')
  ]);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.test === '1' || p.website) return out({ ok: true, skipped: true });          // self-test or spam bot
  const name = String(p.name || '').trim().slice(0, 120);
  if (!TYPES[p.type] || !/^\+923\d{9}$/.test(p.phone || '') || name.length < 2) return out({ ok: false });

  const safe = v => { v = String(v || '').trim().slice(0, 600); return /^[=+\-@]/.test(v) ? "'" + v : v; };  // never run as a formula
  const details = Object.keys(DETAIL_LABELS).filter(k => p[k]).map(k => DETAIL_LABELS[k] + ': ' + String(p[k]).slice(0, 600)).join('\n');
  const wa = 'https://wa.me/' + p.phone.slice(1) + '?text=' + encodeURIComponent('Hi ' + name.split(' ')[0] + ', this is Cobalt Cowork. Thanks for your request on our website!');
  const row = [new Date(), 'New', TYPES[p.type], safe(name), "'" + p.phone, '=HYPERLINK("' + wa + '","Chat")', safe(details), '',
    safe(p.role), safe(p.start), safe(p.seats), safe(p.day), safe(p.time), safe(p.session), safe(p.idea), safe(p.stage),
    safe(p.team), safe(p.service), safe(p.program), safe(p.note),
    safe(p.utm_source), safe(p.utm_medium), safe(p.utm_campaign), safe(p.referrer), p.type, PRODUCT[p.type]];

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    let sh = book.getSheetByName('Leads');
    if (!sh) { setup(); sh = book.getSheetByName('Leads'); }
    sh.insertRowAfter(1);                                                   // newest lead on top
    sh.getRange(2, 1, 1, row.length).setValues([row]).setFontWeight('normal').setFontColor('#12133A').setBackground(null);
    sh.getRange(2, 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
    styleStatus(sh);
  } finally {
    lock.releaseLock();
  }

  try {
    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    const src = p.utm_source ? '\nSource: ' + [p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(' / ') : '';
    if (to) MailApp.sendEmail(to, 'New ' + PRODUCT[p.type] + ' lead: ' + TYPES[p.type] + ' - ' + name,
      name + '\n' + p.phone + '\n' + TYPES[p.type] + '\n\n' + details + (p.page ? '\nPage: ' + p.page : '') + src + '\n\nReply on WhatsApp: ' + wa + '\nAll leads: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  } catch (err) { /* email is a bonus; the row is already saved */ }
  return out({ ok: true });
}

/** Opening the web app URL in a browser shows this, so you can check it is live. */
function doGet() { return out({ ok: true, service: 'Cobalt leads', products: PRODUCTS }); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
