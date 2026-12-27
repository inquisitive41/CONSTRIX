# DOC-ARC-002 — Архитектура системы

| Реквизит | Значение |
|---|---|
| **Код документа** | DOC-ARC-002 |
| **Версия** | 1.0 |
| **Статус** | Действующий |
| **Дата** | 2026-12-27 |

---

## 1. Архитектурный обзор

CONSTRIX реализован как полнофункциональное веб-приложение (Single Page Application + Backend API Server) на едином порту `3000`:

```mermaid
flowchart LR
  User["Браузер пользователя\n(React 19 + Vite + Recharts)"]
  FB["Firebase Authentication\n(Google OAuth 2.0)"]
  API["Express 4 Server\n(server.ts, порт 3000)"]
  AuthMW["Auth Middleware\n(Firebase Admin SDK)"]
  DB[("Cloud SQL PostgreSQL\n(15 таблиц, Drizzle ORM)")]
  AIGW["Universal AI Gateway\n(src/lib/ai-gateway.ts)"]
  Att["Attachment Processor\n(mammoth / xlsx / magic bytes)"]
  ExtAI["Провайдеры ИИ\nGemini / OpenAI / Anthropic / xAI / Local"]

  User -->|Google Sign-In| FB
  User -->|REST JSON + Bearer ID Token| API
  API --> AuthMW
  AuthMW -->|Проверка JWT| FB
  API --> DB
  API --> Att
  API --> AIGW
  AIGW --> ExtAI
```

## 2. Режимы исполнения

- **Разработка (`npm run dev`):** `tsx server.ts` поднимает Express-сервер с подключённым `vite.middlewares` (`middlewareMode: true`), обслуживающим клиентский SPA без отдельного прокси.
- **Промышленный режим (`NODE_ENV=production`):** Express раздаёт статическую сборку из `dist/` и обрабатывает SPA-маршруты возвратом `dist/index.html`, сохраняя единый origin для API и интерфейса.

## 3. Структура исходного кода

```text
/
├── server.ts                         # Точка входа backend, REST API, AI Gateway endpoints, Vite/static mount
├── package.json                      # Скрипты запуска, сборки, проверки типов и зависимости
├── tsconfig.json                     # Конфигурация TypeScript (ES2022, bundler)
├── vite.config.ts                    # Сборка Vite + React + Tailwind v4
├── .env.example                      # Шаблон переменных окружения (без секретов)
├── docs/                             # Комплект проектной и эксплуатационной документации
└── src/
    ├── main.tsx                      # Точка входа React SPA
    ├── App.tsx                       # Каркас приложения, авторизация, навигация, состояние, apiMutate
    ├── index.css                     # Токены светлой/тёмной тем (Swiss + Neumorphism, Tailwind v4)
    ├── types.ts                      # Общие TypeScript-интерфейсы домена и AI-контрактов
    ├── i18n.ts                       # Словари локализации (ru, uz, en, tr)
    ├── db/
    │   ├── schema.ts                 # Декларативная схема PostgreSQL (Drizzle ORM, 15 таблиц)
    │   ├── index.ts                  # Пул подключений pg к Cloud SQL
    │   ├── drizzle.config.ts         # Конфигурация миграций drizzle-kit
    │   └── seed.ts                   # Идемпотентная начальная загрузка демо-проектов, норм РУз и AI-провайдеров
    ├── middleware/
    │   └── auth.ts                   # Проверка Firebase ID Token (requireAuth)
    ├── lib/
    │   ├── firebase.ts               # Клиентская инициализация Firebase Auth (popup + redirect fallback)
    │   ├── firebase-admin.ts         # Серверная инициализация Firebase Admin SDK
    │   ├── ai-gateway.ts             # Универсальный AI Gateway, реестр адаптеров, шифрование ключей AES-256-GCM
    │   ├── ai-attachments.ts         # Валидация сигнатур и извлечение данных JPG/PNG/PDF/DOCX/XLSX/CSV
    │   ├── format.ts                 # Форматирование валют (UZS/USD/EUR), дат, чисел, статусов
    │   ├── export.ts                 # Экспорт портфеля в XLSX, парсинг импортируемых смет, выгрузка карточек
    │   └── system-docs.ts            # Встроенный каталог технической документации для портала в модуле «Документы»
    └── components/
        ├── UiPrimitives.tsx          # Переиспользуемые компоненты (SectionHeader, StatTile, Modal, Field)
        ├── AnalyticsView.tsx         # Аналитический дашборд и экспорт отчётов
        ├── ProjectsView.tsx          # Управление объектами строительства
        ├── PlanningGanttView.tsx     # Календарно-сетевое планирование и диаграмма Ганта
        ├── EstimatesView.tsx         # Сметы, BOQ и импорт Excel/CSV
        ├── MaterialsView.tsx         # Склад, нормы и дефицит материалов
        ├── PersonnelView.tsx         # Бригады, загрузка и табели часов
        ├── EquipmentView.tsx         # Техника, графики и ТО
        ├── ControlView.tsx           # Контроль качества, ТБ, геодезия и замечания
        ├── DocumentsView.tsx         # Документы, реестр норм РУз и портал документации системы
        ├── AiAssistantView.tsx       # Интерфейс AI-ассистента, настройки шлюза и журнал расходов
        ├── AiVisualOutputs.tsx       # Рендер предложенного AI Гант-графика и Recharts-диаграмм
        └── AdministrationView.tsx    # Пользователи, матрица RBAC, аудит и резервные копии
```

## 4. Автоматические расчёты на стороне сервера

- **`recalculateProjectMetrics(projectId)`** вызывается после каждого создания, изменения, удаления или импорта задач (`tasks`) и сметных позиций (`estimates`):
  - `progressPercent` — средневзвешенный процент готовности по длительности задач (`durationDays`).
  - `plannedBudget` / `actualSpent` — агрегация сумм `plannedTotal` и `actualTotal` из таблицы `estimates` (если позиции присутствуют).
- **`computeMaterialStatus(...)`** автоматически вычисляет статус позиции склада (`critical`, `low_stock`, `ordered`, `in_stock`) на основании остатка, неснижаемого запаса, потребности и закупленного объёма.
- **`deviationPercent`** в инспекциях вычисляется на сервере как `((actualVolume - plannedVolume) / plannedVolume) * 100`.
- **`calcDuration(startDate, endDate)`** вычисляет календарную длительность работ в днях (минимум `1`).

## 5. Принципы расширяемости AI Gateway

AI Gateway реализует паттерн **Registry + Adapter**: каждый провайдер связывается с адаптером через `adapterType` (`gemini_sdk`, `openai_compatible`, `anthropic_messages`). Подключение нового протокола выполняется регистрацией обработчика через `registerAiAdapter(adapter)` без изменения бизнес-логики модулей системы.
