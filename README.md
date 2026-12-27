# วนบิล

เว็บแอปติดตามค่าสมัครสมาชิกในกลุ่ม เริ่มด้วย Vite + Supabase (Auth, Postgres, Storage)

## Deploy บน Cloudflare Pages

1. Push โปรเจกต์นี้ไป GitHub แล้วเลือก **Workers & Pages → Create → Pages → Connect to Git** ใน Cloudflare
2. ตั้ง Build command เป็น `npm run build` และ Build output directory เป็น `dist` (อ่านค่าจาก `wrangler.toml` ได้)
3. ใน Pages project ไปที่ Settings → Variables and Secrets แล้วเพิ่ม `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` ให้ทั้ง Production และ Preview จากนั้น deploy ใหม่
4. เพิ่มโดเมน Pages ที่ได้ใน Supabase Authentication → URL Configuration → Redirect URLs และตั้ง Site URL เป็นโดเมนหลัก
5. Google OAuth ใช้ callback URL ของ Supabase Auth ที่ตั้งใน provider; เพิ่มโดเมน Pages เป็น redirect URL ที่อนุญาตด้วย

Cloudflare Pages จะโฮสต์ไฟล์หน้าเว็บ ส่วนข้อมูลบัญชี ตาราง และไฟล์สลิปยังอยู่ใน Supabase project และ region ที่เลือก ไม่ได้ย้ายเข้า Cloudflare โดยอัตโนมัติ [Cloudflare Pages build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Supabase regions](https://supabase.com/docs/guides/platform/regions)

## เริ่มในเครื่อง

1. สร้างโปรเจกต์ Supabase แล้วรัน `supabase/schema.sql` ใน SQL Editor
2. คัดลอก `.env.example` เป็น `.env.local` และใส่ Project URL กับ anon/publishable key
3. ที่ Supabase Auth ปิดการยืนยันอีเมลสำหรับ flow ชื่อผู้ใช้/รหัสผ่าน (ระบบแมปชื่อผู้ใช้เป็นอีเมลภายในสำหรับ Auth)
4. ตั้งค่า Google OAuth ที่ Supabase Authentication > Providers > Google และกำหนด callback URL ตามที่ Supabase แสดง
5. ติดตั้งและเปิดเว็บ: `npm install` แล้ว `npm run dev`

รหัสผ่านจัดการโดย Supabase Auth และไม่ถูกบันทึกในตารางแอป ส่วนสลิปเก็บใน private bucket จำกัดชนิดไฟล์/ขนาด และยังต้องให้หัวหน้ากลุ่มตรวจเอง การอ่านภาพหรือ metadata ไม่ใช่หลักฐานว่าเงินเข้าจริง

## ก่อนเปิดให้กลุ่มใช้

- เพิ่มอีเมลจริงและขั้นตอนกู้บัญชีก่อนเปิด signup สาธารณะ ชื่อผู้ใช้แบบ local ไม่มี inbox สำหรับรับลิงก์ reset
- ตั้งค่า URL ของเว็บใน Supabase Auth
- ตรวจ redirect URLs และ Google OAuth credentials
- ตั้งค่า hosting สำหรับ Vite เช่น static hosting พร้อมตัวแปร `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY`
- พิจารณาเพิ่ม rate limit, audit log และการลบ/เก็บรักษาสลิปตามนโยบายที่กลุ่มต้องการ

ข้อมูลตัวอย่างเดิมไม่ถูก seed เข้า database; ตารางจะเริ่มว่าง
