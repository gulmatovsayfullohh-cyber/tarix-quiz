# Top History — Interaktiv Tarix Quiz Platformasi

**Top History** — 8-sinf o'quvchilari uchun O'zbekiston tarixi va Jahon tarixi bo'yicha interaktiv test platformasi.

🌐 **Demo:** [visola-psi.vercel.app](https://visola-psi.vercel.app)

## Xususiyatlar

- 📚 O'zbekiston tarixi va Jahon tarixi bo'limlari
- ⏱️ Jonli sekundamer (avtomatik taymer)
- 🎯 ABCD test formati — aniq natija
- 🌍 Ikki til: O'zbek / Rus
- 🌙 Yorug' va qorong'u rejim (flash yo'q)
- 🔐 Himoyalangan admin panel (httpOnly cookie, timing-safe, rate limiting)
- ☁️ Supabase ma'lumotlar bazasi (Mahalliy fallback bilan)

## Ishga tushirish

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000) ni oching.

## Muhit o'zgaruvchilari

`.env.local` faylini yarating (`.env.local.example` dan nusxa oling):

```
ADMIN_TOKEN=your_secure_token_here
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

> ⚠️ `ADMIN_TOKEN` ni hech qachon NEXT_PUBLIC_ bilan boshlamang va GitHub'ga commit qilmang!

## Vercel'ga deploy qilish

1. Reponi Vercel'ga ulang
2. **Project Settings → Environment Variables** da qo'shing:
   - `ADMIN_TOKEN` = `your_secure_token`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy!

## Texnologiyalar

- **Next.js 16** (App Router)
- **TypeScript**
- **Tailwind CSS v4**
- **Framer Motion**
- **Zustand** (state management)
- **Supabase** (ma'lumotlar bazasi)
- **Vercel** (hosting)
