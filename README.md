# IT234_2PLUS1 · GridBook Formula

[เปิดเว็บไซต์](https://gridbook-formula.pages.dev/) · Two Plus One

ค้นหานักแข่งจากฤดูกาล รุ่น และทีม ดูประวัติ อันดับ คะแนน และผลการแข่งขันรายสนาม F1 ปี 2025–2026 เมนูทีมในหน้าค้นหาจะแสดงเฉพาะทีมที่มีรายชื่อในปีและรุ่นที่เลือก

## ระบบผู้ดูแล

ผู้ชมอ่านข้อมูลจาก Cloudflare Pages และ D1 ส่วนผู้ดูแลเปิด /admin ผ่าน Cloudflare Access แบบ OTP ทางอีเมล ตั้งนโยบายเฉพาะเจ้าของและครอบคลุมเส้นทางย่อยของ /admin ด้วย เซิร์ฟเวอร์ตรวจลายเซ็น JWT, issuer, audience, อายุโทเคนและอีเมลก่อนบันทึก ต้องกำหนด ACCESS_DOMAIN, ACCESS_AUD และ OWNER_HASH (SHA-256 แบบ hex ของอีเมลตัวพิมพ์เล็ก) ในสภาพแวดล้อมที่ใช้ build หรือ bindings ฝั่งเซิร์ฟเวอร์ หากไม่มีการตั้งค่าจะปิดการแก้ไข

เมื่อบันทึก ระบบตรวจเลขเวอร์ชันเพื่อป้องกันการเขียนทับจากหน้าต่างอื่น หน้าเว็บผู้ชมดึงข้อมูลใหม่ทุก 60 วินาทีเมื่อเปิดดูอยู่ การรีเฟรชหน้าเว็บจะโหลดข้อมูลใหม่ได้ทันที

## ทดสอบในเครื่อง

ใช้ Node.js 22.13 ขึ้นไป รัน npm run build แล้ว node test.mjs เพื่อทดสอบสิทธิ์และการเขียนข้อมูลใน SQLite ชั่วคราว สำหรับการดูเว็บในเครื่องให้ใช้ npx wrangler d1 execute gridbook-formula --local --file=schema.sql แล้ว npx wrangler dev

คลังนี้ใช้ demo/seed.example.json สำหรับทดสอบ ข้อมูลจริงและภาพประกอบบางส่วนของเว็บเผยแพร่แยกจากคลัง ฐานข้อมูลจริงใช้ D1 binding ชื่อ DB ห้ามนำข้อมูลตัวอย่างไปทับเว็บจริง

ข้อมูล circuits.json มาจาก https://www.formula1.com/en/results/2026/races (Race Result, Fastest Laps, Qualifying) จับคู่เวลารอบเร็วที่สุดด้วยหมายเลขรถภายในสนามเดียวกัน ช่องว่างหมายถึงไม่มีเวลาที่บันทึกไว้

Track layouts © 2026 [julesr0y/f1-circuits-svg](https://github.com/julesr0y/f1-circuits-svg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates rounded and strokes restyled. Car imagery and race headers from Formula 1 (https://www.formula1.com/en/racing/2026).

## Seasons and photos

The 2025 archive includes 24 rounds with results, qualifying and fastest laps from https://www.formula1.com/en/results/2025/races . Track paths adapted from https://github.com/julesr0y/f1-circuits-svg (CC BY 4.0, rounded coordinates). Season Replay displays the top three per race. Driver profiles support local favorites and comparisons within a series and year. Select a car to enlarge it. The 2025 F2 and F3 cards identify 2026 reference cars.

The production build supplements seed.json with missing fields from recovery.json. Existing seed values take priority. Include ryo.webp for the composite photo when the production seed references it. Keep the production seed and licensed photos out of Git.
