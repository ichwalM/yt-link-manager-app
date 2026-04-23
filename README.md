# YT Link Manager (Web)

Web app untuk **preview, validasi, dan menyimpan riwayat link YouTube** (thumbnail, judul, channel, dan durasi *opsional*).  
**Tidak menyediakan download/konversi konten YouTube** agar tetap mematuhi Terms of Service YouTube.

## Fitur

- Validasi URL YouTube (watch/shorts/youtu.be)
- Batch input (maks 20 link)
- Preview thumbnail + info (judul, channel, durasi opsional)
- Progress bar saat proses batch
- Rate limiting + caching (in-memory)
- Riwayat (SQLite) terorganisir per tanggal
- Health endpoint: `GET /api/healthz`

## Environment Variables

Lihat `.env.example`.

- `DATABASE_URL` (wajib)
  - dev lokal: `file:./dev.db`
  - docker/VPS: `file:/data/app.db` (direkomendasikan)
- `YOUTUBE_API_KEY` (opsional, untuk menampilkan durasi)

## Menjalankan Lokal (Dev)

```bash
cp .env.example .env
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run dev
```

Buka `http://localhost:3000`.

## Deploy di VPS (Docker Compose)

1) Install Docker + Docker Compose di VPS
2) Clone repo dan jalankan:

```bash
docker compose up -d --build
```

App akan tersedia di `http://IP-VPS:3000`.

### Monitoring

- Healthcheck aplikasi: `http://IP-VPS:3000/api/healthz`
- Rekomendasi: pasang Nginx sebagai reverse proxy + HTTPS (Let’s Encrypt) dan uptime monitoring (Uptime Kuma, StatusCake, dll.)
