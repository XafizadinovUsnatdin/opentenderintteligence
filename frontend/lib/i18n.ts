export type Language = 'en' | 'uz' | 'ru';

export const languages: Record<Language, string> = {
  en: 'English',
  uz: 'O\'zbek',
  ru: 'Русский',
};

export const translations: Record<Language, Record<string, string>> = {
  en: {
    // Header
    'app.title': 'State Purchases',
    'app.search': 'Search...',
    'header.notifications': 'Notifications',
    'header.settings': 'Settings',
    'header.profile': 'Profile',
    'header.logout': 'Logout',
    'header.language': 'Language',

    // Sidebar
    'sidebar.dashboard': 'Dashboard',
    'sidebar.tenders': 'Tenders',
    'sidebar.analytics': 'Analytics',
    'sidebar.assistant': 'AI Assistant',
    'sidebar.settings': 'Settings',

    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.activeTenders': 'Active Tenders',
    'dashboard.totalValue': 'Total Value',
    'dashboard.activeAuctions': 'Active Auctions',
    'dashboard.completed': 'Completed',
    'dashboard.avgBid': 'Avg. Bid Amount',
    'dashboard.participants': 'Participants',
    'dashboard.completionRate': 'Completion Rate',
    'dashboard.tendersBySource': 'Tenders by Source',
    'dashboard.categories': 'Tender Categories',
    'dashboard.quickStats': 'Quick Stats',

    // Tenders
    'tenders.title': 'Tenders Management',
    'tenders.source': 'Source',
    'tenders.lotId': 'Lot ID',
    'tenders.product': 'Product Name',
    'tenders.startPrice': 'Start Price',
    'tenders.status': 'Status',
    'tenders.endDate': 'End Date',
    'tenders.actions': 'Actions',
    'tenders.search': 'Search tenders...',
    'tenders.filterSource': 'Filter by Source',
    'tenders.filterCategory': 'Filter by Category',
    'tenders.filterStatus': 'Filter by Status',
    'tenders.export': 'Export to CSV',
    'tenders.allSources': 'All Sources',
    'tenders.allCategories': 'All Categories',
    'tenders.allStatuses': 'All Statuses',
    'tenders.active': 'Active',
    'tenders.ended': 'Ended',
    'tenders.canceled': 'Canceled',

    // Tender Detail
    'detail.overview': 'Overview',
    'detail.documents': 'Documents',
    'detail.participants': 'Participants',
    'detail.aiAnalysis': 'AI Analysis',
    'detail.source': 'Source',
    'detail.category': 'Category',
    'detail.status': 'Status',
    'detail.startPrice': 'Start Price',
    'detail.currentBid': 'Current Bid',
    'detail.endDate': 'End Date',
    'detail.description': 'Description',
    'detail.buyer': 'Buyer',
    'detail.bidder': 'Bidder',
    'detail.amount': 'Amount',


    // AI Assistant
    'assistant.title': 'AI Assistant',
    'assistant.welcome': 'Hello! How can I help you?',
    'assistant.placeholder': 'Ask me about tenders...',
    'assistant.send': 'Send',

    // Settings
    'settings.title': 'Settings',
    'settings.account': 'Account',
    'settings.accountInfo': 'Account Information',
    'settings.fullName': 'Full Name',
    'settings.email': 'Email',
    'settings.save': 'Save Changes',
    'settings.security': 'Security',
    'settings.password': 'Password',
    'settings.twoFactor': 'Two-Factor Authentication',
    'settings.activeSessions': 'Active Sessions',
    'settings.notifications': 'Notifications',
    'settings.emailAlerts': 'Email Alerts',
    'settings.tendersAlerts': 'New Tenders',
    'settings.bidsAlerts': 'Bid Updates',
    'settings.auctionAlerts': 'Auction Alerts',

    // Login
    'login.title': 'Sign In',
    'login.email': 'Email',
    'login.password': 'Password',
    'login.rememberMe': 'Remember me',
    'login.forgotPassword': 'Forgot password?',
    'login.signIn': 'Sign In',
    'login.telegram': 'Sign in with Telegram',
    'login.signUp': 'Sign Up',
    'login.noAccount': 'Don\'t have an account?',
    'login.security': 'Enterprise-grade security',

    // Analytics
    'analytics.title': 'Analytics',
    'analytics.overview': 'Overview',
    'analytics.sources': 'By Source',
    'analytics.categories': 'By Category',
  },
  uz: {
    // Header
    'app.title': 'Davlat Xaridlari',
    'app.search': 'Qidirish...',
    'header.notifications': 'Bildirishnomalar',
    'header.settings': 'Sozlamalar',
    'header.profile': 'Profil',
    'header.logout': 'Chiqish',
    'header.language': 'Til',

    // Sidebar
    'sidebar.dashboard': 'Bosh sahifa',
    'sidebar.tenders': 'Xaridlar',
    'sidebar.analytics': 'Tahlil',
    'sidebar.assistant': 'AI Yordamchi',
    'sidebar.settings': 'Sozlamalar',

    // Dashboard
    'dashboard.title': 'Bosh sahifa',
    'dashboard.activeTenders': 'Faol Xaridlar',
    'dashboard.totalValue': 'Jami Qiymat',
    'dashboard.activeAuctions': 'Faol Auktsiyon',
    'dashboard.completed': 'Yakunlangan',
    'dashboard.avgBid': 'O\'rtacha Taklif',
    'dashboard.participants': 'Ishtirokchilar',
    'dashboard.completionRate': 'Yakunlash Darajasi',
    'dashboard.tendersBySource': 'Manba bo\'yicha Xaridlar',
    'dashboard.categories': 'Xarid Toifalari',
    'dashboard.quickStats': 'Tez Statistika',

    // Tenders
    'tenders.title': 'Xaridlarni Boshqarish',
    'tenders.source': 'Manba',
    'tenders.lotId': 'Lot ID',
    'tenders.product': 'Mahsulot Nomi',
    'tenders.startPrice': 'Boshlang\'ich Narx',
    'tenders.status': 'Holati',
    'tenders.endDate': 'Yakunlash Sanasi',
    'tenders.actions': 'Amallar',
    'tenders.search': 'Xaridlarni qidirish...',
    'tenders.filterSource': 'Manba bo\'yicha filtrlash',
    'tenders.filterCategory': 'Toifa bo\'yicha filtrlash',
    'tenders.filterStatus': 'Holat bo\'yicha filtrlash',
    'tenders.export': 'CSV formatida eksport',
    'tenders.allSources': 'Barcha Manbalar',
    'tenders.allCategories': 'Barcha Toifalar',
    'tenders.allStatuses': 'Barcha Holatlar',
    'tenders.active': 'Faol',
    'tenders.ended': 'Yakunlangan',
    'tenders.canceled': 'Bekor Qilindi',

    // Tender Detail
    'detail.overview': 'Umumiy Ma\'lumot',
    'detail.documents': 'Hujjatlar',
    'detail.participants': 'Ishtirokchilar',
    'detail.aiAnalysis': 'AI Tahlili',
    'detail.source': 'Manba',
    'detail.category': 'Toifa',
    'detail.status': 'Holati',
    'detail.startPrice': 'Boshlang\'ich Narx',
    'detail.currentBid': 'Joriy Taklif',
    'detail.endDate': 'Yakunlash Sanasi',
    'detail.description': 'Tavsifi',
    'detail.buyer': 'Xarid Qiluvchi',
    'detail.bidder': 'Taklif Beruvchi',
    'detail.amount': 'Miqdor',


    // AI Assistant
    'assistant.title': 'AI Yordamchi',
    'assistant.welcome': 'Salom! Men sizga qanday yordam bera olaman?',
    'assistant.placeholder': 'Menga xaridlar haqida so\'rang...',
    'assistant.send': 'Yuborish',

    // Settings
    'settings.title': 'Sozlamalar',
    'settings.account': 'Akkaunt',
    'settings.accountInfo': 'Akkaunt Ma\'lumotlari',
    'settings.fullName': 'To\'liq Ismi',
    'settings.email': 'Email',
    'settings.save': 'O\'zgarishlarni Saqlash',
    'settings.security': 'Xavfsizlik',
    'settings.password': 'Parol',
    'settings.twoFactor': 'Ikki Omil Autentifikatsiyasi',
    'settings.activeSessions': 'Faol Sessiyalar',
    'settings.notifications': 'Bildirishnomalar',
    'settings.emailAlerts': 'Email Ogohlantirish',
    'settings.tendersAlerts': 'Yangi Xaridlar',
    'settings.bidsAlerts': 'Taklif Yangilanishlari',
    'settings.auctionAlerts': 'Auktsiyon Ogohlantirish',

    // Login
    'login.title': 'Kirish',
    'login.email': 'Email',
    'login.password': 'Parol',
    'login.rememberMe': 'Meni esla',
    'login.forgotPassword': 'Parolni unutdingizmi?',
    'login.signIn': 'Kirish',
    'login.telegram': 'Telegram orqali kirish',
    'login.signUp': 'Ro\'yxatdan o\'tish',
    'login.noAccount': 'Akkauntingiz yo\'qmi?',
    'login.security': 'Korporativ sinfi xavfsizlik',

    // Analytics
    'analytics.title': 'Tahlil',
    'analytics.overview': 'Umumiy Ko\'rinish',
    'analytics.sources': 'Manba bo\'yicha',
    'analytics.categories': 'Toifa bo\'yicha',
  },
  ru: {
    // Header
    'app.title': 'Государственные Закупки',
    'app.search': 'Поиск...',
    'header.notifications': 'Уведомления',
    'header.settings': 'Параметры',
    'header.profile': 'Профиль',
    'header.logout': 'Выход',
    'header.language': 'Язык',

    // Sidebar
    'sidebar.dashboard': 'Панель управления',
    'sidebar.tenders': 'Закупки',
    'sidebar.analytics': 'Аналитика',
    'sidebar.assistant': 'AI Помощник',
    'sidebar.settings': 'Параметры',

    // Dashboard
    'dashboard.title': 'Панель управления',
    'dashboard.activeTenders': 'Активные Закупки',
    'dashboard.totalValue': 'Общая Стоимость',
    'dashboard.activeAuctions': 'Активные Аукционы',
    'dashboard.completed': 'Завершено',
    'dashboard.avgBid': 'Средн. Предложение',
    'dashboard.participants': 'Участники',
    'dashboard.completionRate': 'Уровень завершения',
    'dashboard.tendersBySource': 'Закупки по источникам',
    'dashboard.categories': 'Категории закупок',
    'dashboard.quickStats': 'Быстрая статистика',

    // Tenders
    'tenders.title': 'Управление Закупками',
    'tenders.source': 'Источник',
    'tenders.lotId': 'Лот ID',
    'tenders.product': 'Название Продукта',
    'tenders.startPrice': 'Начальная цена',
    'tenders.status': 'Статус',
    'tenders.endDate': 'Дата завершения',
    'tenders.actions': 'Действия',
    'tenders.search': 'Поиск закупок...',
    'tenders.filterSource': 'Фильтр по источнику',
    'tenders.filterCategory': 'Фильтр по категории',
    'tenders.filterStatus': 'Фильтр по статусу',
    'tenders.export': 'Экспорт в CSV',
    'tenders.allSources': 'Все источники',
    'tenders.allCategories': 'Все категории',
    'tenders.allStatuses': 'Все статусы',
    'tenders.active': 'Активный',
    'tenders.ended': 'Завершено',
    'tenders.canceled': 'Отменено',

    // Tender Detail
    'detail.overview': 'Обзор',
    'detail.documents': 'Документы',
    'detail.participants': 'Участники',
    'detail.aiAnalysis': 'Анализ AI',
    'detail.source': 'Источник',
    'detail.category': 'Категория',
    'detail.status': 'Статус',
    'detail.startPrice': 'Начальная цена',
    'detail.currentBid': 'Текущее предложение',
    'detail.endDate': 'Дата завершения',
    'detail.description': 'Описание',
    'detail.buyer': 'Покупатель',
    'detail.bidder': 'Участник торгов',
    'detail.amount': 'Сумма',


    // AI Assistant
    'assistant.title': 'AI Помощник',
    'assistant.welcome': 'Привет! Чем я могу вам помочь?',
    'assistant.placeholder': 'Спросите меня о закупках...',
    'assistant.send': 'Отправить',

    // Settings
    'settings.title': 'Параметры',
    'settings.account': 'Учётная запись',
    'settings.accountInfo': 'Информация об учётной записи',
    'settings.fullName': 'Полное имя',
    'settings.email': 'Email',
    'settings.save': 'Сохранить изменения',
    'settings.security': 'Безопасность',
    'settings.password': 'Пароль',
    'settings.twoFactor': 'Двухфакторная аутентификация',
    'settings.activeSessions': 'Активные сеансы',
    'settings.notifications': 'Уведомления',
    'settings.emailAlerts': 'Оповещения по электронной почте',
    'settings.tendersAlerts': 'Новые закупки',
    'settings.bidsAlerts': 'Обновления предложений',
    'settings.auctionAlerts': 'Оповещения аукциона',

    // Login
    'login.title': 'Вход',
    'login.email': 'Email',
    'login.password': 'Пароль',
    'login.rememberMe': 'Запомнить меня',
    'login.forgotPassword': 'Забыли пароль?',
    'login.signIn': 'Вход',
    'login.telegram': 'Войти с помощью Telegram',
    'login.signUp': 'Зарегистрироваться',
    'login.noAccount': 'Нет аккаунта?',
    'login.security': 'Корпоративный уровень безопасности',

    // Analytics
    'analytics.title': 'Аналитика',
    'analytics.overview': 'Обзор',
    'analytics.sources': 'По источникам',
    'analytics.categories': 'По категориям',
  },
};

export const t = (key: string, language: Language = 'en'): string => {
  return translations[language][key] || key;
};
