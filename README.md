# Vidora

YouTube uslubidagi gibrid video platforma: uzun videolar (16:9), TikTok/Reels uslubidagi vertikal Shorts (9:16), kanal sahifalari (`@handle`), obuna bo‘lish, layklar, izohlar, tarix va qidiruv.

## Tuzilishi

- `apps/web` — React + Vite + TypeScript frontend (Vercel uchun tayyor)
- `apps/api` — Express + Prisma + PostgreSQL + Cloudinary backend (Railway uchun tayyor)

## Mahalliy (Local) ishga tushirish

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

`apps/api/.env` ichida `DATABASE_URL` (PostgreSQL) va ixtiyoriy Cloudinary kalitlarini kiriting, so‘ng:

```bash
npm run prisma:migrate --workspace=@vidora/api
npm run dev:api
npm run dev:web
```

## Railway (Backend + PostgreSQL)

1. Railway’da yangi loyiha oching va **PostgreSQL** servisini qo‘shing.
2. Repo’dan yangi servis qo‘shib **Root Directory** ni `apps/api` qilib belgilang (`railway.json` avtomatik build va start buyruqlarini bajaradi).
3. Environment Variables qo‘shing:
   - `DATABASE_URL` (PostgreSQL servisidan ulanadi)
   - `JWT_SECRET` (uzun tasodifiy maxfiy satr)
   - `CLIENT_URL` (Vercel domen manzilingiz, masalan `https://vidora.vercel.app`)
   - `ALLOW_VERCEL_PREVIEWS=true`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (fayl yuklash uchun)
4. Deploy bo‘lgach `https://sizning-api.up.railway.app/api/health` orqali tekshiring.

## Vercel (Frontend)

1. Vercel’da repo’ni import qiling va **Root Directory** ni `apps/web` qilib tanlang.
2. Build Command: `npm run build`, Output Directory: `dist`.
3. Environment Variable qo‘shing:
   - `VITE_API_URL=https://sizning-api.up.railway.app/api`
4. Deploy qiling (`vercel.json` SPA marshrutlarini avtomatik boshqaradi).
