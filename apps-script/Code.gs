/**
 * ============================================================
 *  Code.gs — หลังบ้าน (Google Apps Script) ทำหน้าที่เป็น JSON API
 *  หน้าเว็บอยู่บน GitHub Pages และเรียก API นี้ผ่าน Web App URL
 * ============================================================
 *  GET  <Web App URL>?action=config            -> { ok, result: { title, surveys } }
 *  POST <Web App URL>  body: {"action":"submit","surveyId":"...","answers":{...}}
 *  POST <Web App URL>  body: {"action":"login","password":"..."}
 *  POST <Web App URL>  body: {"action":"data","password":"..."}
 *  --- หน้า Summary รายวัน (ต้องใช้รหัส admin) ---
 *  POST body: {"action":"day","password":"...","surveyId":"...","date":"yyyy-MM-dd"}
 *  POST body: {"action":"addRow","password":"...","surveyId":"...","answers":{...},"datetime":"yyyy-MM-ddTHH:mm"}
 *  POST body: {"action":"updateRow","password":"...","surveyId":"...","row":2,"t":"yyyy-MM-dd HH:mm:ss","answers":{...},"datetime":"..."}
 *  POST body: {"action":"deleteRow","password":"...","surveyId":"...","row":2,"t":"yyyy-MM-dd HH:mm:ss"}
 */

var PROP_SS_ID = 'SPREADSHEET_ID';
var PROP_ADMIN_PW = 'ADMIN_PASSWORD';
var MAX_TEXT_LENGTH = 1000;

/* ============================================================
 *  API routing
 * ============================================================ */
function doGet(e) {
  var params = (e && e.parameter) || {};
  return respond_(function () {
    if (params.action === 'config') return { title: APP_TITLE, surveys: SURVEYS };
    return { message: 'Survey API is running', version: 1 };
  });
}

function doPost(e) {
  return respond_(function () {
    var body;
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    } catch (err) {
      throw new Error('รูปแบบคำขอไม่ถูกต้อง');
    }
    switch (body.action) {
      case 'submit': return submitResponse(body.surveyId, body.answers);
      case 'login':  return adminLogin(body.password);
      case 'data':   return getAllData(body.password);
      case 'day':       return getDay(body.password, body.surveyId, body.date);
      case 'addRow':    return addRow(body.password, body.surveyId, body.answers, body.datetime);
      case 'updateRow': return updateRow(body.password, body.surveyId, body.row, body.t, body.answers, body.datetime);
      case 'deleteRow': return deleteRow(body.password, body.surveyId, body.row, body.t);
      default: throw new Error('ไม่รู้จักคำสั่ง: ' + body.action);
    }
  });
}

/** เรียก fn แล้วห่อผลลัพธ์เป็น JSON { ok, result | error } */
function respond_(fn) {
  var out;
  try {
    out = { ok: true, result: fn() };
  } catch (err) {
    out = { ok: false, error: (err && err.message) || String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ============================================================
 *  ติดตั้งครั้งแรก — กด Run ฟังก์ชันนี้ใน Apps Script Editor
 * ============================================================ */
function setup() {
  var ss = getSpreadsheet_();
  SURVEYS.forEach(function (s) { ensureSheet_(ss, s); });

  // ลบชีทว่างเริ่มต้น (Sheet1 / ชีต1) ที่ไม่ได้ใช้
  ss.getSheets().forEach(function (sh) {
    var used = SURVEYS.some(function (s) { return s.sheetName === sh.getName(); });
    if (!used && sh.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sh);
  });

  Logger.log('✅ ติดตั้งเรียบร้อย');
  Logger.log('Google Sheet: ' + ss.getUrl());
  return ss.getUrl();
}

/** แสดงลิงก์ Google Sheet ที่ใช้อยู่ (ดูใน Execution log) */
function showSpreadsheetUrl() {
  Logger.log(getSpreadsheet_().getUrl());
}

/* ============================================================
 *  Spreadsheet helpers
 * ============================================================ */
function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);

  var id = props.getProperty(PROP_SS_ID);
  if (id) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (err) {
      // ไฟล์ถูกลบ/ไม่มีสิทธิ์ -> สร้างใหม่
    }
  }
  var ss = SpreadsheetApp.create(SPREADSHEET_NAME);
  ss.setSpreadsheetTimeZone(Session.getScriptTimeZone());
  props.setProperty(PROP_SS_ID, ss.getId());
  return ss;
}

function headers_(survey) {
  return ['วันเวลาที่ตอบ', 'เดือน'].concat(survey.questions.map(function (q) { return q.label; }));
}

/** สร้างชีทของแบบสอบถาม (ถ้ายังไม่มี) และเติมหัวคอลัมน์ที่ขาด */
function ensureSheet_(ss, survey) {
  var sh = ss.getSheetByName(survey.sheetName);
  var headers = headers_(survey);
  if (!sh) sh = ss.insertSheet(survey.sheetName);

  var lastCol = sh.getLastColumn();
  if (sh.getLastRow() === 0 || lastCol < headers.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setFontColor('#ffffff').setBackground(survey.color || '#4f46e5')
      .setWrap(true).setVerticalAlignment('middle');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 150);
    sh.setColumnWidth(2, 80);
    for (var c = 3; c <= headers.length; c++) sh.setColumnWidth(c, 200);
  }
  return sh;
}

function findSurvey_(surveyId) {
  for (var i = 0; i < SURVEYS.length; i++) if (SURVEYS[i].id === surveyId) return SURVEYS[i];
  throw new Error('ไม่พบแบบสอบถาม: ' + surveyId);
}

/** กันสูตร (=, +, -, @) ถูกตีความเป็น formula ในชีท */
function sanitize_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

/* ============================================================
 *  API: ผู้ใช้ส่งแบบสอบถาม
 * ============================================================ */
/** ตรวจและแปลงคำตอบเป็นแถวของชีท (เรียงตามลำดับคำถาม) */
function buildRow_(survey, answers) {
  answers = answers || {};
  var row = [];
  var missing = [];
  survey.questions.forEach(function (q) {
    var v = answers[q.id] == null ? '' : String(answers[q.id]).trim();
    if (v.length > MAX_TEXT_LENGTH) v = v.substring(0, MAX_TEXT_LENGTH);
    if (q.type === 'radio' && v && q.options.indexOf(v) === -1) v = '';
    if (q.required && !v) missing.push(q.label);
    row.push(sanitize_(v));
  });
  if (missing.length) throw new Error('กรุณาตอบคำถามที่จำเป็น: ' + missing.join(', '));
  return row;
}

/** เขียนแถว r (วันเวลา, เดือน, คำตอบ...) */
function writeRow_(sh, r, date, row) {
  var tz = Session.getScriptTimeZone();
  var n = row.length + 2;
  sh.getRange(r, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
  sh.getRange(r, 2, 1, n - 1).setNumberFormat('@'); // เก็บเป็นข้อความ ไม่ให้แปลงเป็นวันที่/ตัวเลข
  sh.getRange(r, 1, 1, n).setValues([[date, Utilities.formatDate(date, tz, 'yyyy-MM')].concat(row)]);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var out = fn();
    SpreadsheetApp.flush();
    return out;
  } finally {
    lock.releaseLock();
  }
}

function submitResponse(surveyId, answers) {
  var survey = findSurvey_(surveyId);
  var row = buildRow_(survey, answers);
  var now = new Date();
  withLock_(function () {
    var sh = ensureSheet_(getSpreadsheet_(), survey);
    writeRow_(sh, sh.getLastRow() + 1, now, row);
  });
  return { ok: true };
}

/* ============================================================
 *  API: Admin
 * ============================================================ */
function getAdminPassword_() {
  return PropertiesService.getScriptProperties().getProperty(PROP_ADMIN_PW) || ADMIN_PASSWORD;
}

function checkAdmin_(password) {
  if (!getAdminPassword_()) {
    throw new Error('ยังไม่ได้ตั้งรหัสผ่าน admin (ตั้ง ADMIN_PASSWORD ใน Script Properties ของ Apps Script)');
  }
  if (String(password || '') !== String(getAdminPassword_())) {
    Utilities.sleep(800); // หน่วงเวลา กันการเดารหัส
    throw new Error('รหัสผ่านไม่ถูกต้อง');
  }
}

function adminLogin(password) {
  checkAdmin_(password);
  return { ok: true };
}

/**
 * ดึงข้อมูลทุกชุดสำหรับ Dashboard
 * คืนค่า { generatedAt, sheetUrl, data: { <surveyId>: [ {t, m, a:[...]} ] } }
 *   t = วันเวลา (yyyy-MM-dd HH:mm), m = เดือน (yyyy-MM), a = คำตอบตามลำดับคำถาม
 */
function getAllData(password) {
  checkAdmin_(password);
  var ss = getSpreadsheet_();
  var tz = Session.getScriptTimeZone();
  var data = {};

  SURVEYS.forEach(function (s) {
    var sh = ensureSheet_(ss, s);
    var last = sh.getLastRow();
    var rows = [];
    if (last >= 2) {
      var n = s.questions.length + 2;
      var values = sh.getRange(2, 1, last - 1, n).getValues();
      values.forEach(function (r) {
        if (r[0] === '' || r[0] == null) return;
        var d = r[0] instanceof Date ? r[0] : new Date(r[0]);
        if (isNaN(d.getTime())) return;
        rows.push({
          t: Utilities.formatDate(d, tz, 'yyyy-MM-dd HH:mm'),
          m: Utilities.formatDate(d, tz, 'yyyy-MM'),
          a: r.slice(2).map(function (v) { return v == null ? '' : String(v); })
        });
      });
    }
    data[s.id] = rows;
  });

  return {
    title: APP_TITLE,
    surveys: SURVEYS,
    generatedAt: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'),
    sheetUrl: ss.getUrl(),
    data: data
  };
}

/* ============================================================
 *  API: หน้า Summary รายวัน (ดู / เพิ่ม / แก้ไข / ลบ)
 * ============================================================ */
var TS_FORMAT = 'yyyy-MM-dd HH:mm:ss';

function toDate_(v) {
  if (v === '' || v == null) return null;
  var d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

/** แปลง 'yyyy-MM-ddTHH:mm' (เวลาไทยตามโซนของสคริปต์) เป็น Date; ไม่ใส่ = ตอนนี้ */
function parseDateTime_(s) {
  if (!s) return new Date();
  var m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?$/.exec(String(s));
  if (!m) throw new Error('รูปแบบวันเวลาไม่ถูกต้อง');
  var d = Utilities.parseDate(m[1] + ' ' + m[2] + (m[3] || ':00'), Session.getScriptTimeZone(), TS_FORMAT);
  if (!d || isNaN(d.getTime())) throw new Error('รูปแบบวันเวลาไม่ถูกต้อง');
  return d;
}

/** ข้อมูลของชุด surveyId เฉพาะวันที่ date (yyyy-MM-dd) พร้อมเลขแถวในชีท */
function getDay(password, surveyId, date) {
  checkAdmin_(password);
  var survey = findSurvey_(surveyId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) throw new Error('รูปแบบวันที่ไม่ถูกต้อง');
  var ss = getSpreadsheet_();
  var tz = Session.getScriptTimeZone();
  var sh = ensureSheet_(ss, survey);
  var last = sh.getLastRow();
  var rows = [], dayCounts = {};
  if (last >= 2) {
    var n = survey.questions.length + 2;
    var values = sh.getRange(2, 1, last - 1, n).getValues();
    values.forEach(function (r, i) {
      var d = toDate_(r[0]);
      if (!d) return;
      var day = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
      dayCounts[day] = (dayCounts[day] || 0) + 1;
      if (day !== date) return;
      rows.push({
        row: i + 2,
        t: Utilities.formatDate(d, tz, TS_FORMAT),
        m: Utilities.formatDate(d, tz, 'yyyy-MM'),
        a: r.slice(2).map(function (v) { return v == null ? '' : String(v); })
      });
    });
  }
  rows.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : a.row - b.row; });
  return {
    surveyId: survey.id,
    date: date,
    headers: headers_(survey),
    rows: rows,
    dayCounts: dayCounts,
    sheetUrl: ss.getUrl(),
    generatedAt: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm')
  };
}

function addRow(password, surveyId, answers, datetime) {
  checkAdmin_(password);
  var survey = findSurvey_(surveyId);
  var row = buildRow_(survey, answers);
  var date = parseDateTime_(datetime);
  return withLock_(function () {
    var sh = ensureSheet_(getSpreadsheet_(), survey);
    var r = sh.getLastRow() + 1;
    writeRow_(sh, r, date, row);
    return { ok: true, row: r, t: Utilities.formatDate(date, Session.getScriptTimeZone(), TS_FORMAT) };
  });
}

/** ตรวจว่าแถว r ยังเป็นข้อมูลเดิม (วันเวลาตรงกับ t) กันแก้/ลบผิดแถวหลังมีคนลบแถวอื่นไปแล้ว */
function checkRow_(sh, r, t) {
  r = Number(r);
  if (!(r >= 2) || r > sh.getLastRow() || Math.floor(r) !== r) throw new Error('ข้อมูลแถวนี้ถูกแก้ไข/ลบไปแล้ว กรุณาโหลดใหม่');
  var d = toDate_(sh.getRange(r, 1).getValues()[0][0]);
  if (!d || Utilities.formatDate(d, Session.getScriptTimeZone(), TS_FORMAT) !== String(t)) {
    throw new Error('ข้อมูลแถวนี้ถูกแก้ไข/ลบไปแล้ว กรุณาโหลดใหม่');
  }
  return r;
}

function updateRow(password, surveyId, r, t, answers, datetime) {
  checkAdmin_(password);
  var survey = findSurvey_(surveyId);
  var row = buildRow_(survey, answers);
  return withLock_(function () {
    var sh = ensureSheet_(getSpreadsheet_(), survey);
    r = checkRow_(sh, r, t);
    var date = datetime ? parseDateTime_(datetime) : toDate_(sh.getRange(r, 1).getValues()[0][0]);
    writeRow_(sh, r, date, row);
    return { ok: true, row: r, t: Utilities.formatDate(date, Session.getScriptTimeZone(), TS_FORMAT) };
  });
}

function deleteRow(password, surveyId, r, t) {
  checkAdmin_(password);
  var survey = findSurvey_(surveyId);
  return withLock_(function () {
    var sh = ensureSheet_(getSpreadsheet_(), survey);
    sh.deleteRow(checkRow_(sh, r, t));
    return { ok: true };
  });
}

/* ============================================================
 *  (ทางเลือก) สร้างข้อมูลตัวอย่างไว้ทดสอบ Dashboard
 *  รันใน Editor แล้วค่อยลบแถวทิ้งในชีทเมื่อทดสอบเสร็จ
 * ============================================================ */
function generateSampleData() {
  var ss = getSpreadsheet_();
  var tz = Session.getScriptTimeZone();
  var locations = ['ประตู 1', 'ประตู 2', 'เคาน์เตอร์ชั้น 1', 'ลานจอด A', 'ลานจอด B'];
  var texts = ['บริการดี', 'ยิ้มแย้ม', 'รอนาน', 'สุภาพ', 'ไม่ค่อยเห็นเจ้าหน้าที่', ''];
  SURVEYS.forEach(function (s) {
    var sh = ensureSheet_(ss, s);
    var rows = [];
    for (var i = 0; i < 120; i++) {
      var d = new Date();
      d.setDate(d.getDate() - Math.floor(Math.random() * 180));
      var row = [d, Utilities.formatDate(d, tz, 'yyyy-MM')];
      s.questions.forEach(function (q) {
        if (q.id === 'location') row.push(locations[Math.floor(Math.random() * locations.length)]);
        else if (q.type === 'radio') {
          var bias = q.positive && Math.random() < 0.7;
          row.push(bias ? q.positive[0] : q.options[Math.floor(Math.random() * q.options.length)]);
        } else row.push(texts[Math.floor(Math.random() * texts.length)]);
      });
      rows.push(row);
    }
    var start = sh.getLastRow() + 1;
    sh.getRange(start, 2, rows.length, rows[0].length - 1).setNumberFormat('@');
    sh.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
  });
  Logger.log('สร้างข้อมูลตัวอย่างแล้ว: ' + ss.getUrl());
}
