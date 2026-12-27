# DOC-DB-003 — Спецификация базы данных PostgreSQL

| Реквизит | Значение |
|---|---|
| **Код документа** | DOC-DB-003 |
| **Версия** | 1.0 |
| **СУБД** | Cloud SQL for PostgreSQL (регион `asia-southeast1`) |
| **ORM** | Drizzle ORM (`src/db/schema.ts`) |
| **Количество таблиц** | 15 (12 основных + 3 AI Gateway) |

---

## 1. Общая ER-схема связей

```mermaid
erDiagram
  USERS ||--o{ PROJECTS : creates
  USERS ||--o{ AUDIT_LOGS : performs
  USERS ||--o{ AI_REQUEST_LOGS : initiates
  PROJECTS ||--o{ TASKS : contains
  PROJECTS ||--o{ ESTIMATES : contains
  PROJECTS ||--o{ MATERIALS : allocates
  PROJECTS ||--o{ PERSONNEL : assigns
  PROJECTS ||--o{ EQUIPMENT : deploys
  PROJECTS ||--o{ INSPECTIONS : tracks
  PROJECTS ||--o{ DOCUMENTS : stores
  PROJECTS ||--o{ AI_REQUEST_LOGS : scopes
```

---

## 2. Описание таблиц

### 2.1. `users` — Пользователи и роли
| Колонка | Тип | Ограничения | Описание |
|---|---|---|---|
| `id` | `serial` | PK | Внутренний идентификатор |
| `uid` | `text` | NOT NULL, UNIQUE | Firebase Auth UID |
| `email` | `text` | NOT NULL | Электронная почта |
| `display_name` | `text` | NOT NULL, default `''` | Имя пользователя |
| `photo_url` | `text` | NOT NULL, default `''` | URL аватара |
| `role` | `text` | NOT NULL, default `'project_manager'` | Роль RBAC (7 значений) |
| `department` | `text` | NOT NULL | Подразделение |
| `is_active` | `boolean` | NOT NULL, default `true` | Признак активности учётной записи |
| `last_login_at` | `timestamp` | default `now()` | Последний вход |
| `created_at` | `timestamp` | default `now()` | Дата регистрации |

### 2.2. `projects` — Строительные проекты
Ключевые поля: `id` (PK), `code` (UNIQUE), `name`, `location`, `region`, `project_type`, `client_name`, `manager_name`, `status` (`planning`/`in_progress`/`on_hold`/`completed`), `currency` (`UZS`/`USD`/`EUR`), `planned_budget`, `actual_spent`, `progress_percent`, `start_date`, `end_date`, `image_url`, `description`, `created_by_user_id` (FK -> `users.id`, `ON DELETE SET NULL`), `created_at`, `updated_at`.

### 2.3. `tasks` — Календарный план и диаграмма Ганта
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE CASCADE`), `code` (WBS), `title`, `phase`, `assignee_name`, `start_date`, `end_date`, `duration_days`, `progress_percent`, `dependency_task_id`, `dependency_type` (`FS`/`SS`/`FF`), `is_milestone`, `is_critical`, `status` (`not_started`/`in_progress`/`delayed`/`completed`), `sort_order`, `created_at`, `updated_at`.

### 2.4. `estimates` — Сметные позиции (BOQ)
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE CASCADE`), `code`, `category`, `title`, `unit`, `planned_qty`, `actual_qty`, `unit_rate`, `planned_total`, `actual_total`, `notes`, `created_at`, `updated_at`.

### 2.5. `materials` — Материалы и склад
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE CASCADE`), `sku`, `name`, `category`, `unit`, `norm_per_unit`, `required_qty`, `stock_qty`, `procured_qty`, `min_stock_qty`, `unit_price`, `supplier`, `warehouse_location`, `status` (`in_stock`/`low_stock`/`ordered`/`critical`), `created_at`, `updated_at`.

### 2.6. `personnel` — Персонал и бригады
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE SET NULL`), `full_name`, `crew_name`, `trade_role`, `headcount`, `phone`, `daily_rate`, `utilization_percent`, `logged_hours`, `planned_hours`, `status` (`active`/`standby`/`on_leave`), `created_at`, `updated_at`.

### 2.7. `equipment` — Строительная техника
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE SET NULL`), `inventory_code` (UNIQUE), `name`, `category`, `model`, `operator_name`, `hourly_rate`, `operating_hours`, `utilization_percent`, `schedule_start`, `schedule_end`, `next_maintenance_date`, `status` (`operational`/`deployed`/`maintenance`/`idle`), `created_at`, `updated_at`.

### 2.8. `inspections` — Контроль качества, ТБ и геодезия
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE CASCADE`), `code`, `title`, `inspection_type` (`quality`/`safety`/`geodesy`/`acceptance`), `norm_reference`, `planned_volume`, `actual_volume`, `unit`, `deviation_percent`, `severity` (`low`/`medium`/`high`/`critical`), `inspector_name`, `responsible_name`, `due_date`, `status` (`open`/`in_review`/`resolved`), `remarks`, `created_at`, `updated_at`.

### 2.9. `documents` — Реестр проектной документации
Ключевые поля: `id` (PK), `project_id` (FK -> `projects.id`, `ON DELETE CASCADE`), `code`, `title`, `doc_type` (`drawing`/`estimate`/`act`/`contract`/`protocol`/`permit`), `version`, `author_name`, `file_size_label`, `file_format`, `status` (`draft`/`approved`/`archived`), `summary`, `document_date`, `created_at`.

### 2.10. `regulations` — Нормативная база РУз
Ключевые поля: `id` (PK), `code` (UNIQUE), `title`, `authority`, `edition_year`, `jurisdiction`, `category`, `applicability_status` (`mandatory`/`reference`/`verify_edition`), `notes`, `created_at`.

### 2.11. `audit_logs` — Журнал аудита
Ключевые поля: `id` (PK), `user_id` (FK -> `users.id`, `ON DELETE SET NULL`), `user_email`, `user_role`, `action`, `module`, `entity_type`, `entity_id`, `details`, `created_at`.

### 2.12. `backup_snapshots` — Снимки резервного копирования
Ключевые поля: `id` (PK), `label`, `created_by_email`, `record_counts_json`, `size_bytes`, `status`, `created_at`.

### 2.13. `ai_providers` — Провайдеры AI Gateway
Ключевые поля: `id` (PK), `provider_key` (UNIQUE: `gemini`, `openai`, `anthropic`, `xai`, `custom`), `display_name`, `adapter_type`, `base_url`, `default_model`, `available_models_json`, `encrypted_api_key` (AES-256-GCM, не отдаётся клиенту), `key_mask`, `is_enabled`, `is_default`, `temperature`, `max_tokens`, `timeout_ms`, `allow_external_data`, `cost_per_1k_input_usd`, `cost_per_1k_output_usd`, `updated_at`.

### 2.14. `ai_feature_config` — Конфигурация 10 AI-функций
Ключевые поля: `id` (PK), `feature_key` (UNIQUE), `label_ru`, `is_enabled`, `preferred_provider_key`, `preferred_model`, `system_prompt_override`, `updated_at`.

### 2.15. `ai_request_logs` — Журнал AI-запросов и стоимости
Ключевые поля: `id` (PK), `user_id` (FK -> `users.id`, `ON DELETE SET NULL`), `user_email`, `provider_key`, `model`, `feature_key`, `project_id` (FK -> `projects.id`, `ON DELETE SET NULL`), `prompt_preview`, `response_text`, `input_tokens`, `output_tokens`, `estimated_cost_usd`, `latency_ms`, `status` (`success`/`error`/`timeout`), `error_message`, `created_at`.

---

## 3. Политика ссылочной целостности

- Удаление объекта в `projects` каскадно удаляет связанные `tasks`, `estimates`, `materials`, `inspections` и `documents`.
- Для исторических и общих записей (`personnel`, `equipment`, `audit_logs`, `ai_request_logs`) используется `ON DELETE SET NULL` с сохранением аудит-следа.
- Уникальные ограничения (`uid`, `projects.code`, `equipment.inventory_code`, `regulations.code`, `ai_providers.provider_key`, `ai_feature_config.feature_key`) обрабатываются сервером с возвратом `HTTP 409 Conflict`.
