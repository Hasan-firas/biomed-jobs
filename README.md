# وظائف الهندسة الطبية

## التشغيل
1. سوِّ مشروع مجاني على supabase.com
2. من SQL Editor نفّذ الملف `supabase/schema.sql`
3. من Authentication > URL Configuration خلي Site URL = رابط موقعك، وأضف `/auth/callback` للـRedirect URLs
4. انسخ `.env.example` إلى `.env.local` وعبّي القيم (Project Settings > API)
5. `npm install` ثم `npm run dev`
6. سجّل حسابك، وبعدها نفّذ: `update profiles set role='admin' where email='ايميلك';`

## النشر
ارفع المشروع على GitHub ثم اربطه بـ Vercel وأضف نفس متغيرات البيئة.

## الإيميلات
- رسالة تأكيد الحساب: Supabase يرسلها تلقائياً (للإنتاج اربط SMTP خاص من Authentication > SMTP)
- إيميل للشركة عند كل تقديم، وإيميل للمتقدم عند الموافقة على المقابلة: سجّل على resend.com وحط RESEND_API_KEY
