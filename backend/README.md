# XaridScan backend

Lokal API ishga tushishi uchun loyiha ildizidan `python backend/run-local.py` buyrug‘ini bajaring. API `127.0.0.1:8000` manzilida ishlaydi va sozlamalarni `backend/.env` faylidan oladi.

Frontend uchun alohida terminalda `frontend` ichiga o‘ting va `npm run dev -- --webpack` buyrug‘ini bajaring. Lokal sahifa `http://localhost:3000` manzilida ochiladi.

Mavjud PostgreSQL bazasi `davlatxaridlari_postgres_data` Docker volume’ida saqlanadi. Zaxira nusxasi va tiklash fayllari `backend/database-backup` ichida.

Yig‘uvchi kodi `backend/collector` ichida. Mavjud konteyner to‘xtagan bo‘lsa, `docker start davlatxaridlari-collector` uni o‘sha baza bilan davom ettiradi.
