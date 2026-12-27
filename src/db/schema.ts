import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  photoUrl: text('photo_url').notNull().default(''),
  role: text('role').notNull().default('project_manager'),
  department: text('department').notNull().default('Управление проектами'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  region: text('region').notNull(),
  projectType: text('project_type').notNull(),
  clientName: text('client_name').notNull(),
  managerName: text('manager_name').notNull(),
  status: text('status').notNull().default('in_progress'),
  currency: text('currency').notNull().default('UZS'),
  plannedBudget: doublePrecision('planned_budget').notNull().default(0),
  actualSpent: doublePrecision('actual_spent').notNull().default(0),
  progressPercent: doublePrecision('progress_percent').notNull().default(0),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  description: text('description').notNull().default(''),
  createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  phase: text('phase').notNull(),
  assigneeName: text('assignee_name').notNull().default(''),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  durationDays: integer('duration_days').notNull().default(7),
  progressPercent: doublePrecision('progress_percent').notNull().default(0),
  dependencyTaskId: integer('dependency_task_id'),
  dependencyType: text('dependency_type').notNull().default('FS'),
  isMilestone: boolean('is_milestone').notNull().default(false),
  isCritical: boolean('is_critical').notNull().default(false),
  status: text('status').notNull().default('not_started'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const estimates = pgTable('estimates', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  unit: text('unit').notNull(),
  plannedQty: doublePrecision('planned_qty').notNull().default(0),
  actualQty: doublePrecision('actual_qty').notNull().default(0),
  unitRate: doublePrecision('unit_rate').notNull().default(0),
  plannedTotal: doublePrecision('planned_total').notNull().default(0),
  actualTotal: doublePrecision('actual_total').notNull().default(0),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  unit: text('unit').notNull(),
  normPerUnit: doublePrecision('norm_per_unit').notNull().default(1),
  requiredQty: doublePrecision('required_qty').notNull().default(0),
  stockQty: doublePrecision('stock_qty').notNull().default(0),
  procuredQty: doublePrecision('procured_qty').notNull().default(0),
  minStockQty: doublePrecision('min_stock_qty').notNull().default(0),
  unitPrice: doublePrecision('unit_price').notNull().default(0),
  supplier: text('supplier').notNull().default(''),
  warehouseLocation: text('warehouse_location').notNull().default(''),
  status: text('status').notNull().default('in_stock'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const personnel = pgTable('personnel', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  crewName: text('crew_name').notNull(),
  tradeRole: text('trade_role').notNull(),
  headcount: integer('headcount').notNull().default(1),
  phone: text('phone').notNull().default(''),
  dailyRate: doublePrecision('daily_rate').notNull().default(0),
  utilizationPercent: doublePrecision('utilization_percent').notNull().default(0),
  loggedHours: doublePrecision('logged_hours').notNull().default(0),
  plannedHours: doublePrecision('planned_hours').notNull().default(160),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const equipment = pgTable('equipment', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  inventoryCode: text('inventory_code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  model: text('model').notNull().default(''),
  operatorName: text('operator_name').notNull().default(''),
  hourlyRate: doublePrecision('hourly_rate').notNull().default(0),
  operatingHours: doublePrecision('operating_hours').notNull().default(0),
  utilizationPercent: doublePrecision('utilization_percent').notNull().default(0),
  scheduleStart: text('schedule_start').notNull().default(''),
  scheduleEnd: text('schedule_end').notNull().default(''),
  nextMaintenanceDate: text('next_maintenance_date').notNull().default(''),
  status: text('status').notNull().default('deployed'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const inspections = pgTable('inspections', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull(),
  title: text('title').notNull(),
  inspectionType: text('inspection_type').notNull().default('quality'),
  normReference: text('norm_reference').notNull().default(''),
  plannedVolume: doublePrecision('planned_volume').notNull().default(0),
  actualVolume: doublePrecision('actual_volume').notNull().default(0),
  unit: text('unit').notNull().default('м³'),
  deviationPercent: doublePrecision('deviation_percent').notNull().default(0),
  severity: text('severity').notNull().default('medium'),
  inspectorName: text('inspector_name').notNull().default(''),
  responsibleName: text('responsible_name').notNull().default(''),
  dueDate: text('due_date').notNull(),
  status: text('status').notNull().default('open'),
  remarks: text('remarks').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  title: text('title').notNull(),
  docType: text('doc_type').notNull().default('drawing'),
  version: text('version').notNull().default('1.0'),
  authorName: text('author_name').notNull().default(''),
  fileSizeLabel: text('file_size_label').notNull().default('1.2 MB'),
  fileFormat: text('file_format').notNull().default('PDF'),
  status: text('status').notNull().default('approved'),
  summary: text('summary').notNull().default(''),
  documentDate: text('document_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const regulations = pgTable('regulations', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  authority: text('authority').notNull(),
  editionYear: text('edition_year').notNull(),
  jurisdiction: text('jurisdiction').notNull().default('Республика Узбекистан'),
  category: text('category').notNull(),
  applicabilityStatus: text('applicability_status').notNull().default('mandatory'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  userEmail: text('user_email').notNull(),
  userRole: text('user_role').notNull(),
  action: text('action').notNull(),
  module: text('module').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull().default(''),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const backupSnapshots = pgTable('backup_snapshots', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  createdByEmail: text('created_by_email').notNull(),
  recordCountsJson: text('record_counts_json').notNull(),
  sizeBytes: integer('size_bytes').notNull().default(0),
  status: text('status').notNull().default('completed'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const aiProviders = pgTable('ai_providers', {
  id: serial('id').primaryKey(),
  providerKey: text('provider_key').notNull().unique(),
  displayName: text('display_name').notNull(),
  adapterType: text('adapter_type').notNull(),
  baseUrl: text('base_url').notNull().default(''),
  defaultModel: text('default_model').notNull(),
  availableModelsJson: text('available_models_json').notNull().default('[]'),
  encryptedApiKey: text('encrypted_api_key').notNull().default(''),
  keyMask: text('key_mask').notNull().default(''),
  isEnabled: boolean('is_enabled').notNull().default(true),
  isDefault: boolean('is_default').notNull().default(false),
  temperature: doublePrecision('temperature').notNull().default(0.2),
  maxTokens: integer('max_tokens').notNull().default(2048),
  timeoutMs: integer('timeout_ms').notNull().default(25000),
  allowExternalData: boolean('allow_external_data').notNull().default(false),
  costPer1kInputUsd: doublePrecision('cost_per_1k_input_usd').notNull().default(0),
  costPer1kOutputUsd: doublePrecision('cost_per_1k_output_usd').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const aiFeatureConfig = pgTable('ai_feature_config', {
  id: serial('id').primaryKey(),
  featureKey: text('feature_key').notNull().unique(),
  labelRu: text('label_ru').notNull(),
  isEnabled: boolean('is_enabled').notNull().default(true),
  preferredProviderKey: text('preferred_provider_key'),
  preferredModel: text('preferred_model'),
  systemPromptOverride: text('system_prompt_override').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const aiRequestLogs = pgTable('ai_request_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  userEmail: text('user_email').notNull(),
  providerKey: text('provider_key').notNull(),
  model: text('model').notNull(),
  featureKey: text('feature_key').notNull(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  promptPreview: text('prompt_preview').notNull().default(''),
  responseText: text('response_text').notNull().default(''),
  inputTokens: integer('input_tokens').notNull().default(0),
  outputTokens: integer('output_tokens').notNull().default(0),
  estimatedCostUsd: doublePrecision('estimated_cost_usd').notNull().default(0),
  latencyMs: integer('latency_ms').notNull().default(0),
  status: text('status').notNull().default('success'),
  errorMessage: text('error_message').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});
