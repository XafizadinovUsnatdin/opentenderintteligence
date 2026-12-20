# XaridScan

[Ochiq sayt](https://xaridscan.e-auksion.store/) · [Dashboardga kirish](https://dashboard.e-auksion.store/login) · [Telegram bot](https://t.me/opentenderintteligencebot)

**XaridScan** — yetkazib beruvchilar, davlat buyurtmachilari va auditorlar uchun xarid qidiruvi va tahlili. Mos tenderni toping, avvalgi birlik narxlarini solishtiring yoki rasmiy manbaga tayangan holda lotni tekshiring.

## XaridScan rasmlarda

### Xaridlar reyestri

![Xaridlar reyestri](docs/screenshots/dashboard-reyestr.png)

### Lot kartasi

![Lot kartasi](docs/screenshots/dashboard-lot.png)

### Tashkilotlar tahlili

![Tashkilotlar tahlili](docs/screenshots/dashboard-tashkilot.png)

### Narx tahlili

![Narx tahlili](docs/screenshots/dashboard-narx.png)

### Ochiq sayt

![Ochiq sayt](docs/screenshots/marketing.png)

### Ochiq xaridlar statistikasi

![Ochiq xaridlar statistikasi](docs/screenshots/marketing-statistika.png)

### Xavf tahlili

![Xavf tahlili](docs/screenshots/dashboard-xavf.png)

### AI yordamchi

<img width="1280" height="714" alt="image" src="https://github.com/user-attachments/assets/082a2535-3f6e-4b51-b50d-b170d8faf155" />

### Tashkilotlarni taqqoslash

![Tashkilotlarni taqqoslash](docs/screenshots/dashboard-taqqoslash.png)

## Ochiq sayt

| Bo‘lim | Imkoniyatlar |
|---|---|
| [Xarid natijalari](https://xaridscan.e-auksion.store/#lotlar) | Hisobsiz arxivdan mahsulot, tashkilot, STIR yoki lot raqami bo‘yicha qidirish. Sana va minimal–maksimal summa filtri, lotning boshlanish yoki yopilish vaqti va asl e’lon havolasi. |
| Yaqin muddatlar | Keyingi 48 soat ichida yopiladigan xaridlar sonini ko‘rish. |
| [Statistika](https://xaridscan.e-auksion.store/statistika) | Arxiv qamrovi, xaridlar hajmi, manbalar, yillar, toifalar va bitim holatlari grafiklari. Backend javob bermaganda oxirgi saqlangan qiymatlar ko‘rsatiladi. |
| [Tashkilotlar](https://xaridscan.e-auksion.store/tashkilotlar) | Tashkilotlarni qidirish, xaridlar soni va hajmini ko‘rish. |
| [Tekshiruv](https://xaridscan.e-auksion.store/tekshiruv) | Tekshiruvga ajratilgan lotlar jadvali, signal sababi va mavjud manba havolasi. Signal auditor uchun tekshiruvga asos beradi. |
| [Tariflar](https://xaridscan.e-auksion.store/#tariflar) | Bepul sinovni boshlash, tariflarni solishtirish va Telegram orqali ariza yuborish. Ochiq manbalar va ko‘p so‘raladigan savollar ham saytda berilgan. |

## Dashboard

| Bo‘lim | Imkoniyatlar |
|---|---|
| Reyestr va statistika | Lot yoki mahsulot bo‘yicha qidirish. Manba, xarid turi, yil, shartnoma sanasi, yopilish muddati, bitim holati, to‘lov holati va summa bo‘yicha filtrlar. Ustunlarni tanlash, Excel va CSV eksporti, umumiy hamda kunlik ko‘rsatkichlar. |
| Lot kartasi | Buyurtmachi va yetkazib beruvchi, mahsulot tavsifi, sanalar, narx va holat. Manbada berilgan ishtirokchilar va hujjatlar hamda rasmiy portal havolasi. |
| Tashkilotlar tahlili | Nom yoki STIR orqali buyurtmachi yoki yetkazib beruvchini topish. Tanlangan tashkilot xaridlarini filtrlash, to‘lov holatlari, yirik xaridlar va hamkorlarni ko‘rish. |
| Taqqoslash | 2–10 ta buyurtmachini bir davr va xarid usuli bo‘yicha solishtirish. Xarid hajmi, birlik narxi, bitta taklifli lotlar va eng yirik yetkazib beruvchi ulushi. |
| Narx tahlili | Katalogni nom, toifa, tavsif yoki kod bo‘yicha izlash. So‘nggi qayd etilgan birlik narxi, yetkazib beruvchilar kesimi va davr bo‘yicha grafiklar. |
| Xavf tahlili | Ustuvor tekshiruv va kuchsizroq belgilarni alohida ko‘rish. Signal sababi, lot dalillari, ish jildi, ekspert xulosasi va hisobot. |
| AI yordamchi | Xaridlar haqida savol berish, javobdan tegishli lotga va rasmiy manbaga o‘tish. |
| Xabarnomalar | Mahsulot yoki xizmat va summa shartlari bo‘yicha qidiruvga obuna bo‘lish. Mos yangi lot chiqqanda kabinetda va ulangan Telegram botda xabar olish. |
| Hisob va sozlamalar | Kirish, ro‘yxatdan o‘tish, til va mavzuni tanlash. Admin uchun foydalanuvchilar, faoliyat jurnali va yig‘uvchi holati. |

**Obuna:** 15 kun bepul, bir hisob uchun kuniga 100 ta reyestr yoki lot so‘rovi. Start — 59 000 so‘m/oy, Pro — 149 000 so‘m/oy, Jamoa — 299 000 so‘m/oy (3 ta Pro hisob). [Tarifga ariza](https://xaridscan.e-auksion.store/#tariflar) Telegram orqali qabul qilinadi. Onlayn to‘lov ishlab chiqilmoqda.

**Sozlangan Windows noutbukida:** loyiha ildizida PowerShell orqali `.\backend\desktop-control.ps1 -Action Start` yoki `.\backend\desktop-control.ps1 -Action Stop` buyrug‘ini bajaring. Backend va yig‘uvchi alohida boshqariladi.

**XaridScan** O‘zbekiston davlat xaridlari haqidagi ochiq ma’lumotlarni bir joyga yig‘adi. Unda tashkilotlarning xaridlarini ko‘rish, narxlarni solishtirish va qo‘shimcha tekshiruvga arziydigan lotlarni topish mumkin. Yig‘uvchi bitta tashkilot STIRiga bog‘lanmagan. Qamrov har bir portal ochiq bergan ma’lumotlar va yig‘ib ulgurilgan sahifalarga bog‘liq.

> **Risk signali tekshiruvni qayerdan boshlashni ko‘rsatadi.** Masalan, bir kunda bir xil narxda 12 ta shartnoma tuzilishi alohida ehtiyojlarni ham, xaridni bo‘lib tashlashni ham anglatishi mumkin. Xulosa chiqarish uchun lotlar, xarid rejasi va birlamchi hujjatlar tekshiriladi.

[Bo‘limlar](#sections) · [Arxitektura](#architecture) · [Yig‘ish jarayoni](#collection) · [Baza](#storage) · [Ishga tushirish](#setup) · [Xavf tahlili](#risk) · [51 ta signal](#signals) · [ML va ekspert baholari](#ml) · [API](#api) · [Tekshirish va nosozliklar](#operations)

<a id="sections"></a>
## 1. Dashboard bo‘limlari

| Bo‘lim | Nima qilish mumkin | Natijani qanday o‘qish kerak |
|---|---|---|
| [Dashboard](frontend/app/dashboard/page.tsx) | Reyestrni ko‘rish, qidirish, filtr qo‘yish, umumiy va kunlik ko‘rsatkichlarni o‘rganish | Mahsulot qatorlari soni va noyob lotlar soni turlicha bo‘lishi mumkin. |
| [Tashkilotlar tahlili](frontend/app/dashboard/organizations/page.tsx) | Nom yoki STIR bilan tashkilotni topish, xaridor yoki sotuvchi sifatidagi faoliyatini ko‘rish | Ikkala rol bo‘yicha filtr buyurtmachi va yetkazib beruvchi maydonlaridan qidiradi. Barcha yutqazgan ishtirokchilarni qamramaydi. |
| [Taqqoslash](frontend/app/dashboard/compare/page.tsx) | 2–10 ta buyurtmachining xarid hajmi, raqobati, sotuvchilari va mos lotlarini solishtirish | Narx guruhida kamida ikki xaridor, bir xil kod, birlik, valyuta, usul, hudud qiymati va oy talab qilinadi. Bo‘sh hududlar ham bir guruhga tushishi mumkin. |
| [Narx tahlili](frontend/app/dashboard/price-intelligence/page.tsx) | UZEX auksion lotlaridagi birlik narxi, tarixiy dinamika va noodatiy narxlarni ko‘rish | Tarixiy taqqoslash uchun boshqa buyurtmachilarning oldingi bitimlari ishlatiladi. |
| [Xavf tahlili](frontend/app/dashboard/risk-analysis/page.tsx) | Signallarni saralash, izoh va dalillarni ko‘rish, ekspert xulosasi va hisobot tayyorlash | Ustuvor tekshiruv uchun kamida 30 ball hamda bir nechta mustaqil belgi yoki bevosita tafovut dalili talab qilinadi. |
| [AI yordamchi](frontend/app/dashboard/ai-assistant/page.tsx) | Baza bo‘yicha savol berish | Gemini yoki OpenRouter yoqilgan bo‘lsa, savol va tanlangan ma’lumotlar tashqi modelga uzatilishi mumkin. Kalitsiz rejimda javob bazadagi mos yozuvlarga tayanadi. |
| [Sozlamalar](frontend/app/dashboard/settings/page.tsx) | Hisobni boshqarish, admin sifatida foydalanuvchilar, jurnal va yig‘uvchi holatini kuzatish | Sinxronlash vaqti portalning eng so‘nggi bitim sanasidan farq qiladi. |
| [Kirish va ro‘yxatdan o‘tish](frontend/app/login/page.tsx) | Hisob ochish yoki tizimga kirish | Ochiq ro‘yxatdan o‘tish `user` rolini beradi. Ekspert xulosasini serverga faqat admin yozadi. |

**Bir xaridni tekshirish tartibi**

1. `Xavf tahlili → Xavf monitoringi → Avval tekshiring` ro‘yxatini oching.
2. Lot, tashkilot nomi yoki STIR bo‘yicha qidiring. Masalan, `Bekordan keyin qimmatroq xarid` signalini tanlang.
3. Lot kartasida narx va sanalarni tekshiring. `Tomonlar va aloqalar` orqali xarid summasi qaysi hamkorda jamlanganini ko‘ring.
4. Eski va yangi lotni manbada oching. Mahsulot sifati, miqdori, yetkazish joyi va bekor qilishning haqiqiy sanasini solishtiring.
5. Kuzatuvni shaxsiy ish jildiga saqlang. Admin dalil asosida ekspert xulosasini kiritishi mumkin. Hisobotni yuklab oling.


1. SQL asosiy qoidalari (8 ta — risk_analysis.sql)
single_bid (35 ball) — Tenderda faqat 1 ta ishtirokchi qatnashib, raqobatsiz yutgan.
supplier_concentration (30 ball) — Buyurtmachi bir xil xarid usulidagi lotlarning katta qismini bitta sotuvchiga bergan.
similar_after_cancellation (30 ball) — Lot bekor qilingach, xuddi o‘sha mahsulotlar to‘plami qayta o‘tkazilgan.
purchase_cluster (25 ball) — Do‘kon/elektron xaridlarda bir buyurtmachi va bir sotuvchi o‘rtasida bir xil kodli mahsulot qayta-qayta olingan.
purchase_jump (15 ball) — Xuddi shu mahsulot bo‘yicha avvalgi xaridga nisbatan summa keskin sakragan.
near_start_price (10 ball) — Yakuniy shartnoma boshlang‘ich narxning 99–100% ida (deyarli tushmasdan) tuzilgan.
high_advance (15 ball) — 50% dan 100% gacha yuqori oldindan avans belgilangan.
same_tax_id (0 ball) — Buyurtmachi va sotuvchining STIRi bir xil chiqqan (ma’lumot sifati belgisi).
2. Lotni bo‘lish, muddat va bajarilish (12 ta — risk_features.py)
burst (35 ball) — 1 soat ichida (3+ alohida vaqtda) bir xil mahsulot, miqdor va narxda kamida 3 ta lot o‘tkazilgan.
split_day (20 ball) — Bir kun ichida bir xil mahsulot, miqdor va narxda kamida 3 ta lot o‘tkazilgan.
split_month (15 ball) — Bir oy ichida kamida 3 har xil kunda xuddi shu mahsulotdan 5+ marta bo‘lib olingan.
multi_vendor (10 ball) — Bir oy ichida xuddi shu mahsulot 3+ ta har xil sotuvchidan bo‘lib olingan.
cross_market (15 ball) — Bir oy ichida bir xil mahsulot ham oddiy do‘kondan (xarid.uzex.uz), ham milliy do‘kondan (/national) olingan.
near_limit (25 ball) — Qonuniy limitning 95%–100% oralig‘ida kamida 3 ta lot o‘tkazilgan (limitdan qochish).
year_end (10 ball) — Dekabr oyida kamida 5 ta lot bilan yillik xarid summasining 50%+ i sarflangan.
short_window (15 ball) — eTender arizalarini qabul qilish muddati 48 soatdan kam (juda qisqa) bo‘lgan.
many_no_cut (15 ball) — 5+ ta ishtirokchi kirgan, lekin narx boshlang‘ich narxdan deyarli tushmagan (99–100%).
advance_cancel (25 ball) — 50–100% avansli shartnoma keyinchalik bekor qilingan.
execution_gap (15 ball) — Shartnoma bekor qilinmagan, lekin 100% to‘liq bajarilmagan (0 < execution < 100%).
rotation (15 ball) — 2 ta sotuvchi 6 kun ketma-ket navbatma-navbat (A–B–A–B–A–B) yutib borgan.
3. Narx, bekor qilish va Machine Learning (13 ta — risk_features.py & risk_models.py)
reaward (30 ball) — Lot bekor qilinib, 30 kun ichida 25%+ qimmatroq narxda qayta berilgan.
price_gap (25 ball) — Birlik narx kamida 3 ta boshqa buyurtmachining oxirgi 90 kunlik median narxidan 1.5x+ qimmat.
price_spike (15 ball) — Shu buyurtmachi va sotuvchi 30 kun ichida xuddi shu mahsulotni oldingidan 1.5x+ qimmatga olgan.
artificial_discount (15 ball) — Narx bozordan 1.5x+ qimmat, lekin boshlang‘ich narx undan ham 15%+ baland qo‘yilib "chegirma" ko‘rsatilgan.
bulk (15 ball) — Miqdor boshqalardan katta (ulgurji), lekin narx arzonlashish o‘rniga bozordan 25%+ qimmat.
low_cancel (15 ball) — Bozor narxidan 35%+ arzon (<= 0.65x) bo‘lgan lot bekor qilingan.
new_winner (10 ball) — Bozor narxidan 30%+ arzon narxda mutlaqo yangi sotuvchi yutgan.
model_price (10 ball) — XGBoost bashorat qilgan narxdan ham, bozor medianasidan ham 1.5x+ qimmat.
ai_day (10 ball) — Isolation Forest + LOF buyurtmachining o‘sha kunini noodatiy (anomal) kun deb topgan.
expert_model (10 ball) — CatBoost + XGBoost ansambli auditorlar qarorlariga tayanib ≥ 75% xavf ehtimolini ko‘rsatgan.
buyer_cancel (10 ball) — Buyurtmachining kamida 10 ta lotidan 50%+ i bekor qilingan.
cancel_rate (15 ball) — Sotuvchining kamida 10 ta lotidan 50%+ i bekor qilingan.
pair_cancel (15 ball) — Shu buyurtmachi–sotuvchi juftligining kamida 10 ta lotidan 50%+ i bekor qilingan.
4. Bog‘liqlik va Graf tahlili (7 ta — risk_features.py)
value_share (20 ball) — Buyurtmachi (10+ lot) byudjetining 80%+ i bitta sotuvchiga ketgan.
dependent (10 ball) — Sotuvchi (10+ lot) tushumining 90%+ i bitta buyurtmachidan kelgan.
mutual (15 ball) — Yuqoridagi ikkalasi birdaniga: buyurtmachi ham, sotuvchi ham bir-biriga qattiq bog‘langan.
new_large (10 ball) — 180+ kundan keyin paydo bo‘lgan yangi sotuvchi birdaniga eng yirik 1% lik katta summani yutgan.
regional (10 ball) — Sotuvchi (10+ lot) bitimlarining 95%+ ini bitta hududdagi 5+ ta buyurtmachi bilan qilgan.
reciprocal (10 ball) — Grafda o‘zaro bitim: A tashkilot B dan, B esa A dan sotib olgan (A ↔ B).
cycle (15 ball) — Grafda 365 kun ichida yopiq uchburchak zanjir (A → B → C → A).
5. Tasdiqlangan dalillar va ishtirokchilar tahlili (11 ta — risk_evidence.py)
unreceived (35 ball) — Yakuniy hisob-kitobda pul to‘langan, lekin tovar umuman qabul qilinmagan (accepted = 0).
payment_gap (30 ball) — Qabul qilingan tovardan ko‘ra ko‘proq pul to‘langan.
related_party (30 ball) — Ishtirokchi bilan buyurtmachining egasi yoki benefitsiari bir xil (manfaatlar to‘qnashuvi).
related_bid (30 ball) — 2 ta ishtirokchining egasi, benefitsiari, direktori yoki kontakti bir xil (o‘zaro bog‘liq firmalar).
cover_bid (20 ball) — Bitta sotuvchi yutib, ikkinchi sotuvchi kamida 5 marta unga qarshi yutqazib "fon" bo‘lib kirgan.
market (20 ball) — Bir xil shartlardagi tasdiqlangan bozor narxidan 1.5x+ qimmat.
amended (20 ball) — Shartnoma summasi qo‘shimcha kelishuv bilan asl narxdan 25%+ oshirilgan.
close_bids (15 ball) — 2 ta ishtirokchi bergan narx deyarli bir xil (farq ≤ 0.1%).
young_supplier (15 ball) — Ro‘yxatdan o‘tganiga 90 kun bo‘lmagan yangi firma birdan 3 ta lot yutgan.
co_bid (10 ball) — 2 ta ishtirokchi bir buyurtmachida kamida 5 marta birga qatnashgan.
timing (10 ball) — 2 ta ishtirokchi narx taklifini 5 soniya ichida ketma-ket topshirgan.




<a id="architecture"></a>
## 2. Arxitektura va kod xaritasi

```mermaid
flowchart TD
    P["Ochiq xarid portallari"] --> C["Python yig‘uvchi · HTTPX va Playwright"]
    C --> E["Evidence · yagona yozuv formati"]
    E --> R["PostgresTenderArchiveRepository"]
    R --> DB[("PostgreSQL 16 · xaridlar va yig‘ish holati")]
    DB --> Q["SQL · reyestr, statistika, narx va taqqoslash"]
    DB --> M["Risk qoidalari, graf va ML"]
    D["Ixtiyoriy tekshirilgan dalillar"] --> M
    Q --> A["FastAPI · lokal 8000"]
    M --> A
    A --> U[("PostgreSQL · foydalanuvchilar va ekspert xulosalari")]
    U --> M
    A --> F["Next.js · lokal 3000"]
    A --> G["Lokal shlyuz · 8010"]
    G --> T["Cloudflare Tunnel"]
    T --> V["Vercel · Next.js API proksi"]
    V --> B["Brauzer"]
```

Diagrammadagi ikki baza belgisi bitta PostgreSQL bazasidagi turli jadvallarni ko‘rsatadi. Yig‘uvchi va API mustaqil jarayonlar. Yig‘uvchi to‘xtatilsa, PostgreSQL va API ishlayotgan paytda saqlangan arxivni ko‘rish mumkin. Dashboardni ochish yangi yig‘ish siklini boshlamaydi.

| Fayl yoki papka | Vazifasi |
|---|---|
| [backend/collector/app/collector.py](backend/collector/app/collector.py) | `TenderArchiveCollector` ishlarni rejalaydi, sahifalarni o‘qiydi, natijalarni saqlaydi va keyingi siklga o‘tadi. |
| [connectors/](backend/collector/app/connectors) va [schemas.py](backend/collector/app/schemas.py) | Har bir portalning so‘rovi, javob shakli va umumiy `Evidence` modeli. |
| [tender_archive_repository_factory.py](backend/collector/app/services/tender_archive_repository_factory.py) | Ulanish manziliga qarab PostgreSQL yoki SQLite omborini tanlaydi. |
| [postgres_tender_archive_repository.py](backend/collector/app/services/postgres_tender_archive_repository.py) | Arxiv sxemasi, indekslar, lotlarni yozish, mahsulot kodi va sinxronlash holati. |
| [backend/main.py](backend/main.py) | API marshrutlari, ilova ishga tushishi, kirish, admin, chat va analitik so‘rovlar. |
| [database.py](backend/database.py), [models/](backend/models), [schemas.py](backend/schemas.py), [auth.py](backend/auth.py) | SQLAlchemy asinxron sessiyalari, jadvallar, Pydantic tekshiruvlari, bcrypt va JWT. |
| [crud.py](backend/crud.py), [buyer_statistics.sql](backend/buyer_statistics.sql) | Filtrlar, lotlar ro‘yxati, umumiy statistika va buyurtmachi ko‘rsatkichlari. |
| [organization_comparison.py](backend/organization_comparison.py), [organization_comparison.sql](backend/organization_comparison.sql) | Tashkilotlar uchun umumiy mezon bo‘yicha lotlarni tanlash va KPI hisoblash. |
| [price_intelligence.sql](backend/price_intelligence.sql) | Auksion mahsulotlarini oldingi xaridlar bilan solishtirish. |
| [risk_analysis.sql](backend/risk_analysis.sql), [risk_analysis.py](backend/risk_analysis.py) | Asosiy qoidalar, ball, kesh, filtrlash va sahifalash. |
| [risk_pipeline.py](backend/risk_pipeline.py), [risk_features.py](backend/risk_features.py) | Qo‘shimcha ma’lumotlarni birlashtirish, lotlarni tekshirish, xatti-harakat va aloqalar tahlili. |
| [risk_models.py](backend/risk_models.py), [risk_evidence.py](backend/risk_evidence.py) | Narx modeli, anomaliya, klassifikator, SHAP va tashqi dalillarga bog‘liq qoidalar. |
| [frontend/app/](frontend/app), [components/](frontend/components), [lib/](frontend/lib) | Next.js App Router sahifalari, React komponentlari, TypeScript API so‘rovlari, til va formatlash. |
| [Insights.tsx](frontend/app/dashboard/risk-analysis/Insights.tsx), [risk-guide.ts](frontend/lib/risk-guide.ts), [risk-impact.ts](frontend/lib/risk-impact.ts) | Lotdagi faktlar, sabab, ehtimoliy oqibat va auditor tekshiradigan qadamlar. |
| [route.ts](frontend/app/api/%5B...path%5D/route.ts), [tunnel_gateway.py](backend/tunnel_gateway.py) | Vercel orqali lokal APIga yo‘naltirish va serverlararo kalitni tekshirish. |

<a id="collection"></a>
## 3. Ma’lumot qanday yig‘iladi?

### 3.1. Manbalar

| Portal | Kod | Olinadigan ma’lumotlar |
|---|---|---|
| `xarid.uzex.uz` | [xarid_uzex_connector.py](backend/collector/app/connectors/xarid_uzex_connector.py) | Elektron do‘kon, milliy do‘kon, auksion, tugallangan bitimlar, kategoriyalar va mahsulotlar. |
| `etender.uzex.uz` | [etender_uzex_connector.py](backend/collector/app/connectors/etender_uzex_connector.py) | Tender va eng yaxshi taklifni tanlash natijalari, tomonlar, boshlang‘ich summa, g‘olib, mahsulot va mavjud hujjat havolalari. |
| `stat-new.cooperation.uz` | [stat_new_cooperation_connector.py](backend/collector/app/connectors/stat_new_cooperation_connector.py) | Umumiy shartnomalar, auksion va elektron do‘kon shartnomalari. |
| `new.cooperation.uz` | [new_cooperation_connector.py](backend/collector/app/connectors/new_cooperation_connector.py) | Katalog, elektron va mahalliy do‘kon, auksion takliflari. |
| `new-xarid.uzex.uz` | [new_xarid_public_connector.py](backend/collector/app/connectors/new_xarid_public_connector.py) | Ochiq tugallangan bitimlar. |
| `xarid.ebirja.uz` | [ebirja_public_connector.py](backend/collector/app/connectors/ebirja_public_connector.py) | Auksionlar, do‘konlar, taklif so‘rovlari va mavjud shartnomalar. |
| `xt-xarid.uz` | [xt_xarid_public_connector.py](backend/collector/app/connectors/xt_xarid_public_connector.py) | Ochiq tender, tanlash va narxni pasaytirish savdolari. |

`source_name` ichida portal bilan birga bo‘lim ham yozilishi mumkin. Masalan, `xarid.uzex.uz/auction` va `xarid.uzex.uz/national` bitta portalga tegishli ikki manba. Katalogdagi taklif narxi, e’lonning boshlang‘ich summasi va imzolangan bitim summasini alohida tahlil qiling.

### 3.2. Bitta siklning ketma-ketligi

1. `main()` buyruq parametrlarini o‘qiydi. PostgreSQL URL berilgan bo‘lsa, `PostgresTenderArchiveRepository` ishga tushib, yetishmagan arxiv jadvallari va indekslarini tayyorlaydi.
2. `run_cycle()` UZEX kategoriyalarini oladi. eTender va qolgan ochiq manbalarni fonda boshlaydi. UZEX do‘kon, milliy do‘kon va auksionini parallel o‘qiydi.
3. UZEX bitimlari `GetCompletedDeals` orqali sahifalanadi. Auksiondagi mahsulotlar uchun qo‘shimcha so‘rov yuboriladi. eTender’da `DealsList` orqali bitimlar olinadi. Bitimning batafsil ma’lumotlari mavjud bo‘lsa, `GetTrade` orqali mahsulot satrlari olinadi.
4. Har bir konnektor natijani `Evidence` shakliga keltiradi. Bir lotda bir nechta mahsulot bo‘lsa, bir necha qator hosil bo‘lishi mumkin. `_evidence_to_record()` asl javob, matn va kalitni tayyorlaydi.
5. `_store_evidences()` yozuvlarni to‘plam bilan omborga beradi. Bitta yig‘uvchi ichidagi yozishlar `asyncio.Lock` orqali navbatlanadi. Bu boshqa konteynerdagi ikkinchi yig‘uvchini bloklamaydi.
6. `collect_xarid_products()` mahsulot katalogini to‘ldiradi. `backfill_evidence_product_codes()` yetishmagan kodni kategoriya va kichik harfga o‘tkazilgan mahsulot nomi orqali qidiradi. Bir xil nom turli modelga tegishli bo‘lishi mumkin.
7. Oddiy siklda [Playwright yordamchisi](backend/collector/app/connectors/scrapper/xarid_completed_deals_auction_scraper.py) auksion sahifasidagi ko‘rinadigan lotlarni ochib, JSON javobida yetishmagan tavsif, miqdor va birlikni to‘ldirishga urinadi.
8. `run_forever()` natijani `collector:cycle:last_status` kalitiga yozadi va keyingi siklgacha kutadi. Ayrim manbalarning xatosi alohida ushlanadi. Umumiy sikl tugagan bo‘lsa ham har bir manbaning `error` maydonini tekshirish kerak.

### 3.3. Joriy yangilash va tarixiy yig‘ish

| Rejim | Qanday ishlaydi |
|---|---|
| Oddiy UZEX | `work_index` kategoriya va yilni, `page_index` sahifani bildiradi. Joriy yil o‘qiladi. Yanvarda oldingi yil ham qo‘shiladi. |
| Oddiy eTender | `collector:etender:deals` dagi sahifadan davom etadi. Bo‘sh sahifa kelsa boshiga qaytadi. Eski sana chegarasidan o‘tsa joriy sikl to‘xtab, navbatdagi sahifa saqlanadi. |
| Boshqa ochiq manbalar | Oddiy sikl har bir to‘plamning boshidan belgilangan miqdordagi sahifani yangilaydi. `collector:public:<source_name>` oxirgi natijani ko‘rsatadi. |
| `--once` | Bitta oddiy sikldan keyin jarayon tugaydi. Bu rejimda umumiy `last_status` yangilanmasligi mumkin. |
| `--full-backfill` | Tanlangan davr bo‘yicha tarixiy sahifalarni o‘qiydi va tugaydi. UZEX va eTender uchun alohida `collector:full:...` holatlari mavjud. Ochiq manbalar boshidan boshlab sahifa tugaguncha yoki vaqt chegarasigacha yuriladi. |

Standart `--years-back 5` chegarasi 365 × 5 kun orqali hisoblanadi. Hamma manbada besh yillik to‘liq tarix bor deb bo‘lmaydi. Ochiq manbalarda sana tanlashda avval `deal_date`, so‘ng `begin_date` va `end_date` tekshiriladi. Sana o‘qilmasa yozuv vaqt filtridan o‘tishi mumkin.

[Compose konfiguratsiyasi](backend/collector/compose.yaml) oddiy sikl uchun har bir UZEX ko‘rinishiga 10, eTender uchun 8, boshqa ochiq to‘plamlarga 4 sahifa belgilaydi. Sikl tugagach 30 soniya kutiladi. Sahifa hajmlari mos ravishda 200, 500, 20, XT uchun 5. Portal kamroq yozuv qaytarishi mumkin. CLI orqali bevosita ishga tushirilganda sahifa sonining standartlari 3, 3 va 1.

<a id="storage"></a>
## 4. Ma’lumotlar bazasi

| Jadval yoki view | Mazmuni |
|---|---|
| `tender_evidences` | Lot va mahsulot satrlari, taraflar, narx, sanalar, manba, hujjatlar va asl JSON. |
| `tender_categories`, `tender_products` | Kategoriya va mahsulot ma’lumotnomalari. |
| `tender_sync_state` | Yig‘ish holati, keyingi sahifa, ishlangan yozuvlar, vaqt va manba xatolari. |
| `tender_statuses` | Manba bo‘yicha bitim, to‘lov va holat kodlarini jamlaydigan view. |
| `users`, `user_activity_logs` | Foydalanuvchi, rol, parol xeshi va tizimdagi qayd etiladigan harakatlar. |
| `risk_decisions` | Admin xulosalari tarixi, izoh, ko‘rib chiqilgan yozuv IDsi va model uchun o‘sha paytdagi belgilar. |
| `audit_capture_catalog`, `audit_capture_endpoints` | Portal sahifalari va so‘rovlarini o‘rganishga oid yordamchi metama’lumotlar. |

### Qator, lot va shartnoma farqi

Masalan, bitta tenderda 20 ta stul va 5 ta stol sotib olingan. Bazada ikki mahsulot qatori, bitta lot va bitta shartnoma bo‘lishi mumkin. Ikki qatorda ham lotning 15 mln so‘mlik umumiy narxi tursa, `SUM(deal_cost)` natijasi 30 mln bo‘lib ketadi. Lot summasini manba qoidasi bo‘yicha bir marta oling. eTender risk hisobida umumiy summa asl JSON ichidagi `deal_cost` dan olinadi.

| Maydonlar | Ishlatilishi |
|---|---|
| `id`, `record_key`, `source_name`, `lot_id`, `lot_display_no` | Ichki yozuv IDsi, texnik kalit, manba va portaldagi lot raqami. |
| `customer_inn`, `provider_inn` | Xaridor va sotuvchi STIRi. STIRni matn sifatida saqlang. |
| `product_name`, `product_code`, `condition`, `measure`, `amount` | Mahsulot, kod, xususiyatlar, o‘lchov birligi va **miqdor**. |
| `unit_price`, `start_cost`, `deal_cost`, `currency` | Birlik narxi, boshlang‘ich summa, bitim yoki mahsulot summasi va valyuta. |
| `participants_count`, `begin_date`, `end_date`, `deal_date` | Ishtirokchilar soni va sanalar. Ayrim konnektorlarda takliflar soni yoki tugash sanasi zaxira qiymat bo‘lishi mumkin. |
| `deal_status_name`, `payment_status`, `status_code` | Manbaga xos holatlar. Masalan, Cooperation statistikasi konnektorida bekor qilish sababi `deal_status_name` ga, holat nomi `payment_status` ga tushadi. |
| `source_url`, `contract_file_path`, `additional_protocol_file_path` | Portal, shartnoma va bayonnoma manzillari. Ayrim manbalar faqat ro‘yxat sahifasiga olib boradi. |
| `raw_payload_json`, `raw_text`, `search_text` | Asl javob, yig‘ilgan matn va qidiruv uchun matn. |
| `ingested_at`, `updated_at` | Arxivga yozish va yangilash vaqti. Xarid vaqti uchun portal sanasini tekshiring. |

### Takroriy yozuvlar qanday boshqariladi?

`_build_record_key()` manba, lot IDsi, ko‘rinadigan raqam, mahsulot yoki kategoriya nomi, mahsulot kodi va miqdorni birlashtirib SHA-1 texnik kalitini hisoblaydi. PostgreSQL yozuvchisi kelgan `(source_name, lot_id)` juftliklarining eski satrlarini tranzaksiya ichida olib tashlab, yangi to‘plamni yozadi. `record_key` takrorlansa `ON CONFLICT DO UPDATE` ishlaydi.

Buning uchta amaliy oqibati bor.

- `records_written` qayta ishlangan qatorlarni bildiradi. Baza aynan shuncha yangi lotga ko‘paygan bo‘lishi shart emas.
- Bir lotning barcha mahsulotlari birga yozilishi muhim. Keyingi to‘plam shu lotni qisman qayta bersa, oldingi satrlar almashishi mumkin.
- Ichki `id` qayta yuklashda o‘zgarishi mumkin. Shaxsiy jildlar va `risk_decisions.record_id` eski yozuvga bog‘langanicha qolishi ehtimoli bor. Tekshiruv hisobotiga manba, lot raqami, sana, STIR va asl havolani ham saqlang. Arxiv to‘liq versiyalar tarixini saqlamaydi.

<a id="setup"></a>
## 5. Lokal ishga tushirish

Quyidagi buyruqlar PowerShell uchun. Har bir yangi terminalni loyiha ildizida oching. PostgreSQL uchun Docker Compose, API uchun Python 3.11 va frontend uchun Node.js 22 hamda npm ishlatish mumkin. Yig‘uvchi Docker tasvirida Python 3.12 va Playwright Chromium bor.

> **Mavjud bazani asrang.** Avval `docker ps -a`, `docker volume ls` va `Get-PSDrive -PSProvider FileSystem` bilan konteyner, volume va diskni tekshiring. Docker ma’lumot saqlaydigan disk to‘lgan bo‘lsa, avval joy bo‘shating. Mavjud arxivda `--reset-archive` yoki `docker compose down -v` ishlatmang. Birinchisi arxivni tozalaydi, ikkinchisi Compose volume’larini ham olib tashlashi mumkin.

### 5.1. Sozlamalar

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path backend/collector/.env)) { Copy-Item backend/collector/.env.example backend/collector/.env }
```

| Fayl | Sozlash |
|---|---|
| `backend/collector/.env` | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` va `POSTGRES_PORT`. Mahalliy standart port `55432`. Compose kollektor uchun konteyner ichidagi `postgres:5432` manzilini o‘zi beradi. |
| `backend/.env` | `TENDER_ARCHIVE_DATABASE_URL`, `JWT_SECRET_KEY`, `DASHBOARD_ADMIN_PASSWORD`. Lokal URL namunasi quyida. Kalitlarni namuna faylida topmasangiz qo‘shing. |
| `frontend/.env.local` | Lokal API uchun ixtiyoriy `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1`. Sozlanmasa `http://localhost:8000/api/v1` ishlatiladi. |
| `backend/.env` qo‘shimcha sozlamalari | `DASHBOARD_ALLOWED_ORIGINS` vergul bilan ajratilgan frontend manzillari. `OPENROUTER_API_KEY` va `OPENROUTER_MODEL` chat uchun. `RISK_LIMITS_JSON` va `RISK_EVIDENCE_JSONL` ixtiyoriy tekshiruvlar uchun. |

```dotenv
TENDER_ARCHIVE_DATABASE_URL=postgresql://DB_USER:DB_PASSWORD@127.0.0.1:55432/DB_NAME
```

`DB_USER`, `DB_PASSWORD` va `DB_NAME` o‘rniga o‘zingizning PostgreSQL qiymatlaringizni yozing. Ulanish URLida maxsus belgilar to‘g‘ri kodlangan bo‘lishi kerak. Yangi bazada standart parollarni almashtiring. Tayyor volume uchun `.env` ni o‘zgartirish PostgreSQL ichidagi parolni avtomatik almashtirmaydi.

`JWT_SECRET_KEY` uchun tasodifiy alohida qiymat ishlating. `DASHBOARD_ADMIN_PASSWORD` ni API birinchi marta ishga tushishidan **oldin** belgilang. `users` jadvali bo‘sh bo‘lgandagina `admin` yaratiladi. Keyinchalik `.env` dagi parolni o‘zgartirish mavjud hisobni yangilamaydi. Haqiqiy `.env` fayllarini, bazani, dalil fayllarini, token va parollarni Git’ga qo‘shmang.

### 5.2. PostgreSQL va arxiv sxemasi

**Mavjud arxiv bo‘lsa**, aynan o‘sha PostgreSQL va volume ishlayotganini tekshiring. Ushbu loyiha Compose nomi `davlatxaridlari`, odatiy volume `davlatxaridlari_postgres_data`. Boshqa nom bilan yangi volume yaratilsa, tizim bo‘sh baza ko‘rsatishi mumkin. Tayyor arxiv uchun qayta tiklash yoki tarixiy yig‘ish majburiy emas.

**Yangi o‘rnatishda** avval PostgreSQL va yig‘uvchi sxemasini tayyorlang. Bu buyruqlar portalga xarid so‘rovi yubormaydi.

```powershell
Set-Location backend/collector
docker compose up -d --wait postgres
docker compose build collector
docker compose run --rm --no-deps collector python -c "from app.services.tender_archive_repository_factory import create_tender_archive_repository; print(type(create_tender_archive_repository()).__name__)"
docker compose ps
Set-Location ../..
```

Natijada `PostgresTenderArchiveRepository` chiqishi kerak. `TenderArchiveRepository` chiqsa, SQLite tanlangan bo‘lishi mumkin. Yig‘uvchi uchun `postgresql://` yoki `postgres://` manzilini tekshiring. SQLite fayli lokal PostgreSQL dashboardiga avtomatik ulanmaydi.

**Sxema mosligi.** Yig‘uvchi sana va asl JSONni matn shaklida saqlaydi. API modeli qo‘shimcha ustunlar ham kutadi. Avval qaysi jadval yoki view ishlatilayotganini tekshiring. Mavjud moslashtirilgan view ishlasa, uni almashtirmang.

```sql
SHOW search_path;
SELECT table_schema, table_name, table_type
FROM information_schema.tables WHERE table_name = 'tender_evidences';

SELECT table_schema, column_name, data_type
FROM information_schema.columns
WHERE table_name = 'tender_evidences'
  AND column_name IN ('deal_date', 'raw_payload_json', 'product_type_name', 'delivery_address');
```

Yangi, faqat yig‘uvchi yaratgan `public.tender_evidences` jadvalida `product_type_name` va `delivery_address` bo‘lmasligi mumkin. API aynan shu jadvalni o‘qisa va ustunlar yetishmasa, quyidagi SQL ularni bo‘sh qiymat bilan qo‘shadi. Bu buyruq eski satrlarga manbada yo‘q ma’lumotni kiritmaydi.

```sql
ALTER TABLE public.tender_evidences ADD COLUMN IF NOT EXISTS product_type_name text;
ALTER TABLE public.tender_evidences ADD COLUMN IF NOT EXISTS delivery_address text;
```

Reyestr tezligi uchun [001_tender_registry_sort.sql](backend/migrations/001_tender_registry_sort.sql) faylini jadval egasi nomidan alohida bajaring. `CREATE INDEX CONCURRENTLY` tranzaksiya blokidan tashqarida ishlatiladi. Quyidagi buyruq `POSTGRES_USER=tenderai` va `POSTGRES_DB=tenderai` bo‘lgan konfiguratsiya uchun.

```powershell
Get-Content -Raw backend/migrations/001_tender_registry_sort.sql | docker compose -f backend/collector/compose.yaml exec -T postgres psql -X -v ON_ERROR_STOP=1 -U tenderai -d tenderai
```

### 5.3. API va frontend

**1-terminal** — backend. `run-local.py` ish katalogini `backend` ga almashtiradi va `.env` ni yuklaydi. API foydalanuvchilar va ekspert xulosalari uchun jadvallarni yaratish huquqiga ega bo‘lishi kerak.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt python-dotenv
.\.venv\Scripts\python.exe backend/run-local.py
```

**2-terminal** — frontend.

```powershell
Set-Location frontend
npm ci
npm run dev -- --webpack
```

Brauzerda [kirish sahifasi](http://localhost:3000/login), [Dashboard](http://localhost:3000/dashboard), [Xavf tahlili](http://localhost:3000/dashboard/risk-analysis) va [FastAPI hujjatlari](http://127.0.0.1:8000/docs) ochiladi. Ro‘yxatdan o‘tishda login 3–32 belgidan iborat bo‘ladi. Lotin harflari, raqam, nuqta, pastki chiziq va tire qabul qilinadi. Parol kamida 8 belgi va UTF-8 da ko‘pi bilan 72 bayt bo‘lishi kerak.

### 5.4. Yig‘uvchini alohida boshqarish

Windows’dagi **XaridScan Collector Start - 2026 Noyabr** tugmasi 2026-yil 1-noyabrdan boshlab sanalangan lotlarni yig‘adi. **XaridScan Collector Stop** ushbu loyihaning collector konteynerlarini to‘xtatadi. Bu sana chegarasi yangi yig‘imga qo‘llanadi. Boshqaruv skripti `backend/collector-control.ps1` faylida. Collector kodi alohida [tenderai_collector reposida](https://github.com/XafizadinovUsnatdin/tenderai_collector) joylashgan va lokalda `backend/collector` papkasiga olinadi.

Quyidagi usullardan keraklisini tanlang. Buyruqlar `backend/collector` ichida bajariladi. Mavjud yig‘uvchi ishlab turganda ikkinchi nusxani yoqmang. Avval `docker ps -a` orqali alohida yaratilgan konteynerni ham tekshiring.

| Maqsad | Buyruq |
|---|---|
| Bitta sikl | `docker compose run --rm collector python -m app.collector --once` |
| Doimiy yig‘ish | `docker compose up -d --build collector` |
| Compose yig‘uvchisini to‘xtatish | `docker compose stop collector` |
| Oxirgi jurnal | `docker compose logs --tail 100 collector` |
| Alohida konteynerni to‘xtatish | `docker stop davlatxaridlari-collector` |
| 2026-yil noyabrdan tarixiy sahifalarni bir marta yig‘ish | `docker compose run --rm collector python -m app.collector --full-backfill --from-date 2026-11-01` |

Tarixiy rejim ko‘p vaqt, disk va portal so‘rovlarini talab qiladi. Avval bitta siklni tekshirib, disk sarfini kuzating. Portal so‘rovlarni cheklasa, parallelizmni va sahifalar sonini kamaytiring. Oddiy rejimda `--sleep-seconds` ishlar tugagandan keyingi tanaffusni belgilaydi.

### 5.5. Zaxira nusxani tiklash

`tenderai.dump` alohida saqlanadi va GitHub’dan kod bilan birga kelmaydi. Arxivni tekshirish uchun mavjud `tenderai` ustiga yozmasdan, alohida bo‘sh bazaga tiklash qulay. Namuna lokal PostgreSQL vositalari, `55432` port va yangi baza yaratish huquqini nazarda tutadi.

```powershell
pg_restore --list backend/database-backup/tenderai.dump
createdb -h 127.0.0.1 -p 55432 -U tenderai tenderai_restore
pg_restore -h 127.0.0.1 -p 55432 -U tenderai -d tenderai_restore --no-owner --no-privileges --exit-on-error backend/database-backup/tenderai.dump
```

Tiklangan nusxada jadval va ustunlarni tekshiring. Eski nusxa uchun yig‘uvchining sxema yangilashini aynan tiklangan bazaga yo‘naltiring. API va yig‘uvchi turli bazalarga qarasa, yangi ma’lumot dashboardda ko‘rinmaydi.

### Telegram orqali bugungi xavfli lotlar

[Backend sozlamalari](backend/README.md#telegram) orqali shaxsiy chatni ulang. Lokal API bugungi bitimlar o‘zgarishini kuzatadi va xavf hisobi tugashi bilan 30 yoki undan yuqori ball to‘plagan lotlarni yuborish navbatiga qo‘yadi. Dashboard ochiq turishi shart emas. Telegram bot tokeni faqat `backend/.env` ichida saqlanadi.

<a id="risk"></a>
## 6. Xavf tahlilining barcha bo‘limlari

### 6.1. Yuqoridagi ko‘rsatkichlar

| Kartochka | Nimani sanaydi |
|---|---|
| Kengaytirilgan tahlilda | Qo‘shimcha tahlilga qabul qilingan bitimlar. Kengaytma ishlamasa, interfeys eTender bo‘yicha baholangan sonni zaxira qiymat sifatida ko‘rsatadi. |
| Ustuvor lotlar | Jami balli kamida 30 bo‘lgan lotlar. |
| Signal chiqqan lotlar | Kamida bitta signal olgan yozuvlar. Bir lotga bir nechta sabab biriktirilishi mumkin. |
| Saqlangan tekshiruvlar | Shu brauzerning shaxsiy jildidagi yozuvlar. Serverdagi ekspert xulosalari alohida yuritiladi. |

### 6.2. Tender tahlili

- **Tahlil qamrovi** hisoblangan vaqtni, qo‘shimcha baholangan bitimlar sonini, anomaliya modeli tekshirgan xaridor-kunlarni, taqqoslangan narxlar va model taxminlari sonini ko‘rsatadi. Bitta xaridorning bir kundagi bir nechta loti bitta kuzatuvga birlashishi mumkin.
- **Tashkilotlar tarmog‘i** STIRlar soni, xaridor → sotuvchi aloqalari, ikki tomonlama juftliklar, uch tomonlama zanjirlar va guruhlar sonini ko‘rsatadi. Bir yo‘nalishda o‘nta xarid bo‘lsa ham grafda bitta aloqa hisoblanadi.
- **Ekspert baholari** o‘qitishga yaroqli qarorlarni, klassifikator holatini va yetarli ma’lumot bo‘lganda tekshiruv metrikalarini ko‘rsatadi.
- **eTender bo‘yicha raqobat** tender va eng yaxshi takliflarni tanlashni alohida ko‘rsatadi. Yakunlangan lotlar orasida bitta ishtirokchi va 48 soatgacha bo‘lgan muddatlar sanaladi.
- **Signal qoidalari** joriy natijada uchragan signal turi, lotlar soni va qoida ballini ko‘rsatadi. Qoidani bossangiz, monitoring aynan shu signal bilan filtrlanadi. Qoidalar sonini qo‘shib noyob lotlar sonini olish mumkin emas.

### 6.3. Xavf monitoringi

| Filtr | Qanday holatlarni chiqaradi |
|---|---|
| Barcha signallar | Ball, sana va ichki ID bo‘yicha kamayish tartibida. Qidiruv lot, mahsulot, tashkilot, manba va STIR maydonlariga qaraydi. |
| Avval tekshiring | 30 va undan ko‘p ball olgan lotlar. Bu chegara qonuniy limit emas. |
| AI ajratgan | `ai_day`, `model_price` yoki `expert_model` signali mavjud lotlar. Oddiy statistik qoidalar alohida ishlaydi. |
| Nazorat namunasi | Signali yo‘q va ekspert hali ko‘rmagan yozuvlardan kunlik tasodifiy 50 tagacha namuna. Maqsad model o‘tkazib yuborgan holatlarni topish. |
| Model ikkilanmoqda | Klassifikator faol bo‘lsa, ikkala modelning o‘rtacha bahosi 0,5 ga eng yaqin 50 tagacha yozuv. Ularni ekspert ko‘rishi foydali. |

**Lot tafsilotlari** tanlangan lotning mahsuloti, tomonlari, sanasi, bitim summasi va har bir sababni ko‘rsatadi.

1. **Nima kuzatildi?** Miqdor, narx, muddat, foiz yoki takrorlanish soni kabi faktlar.
2. **Nega shubhali?** Bu holat qaysi xarid muammosiga mos kelishi mumkinligi.
3. **Ehtimoliy oqibat** ortiqcha to‘lov, ta’minot uzilishi, raqobatning pasayishi yoki ma’lumot xatosi.
4. **Nimani tekshirish kerak?** Asl lot, tegishli lotlar, shartnoma, bayonnoma, qabul dalolatnomasi yoki narx asoslari.
5. **Tomonlar va aloqalar** o‘zaro bitimlar soni, jami summa, xaridor xarajatidagi ulush, sotuvchi tushumidagi ulush, hamkorlar soni, bekor qilishlar, HHI va grafdagi o‘rin.

**HHI qanday o‘qiladi?** Har bir hamkorning puldagi ulushi kvadratga oshiriladi, yig‘iladi va 10 000 ga ko‘paytiriladi. Ikki sotuvchi teng ulush olsa, HHI 5 000. Hammasi bitta sotuvchiga ketsa, HHI 10 000. Xaridor uchun sotuvchilar, sotuvchi uchun mijozlar hisoblanadi. Yetishmayotgan tarix yoki tor ixtisoslashuv konsentratsiyani oshirishi mumkin.

### 6.4. Tekshiruv markazi

**Shu brauzerda** shaxsiy izoh va `Tekshiruvda` yoki `Ko‘rib chiqilgan` holati `localStorage` ichidagi `xaridscan.reviews.v1` kalitiga yoziladi. Brauzer ma’lumotlari o‘chirilsa jild yo‘qoladi. Bir brauzer profilidan bir necha hisob foydalansa, bu kalit umumiy. Shaxsiy yoki maxfiy ma’lumotni bu yerda saqlamang.

**Ekspert xulosalari** adminning serverda saqlangan qarorlarini ko‘rsatadi. Har saqlash alohida tarix yozuvini yaratadi. Keyingi hisoblashda bir yozuvning eng oxirgi xulosasi ishlatiladi. `open` dan boshqa qarorlarda kamida 10 belgilik asos kerak.

| Qaror | Kod | Modelga ta’siri |
|---|---|---|
| Tekshiruvda | `open` | Hali baholanmaydi. |
| Xarid asosli | `clear` | 0-sinf. |
| Ma’lumot yetarli emas | `insufficient` | O‘qitishdan chiqariladi. |
| Chuqur tekshiruv zarur | `suspicious` | 1-sinf. Shubha qolgan, yakuniy huquqiy xulosa yo‘q. |
| Qoidabuzarlik hujjat bilan tasdiqlangan | `confirmed` | 1-sinf. Izohda hujjat manbasini qayd eting. |

`Hisobotni yuklash` lot, tomonlar, ball, sabablar, ehtimoliy oqibat, tekshiruv yo‘li, mavjud havolalar va izohlarni matn fayliga chiqaradi. Hisobotdagi shartli narx farqini tasdiqlangan zarar sifatida talqin qilmang.

### 6.5. Ball qanday hisoblanadi?

Har bir signalning boshlang‘ich vazni bor. Quyidagi guruhlarning har birida eng katta vazn olinadi. Boshqa mos sabablar ko‘rinadi, ammo shu guruh ichida yana ball qo‘shmaydi.

- `near_start_price` va `many_no_cut`
- `purchase_cluster`, `split_month`, `split_day` va `burst`
- `price_gap`, `model_price`, `artificial_discount`, `bulk`, `price_spike` va `market`
- `co_bid`, `cover_bid`, `timing` va `close_bids`
- `related_bid` va `related_party`
- `supplier_concentration`, `value_share`, `mutual` va `dependent`
- `cancel_rate`, `buyer_cancel` va `pair_cancel`

Qolgan signallar alohida qo‘shiladi. Yakuniy ball 100 bilan cheklanadi. Masalan, `burst` 35, `purchase_cluster` 25, `value_share` 20 va `ai_day` 10 bo‘lsa, **35 + 20 + 10 = 65 ball** chiqadi. Birinchi ikkita signal bitta guruhga tegishli. 65 ball firibgarlik ehtimoli 65% degani emas.

<a id="signals"></a>
## 7. Barcha 51 ta risk signali

Quyida API kodi, boshlang‘ich ball, hisoblash sharti va tekshiruv yo‘li berilgan. 8 ta asosiy SQL qoidasi, 32 ta qo‘shimcha qoida va model signali, 11 ta tashqi dalilga bog‘liq signal mavjud. Ro‘yxatdagi barcha qoidalar har bir portalda ishlamaydi.

**Tanlash tartibi.** Asosiy eTender qoidalari mos yakuniy holatga ega, usuli, tomonlari va summasi lot bo‘yicha bir qiymatli bo‘lgan tender va tanlashlarni tekshiradi. Kengaytirilgan hisoblashda UZS, tomonlar STIRi, sana, musbat summa va manbaga mos holat tekshiriladi. Ko‘p satrli auksion bitta mahsulot sifatida baholanmaydi. Bitta guruhga oid signal ko‘pincha oxirgi lotga biriktiriladi. Shu sababli signal soni, guruhdagi lotlar soni va ta’sirlangan tashkilotlar soni farq qiladi.

### 7.1. Raqobat va tender shartlari

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `single_bid` | 35 | Yakunlangan mos eTender lotida aynan bitta ishtirokchi. | Tanlov cheklangan bo‘lishi mumkin. E’lon, talablar va rad etish bayonnomasini ko‘ring. |
| `near_start_price` | 10 | Shartnoma summasi boshlang‘ich qiymatning 99–100% oralig‘ida. | Narx bosimi past bo‘lishi mumkin. Boshlang‘ich smeta va taqqoslanadigan narxlarni tekshiring. |
| `many_no_cut` | 15 | Kamida 5 ishtirokchi bo‘lsa ham narx 0–1% pasaygan. | Takliflar mustaqilligini va qancha taklif haqiqatan baholanganini tekshiring. |
| `short_window` | 15 | eTender taklif muddati musbat va ko‘pi bilan 48 soat. | Tayyorlanish vaqti yetmasligi mumkin. E’lon, uzaytirish va vaqt mintaqasini solishtiring. |
| `high_advance` | 15 | Avans sharti 50–100%. | Ijro buzilsa mablag‘ni qaytarish qiyinlashishi mumkin. Kafolat va amaldagi to‘lovni ko‘ring. |
| `rotation` | 15 | eTender’dan tashqari bir xaridorning bir mahsulot bo‘yicha olti alohida kundagi ketma-ket olti g‘olibi A–B–A–B–A–B shaklida. | Navbatlashish ehtimoli. Ikkala firma har bir savdoda qatnashganini bayonnomadan aniqlang. |
| `same_tax_id` | 0 | Xaridor va sotuvchida bir xil 9 xonali STIR. | Ma’lumot sifati tekshiruvi. Asl rekvizitlar va konnektor maydonlarini tekshiring. |

### 7.2. Xaridni bo‘lish va xarajatlarning keskin o‘zgarishi

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `burst` | 35 | Bir kunning eng zich 60 daqiqasida kamida uch xil vaqt belgisi bor. Tomonlar, mahsulot, miqdor, narx va summa bir xil. | Yirik buyurtma mayda lotlarga ajralgan bo‘lishi mumkin. Reja, alohida manzillar va portalning vaqt yozish usulini ko‘ring. |
| `split_day` | 20 | Kun ichida kamida uchta aynan mos lot bor, ammo `burst` sharti bajarilmagan. | Takroriy ehtiyoj yoki paketli qayd bo‘lishi mumkin. Lot raqamlari va buyurtma asoslarini solishtiring. |
| `purchase_cluster` | 25 | UZEX do‘konida bir xaridor, sotuvchi va kod bo‘yicha 7 kun ichida kamida 3 lot, kamida 2 kun, eng kichik summa eng kattasining kamida 80% i. | Xarid rejasidagi umumiy ehtiyoj va bo‘lib yetkazish jadvalini solishtiring. |
| `split_month` | 15 | Shu oy, manba va usulda bir xaridorning bir mahsulot bo‘yicha kamida 5 loti kamida 3 kunga tarqalgan. Uch yoki ko‘proq sotuvchi bo‘lsa `multi_vendor` tanlanadi. | Oylik buyurtmani birlashtirish mumkin bo‘lganini tekshiring. |
| `multi_vendor` | 10 | Bir oyda ayni mahsulot kamida 3 sotuvchidan olingan. | Ta’minotni diversifikatsiya qilish asosli bo‘lishi mumkin. Narx va umumiy ehtiyojni solishtiring. |
| `cross_market` | 15 | Bir xaridor bir oyda ayni mahsulotni UZEX do‘koni va milliy do‘konida jami kamida 3 lotda olgan. | Umumiy summa turli bo‘limlarda tarqalgan. Shartnoma raqamlari bo‘yicha takrorni istisno qiling. |
| `near_limit` | 25 | Sozlangan manba va davrda bir oylik guruhdagi kamida 3 lot limitning 95% idan boshlab limitgacha, limitning o‘zi kirmaydi. | Umumiy qiymat bo‘yicha qaysi tartib qo‘llanishini tekshiring. Tegishli limit sozlanmasa qoida ishlamaydi. |
| `year_end` | 10 | Yilda kamida 9 oy kuzatilgan, dekabrda kamida 5 bitim va yillik xarajatning kamida 50% i. | Shoshilinch sarf ehtimoli. Mavsumiylik va moliyalashtirish jadvalini tekshiring. |
| `purchase_jump` | 15 | Shu UZEX do‘konida bir xil tomonlar va mahsulot kodi bilan birinchi kuzatilgan bitimdan 1–90 kun o‘tib summa kamida 5 baravar oshgan. | Hajm ham o‘sgan bo‘lishi mumkin. Birlik narxi va miqdorni alohida solishtiring. |

### 7.3. Narx va qayta xarid

Kengaytirilgan narx tahlili manba, usul, mahsulot nomi, tavsifi, o‘lchov birligi, kodi va hudud qiymatlari mos guruhlarda ishlaydi. Miqdor va birlik narxi musbat bo‘lishi, ularning ko‘paytmasi bitim summasiga mos kelishi kerak. Tekshiruvdagi ruxsat etilgan tafovut 1 so‘m yoki summaning 0,1% idan kattarog‘i.

Taqqoslashda avval shu sotuvchining teng miqdordagi, 30 kundan kam muddat oldingi boshqa xaridorlari olinadi. Kamida uch xaridor bo‘lmasa, oldingi 90 kundagi boshqa sotuvchilar ham qo‘shilib, miqdori joriy lotning 80–120% oralig‘idagi xaridlar olinadi. Shu kundagi bitimlar tayanch narxga kirmaydi. Har bir xaridorning medianasi olinadi, keyin bu medianalarning medianasi hisoblanadi. Shu usul bir xaridorning ko‘p takroriy bitimlari natijaga haddan tashqari ta’sir qilishini kamaytiradi.

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `similar_after_cancellation` | 30 | Bekor qilingan eTender bitimi sanasidan 1–30 kun keyin xaridor, usul va mahsulot nomlari to‘plami mos yakunlangan bitim topilgan. | Qayta xaridga nima sabab bo‘lganini tekshiring. Bu qoida narx oshishini talab qilmaydi. |
| `reaward` | 30 | Bekor bo‘lgan bitimga mos keyingi xaridda xaridor va miqdor bir xil, bitimlar orasida 30 kungacha vaqt bor va birlik narxi kamida 25% oshgan. | Qayta xarid qimmatlashgan. Bekor qilishning haqiqiy sanasi, sabab va sotuvchi almashganini tekshiring. |
| `price_gap` | 25 | Birlik narxi kamida uch boshqa xaridor medianasidan kamida 50% yuqori. | Ortiqcha to‘lov ehtimoli. Birlik, sifat, hudud, soliq, kafolat va yetkazishni tekshiring. |
| `price_spike` | 15 | Shu xaridor va sotuvchining bir xil miqdordagi oldingi bitimiga nisbatan 30 kundan kam vaqtda birlik narxi kamida 50% oshgan. | Yangilangan model yoki shartlar farqni tushuntirishi mumkin. |
| `bulk` | 15 | Miqdor barcha tanlangan taqqoslama lotlardan katta va birlik narxi medianadan kamida 25% yuqori. | Hajmga mos chegirma bo‘lmagan. Logistika va yetkazib berish jadvalini ko‘ring. |
| `artificial_discount` | 15 | `price_gap` sharti bajarilgan va boshlang‘ich summa yakuniy summadan kamida 15% yuqori. | Ko‘rinadigan chegirmaga qaramay xarid qimmat. Boshlang‘ich smeta qanday tuzilganini tekshiring. |
| `model_price` | 10 | Birlik narxi XGBoost taxmini va tarixiy mediananing kattasidan ham 1,5 baravardan ortiq. | Model va taqqoslamalar bir yo‘nalishni ko‘rsatgan. Tayanch lotlarning haqiqiy mosligini tekshiring. |
| `low_cancel` | 15 | Bekor qilingan bitim narxi tayanch mediananing ko‘pi bilan 65% i. | Bajarish qiyin bo‘lgan arzon taklif ehtimoli. Bekor sababi va keyingi bitimni ko‘ring. |
| `new_winner` | 10 | Shu guruhning oldingi 90 kunida ko‘rinmagan sotuvchi mediananing 70% i yoki undan past narx bergan. | Yangi raqobat avvalgi narxlarni qayta ko‘rishga asos bo‘lishi mumkin. Arzon sotuvchini avtomatik ayblamang. |

**Misol.** Birlik narxi 24 240 so‘mdan 32 825 so‘mga o‘zgarsa, o‘sish taxminan 35,4%. Miqdor 2 000 bo‘lganda shartli farq `(32 825 − 24 240) × 2 000 = 17 170 000 so‘m`. Bu hisob ikki lot shartlari teng degan taxminga tayanadi. Bir nechta signal bir xil lotga tegishli bo‘lsa, farqlarni bir-biriga qo‘shmang.

**Alohida Narx tahlili sahifasining mezoni boshqa.** U ro‘yxatdan o‘tgan UZEX auksionlarida mahsulot kodi, birlik va valyutani moslaydi. Oldingi 180 kundagi boshqa xaridorlarning miqdori 0,5–2 baravar bo‘lgan kamida 5 ta loti va kamida 3 xaridori kerak. Narx medianadan kamida 25% farq qilishi va `Q1 − 1,5 × IQR` yoki `Q3 + 1,5 × IQR` chegarasidan tashqariga chiqishi kerak. `IQR = Q3 − Q1`. Shu sababli ikki sahifadagi signal soni teng chiqishi shart emas.

### 7.4. Shartnoma bekor qilinishi va ijro

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `cancel_rate` | 15 | Sotuvchining kamida 10 bitimidan kamida yarmi bekor qilingan. | Ta’minot uzilishi ehtimoli. Bekor qilish kimning tashabbusi bo‘lganini tekshiring. |
| `buyer_cancel` | 10 | Xaridorning kamida 10 bitimidan kamida yarmi bekor qilingan. | Rejalashtirish yoki talablar bilan bog‘liq muammo bo‘lishi mumkin. |
| `pair_cancel` | 15 | Bir juftlikdagi kamida 10 bitimdan kamida yarmi bekor qilingan. | Bir-biriga o‘xshash bekor va qayta tuzish holatlarini sanalar bo‘yicha tekshiring. |
| `advance_cancel` | 25 | Bekor qilingan bitimda 50–100% avans sharti bor. | Avans amalda berilganmi, qaytarilganmi va kafolat bormi, tekshiring. |
| `execution_gap` | 15 | Yakunlangan deb olingan bitimning `factExecutePercent` qiymati 0 dan katta, 100 dan kichik. | Qisman ijro yoki portal kechikishi. Qabul dalolatnomasi, to‘lov va yangilanish vaqtini tekshiring. |

### 7.5. Konsentratsiya va aloqalar

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `supplier_concentration` | 30 | Bir xaridor va usulda kamida 10 ta mos eTender loti bor, ularning kamida 70% ini bitta sotuvchi yutgan. | Doimiy g‘olibga muqobil takliflar bo‘lganini tekshiring. |
| `value_share` | 20 | Xaridorning kamida 10 bitimi bor, jami summaning kamida 80% i bir sotuvchiga ketgan. | Soni kam, qiymati katta bitimlar konsentratsiyasini tekshiring. |
| `dependent` | 10 | Sotuvchining kamida 10 bitimi bor, kuzatilgan tushumining kamida 90% i bir xaridordan. | Bitta mijozga bog‘liqlik. Arxivdan tashqaridagi savdolarni ham hisobga oling. |
| `mutual` | 15 | `value_share` va `dependent` mezonlari bir vaqtda bajarilgan. Ularning o‘rniga bitta umumiy signal chiqadi. | Ikki tomon ham bir-biriga kuchli bog‘langan. Uzoq muddatli asosiy shartnomani tekshiring. |
| `new_large` | 10 | Kamida 100 ta bitimli guruhda sotuvchining ilk kuzatilgan bitimi tarix boshidan kamida 180 kun keyin bo‘lib, 99% chegarasidan yuqori. | Yirik buyurtmaga salohiyatini tekshiring. Ilk kuzatuv firma ochilgan sana bo‘lmasligi mumkin. |
| `regional` | 10 | Kamida 10 bitim va 5 xil xaridorli sotuvchi bitimlarining kamida 95% i bir hududda. | Hududiy ixtisoslashuv, logistika va boshqa sotuvchilar geografiyasini tekshiring. |
| `reciprocal` | 10 | A tashkilot B dan va B tashkilot A dan xarid qilgan. | Ikki bitimning mazmuni va real yetkazilgan mahsulotlarni solishtiring. |
| `cycle` | 15 | A → B → C → A yo‘nalishlaridagi oxirgi bitimlar sanalari 365 kun ichida. | Vositachilik va mahsulot harakatini tekshiring. Graf pul aylanganini tasdiqlamaydi. |

### 7.6. AI signallari

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `ai_day` | 10 | Isolation Forest va Local Outlier Factor bir xaridorning bir kunlik xaridlarini birgalikda noodatiy deb ajratgan. | Shu kundagi barcha lotlar, mavsumiylik, sotuvchilar va reja o‘zgarishini ko‘ring. |
| `expert_model` | 10 | Tekshiruv mezonidan o‘tgan CatBoost va XGBoost ikkisi ham hali ko‘rilmagan bitimga kamida 0,75 baho bergan. | XGBoost SHAP omillarini hujjatlar bilan mustaqil tekshiring. |

`AI ajratgan` filtriga 7.3-bo‘limdagi `model_price` ham kiradi.

### 7.7. Qo‘shimcha dalil kerak bo‘lgan signallar

Ushbu 11 ta qoida [risk_evidence.py](backend/risk_evidence.py) orqali ishlaydi. Alohida tekshirilgan ma’lumot kiritilmasa, ushbu tekshiruvlar bo‘yicha xulosa chiqarilmaydi. `participants_count` ustunining o‘zi raqiblar kimligini bildirmaydi.

| Signal | Ball | Qachon chiqadi | Oqibat va tekshiruv |
|---|---:|---|---|
| `co_bid` | 10 | Bir xaridor va usulda ikki kompaniyaning birga qatnashishi 5-marta kuzatilgan. | Doimiy raqiblar. Bozor hajmi va boshqa da’vogarlarni tekshiring. |
| `cover_bid` | 20 | Bir xaridorda bir ishtirokchi ayni g‘olibga 5-marta yutqazgan. | Nomigagina raqobat ehtimoli. Har bir taklif va chetlatish sababini ko‘ring. |
| `close_bids` | 15 | Ikki taklif narxi farqi kichik narxning 0,1% idan oshmaydi. | Umumiy tarif, narx qadami yoki muvofiqlashuv ehtimolini tekshiring. |
| `timing` | 10 | Vaqt mintaqasi ko‘rsatilgan ikki taklif orasida ko‘pi bilan 5 soniya. | Portal vaqt aniqligi va paketli ro‘yxatga olishni tekshiring. |
| `related_bid` | 30 | Ikki ishtirokchida umumiy ta’sischi, benefitsiar, direktor yoki kontakt identifikatori bor. | Takliflar mustaqilligi va savdo paytidagi reyestrni tekshiring. |
| `related_party` | 30 | Xaridor va ishtirokchida umumiy ta’sischi yoki benefitsiar mavjud. | Manfaatlar to‘qnashuvi ehtimoli. Egalik sanasi va komissiya hujjatlarini tekshiring. |
| `market` | 20 | Mustaqil tasdiqlangan, shartlari mos bozor narxidan xarid narxi kamida 50% yuqori. | Narx kotirovkasi, sana, birlik, soliq va yetkazish shartlarini tekshiring. |
| `amended` | 20 | O‘zgartirilgan shartnoma summasi dastlabkisidan kamida 25% yuqori. | Dastlab ko‘ringan tejam kamayishi mumkin. Qo‘shimcha ish hajmi va birlik narxlarini solishtiring. |
| `payment_gap` | 30 | Yakuniy hisob-kitobda to‘lov qabul qilingan musbat summadan ortiq. | Farqni hisobvaraq, dalolatnoma va qaytarilgan mablag‘ bilan yarashtiring. |
| `unreceived` | 35 | Yakuniy to‘lov musbat, qabul qilingan summa aniq 0 deb qayd etilgan. | Qabul hujjatlari to‘liqligini tekshiring. Qiymat yo‘qligi nol deb olinmaydi. |
| `young_supplier` | 15 | Tasdiqlangan ro‘yxatdan o‘tish sanasidan keyingi 90 kun ichida uchinchi bitim kuzatilgan. | Resurslar va tajribani tekshiring. Yangi tashkilot bo‘lishning o‘zi qoidabuzarlik hisoblanmaydi. |

<a id="ml"></a>
## 8. Model qanday ishlaydi?

### Qoidalar va ML o‘rtasidagi farq

Qoidalar avvaldan belgilangan shartni tekshiradi. Masalan, avans 50% ga yetganmi? Anomaliya modeli o‘xshash xarid kunlari orasidan noodatiy kombinatsiyani qidiradi. Klassifikator ekspert avval qanday holatni chuqurroq ko‘rib chiqishga yuborganini o‘rganadi. Risk moduli hujjat mazmuni bo‘yicha NLP tahlili o‘tkazmaydi.

| Hisob | Ma’lumot va mezon | Natija |
|---|---|---|
| Isolation Forest va LOF | Manba va usul bo‘yicha kamida 200 ta xaridor-kun. Oldingi taxminan 70% davrda kamida 100 ta kuzatuv kerak. | Keyingi davrda ikkala model ham noodatiy deb topgan kunning oxirgi lotiga `ai_day` biriktiriladi. |
| XGBoost regressiyasi | Bir guruhda kamida 80 ta taqqoslash, oldingi davrda kamida 50 ta o‘qitish misoli kerak. Tarixiy mediana, miqdor, oy, talabgorlar va xaridorlar soni ishlatiladi. | Keyingi davr uchun birlik narxi taxmini. Mustaqil bozor kotirovkasi sifatida ishlatmang. |
| NetworkX | STIRlar yo‘nalgan grafga birlashtiriladi. Har bir yo‘nalish bo‘yicha oxirgi bitim saqlanadi. | PageRank tarmoqdagi o‘rinni, Louvain o‘zaro zich bog‘langan guruhlarni ko‘rsatadi. Yuqori o‘rin avtomatik risk balli bermaydi. |
| CatBoost va XGBoost klassifikatorlari | Ekspert qarori paytidagi summa, ishtirokchilar, avans, muddat, chegirma, bekor holati, miqdor va narx. | Hali ko‘rilmagan yozuvlarni tekshiruvga ajratish va noaniq holatlarni ekspertga qaytarish. |
| SHAP | XGBoost klassifikatorining ichki bahosiga eng katta musbat hissa qo‘shgan uchtagacha belgi. | Muayyan qarorda qaysi omillar ustun bo‘lganini bildiradi. Hissa qiymatlarini risk balliga yoki foizga qo‘shmang. |

**Noodatiy kun.** Model kunlik summa, lotlar va sotuvchilar soni, yagona qatnashchili lotlar ulushi, eng ko‘p takrorlangan xarid, yetakchi sotuvchining puldagi ulushi, vaqt belgilarining xilma-xilligi va ishtirokchilar medianasini oladi. Isolation Forest uchun tarixiy baholarning 99-persentili, LOF uchun 1,5 va 97,5-persentilning kattasi chegara bo‘ladi.

**Klassifikatorning uch holati**

1. `waiting` — kamida 100 ta yaroqli yakuniy xulosa, har bir sinfda kamida 30 ta misol va vaqt bo‘yicha ikkala bo‘lakda ham ikki sinf kerak. Bir xil yozuvni ko‘p marta baholash misollar sonini ko‘paytirmaydi.
2. `validation` — qaror IDsi tartibidagi dastlabki 80% o‘qitish, oxirgi 20% sinov uchun ajratiladi. Ikki modelning o‘rtacha bahosi 0,5 chegarada tekshiriladi. AP musbat sinf ulushidan yuqori va Precision kamida 0,60 bo‘lishi kerak. Mezon bajarilmasa ekspert modeli signal bermaydi.
3. `active` — model mezondan o‘tgan. Yangi bitim uchun ikkala model ham kamida 0,75 baho bersa, tekshiruvga chiqariladi. 0,5 ga yaqin o‘rtacha baholar alohida navbatga tushadi.

| Metrika | Savol |
|---|---|
| Precision | Model tekshiruvga ajratganlar orasida nechtasini ekspert ham ajratgan? |
| Recall | Ekspert ajratganlar orasidan model qanchasini topgan? |
| F1 | Precision va Recall o‘rtasidagi muvozanat qanday? |
| AP | Turli chegaralarda musbat misollarni yuqori o‘ringa qo‘yish sifati qanday? |
| FPR | Asosli xaridlarning qancha qismi noto‘g‘ri ajratilgan? |
| P@K | Reyting boshidagi K yozuvda musbat qarorlar ulushi qancha? K ko‘pi bilan 100. |

`suspicious` va `confirmed` bir sinfga kiradi. Shu sababli modelning vazifasi tekshiruvga yo‘naltirish. Faqat yuqori balli lotlarni tekshirib borilsa, o‘qitish to‘plami bir tomonlama bo‘lib qoladi. Nazorat namunasidan ham foydalaning. Sinov bo‘linishi ekspert qarori tartibiga asoslangan. Bu butun mamlakatdagi xaridlar bo‘yicha mustaqil aniqlik bahosi bo‘la olmaydi.

### Limiti yoki tashqi dalili bor tekshiruvlar

`RISK_LIMITS_JSON` o‘zgaruvchisi manba va davr uchun tasdiqlangan limitlarni qabul qiladi. Quyidagi qiymatlar faqat format namunasi. Ularni qonuniy chegara sifatida ishlatmang.

```json
[{"source":"xarid.uzex.uz","from":"2025-01-01","until":"2025-12-31","uzs":10000000}]
```

`RISK_EVIDENCE_JSONL` orqali berilgan lokal faylda har bir satr bitta obyekt bo‘ladi. Yozuvning ichki IDsi, manbasi va ikkala STIR mos kelishi zarur. Quyidagi misolda barcha qiymatlar sun’iy.

```json
{"record_id":123,"source":"xarid.uzex.uz","buyer":"111111111","supplier":"222222222","reference":"https://example.org/evidence/123","bids":[{"stir":"222222222","price":500000},{"stir":"333333333","price":500100}]}
```

- Bir lot uchun bitta obyekt kiriting. Ayrim shartlar uchun `bids` ichida g‘olib ham bo‘lishi va STIRlar takrorlanmasligi kerak.
- `reference` interfeysga uzatiladi. Faqat ko‘rsatish mumkin bo‘lgan havolani kiriting. Kontakt va egalik ma’lumotlari uchun barqaror anonim identifikatorlarni ishlating.
- `market_unit_uzs` bilan `matched_terms` ni faqat mahsulot, sana, valyuta, miqdor, sifat, soliq va yetkazish mosligi mustaqil tekshirilganda yoqing.
- `original_uzs` va `amended_uzs` qo‘shimcha kelishuvga tegishli. `settled_uzs` va `accepted_uzs` faqat `final_settlement` tasdiqlanganda solishtiriladi.
- Tashqi fayl avtomatik yig‘ilmaydi. API javobidagi `insights.evidence.matched` va `skipped` mos tushgan hamda o‘tkazib yuborilgan yozuvlarni ko‘rsatadi. To‘liq sxema [risk_evidence.py](backend/risk_evidence.py) ichida.

<a id="api"></a>
## 9. API va frontend o‘rtasidagi aloqa

Backend yo‘llari [main.py](backend/main.py) da, brauzer so‘rovlari [api.ts](frontend/lib/api.ts) va [risk-analysis.ts](frontend/lib/risk-analysis.ts) da. Ro‘yxatdan o‘tish va kirishdan keyin himoyalangan so‘rovlar `Authorization: Bearer <token>` sarlavhasini yuboradi. Sahifa yo‘naltirishini [middleware.ts](frontend/middleware.ts) boshqaradi. API foydalanuvchi va rolni alohida tekshiradi.

| HTTP usul va manzil | Vazifasi |
|---|---|
| `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | Hisob ochish va kirish. |
| `GET /api/v1/auth/me`, `POST /api/v1/auth/change-password` | Joriy hisob va parolni almashtirish. |
| `GET /api/v1/tenders`, `GET /api/v1/tenders/{tender_id}` | Sahifalangan reyestr va ichki ID bo‘yicha bitta yozuv. |
| `GET /api/v1/stats` | `mode=overview`, `analysis`, `providers` yoki `full`. |
| `GET /api/v1/payment-statuses` | Filtr ochilganda kerak bo‘ladigan to‘lov holatlari. |
| `GET /api/v1/organizations` | Tashkilotni nom yoki STIR orqali qidirish. |
| `GET /api/v1/organizations/compare` | Takrorlanuvchi `stir` parametri orqali 2–10 ta turli, 9 xonali STIR. Ixtiyoriy `method`, `start` va `finish`. |
| `GET /api/v1/buyer-statistics`, `GET /api/v1/price-intelligence` | Buyurtmachilar ko‘rsatkichlari va auksion narxlari. |
| `POST /api/v1/risk-analysis/page` | Monitoring, qidiruv, nazorat namunasi va ekspert navbati. Har sahifada 12 yozuv. |
| `GET /api/v1/risk-analysis` | Eski mijozlar uchun umumiy natija. Katta arxivda javob hajmi katta bo‘lishi mumkin. |
| `POST /api/v1/risk-analysis/decision` | Adminning ekspert xulosasini yozish. |
| `GET /api/v1/admin/users`, `POST /api/v1/admin/users` | Admin uchun foydalanuvchilar ro‘yxati va hisob yaratish. |
| `GET /api/v1/admin/logs`, `GET /api/v1/admin/collector-status`, `GET /api/v1/admin/collector-logs` | Faollik jurnali, yig‘ish holati va mavjud loglar. |
| `POST /api/agent/chat` | AI yordamchiga savol. Bu yo‘lda `/v1` yo‘q. |

**Misol.** `POST /api/v1/risk-analysis/page` so‘rovida bir soat ichidagi takroriy xaridlarni qidirish.

```json
{"page":1,"queue":"signals","rule":"burst","query":""}
```

`queue` quyidagi qiymatlardan birini qabul qiladi — `signals`, `high`, `ai`, `sample`, `uncertain` yoki admin uchun `expert`. `saved_ids` berilsa, saqlangan IDlar bo‘yicha cheklanadi. `total` barcha signalli lotlarni, `matches` joriy filtrdan o‘tganlar sonini bildiradi. `lots[].reasons[].facts` signal faktlarini, `related` tegishli lot havolalarini, `insights` tahlil qamrovini beradi.

API ishga tushganda risk hisobi fonda boshlanadi. Dastlabki hisob tayyor bo‘lmasa `202` qaytadi va frontend 2 soniyadan so‘ng so‘rovni takrorlaydi. Natija jarayon xotirasida 300 soniya saqlanadi. Muddat o‘tgach kelgan so‘rov yangi hisoblashni boshlaydi, avvalgi natija yangisi tayyor bo‘lguncha ko‘rsatiladi. Bir nechta API jarayoni alohida keshga ega. Umumiy statistika, narx va xaridor hisoblarida ham besh daqiqalik kesh bor.

### Vercel frontend va lokal backend

1. Vercel loyihasida ildiz papkani `frontend` qilib belgilang. Frontend uchun `NEXT_PUBLIC_API_URL=/api/v1` ishlatiladi.
2. Lokal API `127.0.0.1:8000` da ishlaydi. `backend/.env` ga kamida 32 belgilik alohida `XARIDSCAN_GATEWAY_KEY` yoziladi.
3. Shlyuzni backend papkasida `..\.venv\Scripts\python.exe -m uvicorn tunnel_gateway:app --host 127.0.0.1 --port 8010` orqali ishga tushiring.
4. Alohida terminalda `cloudflared tunnel --url http://127.0.0.1:8010 --no-autoupdate` orqali Quick Tunnel ishga tushiriladi. PostgreSQL portini tunnelga bermang.
5. Vercel server sozlamalariga `XARIDSCAN_GATEWAY_URL` sifatida tunnel HTTPS manzilini va `XARIDSCAN_GATEWAY_KEY` sifatida lokal shlyuzdagi kalitni kiriting. Ikkalasini ham `NEXT_PUBLIC_` prefiksi bilan bermang.
6. Frontendni deploy qiling. Brauzer Vercel domeniga murojaat qiladi. Next.js proksi so‘rovga shlyuz kalitini qo‘shadi, lokal shlyuz uni tekshirib APIga uzatadi.

Kompyuter, PostgreSQL, API, shlyuz yoki tunnel o‘chsa Vercel sahifasi ochilishi mumkin, lekin ma’lumot kelmaydi. Quick Tunnel qayta ishga tushganda manzil o‘zgarsa, Vercel sozlamasini yangilab qayta deploy qilish kerak.

<a id="operations"></a>
## 10. Tekshirish va nosozliklarni topish

### Yig‘uvchi yangilik olib kelyaptimi?

Quyidagi SQL so‘rovlar faqat o‘qiydi. Katta arxivda umumiy hisoblash vaqt olishi mumkin.

```sql
SELECT source_name,
       COUNT(*) AS rows_seen,
       COUNT(DISTINCT NULLIF(lot_id, '')) AS lots_with_id,
       MAX(updated_at) AS last_write
FROM public.tender_evidences
GROUP BY source_name
ORDER BY last_write DESC;

SELECT state_key, updated_at, state_json
FROM public.tender_sync_state
WHERE state_key LIKE 'collector:%'
ORDER BY updated_at DESC
LIMIT 20;
```

`last_write` ni ikki tugallangan sikldan keyin solishtiring. Qator soni o‘zgarmasdan yangilanish vaqti siljishi mumkin. Yangi yozuv kelganini bilish uchun oldin ko‘rinmagan `source_name` va `lot_id` juftliklarini ham tekshiring. `state_json` ni boshqalarga yuborishdan oldin ichidagi manzillar va xato matnlarini ko‘rib chiqing.

### Eng ko‘p uchraydigan holatlar

| Alomat | Tekshiruv |
|---|---|
| Arxiv bo‘sh | API va yig‘uvchi bir xil PostgreSQL bazasiga qarayaptimi, volume nomi to‘g‘rimi, SQLite tanlanmaganmi? |
| Alohida portal yangilanmayapti | `collector:public:...`, `collector:rate_limit:...` va manbaning oxirgi xatosini ko‘ring. Tarmoq, portal javobi va so‘rov cheklovlarini tekshiring. |
| Faqat yangi yillar chiqmoqda | Oddiy UZEX sikli joriy yilga yo‘naltirilgan. Tarixiy rejim holatini alohida tekshiring. |
| `Xavf tahlilini yuklab bo‘lmadi` | Brauzer Network oynasida `risk-analysis/page` javobini ko‘ring. `202` tayyorlanmoqda, `401` sessiyani tekshiring, `403` rol yoki shlyuz kalitini tekshiring, `422` so‘rov maydonlarini tekshiring. `5xx` holatida lokal API, PostgreSQL va tunnelni ajratib tekshiring. |
| Asosiy qoidalar bor, ML bo‘limi bo‘sh | `insights.unavailable`, o‘rnatilgan paketlar, `risk_decisions` jadvali hamda taqqoslash uchun misollar sonini ko‘ring. `waiting` o‘zi dastur xatosi emas. |
| `column does not exist` | `search_path`, amaldagi jadval yoki view, arxiv versiyasi va `models/tender.py` dagi maydonlarni solishtiring. |
| Jurnal topilmadi | API `/app/logs/collector.log` faylini izlaydi. Konteyner faqat standart chiqishga yozsa, `docker compose logs` yoki `docker logs` dan foydalaning. |
| Natija sekin yoki eskirgan | PostgreSQL javobi, disk joyi, reyestr indeksi, kesh va tunnel kechikishini alohida tekshiring. Katta umumiy risk javobi o‘rniga sahifalangan API ishlating. |

### Kodni tekshirish

Backend kutubxonalari va frontend paketlari o‘rnatilgach, loyiha ildizidan quyidagilarni bajaring.

```powershell
Push-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location

Push-Location frontend
npx tsc --noEmit --incremental false
Pop-Location
```

[Risk testlari](backend/tests/test_risk.py) takroriy xarid, bekor bo‘lgan bitim, narx, pul ulushi, tarmoq, tashqi dalil va model shartlarini sun’iy misollarda tekshiradi. Testlardan o‘tish amaldagi xaridlarda model aniqligi o‘lchanganini anglatmaydi.

### Dasturchi uchun o‘zgartirish yo‘li

- **Yangi portal** uchun `connectors` ichida `Evidence` qaytaradigan konnektor yarating. `TenderArchiveCollector` ga ulab, oddiy va tarixiy rejimlarni, sahifa tugashi, sanalar, holatlar va qayta yozishni tekshiring.
- **Yangi ustun** uchun konnektor, `Evidence`, `_evidence_to_record`, `EVIDENCE_COLUMNS`, PostgreSQL sxemasi, API modeli va frontend turini birgalikda tekshiring. Asl JSONda mavjud bo‘lishi avtomatik ravishda alohida ustunga tushishini anglatmaydi.
- **Yangi risk** uchun dalil manbasini, hisob birligini va istisnolarni belgilang. Qoida vaznini tegishli lug‘atga qo‘shing. `risk_analysis.py` da boshqa signallar bilan ikki marta ball hisoblanmasligini tekshiring. `risk-analysis.ts`, `risk-guide.ts` va `risk-impact.ts` da uch tilda sabab, oqibat va tekshiruv qadamlarini yozing. Ijobiy, salbiy va yetishmaydigan ma’lumot holatlari uchun test qo‘shing.

Qo‘shimcha texnik ma’lumot [backend qo‘llanmasi](backend/README.md) va [yig‘uvchi kodida](backend/collector/app/collector.py) mavjud.
