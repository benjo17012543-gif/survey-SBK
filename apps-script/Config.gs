/**
 * ============================================================
 *  Config.gs — ตั้งค่าแอปและนิยามแบบสอบถามทั้งหมด
 *  แก้ไข/เพิ่มคำถามได้ที่ไฟล์นี้ไฟล์เดียว
 * ============================================================
 *
 *  ชนิดคำถาม (type)
 *    'text'  = ช่องพิมพ์ข้อความ
 *    'radio' = เลือก 1 ตัวเลือก (ต้องมี options)
 *
 *  required : true = บังคับตอบ (มีเครื่องหมาย *)
 *  positive : (เฉพาะ radio) คำตอบที่ถือว่า "พึงพอใจ" ใช้คำนวณ % ความพึงพอใจใน Dashboard
 *             ถ้าไม่ใส่ คำถามนั้นจะไม่นำไปคิด % ความพึงพอใจ (เช่น เพศ)
 *  short    : ชื่อย่อของคำถาม ใช้เป็นหัวตาราง/กราฟใน Dashboard
 *  comment  : true = เป็นช่องความคิดเห็น/เหตุผล จะแสดงในตาราง "ความคิดเห็น" ของ Dashboard
 *
 *  ⚠️ ถ้าเพิ่มคำถามใหม่หลังจากมีข้อมูลแล้ว ให้เพิ่ม "ต่อท้าย" รายการคำถามเท่านั้น
 *     (ห้ามแทรกกลางหรือลบ เพราะคอลัมน์ใน Google Sheet อ้างอิงตามลำดับ)
 */

/** ชื่อแอป (แสดงบนหัวเว็บ) */
var APP_TITLE = 'แบบสอบถามความพึงพอใจ';

/** ชื่อไฟล์ Google Sheet ที่จะสร้างใน My Drive */
var SPREADSHEET_NAME = 'Survey Responses - แบบสอบถามความพึงพอใจ';

/**
 * ถ้าต้องการใช้ Google Sheet ที่มีอยู่แล้ว ให้ใส่ ID ของชีทตรงนี้
 * (ID คือส่วนกลางของลิงก์ https://docs.google.com/spreadsheets/d/<ID>/edit)
 * ถ้าเว้นว่างไว้ ระบบจะสร้างชีทใหม่ให้อัตโนมัติเมื่อรัน setup()
 */
var SPREADSHEET_ID = 'https://script.google.com/macros/s/AKfycbyt1A87u5NVsKg1Pu0DglSzYzk_RBMcPCfZjDlkr-YkRHTJV_vAvaRJToI-lLgHl7A/exec';

/**
 * รหัสผ่านเข้าหน้า Admin Dashboard
 * แนะนำให้ตั้งใน Project Settings > Script Properties ชื่อ ADMIN_PASSWORD (ค่านั้นจะถูกใช้ก่อน)
 * ⚠️ ไฟล์นี้อยู่บน GitHub ที่คนอื่นเห็นได้: อย่าใส่รหัสจริงที่นี่แล้ว commit ขึ้นไป
 * ถ้าไม่ได้ตั้งไว้ทั้งสองที่ ระบบจะไม่ยอมให้เข้า Dashboard
 */
var ADMIN_PASSWORD = 'sbk1234';

/* ---------- คำถามที่ใช้ซ้ำ ---------- */
var Q_LOCATION = { id: 'location', label: 'จุดสอบถาม', type: 'text', required: true };
var Q_GENDER   = { id: 'gender', label: 'เพศ', short: 'เพศ', type: 'radio', options: ['ชาย', 'หญิง'], required: true };

/** แบบสอบถามทั้งหมด (เรียงตามที่แสดงในหน้าเลือก) */
var SURVEYS = [
  {
    id: 'security_center',
    sheetName: 'รปภ.ในศูนย์',
    title: 'แบบสำรวจความพึงพอใจของ รปภ. ในศูนย์',
    short: 'รปภ. ในศูนย์',
    icon: '🛡️',
    color: '#4f46e5',
    questions: [
      Q_LOCATION,
      Q_GENDER,
      { id: 'personality', short: 'บุคลิกเหมาะสม', label: 'ท่านพบว่ารปภ.ในศูนย์ฯ มีบุคลิกที่เหมาะสมหรือไม่', type: 'radio',
        options: ['เหมาะสม', 'ไม่เหมาะสม'], required: true, positive: ['เหมาะสม'] },
      { id: 'personality_reason', label: 'เพราะอะไร', type: 'text', comment: true },
      { id: 'cannot_help', short: 'ช่วยเหลือได้', label: 'ท่านพบว่ารปภ.ในศูนย์ไม่สามารถให้ความช่วยเหลือท่านได้ ใช่หรือไม่', type: 'radio',
        options: ['ใช่', 'ไม่ใช่'], positive: ['ไม่ใช่'] },
      { id: 'cannot_help_reason', label: 'เพราะอะไร', type: 'text', comment: true }
    ]
  },
  {
    id: 'customer_service',
    sheetName: 'เจ้าหน้าที่บริการลูกค้า',
    title: 'แบบสำรวจความพึงพอใจในการใช้บริการของเจ้าหน้าที่บริการลูกค้า',
    short: 'เจ้าหน้าที่บริการลูกค้า',
    icon: '💁',
    color: '#db2777',
    questions: [
      Q_LOCATION,
      Q_GENDER,
      { id: 'personality', short: 'บุคลิกเหมาะสม', label: 'ท่านพบว่าเจ้าหน้าที่บริการลูกค้า (Customer Service) ประจำเคาน์เตอร์ มีบุคลิกที่เหมาะสมหรือไม่',
        type: 'radio', options: ['เหมาะสม', 'ไม่เหมาะสม'], required: true, positive: ['เหมาะสม'] },
      { id: 'personality_reason', label: 'เพราะอะไร', type: 'text', comment: true },
      { id: 'cannot_help', short: 'ช่วยเหลือได้', label: 'ท่านพบว่าเจ้าหน้าที่บริการลูกค้า (Customer Service) ประจำเคาน์เตอร์ ไม่สามารถให้ความช่วยเหลือท่านได้ ใช่หรือไม่',
        type: 'radio', options: ['ใช่', 'ไม่ใช่'], positive: ['ไม่ใช่'] },
      { id: 'cannot_help_reason', label: 'เพราะอะไร', type: 'text', comment: true },
      { id: 'complete_answer', short: 'ตอบได้ครบถ้วน', label: 'เจ้าหน้าที่บริการลูกค้า สามารถตอบคำถาม ให้คำแนะนำ ได้ครบถ้วนหรือไม่',
        type: 'radio', options: ['ครบถ้วน', 'ไม่ครบถ้วน'], positive: ['ครบถ้วน'] },
      { id: 'satisfied', short: 'ช่วยจนพอใจ', label: 'เจ้าหน้าที่บริการลูกค้า สามารถให้ความช่วยเหลือจนท่านพึงพอใจหรือไม่',
        type: 'radio', options: ['พอใจ', 'ไม่พอใจ'], positive: ['พอใจ'] },
      { id: 'satisfied_reason', label: 'เพราะ', type: 'text', comment: true }
    ]
  },
  {
    id: 'parking_clean',
    sheetName: 'ความสะอาดลานจอด',
    title: 'แบบสำรวจความพึงพอใจ ความสะอาดลานจอด',
    short: 'ความสะอาดลานจอด',
    icon: '🧹',
    color: '#059669',
    questions: [
      Q_LOCATION,
      Q_GENDER,
      { id: 'cleanliness', short: 'ความสะอาดดี', label: 'ท่านมีความเห็นอย่างไรเกี่ยวกับความสะอาดของลานจอด', type: 'radio',
        options: ['ดี', 'เฉยๆ', 'สมควรปรับปรุง'], required: true, positive: ['ดี'] },
      { id: 'cleanliness_reason', label: 'เพราะ', type: 'text', comment: true }
    ]
  },
  {
    id: 'security_parking',
    sheetName: 'รปภ.ลานจอด',
    title: 'แบบสำรวจความพึงพอใจ ของ รปภ. ลานจอด',
    short: 'รปภ. ลานจอด',
    icon: '🚗',
    color: '#d97706',
    questions: [
      Q_LOCATION,
      Q_GENDER,
      { id: 'personality', short: 'บุคลิกเหมาะสม', label: 'ท่านพบว่ารปภ.ลานจอด มีบุคลิกที่เหมาะสมหรือไม่', type: 'radio',
        options: ['เหมาะสม', 'ไม่เหมาะสม'], required: true, positive: ['เหมาะสม'] },
      { id: 'personality_reason', label: 'เพราะอะไร', type: 'text', comment: true },
      { id: 'cannot_help', short: 'ช่วยเหลือได้', label: 'ท่านพบว่ารปภ.ลานจอด ไม่สามารถให้ความช่วยเหลือท่านได้ ใช่หรือไม่', type: 'radio',
        options: ['ใช่', 'ไม่ใช่'], positive: ['ไม่ใช่'] },
      { id: 'cannot_help_reason', label: 'เพราะอะไร', type: 'text', comment: true }
    ]
  },
  {
    id: 'customer',
    sheetName: 'ความพึงพอใจลูกค้า',
    title: 'แบบสำรวจความพึงพอใจลูกค้า',
    short: 'ความพึงพอใจลูกค้า',
    icon: '⭐',
    color: '#0891b2',
    questions: [
      Q_LOCATION,
      { id: 'visit_count', short: 'ครั้งที่มาซีคอน', label: 'คุณมาซีคอน เป็นครั้งที่เท่าไหร่', type: 'radio',
        options: ['ครั้งแรก', 'มากกว่า 2 ครั้ง'], required: true },
      { id: 'main_service', label: 'ส่วนใหญ่มาที่นี่ ท่านใช้บริการอะไร', type: 'text', comment: true },
      { id: 'like_most', label: 'คุณชอบอะไรมากที่สุดในซีคอน', type: 'text', required: true, comment: true },
      { id: 'want_more', label: 'แล้วต้องการอะไรเพิ่ม', type: 'text', comment: true },
      { id: 'dislike_most', label: 'คุณไม่ชอบอะไรมากที่สุดในซีคอน', type: 'text', comment: true }
    ]
  }
];
