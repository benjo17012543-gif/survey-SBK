# แบบสอบถามความพึงพอใจ (survey-SBK)

หน้าเว็บอยู่บน **GitHub Pages** และเก็บข้อมูลลง **Google Sheet** โดยใช้ **Google Apps Script** เป็นหลังบ้าน

| ใช้สำหรับ | ลิงก์ |
|---|---|
| **ลูกค้า** (ทำแบบสอบถาม) | https://benjo17012543-gif.github.io/survey-SBK/ |
| **Admin** (Dashboard) | https://benjo17012543-gif.github.io/survey-SBK/admin.html |
| **Admin** (ข้อมูลรายวัน ดู/เพิ่ม/แก้ไข/ลบ) | https://benjo17012543-gif.github.io/survey-SBK/summary.html |
| ลิงก์ตรงเข้าชุดใดชุดหนึ่ง (เอาไปทำ QR Code) | `https://benjo17012543-gif.github.io/survey-SBK/?survey=parking_clean` |
| ลิงก์ตรง + กรอก "จุดสอบถาม" ให้อัตโนมัติ | `...?survey=security_parking&loc=ลานจอด B` |

รหัสชุด (`survey=`): `security_center` (รปภ.ในศูนย์), `customer_service` (เจ้าหน้าที่บริการลูกค้า),
`parking_clean` (ความสะอาดลานจอด), `security_parking` (รปภ.ลานจอด), `customer` (ความพึงพอใจลูกค้า)

```
index.html        หน้าลูกค้า
admin.html        Dashboard + Export Excel / CSV / PDF
summary.html      ข้อมูลรายวัน: เลือกวัน/ชุด ดู เพิ่ม แก้ไข ลบ (ลบจริงในชีท)
config.js         ← ใส่ Web App URL ของ Apps Script ตรงนี้
api.js            ตัวเชื่อมหน้าเว็บกับ Apps Script
apps-script/      โค้ดหลังบ้าน (นำไปวางใน script.google.com)
  Code.gs  Config.gs  appsscript.json
```

---

## ติดตั้ง (ทำครั้งเดียว)

### ขั้นที่ 1: สร้างหลังบ้านใน Google Apps Script
1. เข้า https://script.google.com ด้วยบัญชี Google ที่จะเก็บข้อมูล แล้วกด **โปรเจกต์ใหม่**
2. ไฟล์ `Code.gs` → ลบของเดิม แล้ววางเนื้อหาจาก [`apps-script/Code.gs`](apps-script/Code.gs)
3. กด **+ → สคริปต์** → ตั้งชื่อ `Config` → วางเนื้อหาจาก [`apps-script/Config.gs`](apps-script/Config.gs)
4. ⚙️ **การตั้งค่าโปรเจกต์** → ติ๊ก **แสดงไฟล์ Manifest "appsscript.json"** → กลับมาที่ Editor แล้ววางเนื้อหาจาก [`apps-script/appsscript.json`](apps-script/appsscript.json)
5. **ตั้งรหัสผ่าน admin (จำเป็น)**: ⚙️ การตั้งค่าโปรเจกต์ → **Script Properties** → **Add script property** → Property: `ADMIN_PASSWORD`, Value: รหัสของคุณ → Save
   ถ้าไม่ตั้ง ระบบจะไม่ให้ใครเข้า Dashboard ได้
   ห้ามใส่รหัสใน `Config.gs` แล้ว commit ขึ้น GitHub เพราะคนอื่นเปิดดูได้
6. เลือกฟังก์ชัน **`setup`** → กด **▶ Run** → อนุญาตสิทธิ์
   (ถ้าขึ้น "Google hasn't verified this app" ให้กด Advanced → Go to … → Allow)
   ระบบจะสร้าง Google Sheet ใน My Drive ให้ มี 5 ชีทตามชุดแบบสอบถาม โดยลิงก์ของชีทจะอยู่ใน Execution log
7. **Deploy → New deployment →** ⚙️ เลือก **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - กด **Deploy** แล้วคัดลอก **Web app URL** (ลงท้ายด้วย `/exec`)

### ขั้นที่ 2: ใส่ URL ในหน้าเว็บ
เปิดไฟล์ [`config.js`](config.js) บน GitHub → กดไอคอน ✏️ → แทนที่ `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` ด้วย URL ที่คัดลอกมา → **Commit changes**

```js
API_URL: 'https://script.google.com/macros/s/AKfy.../exec',
```

### ขั้นที่ 3: เปิด GitHub Pages
repo **Settings → Pages →** Source: **Deploy from a branch** → Branch: **main** / **(root)** → **Save**
รอประมาณ 1–2 นาที แล้วเปิดลิงก์ตามตารางด้านบน

---

## การใช้งาน Dashboard
- แท็บ **ภาพรวมทุกชุด** และแท็บของแต่ละชุด
- เลือกช่วงเดือน (ค่าเริ่มต้นคือ 6 เดือนล่าสุด)
- ตัวเลขสรุป เทียบกับเดือนก่อน
- **เปรียบเทียบ** เดือนต่อเดือน / ปีต่อปี: เลือกเดือนไหนก็ได้ และเลือก "เทียบกับปี" ได้ทุกปีที่มีข้อมูล พร้อมตารางเทียบรายเดือนทั้ง 12 เดือน
- ติ๊ก **จำรหัสผ่านในเครื่องนี้** ตอนเข้าสู่ระบบ ครั้งต่อไปจะเข้า Dashboard ได้เลย (กด ออกจากระบบ เพื่อให้ลืมรหัส)
- กราฟรายเดือน กราฟแต่ละคำถาม
- ตารางสรุปรายเดือน สรุปตามจุด และความคิดเห็น (ค้นหาได้)
- **Export**
  - **Excel**: สรุปรายเดือน, สรุปรายคำถาม, สรุปตามจุด, ข้อมูลดิบ
  - **CSV**: ข้อมูลดิบ
  - **PDF**: เปิดหน้าต่างพิมพ์ แล้วเลือก "Save as PDF"

**% ความพึงพอใจ** = คำตอบเชิงบวก ÷ คำตอบทั้งหมดของคำถามประเมิน
คำตอบเชิงบวกคือ เหมาะสม, ไม่ใช่ (ในข้อ "ไม่สามารถช่วยเหลือได้ใช่หรือไม่"), ครบถ้วน, พอใจ, ดี

## หน้าข้อมูลรายวัน (summary.html)
- ใช้รหัส admin เดียวกับ Dashboard (ถ้าติ๊กจำรหัสไว้ จะเข้าได้เลย)
- เลือกชุดแบบสอบถามจากแท็บ และเลือกวันจากปฏิทิน, ◀ ▶ หรือแถบ 14 วันล่าสุด (ตัวเลขคือจำนวนผู้ตอบของวันนั้น)
- หัวตารางเหมือนใน Google Sheet; กด 👁 ดู / ✏️ แก้ไข / 🗑 ลบ ที่แต่ละแถว หรือ ➕ เพิ่มข้อมูล (กำหนดวันเวลาย้อนหลังได้)
- การลบจะลบแถวออกจาก Google Sheet จริง (ถ้าลบผิด กู้คืนได้จาก ไฟล์ → ประวัติเวอร์ชัน ใน Google Sheet)
- ⚠️ ต้องใช้ `Code.gs` เวอร์ชันใหม่ และ Deploy แบบ New version ก่อน

## แก้ไขคำถาม
แก้ใน `Config.gs` ที่ script.google.com (และใน `apps-script/Config.gs` ที่นี่ เพื่อเก็บเป็นสำเนา) แล้วอัปเดต Web App:
**Deploy → Manage deployments → ✏️ → Version: New version → Deploy**
ทำแบบนี้ URL จะยังเป็นอันเดิม ไม่ต้องแก้ `config.js`
หน้าเว็บจะดึงคำถามใหม่ให้เอง

> ⚠️ ถ้าจะเพิ่มคำถาม ให้เพิ่ม**ต่อท้าย**รายการคำถามของชุดนั้นเท่านั้น เพราะคอลัมน์ในชีทเรียงตามลำดับคำถาม

> ⚠️ ถ้าเลือก **New deployment** แทน Manage deployments จะได้ URL ใหม่ ต้องไปแก้ `config.js` ด้วย

## ทดสอบด้วยข้อมูลตัวอย่าง
ใน Apps Script ให้ Run ฟังก์ชัน `generateSampleData` (จะสร้างข้อมูลสุ่ม 120 แถวต่อชุด) แล้วเปิด Dashboard ดู
ทดสอบเสร็จแล้วให้ลบแถวตัวอย่างในชีทออก

## แก้ปัญหา
| อาการ | วิธีแก้ |
|---|---|
| หน้าเว็บขึ้น "ยังไม่ได้ตั้งค่าระบบ" | ยังไม่ได้ใส่ URL ใน `config.js` (ขั้นที่ 2) |
| "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" | ตอน Deploy ต้องตั้ง Who has access = **Anyone** และ URL ต้องลงท้ายด้วย `/exec` |
| แก้โค้ด Apps Script แล้วหน้าเว็บไม่เปลี่ยน | ต้อง Deploy เวอร์ชันใหม่ (Manage deployments → New version) |
| ลิงก์ GitHub Pages ขึ้น 404 | ยังไม่ได้เปิด Pages (ขั้นที่ 3) หรือรอ build อีก 1–2 นาที |
