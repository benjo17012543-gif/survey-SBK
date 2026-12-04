/**
 * api.js — เชื่อมหน้าเว็บกับ Google Apps Script (หลังบ้าน)
 * ใช้ Content-Type: text/plain เพื่อเลี่ยง CORS preflight (Apps Script ไม่รองรับ OPTIONS)
 */
(function () {
  var CFG = window.APP_CONFIG || {};
  var CACHE_KEY = 'survey_config_cache_v1';

  function isConfigured() {
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(String(CFG.API_URL || '').trim());
  }

  function handle(res) {
    if (!res.ok) throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ (HTTP ' + res.status + ')');
    return res.json().then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์');
      return j.result;
    });
  }

  function netError(err) {
    if (err instanceof TypeError) throw new Error('เชื่อมต่ออินเทอร์เน็ต/เซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่');
    throw err;
  }

  function post(action, data) {
    if (!isConfigured()) return Promise.reject(new Error('ยังไม่ได้ตั้งค่า API_URL ในไฟล์ config.js'));
    var body = Object.assign({ action: action }, data || {});
    return fetch(CFG.API_URL.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    }).then(handle, netError);
  }

  /** โหลดรายการแบบสอบถามจาก Config.gs (cache ไว้ให้เปิดหน้าเร็วขึ้น แล้วอัปเดตเบื้องหลัง) */
  function config(onUpdate) {
    if (!isConfigured()) return Promise.reject(new Error('ยังไม่ได้ตั้งค่า API_URL ในไฟล์ config.js'));
    var fresh = fetch(CFG.API_URL.trim() + '?action=config', { redirect: 'follow' })
      .then(handle, netError)
      .then(function (r) {
        var s = JSON.stringify(r);
        var old = null;
        try { old = localStorage.getItem(CACHE_KEY); localStorage.setItem(CACHE_KEY, s); } catch (e) {}
        if (old && old !== s && onUpdate) onUpdate(r);
        return r;
      });
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached && cached.surveys) { fresh.catch(function () {}); return Promise.resolve(cached); }
    return fresh;
  }

  window.SurveyAPI = {
    isConfigured: isConfigured,
    config: config,
    submit: function (surveyId, answers) { return post('submit', { surveyId: surveyId, answers: answers }); },
    login: function (password) { return post('login', { password: password }); },
    data: function (password) { return post('data', { password: password }); },
    day: function (password, surveyId, date) { return post('day', { password: password, surveyId: surveyId, date: date }); },
    addRow: function (password, surveyId, answers, datetime) {
      return post('addRow', { password: password, surveyId: surveyId, answers: answers, datetime: datetime });
    },
    updateRow: function (password, surveyId, row, t, answers, datetime) {
      return post('updateRow', { password: password, surveyId: surveyId, row: row, t: t, answers: answers, datetime: datetime });
    },
    deleteRow: function (password, surveyId, row, t) {
      return post('deleteRow', { password: password, surveyId: surveyId, row: row, t: t });
    }
  };
})();
