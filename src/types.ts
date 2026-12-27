export type Language = 'ru' | 'uz' | 'en' | 'tr';
export type Currency = 'UZS' | 'USD' | 'EUR';
export type UserRole =
  | 'admin'
  | 'project_manager'
  | 'pto_engineer'
  | 'cost_estimator'
  | 'foreman'
  | 'procurement'
  | 'accountant';

export type ModuleKey =
  | 'analytics'
  | 'projects'
  | 'planning'
  | 'estimates'
  | 'materials'
  | 'personnel'
  | 'equipment'
  | 'control'
  | 'documents'
  | 'ai'
  | 'administration';

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: UserRole;
  department: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface Project {
  id: number;
  code: string;
  name: string;
  location: string;
  region: string;
  projectType: string;
  clientName: string;
  managerName: string;
  status: 'planning' | 'in_progress' | 'on_hold' | 'completed';
  currency: Currency;
  plannedBudget: number;
  actualSpent: number;
  progressPercent: number;
  startDate: string;
  endDate: string;
  imageUrl: string;
  description: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Task {
  id: number;
  projectId: number;
  code: string;
  title: string;
  phase: string;
  assigneeName: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  progressPercent: number;
  dependencyTaskId: number | null;
  dependencyType: 'FS' | 'SS' | 'FF';
  isMilestone: boolean;
  isCritical: boolean;
  status: 'not_started' | 'in_progress' | 'delayed' | 'completed';
  sortOrder: number;
}

export interface EstimateItem {
  id: number;
  projectId: number;
  code: string;
  category: string;
  title: string;
  unit: string;
  plannedQty: number;
  actualQty: number;
  unitRate: number;
  plannedTotal: number;
  actualTotal: number;
  notes: string;
}

export interface MaterialItem {
  id: number;
  projectId: number | null;
  sku: string;
  name: string;
  category: string;
  unit: string;
  normPerUnit: number;
  requiredQty: number;
  stockQty: number;
  procuredQty: number;
  minStockQty: number;
  unitPrice: number;
  supplier: string;
  warehouseLocation: string;
  status: 'in_stock' | 'low_stock' | 'ordered' | 'critical';
}

export interface PersonnelItem {
  id: number;
  projectId: number | null;
  fullName: string;
  crewName: string;
  tradeRole: string;
  headcount: number;
  phone: string;
  dailyRate: number;
  utilizationPercent: number;
  loggedHours: number;
  plannedHours: number;
  status: 'active' | 'standby' | 'on_leave';
}

export interface EquipmentItem {
  id: number;
  projectId: number | null;
  inventoryCode: string;
  name: string;
  category: string;
  model: string;
  operatorName: string;
  hourlyRate: number;
  operatingHours: number;
  utilizationPercent: number;
  scheduleStart: string;
  scheduleEnd: string;
  nextMaintenanceDate: string;
  status: 'operational' | 'deployed' | 'maintenance' | 'idle';
}

export interface InspectionItem {
  id: number;
  projectId: number;
  code: string;
  title: string;
  inspectionType: 'quality' | 'safety' | 'geodesy' | 'acceptance';
  normReference: string;
  plannedVolume: number;
  actualVolume: number;
  unit: string;
  deviationPercent: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  inspectorName: string;
  responsibleName: string;
  dueDate: string;
  status: 'open' | 'in_review' | 'resolved';
  remarks: string;
}

export interface DocumentItem {
  id: number;
  projectId: number | null;
  code: string;
  title: string;
  docType: 'drawing' | 'estimate' | 'act' | 'contract' | 'protocol' | 'permit';
  version: string;
  authorName: string;
  fileSizeLabel: string;
  fileFormat: string;
  status: 'draft' | 'approved' | 'archived';
  summary: string;
  documentDate: string;
}

export interface RegulationItem {
  id: number;
  code: string;
  title: string;
  authority: string;
  editionYear: string;
  jurisdiction: string;
  category: string;
  applicabilityStatus: 'mandatory' | 'reference' | 'verify_edition';
  notes: string;
}

export interface AuditLogItem {
  id: number;
  userId: number | null;
  userEmail: string;
  userRole: string;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface BackupSnapshot {
  id: number;
  label: string;
  createdByEmail: string;
  recordCountsJson: string;
  sizeBytes: number;
  status: string;
  createdAt: string;
}

export interface WorkspaceData {
  currentUser: AppUser;
  projects: Project[];
  tasks: Task[];
  estimates: EstimateItem[];
  materials: MaterialItem[];
  personnel: PersonnelItem[];
  equipment: EquipmentItem[];
  inspections: InspectionItem[];
  documents: DocumentItem[];
  regulations: RegulationItem[];
  users: AppUser[];
  auditLogs: AuditLogItem[];
  backups: BackupSnapshot[];
}

export interface AiProviderInfo {
  id: number;
  providerKey: string;
  displayName: string;
  adapterType: string;
  baseUrl: string;
  defaultModel: string;
  availableModels: string[];
  hasKey: boolean;
  keySource: 'env' | 'vault' | 'none';
  keyMask: string;
  isEnabled: boolean;
  isDefault: boolean;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  allowExternalData: boolean;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
}

export interface AiFeatureConfigItem {
  id: number;
  featureKey: string;
  labelRu: string;
  isEnabled: boolean;
  preferredProviderKey: string | null;
  preferredModel: string | null;
  systemPromptOverride: string;
}

export interface AiRequestLogItem {
  id: number;
  userEmail: string;
  providerKey: string;
  model: string;
  featureKey: string;
  projectId: number | null;
  promptPreview: string;
  responseText: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status: 'success' | 'error' | 'timeout';
  errorMessage: string;
  createdAt: string;
}

export interface AiConfigPayload {
  providers: AiProviderInfo[];
  features: AiFeatureConfigItem[];
  logs: AiRequestLogItem[];
  summary: {
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalCostUsd: number;
    avgLatencyMs: number;
  };
}

export interface AiVerifiedMetrics {
  projectsCount: number;
  totalPlannedBudgetUzs: number;
  totalActualSpentUzs: number;
  budgetVariancePct: number;
  avgProgressPct: number;
  delayedTasksCount: number;
  criticalTasksCount: number;
  shortageMaterialsCount: number;
  openInspectionsCount: number;
  totalWorkers: number;
  dataScopeSent: 'full' | 'sanitized';
}

export interface AiAttachmentMeta {
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'word' | 'excel';
}

export interface AiProposedTask {
  code: string;
  title: string;
  phase: string;
  assigneeName?: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  progressPercent: number;
  isMilestone?: boolean;
  isCritical?: boolean;
  dependencyCode?: string | null;
}

export interface AiProposedChartPoint {
  label: string;
  value: number;
  comparisonValue?: number;
}

export interface AiProposedChart {
  title: string;
  chartType: 'bar' | 'line';
  unit: string;
  primaryLabel: string;
  comparisonLabel?: string;
  data: AiProposedChartPoint[];
}

