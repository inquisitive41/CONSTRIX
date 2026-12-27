export interface SystemDocSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface SystemDocEntry {
  id: string;
  code: string;
  title: string;
  category: string;
  version: string;
  status: string;
  audience: string;
  repoPath: string;
  summary: string;
  sections: SystemDocSection[];
}

export const SYSTEM_DOCS_CATALOG: SystemDocEntry[] = [
  {
    id: 'passport',
    code: 'DOC-TZ-001',
    title: 'Паспорт системы и соответствие ТЗ-ПУС-001',
    category: 'Спецификация',
    version: '1.0',
    status: 'Утверждён',
    audience: 'Заказчик, РП, аудит',
    repoPath: 'docs/01_SYSTEM_PASSPORT_TZ_COMPLIANCE.md',
    summary: 'Общие сведения, цели автоматизации, ролевая модель и полная матрица соответствия всем разделам ТЗ-ПУС-001, включая AI-интеграцию.',
    sections: [
      {
        heading: '1. Реквизиты системы',
        table: {
          headers: ['Параметр', 'Значение'],
          rows: [
            ['Наименование', 'CONSTRIX — Программная система планирования и управления строительством'],
            ['Обозначение ТЗ', 'ТЗ-ПУС-001, редакция 1.0'],
            ['Юрисдикция', 'Республика Узбекистан (ШНК / ШНҚ / O‘z DSt / ЗРУ-676)'],
            ['Языки интерфейса', 'Русский (ru), Узбекский (uz), Английский (en), Турецкий (tr)'],
            ['Валюты учёта', 'UZS (базовая), USD, EUR'],
            ['Оформление', 'Светлая и Тёмная темы (Swiss International Style + Neumorphism)'],
          ],
        },
      },
      {
        heading: '2. Матрица соответствия функциональным модулям',
        table: {
          headers: ['Модуль', 'Функциональный охват', 'Статус'],
          rows: [
            ['Проекты', 'Объекты, регионы, заказчики, бюджет, прогресс, фото', 'Выполнено'],
            ['Планирование', 'WBS-задачи, сроки, зависимости FS/SS/FF, вехи, Гант, AI-импорт', 'Выполнено'],
            ['Смета', 'BOQ, расценки, план-факт, импорт XLSX/CSV, автопересчёт бюджета', 'Выполнено'],
            ['Материалы', 'SKU, нормы расхода, склад, закупки, автоматический статус дефицита', 'Выполнено'],
            ['Персонал', 'Бригады, численность, ставки, часы, процент загрузки', 'Выполнено'],
            ['Техника', 'Инвентарный учёт, операторы, графики работы и ТО', 'Выполнено'],
            ['Контроль', 'Качество, ТБ, геодезия, приёмка, привязка к ШНК/ШНҚ', 'Выполнено'],
            ['Документы', 'Реестр РД/актов/договоров, нормы РУз, портал документации', 'Выполнено'],
            ['Аналитика', 'KPI портфеля, графики Recharts, экспорт XLSX и печать PDF', 'Выполнено'],
            ['AI-ассистент', 'AI Gateway (5 типов провайдеров), 10 функций, импорт файлов, Гант', 'Выполнено'],
            ['Администрирование', 'Пользователи, RBAC (7 ролей), аудит-логи, снимки БД', 'Выполнено'],
          ],
        },
      },
    ],
  },
  {
    id: 'architecture',
    code: 'DOC-ARC-002',
    title: 'Архитектура решения и слои системы',
    category: 'Архитектура',
    version: '1.0',
    status: 'Действующий',
    audience: 'Архитекторы, разработчики',
    repoPath: 'docs/02_ARCHITECTURE.md',
    summary: 'Full-stack архитектура (React 19 + Express 4 + Cloud SQL PostgreSQL + Firebase Auth + Universal AI Gateway) и серверные формулы пересчёта.',
    sections: [
      {
        heading: '1. Технологический стек',
        table: {
          headers: ['Слой', 'Технологии и назначение'],
          rows: [
            ['Frontend SPA', 'React 19, TypeScript, Vite 8, Tailwind CSS v4, Recharts 3, Lucide Icons'],
            ['Backend API', 'Node.js, Express 4, Zod, Drizzle ORM, TSX (порт 3000)'],
            ['База данных', 'Cloud SQL for PostgreSQL (asia-southeast1), 15 таблиц'],
            ['Аутентификация', 'Firebase Authentication (Google OAuth 2.0 + Bearer JWT)'],
            ['AI Gateway', 'Registry + Adapter: @google/genai, OpenAI-compatible, Anthropic API'],
            ['Обработка файлов', 'xlsx (SheetJS), mammoth (DOCX), проверка magic bytes'],
          ],
        },
      },
      {
        heading: '2. Автоматические серверные пересчёты',
        bullets: [
          'recalculateProjectMetrics(projectId) — взвешенная по длительности готовность и агрегация планового/фактического бюджета из смет.',
          'computeMaterialStatus(...) — автоматическая классификация склада: critical, low_stock, ordered, in_stock.',
          'deviationPercent в модуле «Контроль» — вычисляется на сервере по плановому и фактическому объёму.',
          'calcDuration(startDate, endDate) — календарная длительность работ в днях (минимум 1 день).',
        ],
      },
    ],
  },
  {
    id: 'database',
    code: 'DOC-DB-003',
    title: 'Спецификация базы данных PostgreSQL',
    category: 'Данные',
    version: '1.0',
    status: 'Действующий',
    audience: 'DBA, backend-разработчики',
    repoPath: 'docs/03_DATABASE_SCHEMA.md',
    summary: 'Полный реестр 15 таблиц Drizzle ORM: 12 доменных таблиц управления строительством и 3 таблицы подсистемы AI Gateway.',
    sections: [
      {
        heading: '1. Реестр таблиц (15)',
        table: {
          headers: ['Таблица', 'Назначение', 'Политика удаления'],
          rows: [
            ['users', 'Пользователи Firebase, роли RBAC, статус активности', 'Уникальный uid'],
            ['projects', 'Карточки строительных объектов и агрегаты KPI', 'Уникальный code'],
            ['tasks', 'WBS-задачи, зависимости, вехи, критический путь', 'CASCADE от projects'],
            ['estimates', 'Сметные позиции (BOQ), план/факт сумм', 'CASCADE от projects'],
            ['materials', 'Номенклатура, нормы, остатки, закупки, дефицит', 'CASCADE от projects'],
            ['personnel', 'Бригады, численность, ставки, загрузка', 'SET NULL от projects'],
            ['equipment', 'Спецтехника, наработка, графики и ТО', 'SET NULL от projects'],
            ['inspections', 'Проверки качества, ТБ, геодезии, замечания', 'CASCADE от projects'],
            ['documents', 'Реестр чертежей, смет, актов, договоров, разрешений', 'CASCADE от projects'],
            ['regulations', 'Справочник нормативных документов РУз', 'Уникальный code'],
            ['audit_logs', 'Журнал всех действий пользователей', 'SET NULL от users'],
            ['backup_snapshots', 'Снимки резервного копирования', 'Автономная история'],
            ['ai_providers', 'Провайдеры AI Gateway и зашифрованные ключи', 'Уникальный provider_key'],
            ['ai_feature_config', 'Переключатели и маршрутизация 10 AI-функций', 'Уникальный feature_key'],
            ['ai_request_logs', 'Журнал токенов, задержек, стоимости и ошибок ИИ', 'SET NULL от users/projects'],
          ],
        },
      },
    ],
  },
  {
    id: 'api',
    code: 'DOC-API-004',
    title: 'Спецификация REST API',
    category: 'Интеграции',
    version: '1.0',
    status: 'Действующий',
    audience: 'Разработчики, QA',
    repoPath: 'docs/04_API_REFERENCE.md',
    summary: 'Все маршруты /api/*, авторизация Bearer ID Token, лимиты тел запросов (5 МБ / 32 МБ для AI-файлов) и коды ошибок.',
    sections: [
      {
        heading: '1. Основные группы маршрутов',
        table: {
          headers: ['Группа', 'Эндпоинты', 'Доступ'],
          rows: [
            ['Служебные', 'GET /api/health, GET /api/me, GET /api/bootstrap', 'health открыт; остальные с JWT'],
            ['Проекты', 'POST/PATCH/DELETE /api/projects[/:id]', 'Авторизованные'],
            ['Задачи и Гант', 'POST/PATCH/DELETE /api/tasks[/:id], POST /api/tasks/import', 'Авторизованные'],
            ['Сметы (BOQ)', 'POST/PATCH/DELETE /api/estimates[/:id], POST /api/estimates/import', 'Авторизованные'],
            ['Ресурсы и контроль', '/api/materials, /api/personnel, /api/equipment, /api/inspections', 'Авторизованные'],
            ['Документы и нормы', '/api/documents[/:id], /api/regulations[/:id]', 'Авторизованные'],
            ['Администрирование', 'PATCH /api/users/:id, POST /api/backups', 'users — только admin'],
            ['AI Gateway', 'GET /api/ai/config, POST /api/ai/ask, PATCH /api/ai/providers/:key, POST /api/ai/test/:key', 'Настройки/тесты — только admin'],
          ],
        },
      },
    ],
  },
  {
    id: 'ai',
    code: 'DOC-AI-005',
    title: 'AI Gateway и мультимодальный импорт файлов',
    category: 'Искусственный интеллект',
    version: '1.0',
    status: 'Действующий',
    audience: 'Администраторы ИИ, инженеры ПТО',
    repoPath: 'docs/05_AI_GATEWAY_AND_IMPORT.md',
    summary: 'Подключение Gemini / OpenAI / Anthropic / xAI / Custom, шифрование ключей, загрузка JPG/PNG/PDF/DOCX/XLSX/CSV и генерация Гант-графиков.',
    sections: [
      {
        heading: '1. Поддерживаемые форматы файлов (до 3 файлов × 8 МБ)',
        table: {
          headers: ['Формат', 'Расширения', 'Метод обработки', 'Проверка подлинности'],
          rows: [
            ['Изображения', '.jpg, .jpeg, .png', 'Нативный multimodal block (все провайдеры с vision)', 'JPEG FF D8 FF / PNG 89 50 4E 47'],
            ['PDF-документы', '.pdf', 'Нативный document block (Gemini / Anthropic)', 'Заголовок %PDF-'],
            ['Microsoft Word', '.docx', 'Извлечение текста mammoth (до 38 000 симв.)', 'ZIP PK\\x03\\x04'],
            ['Excel / CSV', '.xlsx, .xls, .csv', 'До 5 листов по 250 строк в CSV (xlsx)', 'ZIP / OLE / проверка UTF-8'],
          ],
        },
      },
      {
        heading: '2. Принципы надёжности и приватности',
        bullets: [
          'Встроенный GEMINI_API_KEY хранится только на сервере; запросы выполняются со store: false.',
          'Ключи сторонних провайдеров шифруются алгоритмом AES-256-GCM с ключом AI_VAULT_SECRET и не возвращаются в браузер.',
          'Флаг allowExternalData отключает отправку конфиденциальных сумм, названий и файлов внешним моделям.',
          'Предложенный ИИ график Ганта всегда является черновиком — запись в БД выполняется только после нажатия «Импортировать в Планирование».',
        ],
      },
    ],
  },
  {
    id: 'security',
    code: 'DOC-SEC-006',
    title: 'Безопасность и матрица доступа RBAC',
    category: 'Безопасность',
    version: '1.0',
    status: 'Действующий',
    audience: 'ИБ-специалисты, администраторы',
    repoPath: 'docs/06_SECURITY_AND_RBAC.md',
    summary: 'Аутентификация Firebase, серверная проверка ролей, матрица RBAC для 7 строительных ролей и защита от SQLi, XSS, SSRF и подмены файлов.',
    sections: [
      {
        heading: '1. Матрица доступа RBAC (RW — полный, R — чтение, — ограничено)',
        table: {
          headers: ['Модуль', 'Админ', 'РП', 'ПТО', 'Сметчик', 'Прораб', 'Снабж.', 'Бухг.'],
          rows: [
            ['Проекты', 'RW', 'RW', 'R', 'R', 'R', 'R', 'R'],
            ['Планирование', 'RW', 'RW', 'RW', 'R', 'RW', 'R', '—'],
            ['Смета', 'RW', 'RW', 'R', 'RW', '—', 'R', 'RW'],
            ['Материалы', 'RW', 'R', 'R', 'R', 'RW', 'RW', 'R'],
            ['Персонал', 'RW', 'RW', 'R', 'R', 'RW', '—', 'R'],
            ['Техника', 'RW', 'RW', 'R', 'R', 'RW', 'R', 'R'],
            ['Контроль', 'RW', 'RW', 'RW', '—', 'RW', '—', '—'],
            ['Документы', 'RW', 'RW', 'RW', 'RW', 'R', 'RW', 'R'],
            ['Аналитика', 'RW', 'R', 'R', 'R', '—', 'R', 'R'],
            ['AI-ассистент', 'RW', 'R', 'R', 'R', 'R', 'R', 'R'],
            ['Администр.', 'RW', '—', '—', '—', '—', '—', '—'],
          ],
        },
      },
      {
        heading: '2. Защитные механизмы',
        bullets: [
          'Параметризованные запросы Drizzle ORM исключают SQL-инъекции.',
          'Валидация всех входящих payload через Zod на стороне сервера.',
          'Защита от SSRF при настройке пользовательских endpoint-ов AI (блокировка link-local и metadata IP).',
          'Сквозной аудит операций в audit_logs и ai_request_logs без записи сырых API-ключей и файлов.',
        ],
      },
    ],
  },
  {
    id: 'user-guide',
    code: 'DOC-USR-007',
    title: 'Руководство пользователя',
    category: 'Эксплуатация',
    version: '1.0',
    status: 'Действующий',
    audience: 'Все пользователи системы',
    repoPath: 'docs/07_USER_GUIDE.md',
    summary: 'Пошаговый сценарий работы со всеми 11 модулями, переключением языков/валют/тем, импортом файлов в AI-ассистенте и выгрузкой отчётности.',
    sections: [
      {
        heading: '1. Базовый рабочий сценарий',
        bullets: [
          'Войдите через Google (при блокировке popup во встроенном предпросмотре используйте «Альтернативный вход» или новую вкладку).',
          'Выберите конкретный объект в выпадающем списке сверху или работайте в режиме портфеля.',
          'Используйте переключатели валюты (UZS/USD/EUR), языка (RU/UZ/EN/TR) и темы оформления.',
          'Для анализа смет/чертежей перейдите в «AI-ассистент», перетащите файлы (JPG/PNG/PDF/DOCX/XLSX/CSV) и включите опцию «Построить график и диаграмму».',
          'Для выгрузки отчётности используйте кнопки «Экспорт XLSX» и «Печать / PDF» в модуле «Аналитика».',
        ],
      },
    ],
  },
  {
    id: 'ops',
    code: 'DOC-OPS-008',
    title: 'Развёртывание, секреты и диагностика',
    category: 'Эксплуатация',
    version: '1.0',
    status: 'Действующий',
    audience: 'DevOps, системные администраторы',
    repoPath: 'docs/08_DEPLOYMENT_AND_OPERATIONS.md',
    summary: 'Переменные окружения (.env.example), команды миграции/сборки, резервное копирование и типовые сценарии устранения неполадок.',
    sections: [
      {
        heading: '1. Ключевые переменные окружения',
        table: {
          headers: ['Переменная', 'Обязательность', 'Назначение'],
          rows: [
            ['GEMINI_API_KEY', 'Обязательно', 'Встроенный серверный ключ Gemini API'],
            ['SQL_HOST / USER / PASSWORD / DB_NAME', 'Обязательно', 'Параметры пула Cloud SQL PostgreSQL'],
            ['AI_VAULT_SECRET', 'Рекомендуется', 'Мастер-ключ постоянного шифрования сторонних AI-ключей'],
            ['OPENAI_API_KEY / ANTHROPIC_API_KEY / XAI_API_KEY', 'Опционально', 'Ключи внешних провайдеров через окружение'],
            ['CUSTOM_AI_BASE_URL / CUSTOM_AI_API_KEY', 'Опционально', 'Адрес и ключ локальной или корпоративной модели'],
          ],
        },
      },
      {
        heading: '2. Диагностика типовых ситуаций',
        bullets: [
          'auth/popup-closed-by-user — нажмите «Альтернативный вход» (redirect) или откройте приложение в новой вкладке.',
          '403 при передаче файла внешнему провайдеру — включите allowExternalData в настройках AI Gateway или выберите Gemini.',
          'Сброс сохранённых сторонних ключей после рестарта — задайте постоянную переменную AI_VAULT_SECRET.',
        ],
      },
    ],
  },
  {
    id: 'regulations',
    code: 'DOC-REG-009',
    title: 'Нормативная база Республики Узбекистан',
    category: 'Нормативы',
    version: '1.0',
    status: 'Справочно-рабочий',
    audience: 'Инженеры ПТО, технадзор, юристы',
    repoPath: 'docs/09_UZ_REGULATIONS_REGISTER.md',
    summary: 'Свод применяемых норм РУз (ЗРУ-676, ШНК, ШНҚ, O‘z DSt, СПДС, ГОСТ 34.602-2020) с указанием статуса обязательности и порядка актуализации.',
    sections: [
      {
        heading: '1. Реестр базовых актов и стандартов',
        table: {
          headers: ['Код', 'Документ', 'Статус', 'Область применения'],
          rows: [
            ['ЗРУ-676', 'Градостроительный кодекс Республики Узбекистан', 'mandatory', 'Экспертиза, разрешения, надзор'],
            ['ШНК 3.01.01-22', 'Организация строительного производства', 'mandatory', 'Календарное планирование, ПОС/ППР'],
            ['ШНК 3.01.02-23', 'Техника безопасности в строительстве', 'mandatory', 'Охрана труда и ТБ'],
            ['ШНҚ 3.01.03-24', 'Геодезические работы в строительстве', 'mandatory', 'Разбивка и исполнительные схемы'],
            ['ШНК 3.01.04-19', 'Приёмка завершённых строительством объектов', 'mandatory', 'Комиссии и ввод в эксплуатацию'],
            ['O‘z DSt', 'Национальные стандарты РУз', 'reference', 'Материалы и испытания'],
            ['ГОСТ 34.602-2020', 'Техническое задание на АС', 'verify_edition', 'Основа структуры ТЗ-ПУС-001'],
            ['СПДС / ГОСТ Р 21', 'Система проектной документации', 'verify_edition', 'Оформление рабочей документации'],
          ],
        },
      },
    ],
  },
];

export function serializeDocToMarkdown(doc: SystemDocEntry): string {
  const lines: string[] = [
    `# ${doc.code} — ${doc.title}`,
    '',
    `- **Категория:** ${doc.category}`,
    `- **Версия:** ${doc.version}`,
    `- **Статус:** ${doc.status}`,
    `- **Аудитория:** ${doc.audience}`,
    `- **Файл в репозитории:** ${doc.repoPath}`,
    '',
    doc.summary,
    '',
  ];

  for (const sec of doc.sections) {
    lines.push(`## ${sec.heading}`, '');
    if (sec.paragraphs) {
      for (const p of sec.paragraphs) lines.push(p, '');
    }
    if (sec.bullets) {
      for (const b of sec.bullets) lines.push(`- ${b}`);
      lines.push('');
    }
    if (sec.table) {
      lines.push(`| ${sec.table.headers.join(' | ')} |`);
      lines.push(`| ${sec.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of sec.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}
