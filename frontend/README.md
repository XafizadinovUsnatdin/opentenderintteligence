# Davlat xaridlari frontendi

Next.js interfeysi ochiq portallardan yig'ilgan davlat xaridlari, lotlar va shartnomalar statistikasini ko'rsatadi.

## 🚀 Ishga tushirish (Getting Started)

### 1. Zaruriy kutubxonalar (Prerequisites)
Loyiha `Node.js v18` yoki undan yuqori versiyani talab qiladi.

### 2. O'rnatish (Installation)
Kutubxonalarni o'rnatish uchun quyidagi buyruqni bajaring:

```bash
npm install
```

### 3. Konfiguratsiya (Environment Variables)
Frontend API so'rovlarni backend serverga yuborishi uchun atrof-muhit o'zgaruvchilarini sozlash mumkin. `frontend/.env.local` faylini yarating va backend API manzilini ko'rsating:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

*Agar `.env.local` bo'lmasa, standart holatda `http://localhost:8000/api/v1` ishlatiladi.*

### 4. Rivojlanish (Development) rejimida ishga tushirish
Local serverni boshlash uchun:

```bash
npm run dev
```
Brauzerda `http://localhost:3000` manzilini oching.

### 5. Production (Ishchi) rejimda qurish
Production build yaratish va ishga tushirish uchun:

```bash
npm run build
npm run start
```

---

## 🎨 Asosiy interfeys bo'limlari

* **KPI ko'rsatkichlar**: Jami lotlar soni, umumiy boshlang'ich narx va kelishilgan bitimlar qiymati (kesh hisobiga tezkor 0ms da yuklanadi).
* **Analytics diagrammalar**: Manbalarning yillik dinamikasi, xarid turlari va rate-limited domain ogohlantirishlari.
* **Oxirgi xaridlar jadvali**: Ustunlar o'lchamini erkin cho'zish (resizable) va matnni bir qatorga qirqish (nowrap ellipsis) tizimi.
* **Filtrlar**: Yillar, Shartnoma holati, To'lov holati va Tugash sanasi bo'yicha integratsiyalashgan backend-side filtrlar.
* **AI Yordamchi vidjeti**: headers qismidan ushlab drag-and-drop orqali harakatlantiriladigan ekran suzuvchi AI chat vidjeti.
