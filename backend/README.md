# XaridScan backend

Lokal API ishga tushishi uchun loyiha ildizidan `python backend/run-local.py` buyrug‘ini bajaring. API `127.0.0.1:8000` manzilida ishlaydi va sozlamalarni `backend/.env` faylidan oladi.

Frontend uchun alohida terminalda `frontend` ichiga o‘ting va `npm run dev -- --webpack` buyrug‘ini bajaring. Lokal sahifa `http://localhost:3000` manzilida ochiladi.

Mavjud PostgreSQL bazasi `davlatxaridlari_postgres_data` Docker volume’ida saqlanadi. Zaxira nusxasi va tiklash fayllari `backend/database-backup` ichida.

Yig‘uvchi kodi `backend/collector` ichida. Mavjud konteyner to‘xtagan bo‘lsa, `docker start davlatxaridlari-collector` uni o‘sha baza bilan davom ettiradi.

Mavjud bazaga `migrations/001_tender_registry_sort.sql` faylini jadval egasi orqali, tranzaksiyaga o‘ramasdan qo‘llang. Reyestr indeksi yig‘uvchi yozayotgan vaqtda ham quriladi.

## Vercel va lokal API

Vercel loyihasida **Next.js**, **Node.js 22.x** va GitHub orqali bog‘langanda ildiz papka sifatida `frontend`ni tanlang.

- Vercel’da `NEXT_PUBLIC_API_URL` qiymatini `/api/v1` qilib belgilang.
- `backend/.env` va Vercel’ning server sozlamalarida bir xil tasodifiy `XARIDSCAN_GATEWAY_KEY` qiymatini saqlang. Vercel’da uni maxfiy o‘zgaruvchi sifatida belgilang.
- Lokal API ishlayotganida `backend` ichidan `python -m uvicorn tunnel_gateway:app --host 127.0.0.1 --port 8010` buyrug‘i bilan shlyuzni yoqing.
- Cloudflare tunnelini `http://127.0.0.1:8010` manziliga yo‘naltiring. Tunnelning HTTPS manzilini Vercel’dagi server o‘zgaruvchisi `XARIDSCAN_GATEWAY_URL`ga kiriting.

Quick Tunnel qayta ishga tushganda manzili o‘zgaradi. Bunday paytda `XARIDSCAN_GATEWAY_URL`ni yangilang va Vercel’da qayta deploy qiling. Brauzer orqali kiriladigan Vercel manzili o‘zgarishsiz qoladi.
