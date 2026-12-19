# XaridScan backend

Lokal API ishga tushishi uchun loyiha ildizidan `python backend/run-local.py` buyrug‘ini bajaring. API `127.0.0.1:8000` manzilida ishlaydi va sozlamalarni `backend/.env` faylidan oladi.

Frontend uchun alohida terminalda `frontend` ichiga o‘ting va `npm run dev -- --webpack` buyrug‘ini bajaring. Lokal sahifa `http://localhost:3000` manzilida ochiladi.

Mavjud PostgreSQL bazasi `davlatxaridlari_postgres_data` Docker volume’ida saqlanadi. Zaxira nusxasi va tiklash fayllari `backend/database-backup` ichida.

Yig‘uvchi kodi `backend/collector` ichida. Mavjud konteyner to‘xtagan bo‘lsa, `docker start davlatxaridlari-collector` uni o‘sha baza bilan davom ettiradi.

Mavjud bazaga `migrations/001_tender_registry_sort.sql` faylini jadval egasi orqali, tranzaksiyaga o‘ramasdan qo‘llang. Reyestr indeksi yig‘uvchi yozayotgan vaqtda ham quriladi.

## Xavf tahlili

Backend muhitida `python -m pip install -r requirements.txt` buyrug‘i bilan ML bog‘liqliklarini o‘rnating. API odatdagi ishga tushish jarayonida `risk_decisions` jadvalini yaratadi. Baza foydalanuvchisiga yangi jadval yaratish huquqi kerak. Mavjud xaridlar jadvali o‘zgarmaydi.

- Har bir sahifada 12 ta lot chiqadi. Hisoblar fon rejimida yangilanadi. Besh daqiqadan so‘ng kelgan so‘rov yangilashni boshlaydi. Oxirgi natija tayyor bo‘lsa kutmasdan ko‘rsatiladi.
- Bir guruhdagi signallardan eng katta ball olinadi. 30 ball ustuvor tekshiruv uchun tanlangan ichki chegara. Ball firibgarlik ehtimolini o‘lchamaydi. Bir guruh xaridlar odatda oxirgi lot orqali ko‘rsatiladi. Bir signalga 12 tagacha dalil havolasi beriladi.
- Qo‘shimcha hisoblar UZS bo‘yicha eTender, UZEX do‘konlari, bir satrli auksionlar va holati aniqlangan Cooperation bitimlarini qamraydi. Takroriy xaridlarda portal vaqti ishlatiladi. Bekor qilish vaqti bitim vaqtidan farq qilishi mumkin.
- Narx uchun mahsulot, tavsif yoki kod va birlik, hudud hamda miqdor tekshiriladi. Yetishmaydigan belgilar ikkala tomonda ham bo‘sh bo‘lishi mumkin. Oldingi 90 kundagi boshqa xaridorlar medianasi qo‘llanadi. Shu sotuvchining oxirgi 30 kundagi bir xil miqdordagi savdolari ustuvor. Kamida uch xaridor kerak. XGBoost narx modeli uchun bir manba va usulda kamida 80 mos kuzatuv kerak. Oxirgi davr oldingi davrdan alohida baholanadi.
- Isolation Forest va LOF bir xaridorning bir kunlik xaridlarini manba va usul bo‘yicha avvalgi davrga taqqoslaydi. Ikkala model ham ajratgan guruhlar ko‘rsatiladi. Aloqalar grafigida STIR tugun, xarid esa yo‘nalgan bog‘lanish hisoblanadi.
- Admin xulosalari tarixga qo‘shiladi. Har bir lotning oxirgi bahosi hisobga olinadi. Shaxsiy ish jildi brauzerda saqlanadi. Modelga faqat hisoblash uchun belgilari saqlangan yakuniy xulosalar kiradi. Asosli xarid 0, chuqur tekshiruv va hujjat bilan tasdiqlangan qoidabuzarlik 1. Natija tekshiruvga yo‘naltirishga xizmat qiladi.
- Klassifikator uchun kamida 100 xulosa, har bir sinfda 30 ta yoki ko‘proq misol va oxirgi 20% baholarda ikkala sinf kerak. AP sinf ulushidan yuqori va Precision kamida 0,60 bo‘lsagina model ishlatiladi. Ikki model ham 0,75 dan yuqori yoki teng baholagan holatlar belgilanadi. SHAP faqat XGBoost modelining ichki balliga ta’sirni tushuntiradi. Baholashda tanlov og‘ishi qolishi mumkin. Nazorat namunasi bilan ham ishlang.

### Ixtiyoriy manbalar

`RISK_LIMITS_JSON` har bir elementida `source`, `from`, `until` (YYYY-MM-DD) va musbat `uzs` bo‘lgan JSON ro‘yxat. Faqat manba va davrga bir xil chegara tatbiq qilinishini tekshirgach kiriting.

`RISK_EVIDENCE_JSONL` mustaqil tasdiqlangan qo‘shimcha dalillar fayliga mahalliy yo‘l. Har satr `risk_evidence.Evidence` sxemasiga mos bitta JSON obyekt. Sxemani backend papkasida `python -c "from risk_evidence import Evidence; print(Evidence.model_json_schema())"` orqali ko‘rish mumkin. Asosiy maydonlar `record_id`, `source`, `buyer`, `supplier` va ochiq `reference` havolasi. Bozor narxida `matched_terms` faqat sifat, miqdor, birlik, sana, hudud, soliq va yetkazish tenglashtirilgach yoqiladi. To‘lov tahlilida `final_settlement` talab qilinadi. Ishtirokchilar uchun shaxsiy ma’lumotlar o‘rniga barqaror anonim identifikatorlardan foydalaning. Faylni repozitoriydan tashqarida saqlang. Avtomatik tashqi ma’lumot yig‘ilmaydi.

Testlar backend papkasida `python -m unittest discover -s tests -v` orqali ishlaydi.

## Vercel va lokal API

Vercel loyihasida **Next.js**, **Node.js 22.x** va GitHub orqali bog‘langanda ildiz papka sifatida `frontend`ni tanlang.

- Vercel’da `NEXT_PUBLIC_API_URL` qiymatini `/api/v1` qilib belgilang.
- `backend/.env` va Vercel’ning server sozlamalarida bir xil tasodifiy `XARIDSCAN_GATEWAY_KEY` qiymatini saqlang. Vercel’da uni maxfiy o‘zgaruvchi sifatida belgilang.
- Lokal API ishlayotganida `backend` ichidan `python -m uvicorn tunnel_gateway:app --host 127.0.0.1 --port 8010` buyrug‘i bilan shlyuzni yoqing.
- Cloudflare tunnelini `http://127.0.0.1:8010` manziliga yo‘naltiring. Tunnelning HTTPS manzilini Vercel’dagi server o‘zgaruvchisi `XARIDSCAN_GATEWAY_URL`ga kiriting.

Quick Tunnel qayta ishga tushganda manzili o‘zgaradi. Bunday paytda `XARIDSCAN_GATEWAY_URL`ni yangilang va Vercel’da qayta deploy qiling. Brauzer orqali kiriladigan Vercel manzili o‘zgarishsiz qoladi.
