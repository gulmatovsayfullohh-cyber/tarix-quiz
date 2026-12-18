# Top History

8-sinf o'quvchilari uchun O'zbekiston va jahon tarixidan interaktiv test platformasi.

## Ishga tushirish

```bash
npm install
npm run dev
```

Ilova `http://localhost:3000` manzilida ishlaydi. Ishlab chiqarish buildini tekshirish uchun `npm run build` buyrug'idan foydalaning.

## Muhit o'zgaruvchilari

Admin paneli uchun token faqat server muhitida `ADMIN_TOKEN` nomi bilan sozlanadi. Lokal ishga tushirishda `.env.local` fayliga kiriting; bu fayl Git tomonidan e'tiborga olinmaydi. Vercel'da **Project Settings → Environment Variables** bo'limida `ADMIN_TOKEN` qo'shing va qayta deploy qiling. Tokenni `NEXT_PUBLIC_` o'zgaruvchisi yoki client kodida saqlamang.

Supabase ulanishi uchun `.env.local` va Vercel muhitida mavjud Supabase URL, public publishable key hamda service role key o'zgaruvchilarini sozlang. Service role key faqat serverda ishlatiladi.

Admin savollarini saqlash uchun Supabase SQL Editor'da
`supabase/migrations/20261208000000_reliable_admin_questions.sql` migratsiyasini qo'llang.
Savol maydonlari validatsiyasini `npm run test:validation` bilan tekshiring.

## Joylashtirish

Loyiha Next.js va Vercel bilan joylashtirishga moslangan. Build muvaffaqiyatli tugagach, Vercel production deployment domenini `VERCEL_PROJECT_PRODUCTION_URL` orqali metadata asosiga ulaydi.
