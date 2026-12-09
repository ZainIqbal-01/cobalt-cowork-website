/**
 * Cobalt Cowork: AI Product Engineer course leads -> its own Google Sheet ("Cobalt Course Leads").
 * Separate from the co-working sheet ("Cobalt Leads"). Setup:
 *   1. New Google Sheet > Extensions > Apps Script > paste this whole file > Save.
 *   2. Run `setup` once (it builds the Course leads and Summary tabs) and allow access.
 *   3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *   4. Copy the web app URL into LEADS_URL in website/courses/index.html.
 * After editing this script later: Deploy > Manage deployments > New version, so the address stays the same.
 */

const NOTIFY_EMAIL = '';          // empty = the Google account that owns this script
const TZ = 'Asia/Karachi';
const SEATS = 45;
const FEES = [8000, 8000, 6000];  // month 1, month 2, month 3

const STATUSES = ['New', 'Contacted', 'Visit booked', 'Visited', 'Seat paid', 'Not interested'];
const HEAD = ['Received (PKT)', 'Status', 'Name', 'Phone', 'WhatsApp', 'Is a', 'Course', 'Month 1 paid (8,000)',
  'Month 2 paid (8,000)', 'Month 3 paid (6,000)', 'Follow-up notes', 'Source', 'Medium', 'Campaign', 'Came from', 'Page'];
const COURSE = 'AI Product Engineer';

/** Run once from the editor. Safe to run again. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone(TZ);
  if (/^Untitled/.test(book.getName())) book.rename('Cobalt Course Leads');

  const sh = book.getSheetByName('Course leads') || book.insertSheet('Course leads', 0);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0E12F0').setVerticalAlignment('middle').setWrap(true);
  sh.setFrozenRows(1); sh.setFrozenColumns(3); sh.setRowHeight(1, 44);
  sh.getRange('A:A').setNumberFormat('dd mmm yyyy, h:mm am/pm');
  sh.getRange('D:D').setNumberFormat('@');                                   // keep +92 as text
  [150, 120, 170, 130, 90, 190, 170, 110, 110, 110, 280].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.getRange('K:K').setWrap(true);
  styleRows(sh);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).createFilter();

  const sum = book.getSheetByName('Summary') || book.insertSheet('Summary', 1);
  sum.clear();
  const L = "'Course leads'!";
  const rows = [
    ['AI Product Engineer: seats and leads', ''], ['', ''],
    ['Seats in this batch', SEATS],
    ['Seats booked (status "Seat paid")', `=COUNTIF(${L}B:B,"Seat paid")`],
    ['Seats left', '=B3-B4'],
    ['', ''],
    ['Leads today', `=COUNTIFS(${L}A:A,">="&TODAY())`],
    ['Leads this week', `=COUNTIFS(${L}A:A,">="&TODAY()-WEEKDAY(TODAY(),3))`],
    ['All leads', `=MAX(0,COUNTA(${L}C:C)-1)`],
    ['Not contacted yet', `=COUNTIF(${L}B:B,"New")`],
    ['', ''],
    ['Money received (PKR)', ''],
    ['Month 1 payments', `=COUNTIF(${L}H:H,TRUE)*${FEES[0]}`],
    ['Month 2 payments', `=COUNTIF(${L}I:I,TRUE)*${FEES[1]}`],
    ['Month 3 payments', `=COUNTIF(${L}J:J,TRUE)*${FEES[2]}`],
    ['Total received', '=SUM(B13:B15)'],
    ['', ''],
    ['By status', '']
  ];
  STATUSES.forEach(s => rows.push([s, `=COUNTIF(${L}B:B,"${s}")`]));
  sum.getRange(1, 1, rows.length, 2).setValues(rows);
  sum.getRange('A1').setFontSize(16).setFontWeight('bold').setFontColor('#0E12F0');
  sum.getRangeList(['A3:A5', 'A12', 'A16', 'A18']).setFontWeight('bold');
  sum.getRange('B3:B').setFontWeight('bold').setHorizontalAlignment('left');
  sum.getRange('B13:B16').setNumberFormat('#,##0');
  sum.setColumnWidth(1, 270); sum.setColumnWidth(2, 110);

  const blank = book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && book.getSheets().length > 2) book.deleteSheet(blank);
  book.setActiveSheet(sh);
}

/** Status dropdown and colours, and tick-boxes for payments, from row 2 down. Re-applied per lead. */
function styleRows(sh) {
  const n = Math.max(sh.getMaxRows() - 1, 1);
  sh.getRange(2, 2, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  sh.getRange(2, 8, n, 3).insertCheckboxes();
  const col = sh.getRange('B2:B');
  const rule = (txt, bg, fg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(txt).setBackground(bg).setFontColor(fg).setRanges([col]).build();
  sh.setConditionalFormatRules([
    rule('New', '#ED622A', '#FFFFFF'), rule('Contacted', '#FCF1DB', '#12133A'), rule('Visit booked', '#DCE0FF', '#0E12F0'),
    rule('Visited', '#C9CEFF', '#0E12F0'), rule('Seat paid', '#1E8E3E', '#FFFFFF'), rule('Not interested', '#E8E8E8', '#777777')
  ]);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.test === '1' || p.website) return out({ ok: true, skipped: true });          // self-test or spam bot
  const name = String(p.name || '').trim().slice(0, 120);
  if (p.type !== 'course' || !/^\+923\d{9}$/.test(p.phone || '') || name.length < 2) return out({ ok: false });

  const safe = v => { v = String(v || '').trim().slice(0, 600); return /^[=+\-@]/.test(v) ? "'" + v : v; };  // never run as a formula
  const wa = 'https://wa.me/' + p.phone.slice(1) + '?text=' + encodeURIComponent('Hi ' + name.split(' ')[0] + ', this is Cobalt Cowork. Thanks for your interest in the ' + COURSE + ' course! Here are the details and how to confirm your seat.');
  const row = [new Date(), 'New', safe(name), "'" + p.phone, '=HYPERLINK("' + wa + '","Chat")', safe(p.role), safe(p.program) || COURSE,
    false, false, false, '', safe(p.utm_source), safe(p.utm_medium), safe(p.utm_campaign), safe(p.referrer), safe(p.page)];

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    let sh = book.getSheetByName('Course leads');
    if (!sh) { setup(); sh = book.getSheetByName('Course leads'); }
    sh.insertRowAfter(1);                                                   // newest lead on top
    sh.getRange(2, 1, 1, row.length).setValues([row]).setFontWeight('normal').setFontColor('#12133A').setBackground(null);
    sh.getRange(2, 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
    styleRows(sh);
  } finally {
    lock.releaseLock();
  }

  try {
    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    if (to) MailApp.sendEmail(to, 'New course lead: ' + COURSE + ' - ' + name,
      name + '\n' + p.phone + '\n' + (p.role || '') + '\n\nReply on WhatsApp: ' + wa + '\nAll course leads: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  } catch (err) { /* email is a bonus; the row is already saved */ }
  return out({ ok: true });
}

/** Opening the web app URL in a browser shows this, so you can check it is live. */
function doGet() { return out({ ok: true, service: 'Cobalt course leads' }); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
