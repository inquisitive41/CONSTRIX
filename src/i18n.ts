import type { Language, ModuleKey, UserRole } from './types';

export interface TranslationPack {
  appName: string;
  appSubtitle: string;
  signInTitle: string;
  signInDesc: string;
  signInButton: string;
  signingIn: string;
  signOut: string;
  allProjects: string;
  searchPlaceholder: string;
  exportXlsx: string;
  exportPdf: string;
  importData: string;
  add: string;
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  confirmDelete: string;
  actions: string;
  noData: string;
  loading: string;
  lightTheme: string;
  darkTheme: string;
  jurisdictionLabel: string;
  nav: Record<ModuleKey, string>;
  roles: Record<UserRole, string>;
  status: Record<string, string>;
  analytics: {
    title: string;
    subtitle: string;
    plannedBudget: string;
    actualSpent: string;
    avgProgress: string;
    activeProjects: string;
    budgetVariance: string;
    openRemarks: string;
    costByProject: string;
    progressForecast: string;
    scheduleSummary: string;
    planned: string;
    actual: string;
    criticalMaterials: string;
    activeWorkforce: string;
    deployedEquipment: string;
    onSchedule: string;
    atRisk: string;
  };
  projects: {
    title: string;
    subtitle: string;
    newProject: string;
    code: string;
    name: string;
    region: string;
    location: string;
    type: string;
    client: string;
    manager: string;
    budget: string;
    spent: string;
    progress: string;
    dates: string;
    openSchedule: string;
  };
  planning: {
    title: string;
    subtitle: string;
    newTask: string;
    zoomDay: string;
    zoomWeek: string;
    zoomMonth: string;
    today: string;
    criticalOnly: string;
    allTasks: string;
    wbs: string;
    taskName: string;
    phase: string;
    assignee: string;
    duration: string;
    dependency: string;
    milestone: string;
    criticalPath: string;
    daysShort: string;
  };
  estimates: {
    title: string;
    subtitle: string;
    newItem: string;
    category: string;
    unit: string;
    plannedQty: string;
    actualQty: string;
    unitRate: string;
    plannedTotal: string;
    actualTotal: string;
    variance: string;
    totals: string;
    importHint: string;
  };
  materials: {
    title: string;
    subtitle: string;
    newItem: string;
    sku: string;
    name: string;
    norm: string;
    required: string;
    stock: string;
    procured: string;
    minStock: string;
    supplier: string;
    warehouse: string;
    deficit: string;
    restock: string;
  };
  personnel: {
    title: string;
    subtitle: string;
    newCrew: string;
    lead: string;
    crew: string;
    role: string;
    headcount: string;
    dailyRate: string;
    utilization: string;
    hours: string;
    totalWorkers: string;
  };
  equipment: {
    title: string;
    subtitle: string;
    newUnit: string;
    code: string;
    model: string;
    operator: string;
    hourlyRate: string;
    opHours: string;
    utilization: string;
    nextMaintenance: string;
    schedule: string;
  };
  control: {
    title: string;
    subtitle: string;
    newInspection: string;
    type: string;
    norm: string;
    plannedVol: string;
    actualVol: string;
    deviation: string;
    severity: string;
    responsible: string;
    dueDate: string;
    remarks: string;
    markResolved: string;
  };
  documents: {
    title: string;
    subtitle: string;
    tabDocs: string;
    tabRegs: string;
    newDoc: string;
    newReg: string;
    docType: string;
    version: string;
    author: string;
    format: string;
    date: string;
    authority: string;
    edition: string;
    applicability: string;
    disclaimer: string;
    downloadCard: string;
  };
  admin: {
    title: string;
    subtitle: string;
    tabUsers: string;
    tabRoles: string;
    tabAudit: string;
    tabBackups: string;
    createBackup: string;
    backupLabel: string;
    email: string;
    department: string;
    active: string;
    inactive: string;
    timestamp: string;
    action: string;
    module: string;
    details: string;
    recordsCount: string;
    size: string;
    roleMatrixTitle: string;
    adminOnlyNote: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  ru: {
    appName: 'CONSTRIX',
    appSubtitle: 'Планирование и управление строительством',
    signInTitle: 'Управление строительством нового стандарта',
    signInDesc: 'Единая платформа для календарного планирования, диаграммы Ганта, смет, складов, ресурсов, технического контроля и нормативного реестра Республики Узбекистан.',
    signInButton: 'Войти через Google',
    signingIn: 'Выполняется вход...',
    signOut: 'Выйти',
    allProjects: 'Все проекты',
    searchPlaceholder: 'Поиск по коду или названию...',
    exportXlsx: 'Экспорт XLSX',
    exportPdf: 'Печать / PDF',
    importData: 'Импорт XLSX / CSV',
    add: 'Добавить',
    save: 'Сохранить',
    cancel: 'Отмена',
    delete: 'Удалить',
    edit: 'Изменить',
    confirmDelete: 'Подтвердить удаление?',
    actions: 'Действия',
    noData: 'Записи пока отсутствуют',
    loading: 'Загрузка данных...',
    lightTheme: 'Светлая',
    darkTheme: 'Тёмная',
    jurisdictionLabel: 'Республика Узбекистан · ТЗ-ПУС-001',
    nav: {
      analytics: 'Аналитика',
      projects: 'Проекты',
      planning: 'Планирование',
      estimates: 'Смета',
      materials: 'Материалы',
      personnel: 'Персонал',
      equipment: 'Техника',
      control: 'Контроль',
      documents: 'Документы',
      ai: 'AI-ассистент',
      administration: 'Администрирование',
    },
    roles: {
      admin: 'Администратор',
      project_manager: 'Руководитель проекта',
      pto_engineer: 'Инженер ПТО',
      cost_estimator: 'Сметчик',
      foreman: 'Прораб',
      procurement: 'Снабженец',
      accountant: 'Бухгалтер',
    },
    status: {
      planning: 'Планирование',
      in_progress: 'В работе',
      on_hold: 'Приостановлен',
      completed: 'Завершён',
      not_started: 'Не начато',
      delayed: 'Задержка',
      in_stock: 'В наличии',
      low_stock: 'Малый остаток',
      ordered: 'Заказан',
      critical: 'Критический',
      active: 'Активен',
      standby: 'Резерв',
      on_leave: 'Отпуск',
      operational: 'Исправна',
      deployed: 'На объекте',
      maintenance: 'ТО / ремонт',
      idle: 'Простой',
      open: 'Открыто',
      in_review: 'На проверке',
      resolved: 'Устранено',
      low: 'Низкий',
      medium: 'Средний',
      high: 'Высокий',
      draft: 'Черновик',
      approved: 'Утверждён',
      archived: 'Архив',
      mandatory: 'Обязательный',
      reference: 'Справочный',
      verify_edition: 'Проверить редакцию',
      quality: 'Качество',
      safety: 'Охрана труда и ТБ',
      geodesy: 'Геодезия',
      acceptance: 'Приёмка',
      drawing: 'Чертёж',
      estimate: 'Смета',
      act: 'Акт',
      contract: 'Договор',
      protocol: 'Протокол',
      permit: 'Разрешение',
    },
    analytics: {
      title: 'Сводная аналитика портфеля',
      subtitle: 'Финансовые показатели, план-факт выполнения и прогноз сроков',
      plannedBudget: 'Сметный бюджет',
      actualSpent: 'Фактические расходы',
      avgProgress: 'Средняя готовность',
      activeProjects: 'Активных объектов',
      budgetVariance: 'Отклонение бюджета',
      openRemarks: 'Открытых замечаний',
      costByProject: 'План и факт затрат по объектам',
      progressForecast: 'Готовность объектов и освоение бюджета (%)',
      scheduleSummary: 'Прогноз соблюдения сроков',
      planned: 'План',
      actual: 'Факт',
      criticalMaterials: 'Позиций с дефицитом',
      activeWorkforce: 'Численность на объектах',
      deployedEquipment: 'Единиц техники в работе',
      onSchedule: 'В графике',
      atRisk: 'Есть риск сдвига',
    },
    projects: {
      title: 'Строительные проекты',
      subtitle: 'Реестр зданий, сооружений и инфраструктурных объектов',
      newProject: 'Новый проект',
      code: 'Код',
      name: 'Наименование объекта',
      region: 'Регион',
      location: 'Адрес',
      type: 'Тип объекта',
      client: 'Заказчик',
      manager: 'Руководитель',
      budget: 'Плановый бюджет',
      spent: 'Освоено',
      progress: 'Готовность',
      dates: 'Сроки',
      openSchedule: 'График Ганта',
    },
    planning: {
      title: 'Календарное планирование и диаграмма Ганта',
      subtitle: 'Этапы, задачи, зависимости FS/SS/FF и критический путь',
      newTask: 'Новая задача',
      zoomDay: 'Дни',
      zoomWeek: 'Недели',
      zoomMonth: 'Месяцы',
      today: 'Сегодня',
      criticalOnly: 'Критический путь',
      allTasks: 'Все задачи',
      wbs: 'Код',
      taskName: 'Задача / этап',
      phase: 'Этап',
      assignee: 'Ответственный',
      duration: 'Длит.',
      dependency: 'Связь',
      milestone: 'Веха',
      criticalPath: 'Критический путь',
      daysShort: 'дн.',
    },
    estimates: {
      title: 'Смета и контроль план-факт',
      subtitle: 'Ведомость объёмов работ, расценки, бюджет и отклонения',
      newItem: 'Новая позиция',
      category: 'Раздел',
      unit: 'Ед. изм.',
      plannedQty: 'План объём',
      actualQty: 'Факт объём',
      unitRate: 'Расценка',
      plannedTotal: 'План сумма',
      actualTotal: 'Факт сумма',
      variance: 'Отклонение',
      totals: 'Итого по выборке',
      importHint: 'Ожидаются столбцы: code, category, title, unit, plannedQty, actualQty, unitRate',
    },
    materials: {
      title: 'Материалы, склад и закупки',
      subtitle: 'Номенклатура, нормы расхода, остатки и контроль дефицита',
      newItem: 'Новый материал',
      sku: 'Артикул',
      name: 'Наименование',
      norm: 'Норма',
      required: 'Потребность',
      stock: 'На складе',
      procured: 'Закуплено',
      minStock: 'Мин. остаток',
      supplier: 'Поставщик',
      warehouse: 'Склад',
      deficit: 'Дозакупить',
      restock: '+ Пополнить',
    },
    personnel: {
      title: 'Персонал и строительные бригады',
      subtitle: 'Численность, загрузка, ставки и учёт трудозатрат',
      newCrew: 'Добавить бригаду',
      lead: 'Руководитель / Бригадир',
      crew: 'Бригада / служба',
      role: 'Специализация',
      headcount: 'Чел.',
      dailyRate: 'Ставка / смена',
      utilization: 'Загрузка',
      hours: 'Часы (факт / план)',
      totalWorkers: 'Всего рабочих',
    },
    equipment: {
      title: 'Строительная техника и график',
      subtitle: 'Учёт парка машин, наработка, загрузка и плановое ТО',
      newUnit: 'Добавить технику',
      code: 'Инв. код',
      model: 'Модель',
      operator: 'Оператор',
      hourlyRate: 'Ставка / час',
      opHours: 'Наработка (ч)',
      utilization: 'Загрузка',
      nextMaintenance: 'След. ТО',
      schedule: 'Период работы',
    },
    control: {
      title: 'Контроль качества, объёмов и замечаний',
      subtitle: 'Фактические объёмы, отклонения и контроль по нормам ШНК',
      newInspection: 'Новое замечание',
      type: 'Тип проверки',
      norm: 'Норматив',
      plannedVol: 'План объём',
      actualVol: 'Факт объём',
      deviation: 'Откл. %',
      severity: 'Критичность',
      responsible: 'Исполнитель',
      dueDate: 'Срок',
      remarks: 'Примечание',
      markResolved: 'Закрыть',
    },
    documents: {
      title: 'Документы и нормативный реестр',
      subtitle: 'Проектная документация, акты, договоры и строительные нормы РУз',
      tabDocs: 'Документы проекта',
      tabRegs: 'Реестр нормативов РУз',
      newDoc: 'Добавить документ',
      newReg: 'Добавить норматив',
      docType: 'Тип',
      version: 'Вер.',
      author: 'Автор',
      format: 'Формат',
      date: 'Дата',
      authority: 'Орган / источник',
      edition: 'Редакция',
      applicability: 'Статус применения',
      disclaimer: 'Примечание: Система ведёт справочный реестр нормативных документов и не заменяет инженерную экспертизу, проектную документацию и государственный строительный надзор.',
      downloadCard: 'Скачать карточку',
    },
    admin: {
      title: 'Администрирование, роли и аудит',
      subtitle: 'Пользователи, матрица прав доступа, журнал действий и резервные копии',
      tabUsers: 'Пользователи',
      tabRoles: 'Матрица ролей',
      tabAudit: 'Журнал действий',
      tabBackups: 'Резервные копии',
      createBackup: 'Создать снимок БД',
      backupLabel: 'Описание снимка',
      email: 'Эл. почта',
      department: 'Подразделение',
      active: 'Активен',
      inactive: 'Отключён',
      timestamp: 'Время',
      action: 'Действие',
      module: 'Модуль',
      details: 'Описание',
      recordsCount: 'Записей',
      size: 'Размер',
      roleMatrixTitle: 'Разграничение доступа по 7 ролям (ТЗ-ПУС-001)',
      adminOnlyNote: 'Изменение ролей и статуса учётных записей доступно только администратору системы.',
    },
  },
  uz: {
    appName: 'CONSTRIX',
    appSubtitle: 'Qurilishni rejalashtirish va boshqarish tizimi',
    signInTitle: 'Yangi standartdagi qurilish boshqaruvi',
    signInDesc: 'Taqvimiy rejalashtirish, Gantt diagrammasi, smeta, ombor, resurslar, texnik nazorat va O‘zbekiston Respublikasi me’yoriy hujjatlari reyestri uchun yagona platforma.',
    signInButton: 'Google orqali kirish',
    signingIn: 'Kirilmoqda...',
    signOut: 'Chiqish',
    allProjects: 'Barcha loyihalar',
    searchPlaceholder: 'Kod yoki nom bo‘yicha qidirish...',
    exportXlsx: 'XLSX eksport',
    exportPdf: 'Chop etish / PDF',
    importData: 'XLSX / CSV import',
    add: 'Qo‘shish',
    save: 'Saqlash',
    cancel: 'Bekor qilish',
    delete: 'O‘chirish',
    edit: 'Tahrirlash',
    confirmDelete: 'O‘chirishni tasdiqlaysizmi?',
    actions: 'Amallar',
    noData: 'Hozircha ma’lumotlar yo‘q',
    loading: 'Ma’lumotlar yuklanmoqda...',
    lightTheme: 'Yorug‘',
    darkTheme: 'Qorong‘i',
    jurisdictionLabel: 'O‘zbekiston Respublikasi · TZ-PUS-001',
    nav: {
      analytics: 'Tahlil',
      projects: 'Loyihalar',
      planning: 'Rejalashtirish',
      estimates: 'Smeta',
      materials: 'Materiallar',
      personnel: 'Xodimlar',
      equipment: 'Texnika',
      control: 'Nazorat',
      documents: 'Hujjatlar',
      ai: 'AI-yordamchi',
      administration: 'Ma’muriyat',
    },
    roles: {
      admin: 'Administrator',
      project_manager: 'Loyiha rahbari',
      pto_engineer: 'PTO muhandisi',
      cost_estimator: 'Smetachi',
      foreman: 'Prorab',
      procurement: 'Ta’minotchi',
      accountant: 'Buxgalter',
    },
    status: {
      planning: 'Rejalashtirilmoqda',
      in_progress: 'Jarayonda',
      on_hold: 'To‘xtatilgan',
      completed: 'Yakunlangan',
      not_started: 'Boshlanmagan',
      delayed: 'Kechikish',
      in_stock: 'Mavjud',
      low_stock: 'Kam qoldiq',
      ordered: 'Buyurtma qilingan',
      critical: 'Kritik',
      active: 'Faol',
      standby: 'Zaxira',
      on_leave: 'Ta’tilda',
      operational: 'Soz holatda',
      deployed: 'Obyektda',
      maintenance: 'Ta’mir / TXK',
      idle: 'Bekor turibdi',
      open: 'Ochiq',
      in_review: 'Ko‘rib chiqilmoqda',
      resolved: 'Bartaraf etilgan',
      low: 'Past',
      medium: 'O‘rta',
      high: 'Yuqori',
      draft: 'Qoralama',
      approved: 'Tasdiqlangan',
      archived: 'Arxiv',
      mandatory: 'Majburiy',
      reference: 'Ma’lumotnoma',
      verify_edition: 'Tahrirni tekshirish',
      quality: 'Sifat',
      safety: 'Mehnat muhofazasi',
      geodesy: 'Geodeziya',
      acceptance: 'Qabul qilish',
      drawing: 'Chizma',
      estimate: 'Smeta',
      act: 'Dalolatnoma',
      contract: 'Shartnoma',
      protocol: 'Bayonnoma',
      permit: 'Ruxsatnoma',
    },
    analytics: {
      title: 'Portfel tahlili',
      subtitle: 'Moliyaviy ko‘rsatkichlar, reja-fakt ijrosi va muddatlar prognozi',
      plannedBudget: 'Smeta byudjeti',
      actualSpent: 'Faktik xarajatlar',
      avgProgress: 'O‘rtacha tayyorlik',
      activeProjects: 'Faol obyektlar',
      budgetVariance: 'Byudjet farqi',
      openRemarks: 'Ochiq kamchiliklar',
      costByProject: 'Obyektlar bo‘yicha reja va fakt xarajatlar',
      progressForecast: 'Tayyorlik va byudjet o‘zlashtirish (%)',
      scheduleSummary: 'Muddatlarga rioya etish prognozi',
      planned: 'Reja',
      actual: 'Fakt',
      criticalMaterials: 'Tanqis materiallar',
      activeWorkforce: 'Obyektdagi ishchilar',
      deployedEquipment: 'Ishdagi texnika soni',
      onSchedule: 'Rejada',
      atRisk: 'Kechikish xavfi',
    },
    projects: {
      title: 'Qurilish loyihalari',
      subtitle: 'Binolar, inshootlar va infratuzilma obyektlari reyestri',
      newProject: 'Yangi loyiha',
      code: 'Kod',
      name: 'Obyekt nomi',
      region: 'Hudud',
      location: 'Manzil',
      type: 'Obyekt turi',
      client: 'Buyurtmachi',
      manager: 'Rahbar',
      budget: 'Rejali byudjet',
      spent: 'Sarflangan',
      progress: 'Tayyorlik',
      dates: 'Muddatlar',
      openSchedule: 'Gantt jadvali',
    },
    planning: {
      title: 'Taqvimiy rejalashtirish va Gantt',
      subtitle: 'Bosqichlar, vazifalar, FS/SS/FF bog‘lanishlar va kritik yo‘l',
      newTask: 'Yangi vazifa',
      zoomDay: 'Kun',
      zoomWeek: 'Hafta',
      zoomMonth: 'Oy',
      today: 'Bugun',
      criticalOnly: 'Kritik yo‘l',
      allTasks: 'Barcha vazifalar',
      wbs: 'Kod',
      taskName: 'Vazifa / bosqich',
      phase: 'Bosqich',
      assignee: 'Mas’ul',
      duration: 'Davom.',
      dependency: 'Bog‘lanish',
      milestone: 'Bosqich nuqtasi',
      criticalPath: 'Kritik yo‘l',
      daysShort: 'kun',
    },
    estimates: {
      title: 'Smeta va reja-fakt nazorati',
      subtitle: 'Ish hajmlari, narxlar, byudjet va chetlanishlar',
      newItem: 'Yangi pozitsiya',
      category: 'Bo‘lim',
      unit: 'O‘lchov',
      plannedQty: 'Reja hajm',
      actualQty: 'Fakt hajm',
      unitRate: 'Narx',
      plannedTotal: 'Reja summa',
      actualTotal: 'Fakt summa',
      variance: 'Farq',
      totals: 'Jami',
      importHint: 'Ustunlar: code, category, title, unit, plannedQty, actualQty, unitRate',
    },
    materials: {
      title: 'Materiallar, ombor va xaridlar',
      subtitle: 'Nomenklatura, sarf me’yorlari, qoldiq va tanqislik nazorati',
      newItem: 'Yangi material',
      sku: 'Artikul',
      name: 'Nomi',
      norm: 'Me’yor',
      required: 'Ehtiyoj',
      stock: 'Omborda',
      procured: 'Xarid qilingan',
      minStock: 'Min. qoldiq',
      supplier: 'Yetkazib beruvchi',
      warehouse: 'Ombor',
      deficit: 'Yetishmaydi',
      restock: '+ To‘ldirish',
    },
    personnel: {
      title: 'Xodimlar va brigadalar',
      subtitle: 'Soni, bandlik, stavkalar va mehnat sarfi hisobi',
      newCrew: 'Brigada qo‘shish',
      lead: 'Brigadir',
      crew: 'Brigada',
      role: 'Mutaxassislik',
      headcount: 'Kishi',
      dailyRate: 'Kunlik stavka',
      utilization: 'Bandlik',
      hours: 'Soat (fakt / reja)',
      totalWorkers: 'Jami ishchilar',
    },
    equipment: {
      title: 'Qurilish texnikasi va jadval',
      subtitle: 'Texnika parki, ish soati, bandlik va TXK rejasi',
      newUnit: 'Texnika qo‘shish',
      code: 'Inv. kod',
      model: 'Model',
      operator: 'Operator',
      hourlyRate: 'Soat stavkasi',
      opHours: 'Ish soati',
      utilization: 'Bandlik',
      nextMaintenance: 'Keyingi TXK',
      schedule: 'Ish davri',
    },
    control: {
      title: 'Sifat va hajm nazorati',
      subtitle: 'Faktik hajmlar, chetlanishlar va SHNQ me’yorlari bo‘yicha tekshiruvlar',
      newInspection: 'Yangi kamchilik',
      type: 'Tekshiruv turi',
      norm: 'Me’yoriy hujjat',
      plannedVol: 'Reja hajm',
      actualVol: 'Fakt hajm',
      deviation: 'Farq %',
      severity: 'Daraja',
      responsible: 'Ijrochi',
      dueDate: 'Muddat',
      remarks: 'Izoh',
      markResolved: 'Yopish',
    },
    documents: {
      title: 'Hujjatlar va me’yoriy reyestr',
      subtitle: 'Loyiha hujjatlari, dalolatnomalar, shartnomalar va SHNQ/GOST reyestri',
      tabDocs: 'Loyiha hujjatlari',
      tabRegs: 'Me’yoriy hujjatlar reyestri',
      newDoc: 'Hujjat qo‘shish',
      newReg: 'Me’yor qo‘shish',
      docType: 'Turi',
      version: 'Ver.',
      author: 'Muallif',
      format: 'Format',
      date: 'Sana',
      authority: 'Manba / tashkilot',
      edition: 'Tahrir',
      applicability: 'Qo‘llanilish holati',
      disclaimer: 'Eslatma: Tizim me’yoriy hujjatlar reyestrini yuritadi va muhandislik ekspertizasi yoki davlat qurilish nazoratini almashtirmaydi.',
      downloadCard: 'Kartani yuklash',
    },
    admin: {
      title: 'Ma’muriyat, rollar va audit',
      subtitle: 'Foydalanuvchilar, kirish huquqlari, amallar jurnali va zaxira nusxalar',
      tabUsers: 'Foydalanuvchilar',
      tabRoles: 'Rollar matritsasi',
      tabAudit: 'Amallar jurnali',
      tabBackups: 'Zaxira nusxalar',
      createBackup: 'Baza nusxasini yaratish',
      backupLabel: 'Nusxa tavsifi',
      email: 'Elektron pochta',
      department: 'Bo‘lim',
      active: 'Faol',
      inactive: 'O‘chirilgan',
      timestamp: 'Vaqt',
      action: 'Amal',
      module: 'Modul',
      details: 'Tavsif',
      recordsCount: 'Yozuvlar',
      size: 'Hajm',
      roleMatrixTitle: '7 ta rol bo‘yicha huquqlar taqsimoti',
      adminOnlyNote: 'Rollar va akkaunt holatini faqat tizim administratori o‘zgartira oladi.',
    },
  },
  en: {
    appName: 'CONSTRIX',
    appSubtitle: 'Construction Planning & Management System',
    signInTitle: 'Precision Construction Control',
    signInDesc: 'Unified workspace for Gantt scheduling, BOQ estimates, materials inventory, crews, heavy equipment, quality inspections, and Uzbekistan regulatory compliance.',
    signInButton: 'Sign in with Google',
    signingIn: 'Signing in...',
    signOut: 'Sign out',
    allProjects: 'All Projects',
    searchPlaceholder: 'Search by code or title...',
    exportXlsx: 'Export XLSX',
    exportPdf: 'Print / PDF',
    importData: 'Import XLSX / CSV',
    add: 'Add',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    confirmDelete: 'Confirm delete?',
    actions: 'Actions',
    noData: 'No records yet',
    loading: 'Loading workspace...',
    lightTheme: 'Light',
    darkTheme: 'Dark',
    jurisdictionLabel: 'Republic of Uzbekistan · TZ-PUS-001',
    nav: {
      analytics: 'Analytics',
      projects: 'Projects',
      planning: 'Planning',
      estimates: 'Estimates',
      materials: 'Materials',
      personnel: 'Personnel',
      equipment: 'Equipment',
      control: 'Control',
      documents: 'Documents',
      ai: 'AI Assistant',
      administration: 'Admin',
    },
    roles: {
      admin: 'Administrator',
      project_manager: 'Project Manager',
      pto_engineer: 'PTO Engineer',
      cost_estimator: 'Cost Estimator',
      foreman: 'Site Foreman',
      procurement: 'Procurement Officer',
      accountant: 'Accountant',
    },
    status: {
      planning: 'Planning',
      in_progress: 'In Progress',
      on_hold: 'On Hold',
      completed: 'Completed',
      not_started: 'Not Started',
      delayed: 'Delayed',
      in_stock: 'In Stock',
      low_stock: 'Low Stock',
      ordered: 'Ordered',
      critical: 'Critical',
      active: 'Active',
      standby: 'Standby',
      on_leave: 'On Leave',
      operational: 'Operational',
      deployed: 'Deployed',
      maintenance: 'Maintenance',
      idle: 'Idle',
      open: 'Open',
      in_review: 'In Review',
      resolved: 'Resolved',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      draft: 'Draft',
      approved: 'Approved',
      archived: 'Archived',
      mandatory: 'Mandatory',
      reference: 'Reference',
      verify_edition: 'Verify Edition',
      quality: 'Quality',
      safety: 'Health & Safety',
      geodesy: 'Geodesy',
      acceptance: 'Acceptance',
      drawing: 'Drawing',
      estimate: 'Estimate',
      act: 'Act',
      contract: 'Contract',
      protocol: 'Protocol',
      permit: 'Permit',
    },
    analytics: {
      title: 'Portfolio Analytics',
      subtitle: 'Financial KPIs, plan-vs-fact execution, and schedule forecast',
      plannedBudget: 'Planned Budget',
      actualSpent: 'Actual Spent',
      avgProgress: 'Weighted Progress',
      activeProjects: 'Active Projects',
      budgetVariance: 'Budget Variance',
      openRemarks: 'Open Remarks',
      costByProject: 'Plan vs Actual Cost by Project',
      progressForecast: 'Progress & Budget Utilization (%)',
      scheduleSummary: 'Schedule Forecast',
      planned: 'Planned',
      actual: 'Actual',
      criticalMaterials: 'Shortage Items',
      activeWorkforce: 'Site Workforce',
      deployedEquipment: 'Active Equipment',
      onSchedule: 'On Schedule',
      atRisk: 'At Risk',
    },
    projects: {
      title: 'Construction Projects',
      subtitle: 'Portfolio of buildings, industrial hubs, and infrastructure sites',
      newProject: 'New Project',
      code: 'Code',
      name: 'Project Name',
      region: 'Region',
      location: 'Address',
      type: 'Asset Type',
      client: 'Client',
      manager: 'Manager',
      budget: 'Planned Budget',
      spent: 'Actual Spent',
      progress: 'Progress',
      dates: 'Schedule',
      openSchedule: 'Gantt View',
    },
    planning: {
      title: 'Schedule & Gantt Chart',
      subtitle: 'Phases, tasks, FS/SS/FF dependencies, and critical path',
      newTask: 'New Task',
      zoomDay: 'Days',
      zoomWeek: 'Weeks',
      zoomMonth: 'Months',
      today: 'Today',
      criticalOnly: 'Critical Path',
      allTasks: 'All Tasks',
      wbs: 'WBS',
      taskName: 'Task / Phase',
      phase: 'Phase',
      assignee: 'Assignee',
      duration: 'Dur.',
      dependency: 'Link',
      milestone: 'Milestone',
      criticalPath: 'Critical Path',
      daysShort: 'd',
    },
    estimates: {
      title: 'Estimates & Plan-Fact BOQ',
      subtitle: 'Bill of quantities, unit rates, budget totals, and cost variance',
      newItem: 'New Item',
      category: 'Category',
      unit: 'Unit',
      plannedQty: 'Plan Qty',
      actualQty: 'Fact Qty',
      unitRate: 'Unit Rate',
      plannedTotal: 'Plan Total',
      actualTotal: 'Fact Total',
      variance: 'Variance',
      totals: 'Totals',
      importHint: 'Columns: code, category, title, unit, plannedQty, actualQty, unitRate',
    },
    materials: {
      title: 'Materials & Warehouse',
      subtitle: 'Nomenclature, consumption norms, inventory stock, and procurement',
      newItem: 'New Material',
      sku: 'SKU',
      name: 'Name',
      norm: 'Norm',
      required: 'Required',
      stock: 'In Stock',
      procured: 'Procured',
      minStock: 'Min Stock',
      supplier: 'Supplier',
      warehouse: 'Warehouse',
      deficit: 'Shortfall',
      restock: '+ Restock',
    },
    personnel: {
      title: 'Personnel & Crews',
      subtitle: 'Headcount, utilization, daily rates, and labor hours tracking',
      newCrew: 'Add Crew',
      lead: 'Crew Lead',
      crew: 'Crew / Unit',
      role: 'Trade Role',
      headcount: 'Size',
      dailyRate: 'Daily Rate',
      utilization: 'Utilization',
      hours: 'Hours (Fact / Plan)',
      totalWorkers: 'Total Workers',
    },
    equipment: {
      title: 'Equipment & Fleet Schedule',
      subtitle: 'Machinery registry, operating hours, utilization, and maintenance',
      newUnit: 'Add Equipment',
      code: 'Inv. Code',
      model: 'Model',
      operator: 'Operator',
      hourlyRate: 'Hourly Rate',
      opHours: 'Hours',
      utilization: 'Utilization',
      nextMaintenance: 'Next Service',
      schedule: 'Allocation Window',
    },
    control: {
      title: 'Quality & Progress Control',
      subtitle: 'Actual quantities, deviations, and site remarks tied to SHNK norms',
      newInspection: 'New Remark',
      type: 'Type',
      norm: 'Standard',
      plannedVol: 'Plan Vol.',
      actualVol: 'Fact Vol.',
      deviation: 'Dev. %',
      severity: 'Severity',
      responsible: 'Responsible',
      dueDate: 'Due Date',
      remarks: 'Remarks',
      markResolved: 'Resolve',
    },
    documents: {
      title: 'Documents & Regulatory Registry',
      subtitle: 'Project drawings, acts, contracts, and Uzbekistan construction norms',
      tabDocs: 'Project Documents',
      tabRegs: 'Regulatory Registry',
      newDoc: 'Register Document',
      newReg: 'Add Standard',
      docType: 'Type',
      version: 'Ver.',
      author: 'Author',
      format: 'Format',
      date: 'Date',
      authority: 'Authority',
      edition: 'Edition',
      applicability: 'Applicability',
      disclaimer: 'Note: This registry is maintained for reference and does not replace certified engineering expertise, design documentation, or state construction supervision.',
      downloadCard: 'Download Record',
    },
    admin: {
      title: 'Administration, RBAC & Audit',
      subtitle: 'User access, 7-role permissions matrix, audit trail, and DB backups',
      tabUsers: 'Users',
      tabRoles: 'Role Matrix',
      tabAudit: 'Audit Log',
      tabBackups: 'Backups',
      createBackup: 'Create Snapshot',
      backupLabel: 'Snapshot label',
      email: 'Email',
      department: 'Department',
      active: 'Active',
      inactive: 'Inactive',
      timestamp: 'Timestamp',
      action: 'Action',
      module: 'Module',
      details: 'Details',
      recordsCount: 'Records',
      size: 'Size',
      roleMatrixTitle: 'Role-Based Access Matrix (TZ-PUS-001)',
      adminOnlyNote: 'Role and account status changes are restricted to system administrators.',
    },
  },
  tr: {
    appName: 'CONSTRIX',
    appSubtitle: 'İnşaat Planlama ve Yönetim Sistemi',
    signInTitle: 'Hassas İnşaat Kontrolü',
    signInDesc: 'Gantt çizelgeleme, metraj-keşif, malzeme deposu, ekipler, iş makineleri, kalite kontrol ve Özbekistan mevzuat sicili için birleşik platform.',
    signInButton: 'Google ile giriş yap',
    signingIn: 'Giriş yapılıyor...',
    signOut: 'Çıkış yap',
    allProjects: 'Tüm Projeler',
    searchPlaceholder: 'Kod veya ada göre ara...',
    exportXlsx: 'XLSX Dışa Aktar',
    exportPdf: 'Yazdır / PDF',
    importData: 'XLSX / CSV İçe Aktar',
    add: 'Ekle',
    save: 'Kaydet',
    cancel: 'İptal',
    delete: 'Sil',
    edit: 'Düzenle',
    confirmDelete: 'Silmeyi onaylıyor musunuz?',
    actions: 'İşlemler',
    noData: 'Henüz kayıt yok',
    loading: 'Veriler yükleniyor...',
    lightTheme: 'Açık',
    darkTheme: 'Koyu',
    jurisdictionLabel: 'Özbekistan Cumhuriyeti · TZ-PUS-001',
    nav: {
      analytics: 'Analitik',
      projects: 'Projeler',
      planning: 'Planlama',
      estimates: 'Keşif / Bütçe',
      materials: 'Malzemeler',
      personnel: 'Personel',
      equipment: 'Ekipman',
      control: 'Kontrol',
      documents: 'Belgeler',
      ai: 'AI Asistan',
      administration: 'Yönetim',
    },
    roles: {
      admin: 'Yönetici',
      project_manager: 'Proje Müdürü',
      pto_engineer: 'Teknik Ofis Müh.',
      cost_estimator: 'Maliyet Uzmanı',
      foreman: 'Şantiye Şefi',
      procurement: 'Satın Alma',
      accountant: 'Muhasebe',
    },
    status: {
      planning: 'Planlama',
      in_progress: 'Devam Ediyor',
      on_hold: 'Beklemede',
      completed: 'Tamamlandı',
      not_started: 'Başlamadı',
      delayed: 'Gecikme',
      in_stock: 'Stokta',
      low_stock: 'Düşük Stok',
      ordered: 'Sipariş Verildi',
      critical: 'Kritik',
      active: 'Aktif',
      standby: 'Yedek',
      on_leave: 'İzinli',
      operational: 'Çalışır',
      deployed: 'Sahada',
      maintenance: 'Bakımda',
      idle: 'Boşta',
      open: 'Açık',
      in_review: 'İncelemede',
      resolved: 'Çözüldü',
      low: 'Düşük',
      medium: 'Orta',
      high: 'Yüksek',
      draft: 'Taslak',
      approved: 'Onaylı',
      archived: 'Arşiv',
      mandatory: 'Zorunlu',
      reference: 'Referans',
      verify_edition: 'Sürümü Doğrula',
      quality: 'Kalite',
      safety: 'İSG',
      geodesy: 'Harita',
      acceptance: 'Kabul',
      drawing: 'Çizim',
      estimate: 'Keşif',
      act: 'Tutanak',
      contract: 'Sözleşme',
      protocol: 'Protokol',
      permit: 'Ruhsat',
    },
    analytics: {
      title: 'Portföy Analitiği',
      subtitle: 'Finansal göstergeler, plan-gerçekleşme ve takvim tahmini',
      plannedBudget: 'Planlanan Bütçe',
      actualSpent: 'Gerçekleşen Gider',
      avgProgress: 'Ağırlıklı İlerleme',
      activeProjects: 'Aktif Projeler',
      budgetVariance: 'Bütçe Sapması',
      openRemarks: 'Açık Uygunsuzluk',
      costByProject: 'Proje Bazlı Plan ve Gerçekleşen Maliyet',
      progressForecast: 'İlerleme ve Bütçe Kullanımı (%)',
      scheduleSummary: 'Takvim Tahmini',
      planned: 'Plan',
      actual: 'Fiili',
      criticalMaterials: 'Eksik Kalemler',
      activeWorkforce: 'Saha İşgücü',
      deployedEquipment: 'Sahadaki Ekipman',
      onSchedule: 'Takvimde',
      atRisk: 'Risk Altında',
    },
    projects: {
      title: 'İnşaat Projeleri',
      subtitle: 'Bina, tesis ve altyapı projeleri portföyü',
      newProject: 'Yeni Proje',
      code: 'Kod',
      name: 'Proje Adı',
      region: 'Bölge',
      location: 'Adres',
      type: 'Yapı Tipi',
      client: 'İşveren',
      manager: 'Müdür',
      budget: 'Planlanan Bütçe',
      spent: 'Harcanan',
      progress: 'İlerleme',
      dates: 'Tarihler',
      openSchedule: 'Gantt Görünümü',
    },
    planning: {
      title: 'Takvim Planlama ve Gantt',
      subtitle: 'Aşamalar, görevler, FS/SS/FF bağlantıları ve kritik yol',
      newTask: 'Yeni Görev',
      zoomDay: 'Gün',
      zoomWeek: 'Hafta',
      zoomMonth: 'Ay',
      today: 'Bugün',
      criticalOnly: 'Kritik Yol',
      allTasks: 'Tüm Görevler',
      wbs: 'Kod',
      taskName: 'Görev / Aşama',
      phase: 'Aşama',
      assignee: 'Sorumlu',
      duration: 'Süre',
      dependency: 'Bağlantı',
      milestone: 'Kilometre Taşı',
      criticalPath: 'Kritik Yol',
      daysShort: 'g',
    },
    estimates: {
      title: 'Keşif ve Plan-Fiili Bütçe',
      subtitle: 'Metraj cetveli, birim fiyatlar, bütçe ve sapmalar',
      newItem: 'Yeni Kalem',
      category: 'Kategori',
      unit: 'Birim',
      plannedQty: 'Plan Miktar',
      actualQty: 'Fiili Miktar',
      unitRate: 'Birim Fiyat',
      plannedTotal: 'Plan Tutar',
      actualTotal: 'Fiili Tutar',
      variance: 'Sapma',
      totals: 'Toplam',
      importHint: 'Sütunlar: code, category, title, unit, plannedQty, actualQty, unitRate',
    },
    materials: {
      title: 'Malzeme, Depo ve Satın Alma',
      subtitle: 'Stok kartları, tüketim normları, bakiye ve eksik takibi',
      newItem: 'Yeni Malzeme',
      sku: 'Kod',
      name: 'Malzeme Adı',
      norm: 'Norm',
      required: 'İhtiyaç',
      stock: 'Stok',
      procured: 'Temin',
      minStock: 'Min. Stok',
      supplier: 'Tedarikçi',
      warehouse: 'Depo',
      deficit: 'Eksik',
      restock: '+ Ekle',
    },
    personnel: {
      title: 'Personel ve Ekipler',
      subtitle: 'Çalışan sayısı, doluluk, günlük ücret ve işçilik saatleri',
      newCrew: 'Ekip Ekle',
      lead: 'Ekip Lideri',
      crew: 'Ekip',
      role: 'Uzmanlık',
      headcount: 'Kişi',
      dailyRate: 'Günlük Ücret',
      utilization: 'Doluluk',
      hours: 'Saat (Fiili / Plan)',
      totalWorkers: 'Toplam Çalışan',
    },
    equipment: {
      title: 'İş Makineleri ve Çizelge',
      subtitle: 'Ekipman envanteri, çalışma saati, doluluk ve bakım takvimi',
      newUnit: 'Ekipman Ekle',
      code: 'Envanter No',
      model: 'Model',
      operator: 'Operatör',
      hourlyRate: 'Saatlik Ücret',
      opHours: 'Çalışma Saati',
      utilization: 'Doluluk',
      nextMaintenance: 'Sonraki Bakım',
      schedule: 'Görev Dönemi',
    },
    control: {
      title: 'Kalite ve İlerleme Kontrolü',
      subtitle: 'Fiili imalat, sapmalar ve SHNK standartlarına bağlı bulgular',
      newInspection: 'Yeni Bulgu',
      type: 'Tür',
      norm: 'Standart',
      plannedVol: 'Plan Hacim',
      actualVol: 'Fiili Hacim',
      deviation: 'Sapma %',
      severity: 'Önem',
      responsible: 'Sorumlu',
      dueDate: 'Termin',
      remarks: 'Açıklama',
      markResolved: 'Kapat',
    },
    documents: {
      title: 'Belgeler ve Mevzuat Sicili',
      subtitle: 'Proje çizimleri, tutanaklar, sözleşmeler ve Özbekistan standartları',
      tabDocs: 'Proje Belgeleri',
      tabRegs: 'Mevzuat Sicili',
      newDoc: 'Belge Kaydet',
      newReg: 'Standart Ekle',
      docType: 'Tür',
      version: 'Sür.',
      author: 'Hazırlayan',
      format: 'Format',
      date: 'Tarih',
      authority: 'Kurum',
      edition: 'Baskı',
      applicability: 'Durum',
      disclaimer: 'Not: Bu sicil bilgilendirme amaçlıdır ve mühendislik uzmanlığının, proje onaylarının veya resmi yapı denetiminin yerini tutmaz.',
      downloadCard: 'Kaydı İndir',
    },
    admin: {
      title: 'Yönetim, Roller ve Denetim',
      subtitle: 'Kullanıcılar, 7 rollü yetki matrisi, işlem günlüğü ve yedekler',
      tabUsers: 'Kullanıcılar',
      tabRoles: 'Rol Matrisi',
      tabAudit: 'İşlem Günlüğü',
      tabBackups: 'Yedeklemeler',
      createBackup: 'Yedek Oluştur',
      backupLabel: 'Yedek açıklaması',
      email: 'E-posta',
      department: 'Birim',
      active: 'Aktif',
      inactive: 'Pasif',
      timestamp: 'Zaman',
      action: 'İşlem',
      module: 'Modül',
      details: 'Detay',
      recordsCount: 'Kayıt',
      size: 'Boyut',
      roleMatrixTitle: 'Rol Bazlı Erişim Matrisi (TZ-PUS-001)',
      adminOnlyNote: 'Rol ve hesap durumu değişiklikleri yalnızca sistem yöneticisi tarafından yapılabilir.',
    },
  },
};
