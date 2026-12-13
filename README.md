# IT234_2PLUS1

[เปิดเว็บ GridBook Formula](https://gridbook-formula.wachirawit-jrea.workers.dev/)

# GridBook Formula
IT234 · Two Plus One (2PLUS1)

เว็บรายชื่อนักแข่ง F1, F2 และ F3 พร้อมประวัติ ทีม สัญญา และหน้าตั้งค่า

## Cloudflare Workers
ใช้ Node.js 22 ขึ้นไป รัน `npm run build` เพื่อรวมไฟล์เว็บเป็น worker.js แล้วใช้ `npm run deploy` หลังเข้าสู่ระบบ Wrangler สำหรับบัญชีที่มี D1 ตาม wrangler.jsonc ฐานข้อมูลนี้ใช้ schema.sql ตั้งแต่ครั้งแรก หน้าตั้งค่าเปิดได้ทันทีโดยไม่ต้องใส่รหัสผ่าน

เปิดตั้งค่าเพื่อเพิ่มนักแข่งหรือทีม เลือกเพิ่มนักแข่งเดิมเพื่อบันทึกฤดูกาลใหม่ สังกัดที่มีผลแข่งจะลบไม่ได้ D1 เปิดให้อ่านข้อมูลตั้งต้นเท่านั้น การแก้ไขเก็บใน localStorage เฉพาะเบราว์เซอร์นั้น กดคืนค่าเริ่มต้นเพื่อล้างการแก้ไข ข้อมูลผลแข่งและสัญญาอ้างอิงจาก seed.json ภาพนักแข่งโหลดจากต้นทางตาม URL ในไฟล์ดังกล่าว ภาพรถ F1 ปี 2026 จาก F1 Oversteer ที่ผู้ใช้ให้มา

## ทดสอบจาก GitHub

ใช้ Node.js 22.13 ขึ้นไป รัน `npm run build` แล้ว `node test.mjs` หรือเปิดเว็บในเครื่องด้วย `npx wrangler d1 execute gridbook-formula --local --file=schema.sql` ตามด้วย `npx wrangler dev`

คลังนี้ใช้ demo/seed.example.json ซึ่งมีข้อมูลสมมติสำหรับทดสอบ แยกข้อมูลนักแข่งและสัญญาของเว็บจริงออกจากคลัง ผู้ดูแลที่มีไฟล์ seed.json อยู่แล้วสามารถวางข้าง build.js ก่อน build ได้ ห้าม deploy ชุดทดสอบทับเว็บไซต์จริง ไฟล์ worker.js สร้างใหม่เมื่อ build
