# DOC-API-004 — Спецификация REST API

| Реквизит | Значение |
|---|---|
| **Код документа** | DOC-API-004 |
| **Версия** | 1.0 |
| **Базовый префикс** | `/api` |
| **Формат обмена** | `application/json; charset=utf-8` |
| **Аутентификация** | `Authorization: Bearer <Firebase ID Token>` (кроме `/api/health`) |

---

## 1. Общие правила и лимиты

- Все маршруты `/api/*`, кроме `GET /api/health`, защищены цепочкой `requireAuth` → `attachAppUser`.
- Глобальный лимит тела запроса: **5 MB**.
- Маршрут `POST /api/ai/ask` имеет выделенный лимит **32 MB** для передачи до 3 вложений (макс. 8 MB исходного файла каждое).
- Валидация всех входящих payload выполняется схемами **Zod**.

### Стандартные HTTP-коды
| Код | Значение |
|---|---|
| `200` / `201` | Успешное выполнение / запись создана |
| `400` | Ошибка валидации, неподдерживаемый формат или некорректный ID |
| `401` | Отсутствует или недействителен Firebase ID Token |
| `403` | Недостаточно прав (только `admin`), отключённая AI-функция или запрет `allowExternalData` |
| `404` | Запись не найдена |
| `409` | Конфликт уникальности (код проекта, инвентарный номер, код норматива) |
| `502` | Ошибка внешнего AI-провайдера или таймаут |
| `503` | Нет активных AI-провайдеров |

---

## 2. Служебные маршруты

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/health` | Проверка доступности (`{ ok: true, service: "CONSTRIX" }`, без авторизации) |
| `GET` | `/api/me` | Профиль текущего пользователя и первичная инициализация данных |
| `GET` | `/api/bootstrap` | Полный снимок рабочего пространства (проекты, задачи, сметы, материалы, персонал, техника, проверки, документы, нормы, пользователи, аудит-логи, бэкапы) |

---

## 3. Проектные и ресурсные маршруты

| Домен | Методы и пути | Особенности |
|---|---|---|
| **Проекты** | `POST /api/projects`, `PATCH /api/projects/:id`, `DELETE /api/projects/:id` | Аудит `CREATE`/`UPDATE`/`DELETE` |
| **Задачи (Гант)** | `POST /api/tasks`, `POST /api/tasks/import`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id` | Автоматический расчёт `durationDays`, статуса `completed` при 100%, `recalculateProjectMetrics`; `/import` принимает до 100 задач и связывает `dependencyCode` |
| **Сметы (BOQ)** | `POST /api/estimates`, `POST /api/estimates/import`, `PATCH /api/estimates/:id`, `DELETE /api/estimates/:id` | Пересчёт `plannedTotal`/`actualTotal` и бюджета проекта; `/import` принимает до 200 позиций |
| **Материалы** | `POST /api/materials`, `PATCH /api/materials/:id`, `DELETE /api/materials/:id` | Автоматический пересчёт складского статуса дефицита |
| **Персонал** | `POST /api/personnel`, `PATCH /api/personnel/:id`, `DELETE /api/personnel/:id` | Учёт бригад, численности, ставок и выработки |
| **Техника** | `POST /api/equipment`, `PATCH /api/equipment/:id`, `DELETE /api/equipment/:id` | Уникальный `inventoryCode`, график работ и дата ТО |
| **Контроль** | `POST /api/inspections`, `PATCH /api/inspections/:id`, `DELETE /api/inspections/:id` | Автоматический расчёт `deviationPercent` |
| **Документы** | `POST /api/documents`, `PATCH /api/documents/:id`, `DELETE /api/documents/:id` | Классификация по 6 типам и версионирование |
| **Нормативы** | `POST /api/regulations`, `DELETE /api/regulations/:id` | Уникальный `code`, статус применимости |

---

## 4. Администрирование

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| `PATCH` | `/api/users/:id` | Только `admin` | Изменение роли, подразделения или активности (`isActive`) |
| `POST` | `/api/backups` | Авторизованные | Создание снимка количества записей по всем основным таблицам |

---

## 5. AI Gateway API

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| `GET` | `/api/ai/config` | Авторизованные | Список провайдеров (без расшифрованных ключей), 10 AI-функций, последние 60 логов и сводка расходов |
| `PATCH` | `/api/ai/providers/:providerKey` | Только `admin` | Обновление параметров, `baseUrl`, `allowExternalData`, смена основного провайдера, сохранение зашифрованного ключа (только для внешних провайдеров) |
| `DELETE` | `/api/ai/providers/:providerKey/key` | Только `admin` | Удаление сохранённого ключа из vault (кроме `gemini`) |
| `PATCH` | `/api/ai/features/:featureKey` | Только `admin` | Включение/отключение функции, маршрутизация на провайдера/модель, переопределение системного промпта |
| `POST` | `/api/ai/test/:providerKey` | Только `admin` | Диагностический запрос к выбранному провайдеру с измерением задержки |
| `POST` | `/api/ai/ask` | Авторизованные | Выполнение AI-анализа с живым срезом БД, файлами и генерацией структурированных Гант-графиков и диаграмм |

### Пример запроса `POST /api/ai/ask`
```json
{
  "featureKey": "schedule_planning",
  "prompt": "Проанализируй прикреплённую смету и построй календарный график работ.",
  "projectId": 1,
  "providerKey": "gemini",
  "language": "ru",
  "buildSchedule": true,
  "attachments": [
    {
      "name": "BOQ_Tashkent.xlsx",
      "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "dataBase64": "<base64>"
    }
  ]
}
```

### Ключевые поля ответа `POST /api/ai/ask`
```json
{
  "answer": "Структурированный текстовый анализ...",
  "providerKey": "gemini",
  "providerName": "Gemini (Встроенный)",
  "model": "gemini-helium",
  "inputTokens": 1240,
  "outputTokens": 680,
  "estimatedCostUsd": 0.000396,
  "latencyMs": 2840,
  "advisoryOnly": true,
  "verifiedMetrics": { "projectsCount": 1, "budgetVariancePct": -2.4, "dataScopeSent": "full" },
  "attachments": [{ "name": "BOQ_Tashkent.xlsx", "kind": "excel", "sizeBytes": 48120 }],
  "proposedSchedule": [{ "code": "1.1", "title": "...", "startDate": "2027-01-10", "endDate": "2027-02-05", "durationDays": 27 }],
  "proposedChart": { "title": "План / Факт", "chartType": "bar", "unit": "UZS", "primaryLabel": "План", "data": [] }
}
```
