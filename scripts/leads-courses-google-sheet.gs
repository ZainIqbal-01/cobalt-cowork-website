/**
 * Cobalt Cowork: course leads -> Google Sheet "Cobalt Course Leads".
 * One tab per course: "AI Product Engineer" and "Trading course", plus a Summary tab.
 * Separate from the co-working sheet ("Cobalt Leads"). Setup:
 *   1. New Google Sheet > Extensions > Apps Script > paste this whole file > Save.
 *   2. Run `setup` once (it builds the tabs) and allow access. Safe to run again: rows are kept.
 *   3. Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 *   4. Copy the web app URL into COURSE_LEADS_URL in website/index.html, website/courses/ and website/trading-course/.
 * After editing this script later: Deploy > Manage deployments > edit > Version: New version, so the address stays the same.
 */

const NOTIFY_EMAIL = '';          // empty = the Google account that owns this script
const TZ = 'Asia/Karachi';
const STATUSES = ['New', 'Contacted', 'Visit booked', 'Visited', 'Seat paid', 'Not interested'];

// One entry per course. `pays` = payment tick-boxes (label, amount).
const COURSES = {
  ai: {
    tab: 'AI Product Engineer', oldTab: 'Course leads', name: 'AI Product Engineer', code: 'PRODUCT', seats: 45,
    pays: [['Month 1 paid (8,000)', 8000], ['Month 2 paid (8,000)', 8000], ['Month 3 paid (6,000)', 6000]],
    reply: 'Thanks for your interest in the AI Product Engineer course! Here are the details and how to confirm your seat.'
  },
  trading: {
    tab: 'Trading course', name: '7-Day Trading Power Course', code: 'TRADE', seats: 0,   // 0 = seat count not set yet
    pays: [['Fee paid (9,999)', 9999]],
    reply: 'Thanks for your interest in the 7-Day Trading Power Course! Here are the batch dates and how to confirm your seat.'
  }
};

const head = c => ['Received (PKT)', 'Status', 'Name', 'Phone', 'WhatsApp', 'Is a', 'Course']
  .concat(c.pays.map(p => p[0]), ['Follow-up notes', 'Source', 'Medium', 'Campaign', 'Came from', 'Page']);
const firstPay = 8;                                   // column H

/** Which course a lead is for. Older pages sent only the program text. */
function courseOf(p) {
  if (COURSES[p.course]) return p.course;
  return /trad/i.test(p.program || '') ? 'trading' : 'ai';
}

/** Run once from the editor. Safe to run again. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone(TZ);
  if (/^Untitled/.test(book.getName())) book.rename('Cobalt Course Leads');
  Object.keys(COURSES).forEach((k, i) => sheetFor(book, k, i));
  buildSummary(book);
  const blank = book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && book.getSheets().length > 2) book.deleteSheet(blank);
  book.setActiveSheet(book.getSheetByName(COURSES.ai.tab));
}

/** The tab for one course, created (or renamed from the old single tab) when missing. */
function sheetFor(book, key, index) {
  const c = COURSES[key], H = head(c);
  let sh = book.getSheetByName(c.tab);
  if (!sh && c.oldTab && book.getSheetByName(c.oldTab)) { sh = book.getSheetByName(c.oldTab); sh.setName(c.tab); }
  if (!sh) sh = book.insertSheet(c.tab, index === undefined ? book.getSheets().length : index);
  sh.getRange(1, 1, 1, H.length).setValues([H])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground(key === 'trading' ? '#12133A' : '#0E12F0').setVerticalAlignment('middle').setWrap(true);
  sh.setFrozenRows(1); sh.setFrozenColumns(3); sh.setRowHeight(1, 44);
  sh.getRange('A:A').setNumberFormat('dd mmm yyyy, h:mm am/pm');
  sh.getRange('D:D').setNumberFormat('@');                                   // keep +92 as text
  [150, 120, 170, 130, 90, 190, 210].concat(c.pays.map(() => 110), [280]).forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.getRange(1, firstPay + c.pays.length, sh.getMaxRows(), 1).setWrap(true);
  sh.setTabColor(key === 'trading' ? '#ED622A' : '#0E12F0');
  styleRows(sh, c);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), H.length).createFilter();
  return sh;
}

/** Status dropdown and colours, and tick-boxes for payments, from row 2 down. Re-applied per lead. */
function styleRows(sh, c) {
  const n = Math.max(sh.getMaxRows() - 1, 1);
  sh.getRange(2, 2, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  sh.getRange(2, firstPay, n, c.pays.length).insertCheckboxes();
  const col = sh.getRange('B2:B');
  const rule = (txt, bg, fg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(txt).setBackground(bg).setFontColor(fg).setRanges([col]).build();
  sh.setConditionalFormatRules([
    rule('New', '#ED622A', '#FFFFFF'), rule('Contacted', '#FCF1DB', '#12133A'), rule('Visit booked', '#DCE0FF', '#0E12F0'),
    rule('Visited', '#C9CEFF', '#0E12F0'), rule('Seat paid', '#1E8E3E', '#FFFFFF'), rule('Not interested', '#E8E8E8', '#777777')
  ]);
}

function buildSummary(book) {
  const sum = book.getSheetByName('Summary') || book.insertSheet('Summary');
  sum.clear();
  const rows = [['Course leads at a glance', ''], ['', '']];
  const bold = ['A1'];
  const money = [];
  Object.keys(COURSES).forEach(k => {
    const c = COURSES[k], L = `'${c.tab}'!`, colL = i => String.fromCharCode(64 + firstPay + i);
    bold.push('A' + (rows.length + 1));
    rows.push([c.name, '']);
    if (c.seats) {
      rows.push(['Seats in this batch', c.seats]);
      rows.push(['Seats booked (status "Seat paid")', `=COUNTIF(${L}B:B,"Seat paid")`]);
      rows.push(['Seats left', `=B${rows.length - 1}-B${rows.length}`]);
    } else {
      rows.push(['Seats booked (status "Seat paid")', `=COUNTIF(${L}B:B,"Seat paid")`]);
    }
    rows.push(['Leads today', `=COUNTIFS(${L}A:A,">="&TODAY())`]);
    rows.push(['Leads this week', `=COUNTIFS(${L}A:A,">="&TODAY()-WEEKDAY(TODAY(),3))`]);
    rows.push(['All leads', `=MAX(0,COUNTA(${L}C:C)-1)`]);
    rows.push(['Not contacted yet', `=COUNTIF(${L}B:B,"New")`]);
    const start = rows.length + 1;
    c.pays.forEach((p, i) => rows.push([p[0].replace(' paid', ' payments'), `=COUNTIF(${L}${colL(i)}:${colL(i)},TRUE)*${p[1]}`]));
    rows.push(['Money received (PKR)', `=SUM(B${start}:B${rows.length})`]);
    bold.push('A' + rows.length);
    money.push(`B${start}:B${rows.length}`);
    rows.push(['', '']);
  });
  sum.getRange(1, 1, rows.length, 2).setValues(rows);
  sum.getRange('A1').setFontSize(16).setFontColor('#0E12F0');
  sum.getRangeList(bold).setFontWeight('bold');
  sum.getRange('B3:B').setFontWeight('bold').setHorizontalAlignment('left');
  sum.getRangeList(money).setNumberFormat('#,##0');
  sum.setColumnWidth(1, 290); sum.setColumnWidth(2, 110);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.test === '1' || p.website) return out({ ok: true, skipped: true });          // self-test or spam bot
  const name = String(p.name || '').trim().slice(0, 120);
  if (p.type !== 'course' || !/^\+923\d{9}$/.test(p.phone || '') || name.length < 2) return out({ ok: false });

  const key = courseOf(p), c = COURSES[key];
  const safe = v => { v = String(v || '').trim().slice(0, 600); return /^[=+\-@]/.test(v) ? "'" + v : v; };  // never run as a formula
  const wa = 'https://wa.me/' + p.phone.slice(1) + '?text=' + encodeURIComponent('Hi ' + name.split(' ')[0] + ', this is Cobalt Cowork. ' + c.reply);
  const row = [new Date(), 'New', safe(name), "'" + p.phone, '=HYPERLINK("' + wa + '","Chat")', safe(p.role), safe(p.program) || c.name]
    .concat(c.pays.map(() => false), ['', safe(p.utm_source), safe(p.utm_medium), safe(p.utm_campaign), safe(p.referrer), safe(p.page)]);

  const book = SpreadsheetApp.getActiveSpreadsheet();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let sh = book.getSheetByName(c.tab);
    if (!sh) { setup(); sh = book.getSheetByName(c.tab); }
    sh.insertRowAfter(1);                                                   // newest lead on top
    sh.getRange(2, 1, 1, row.length).setValues([row]).setFontWeight('normal').setFontColor('#12133A').setBackground(null);
    sh.getRange(2, 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
    styleRows(sh, c);
  } finally {
    lock.releaseLock();
  }

  try {
    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    const lines = [name, p.phone, c.name, p.role ? 'Is a: ' + p.role : '', p.page ? 'Page: ' + p.page : '',
      p.utm_source ? 'Source: ' + [p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(' / ') : '',
      '', 'Reply on WhatsApp: ' + wa, 'Open the sheet: ' + book.getUrl() + '#gid=' + book.getSheetByName(c.tab).getSheetId()];
    if (to) MailApp.sendEmail(to, `New ${c.code === 'TRADE' ? 'trading course' : 'AI course'} lead: ${name}`, lines.filter((l, i) => l || i === 6).join('\n'));
  } catch (err) { /* email is a bonus; the row is already saved */ }
  return out({ ok: true, course: key });
}

/** Opening the web app URL in a browser shows this, so you can check it is live. */
function doGet() { return out({ ok: true, service: 'Cobalt course leads', courses: Object.keys(COURSES) }); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
