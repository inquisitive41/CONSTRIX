import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { asc, count, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  aiFeatureConfig,
  aiProviders,
  aiRequestLogs,
  auditLogs,
  backupSnapshots,
  documents,
  equipment,
  estimates,
  inspections,
  materials,
  personnel,
  projects,
  regulations,
  tasks,
  users,
} from './src/db/schema.ts';
import { ensureInitialData } from './src/db/seed.ts';
import {
  DEFAULT_AI_FEATURES,
  DEFAULT_AI_PROVIDERS,
  encryptSecret,
  estimateCostUsd,
  invokeAiGateway,
  maskSecret,
  resolveProviderApiKey,
  validateExternalEndpoint,
} from './src/lib/ai-gateway.ts';
import { processAiAttachments } from './src/lib/ai-attachments.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const standardJson = express.json({ limit: '5mb' });
const aiAskJson = express.json({ limit: '32mb' });
app.use((req, res, next) => {
  if (req.path === '/api/ai/ask' && req.method === 'POST') {
    aiAskJson(req, res, next);
    return;
  }
  standardJson(req, res, next);
});

const INITIAL_ADMIN_EMAIL = 'inquisitive41@gmail.com';

const ROLES = [
  'admin',
  'project_manager',
  'pto_engineer',
  'cost_estimator',
  'foreman',
  'procurement',
  'accountant',
] as const;

async function syncUser(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = (req.user!.email ?? '').toLowerCase();
  const displayName =
    typeof req.user!.name === 'string' && req.user!.name.trim()
      ? req.user!.name.trim()
      : email.split('@')[0] || 'Пользователь';
  const photoUrl = typeof req.user!.picture === 'string' ? req.user!.picture : '';

  const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (existing) {
    const [updated] = await db
      .update(users)
      .set({
        email: email || existing.email,
        displayName: displayName || existing.displayName,
        photoUrl: photoUrl || existing.photoUrl,
        lastLoginAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return updated!;
  }

  const [totalUsers] = await db.select({ value: count() }).from(users);
  const isFirstOrOwner = (totalUsers?.value ?? 0) === 0 || email === INITIAL_ADMIN_EMAIL;
  const assignedRole = isFirstOrOwner ? 'admin' : 'project_manager';

  const [created] = await db
    .insert(users)
    .values({
      uid,
      email: email || `${uid}@local.user`,
      displayName,
      photoUrl,
      role: assignedRole,
      department: isFirstOrOwner ? 'Администрация' : 'Управление проектами',
      isActive: true,
      lastLoginAt: new Date(),
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${uid}@local.user`,
        displayName,
        photoUrl,
        lastLoginAt: new Date(),
      },
    })
    .returning();

  return created!;
}

async function attachAppUser(
  req: AuthRequest,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  try {
    const user = await syncUser(req);
    if (!user.isActive) {
      res.status(403).json({ error: 'Account is deactivated' });
      return;
    }
    req.appUser = user;
    next();
  } catch (error) {
    console.error('Failed to sync authenticated user:', error);
    res.status(500).json({ error: 'Database query failed. Please try again later.' });
  }
}

async function recordAudit(
  req: AuthRequest,
  action: string,
  module: string,
  entityType: string,
  entityId: string | number,
  details: string,
) {
  try {
    if (!req.appUser) return;
    await db.insert(auditLogs).values({
      userId: req.appUser.id,
      userEmail: req.appUser.email,
      userRole: req.appUser.role,
      action,
      module,
      entityType,
      entityId: String(entityId),
      details,
    });
  } catch (error) {
    console.error('Failed to record audit log:', error);
  }
}

async function recalculateProjectMetrics(projectId: number) {
  const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));
  const projectEstimates = await db.select().from(estimates).where(eq(estimates.projectId, projectId));

  const updates: Partial<typeof projects.$inferInsert> = { updatedAt: new Date() };

  if (projectTasks.length > 0) {
    const totalDuration = projectTasks.reduce((acc, t) => acc + Math.max(t.durationDays, 1), 0);
    const weighted = projectTasks.reduce(
      (acc, t) => acc + t.progressPercent * Math.max(t.durationDays, 1),
      0,
    );
    updates.progressPercent = Math.round((weighted / totalDuration) * 10) / 10;
  }

  if (projectEstimates.length > 0) {
    const plannedSum = projectEstimates.reduce((acc, e) => acc + e.plannedTotal, 0);
    const actualSum = projectEstimates.reduce((acc, e) => acc + e.actualTotal, 0);
    if (plannedSum > 0) {
      updates.plannedBudget = Math.round(plannedSum);
      updates.actualSpent = Math.round(actualSum);
    }
  }

  await db.update(projects).set(updates).where(eq(projects.id, projectId));
}

function parseId(raw: string | undefined): number | null {
  if (!raw) return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function handleDbError(res: express.Response, context: string, error: unknown) {
  console.error(`${context}:`, error);
  const pgCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (pgCode === '23505') {
    res.status(409).json({ error: 'Record with this unique code already exists.' });
    return;
  }
  if (pgCode === '23503') {
    res.status(400).json({ error: 'Referenced record does not exist.' });
    return;
  }
  res.status(500).json({ error: 'Database operation failed. Please try again later.' });
}

function computeMaterialStatus(stockQty: number, minStockQty: number, procuredQty: number, requiredQty: number): string {
  if (stockQty <= minStockQty * 0.5 && requiredQty > procuredQty) return 'critical';
  if (stockQty <= minStockQty) return procuredQty >= requiredQty ? 'ordered' : 'low_stock';
  return 'in_stock';
}

// Public health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'CONSTRIX' });
});

// Protected routes
app.use('/api', requireAuth, attachAppUser);

app.get('/api/me', async (req: AuthRequest, res) => {
  try {
    await ensureInitialData(req.appUser!.id, req.appUser!.email, req.appUser!.role);
    res.json({ user: req.appUser });
  } catch (error) {
    handleDbError(res, 'GET /api/me', error);
  }
});

app.get('/api/bootstrap', async (req: AuthRequest, res) => {
  try {
    await ensureInitialData(req.appUser!.id, req.appUser!.email, req.appUser!.role);
    const [
      projectRows,
      taskRows,
      estimateRows,
      materialRows,
      personnelRows,
      equipmentRows,
      inspectionRows,
      documentRows,
      regulationRows,
      userRows,
      auditRows,
      backupRows,
    ] = await Promise.all([
      db.select().from(projects).orderBy(asc(projects.id)),
      db.select().from(tasks).orderBy(asc(tasks.projectId), asc(tasks.sortOrder), asc(tasks.id)),
      db.select().from(estimates).orderBy(asc(estimates.projectId), asc(estimates.code)),
      db.select().from(materials).orderBy(asc(materials.id)),
      db.select().from(personnel).orderBy(asc(personnel.id)),
      db.select().from(equipment).orderBy(asc(equipment.id)),
      db.select().from(inspections).orderBy(desc(inspections.id)),
      db.select().from(documents).orderBy(desc(documents.id)),
      db.select().from(regulations).orderBy(asc(regulations.id)),
      db.select().from(users).orderBy(asc(users.id)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(150),
      db.select().from(backupSnapshots).orderBy(desc(backupSnapshots.createdAt)).limit(25),
    ]);

    res.json({
      currentUser: req.appUser,
      projects: projectRows,
      tasks: taskRows,
      estimates: estimateRows,
      materials: materialRows,
      personnel: personnelRows,
      equipment: equipmentRows,
      inspections: inspectionRows,
      documents: documentRows,
      regulations: regulationRows,
      users: userRows,
      auditLogs: auditRows,
      backups: backupRows,
    });
  } catch (error) {
    handleDbError(res, 'GET /api/bootstrap', error);
  }
});

// ---- PROJECTS ----
const projectSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(200),
  location: z.string().trim().min(1).max(200),
  region: z.string().trim().min(1).max(100),
  projectType: z.string().trim().min(1).max(120),
  clientName: z.string().trim().min(1).max(160),
  managerName: z.string().trim().min(1).max(120),
  status: z.enum(['planning', 'in_progress', 'on_hold', 'completed']).default('planning'),
  currency: z.enum(['UZS', 'USD', 'EUR']).default('UZS'),
  plannedBudget: z.number().finite().min(0).default(0),
  actualSpent: z.number().finite().min(0).default(0),
  progressPercent: z.number().finite().min(0).max(100).default(0),
  startDate: z.string().trim().min(8).max(20),
  endDate: z.string().trim().min(8).max(20),
  imageUrl: z.string().trim().max(500).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
});

app.post('/api/projects', async (req: AuthRequest, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid project payload', details: parsed.error.flatten() });
    return;
  }
  try {
    const [row] = await db
      .insert(projects)
      .values({ ...parsed.data, createdByUserId: req.appUser!.id })
      .returning();
    await recordAudit(req, 'CREATE', 'projects', 'project', row!.code, `Создан проект: ${row!.name}`);
    res.status(201).json({ project: row });
  } catch (error) {
    handleDbError(res, 'POST /api/projects', error);
  }
});

app.patch('/api/projects/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID' });
    return;
  }
  const parsed = projectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid project update payload' });
    return;
  }
  try {
    const [row] = await db
      .update(projects)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    await recordAudit(req, 'UPDATE', 'projects', 'project', row.code, `Обновлён проект: ${row.name}`);
    res.json({ project: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/projects/:id', error);
  }
});

app.delete('/api/projects/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID' });
    return;
  }
  try {
    const [row] = await db.delete(projects).where(eq(projects.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'projects', 'project', row.code, `Удалён проект: ${row.name}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/projects/:id', error);
  }
});

// ---- TASKS / GANTT ----
const taskSchema = z.object({
  projectId: z.number().int().positive(),
  code: z.string().trim().min(1).max(30),
  title: z.string().trim().min(2).max(200),
  phase: z.string().trim().min(1).max(120),
  assigneeName: z.string().trim().max(120).default(''),
  startDate: z.string().trim().min(8).max(20),
  endDate: z.string().trim().min(8).max(20),
  durationDays: z.number().int().min(1).max(3650).optional(),
  progressPercent: z.number().finite().min(0).max(100).default(0),
  dependencyTaskId: z.number().int().positive().nullable().optional().default(null),
  dependencyType: z.enum(['FS', 'SS', 'FF']).default('FS'),
  isMilestone: z.boolean().default(false),
  isCritical: z.boolean().default(false),
  status: z.enum(['not_started', 'in_progress', 'delayed', 'completed']).default('not_started'),
  sortOrder: z.number().int().default(0),
});

function calcDuration(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.max(1, Math.round((e - s) / 86400000) + 1);
}

app.post('/api/tasks', async (req: AuthRequest, res) => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid task payload', details: parsed.error.flatten() });
    return;
  }
  try {
    const durationDays = parsed.data.durationDays ?? calcDuration(parsed.data.startDate, parsed.data.endDate);
    const status = parsed.data.progressPercent >= 100 ? 'completed' : parsed.data.status;
    const [row] = await db
      .insert(tasks)
      .values({ ...parsed.data, durationDays, status })
      .returning();
    await recalculateProjectMetrics(row!.projectId);
    await recordAudit(req, 'CREATE', 'planning', 'task', row!.code, `Добавлена задача: ${row!.title}`);
    res.status(201).json({ task: row });
  } catch (error) {
    handleDbError(res, 'POST /api/tasks', error);
  }
});

app.patch('/api/tasks/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid task ID' });
    return;
  }
  const parsed = taskSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid task update payload' });
    return;
  }
  try {
    const [existing] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    const startDate = parsed.data.startDate ?? existing.startDate;
    const endDate = parsed.data.endDate ?? existing.endDate;
    const durationDays = parsed.data.durationDays ?? calcDuration(startDate, endDate);
    const progressPercent = parsed.data.progressPercent ?? existing.progressPercent;
    const status =
      progressPercent >= 100
        ? 'completed'
        : parsed.data.status ?? (progressPercent > 0 && existing.status === 'not_started' ? 'in_progress' : existing.status);

    const [row] = await db
      .update(tasks)
      .set({ ...parsed.data, durationDays, status, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    await recalculateProjectMetrics(row!.projectId);
    await recordAudit(req, 'UPDATE', 'planning', 'task', row!.code, `Обновлена задача: ${row!.title} (${row!.progressPercent}%)`);
    res.json({ task: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/tasks/:id', error);
  }
});

app.post('/api/tasks/import', async (req: AuthRequest, res) => {
  const importTaskSchema = z.object({
    code: z.string().trim().min(1).max(30),
    title: z.string().trim().min(2).max(200),
    phase: z.string().trim().min(1).max(120).default('Основные работы'),
    assigneeName: z.string().trim().max(120).optional().default(''),
    startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    durationDays: z.number().int().min(1).max(3650).optional(),
    progressPercent: z.number().finite().min(0).max(100).optional().default(0),
    isMilestone: z.boolean().optional().default(false),
    isCritical: z.boolean().optional().default(false),
    dependencyCode: z.string().trim().max(30).nullable().optional().default(null),
  });
  const batchSchema = z.object({
    projectId: z.number().int().positive(),
    items: z.array(importTaskSchema).min(1).max(100),
  });
  const parsed = batchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid task import payload', details: parsed.error.flatten() });
    return;
  }
  try {
    const [proj] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parsed.data.projectId))
      .limit(1);
    if (!proj) {
      res.status(404).json({ error: 'Selected project not found' });
      return;
    }

    const existingTasks = await db
      .select({ sortOrder: tasks.sortOrder })
      .from(tasks)
      .where(eq(tasks.projectId, parsed.data.projectId));
    let nextOrder = existingTasks.reduce((max, t) => Math.max(max, t.sortOrder), 0) + 1;

    const codeToId = new Map<string, number>();
    const inserted: (typeof tasks.$inferSelect)[] = [];

    for (const item of parsed.data.items) {
      const validEnd = item.endDate >= item.startDate ? item.endDate : item.startDate;
      const durationDays = item.durationDays ?? calcDuration(item.startDate, validEnd);
      const progress = Math.min(100, Math.max(0, item.progressPercent));
      const status = progress >= 100 ? 'completed' : progress > 0 ? 'in_progress' : 'not_started';
      const depId = item.dependencyCode ? codeToId.get(item.dependencyCode) ?? null : null;

      const [row] = await db
        .insert(tasks)
        .values({
          projectId: parsed.data.projectId,
          code: item.code,
          title: item.title,
          phase: item.phase,
          assigneeName: item.assigneeName,
          startDate: item.startDate,
          endDate: validEnd,
          durationDays,
          progressPercent: progress,
          dependencyTaskId: depId,
          dependencyType: 'FS',
          isMilestone: item.isMilestone,
          isCritical: item.isCritical,
          status,
          sortOrder: nextOrder++,
        })
        .returning();
      if (row) {
        codeToId.set(item.code, row.id);
        inserted.push(row);
      }
    }

    await recalculateProjectMetrics(parsed.data.projectId);
    await recordAudit(
      req,
      'IMPORT',
      'planning',
      'task',
      proj.code,
      `Импортировано задач из AI-графика: ${inserted.length}`,
    );
    res.status(201).json({ tasks: inserted });
  } catch (error) {
    handleDbError(res, 'POST /api/tasks/import', error);
  }
});

app.delete('/api/tasks/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid task ID' });
    return;
  }
  try {
    const [row] = await db.delete(tasks).where(eq(tasks.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    await recalculateProjectMetrics(row.projectId);
    await recordAudit(req, 'DELETE', 'planning', 'task', row.code, `Удалена задача: ${row.title}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/tasks/:id', error);
  }
});

// ---- ESTIMATES / BOQ ----
const estimateSchema = z.object({
  projectId: z.number().int().positive(),
  code: z.string().trim().min(1).max(40),
  category: z.string().trim().min(1).max(120),
  title: z.string().trim().min(2).max(240),
  unit: z.string().trim().min(1).max(30),
  plannedQty: z.number().finite().min(0),
  actualQty: z.number().finite().min(0).default(0),
  unitRate: z.number().finite().min(0),
  actualTotal: z.number().finite().min(0).optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

app.post('/api/estimates', async (req: AuthRequest, res) => {
  const parsed = estimateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid estimate payload' });
    return;
  }
  try {
    const plannedTotal = Math.round(parsed.data.plannedQty * parsed.data.unitRate);
    const actualTotal = Math.round(parsed.data.actualTotal ?? parsed.data.actualQty * parsed.data.unitRate);
    const [row] = await db
      .insert(estimates)
      .values({ ...parsed.data, plannedTotal, actualTotal })
      .returning();
    await recalculateProjectMetrics(row!.projectId);
    await recordAudit(req, 'CREATE', 'estimates', 'estimate', row!.code, `Добавлена позиция сметы: ${row!.title}`);
    res.status(201).json({ estimate: row });
  } catch (error) {
    handleDbError(res, 'POST /api/estimates', error);
  }
});

app.post('/api/estimates/import', async (req: AuthRequest, res) => {
  const batchSchema = z.object({
    projectId: z.number().int().positive(),
    items: z.array(estimateSchema.omit({ projectId: true })).min(1).max(200),
  });
  const parsed = batchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid import data' });
    return;
  }
  try {
    const rows = await db
      .insert(estimates)
      .values(
        parsed.data.items.map((item) => ({
          ...item,
          projectId: parsed.data.projectId,
          plannedTotal: Math.round(item.plannedQty * item.unitRate),
          actualTotal: Math.round(item.actualTotal ?? item.actualQty * item.unitRate),
        })),
      )
      .returning();
    await recalculateProjectMetrics(parsed.data.projectId);
    await recordAudit(req, 'IMPORT', 'estimates', 'estimate', parsed.data.projectId, `Импортировано позиций сметы: ${rows.length}`);
    res.status(201).json({ estimates: rows });
  } catch (error) {
    handleDbError(res, 'POST /api/estimates/import', error);
  }
});

app.patch('/api/estimates/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid estimate ID' });
    return;
  }
  const parsed = estimateSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid estimate update payload' });
    return;
  }
  try {
    const [existing] = await db.select().from(estimates).where(eq(estimates.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Estimate item not found' });
      return;
    }
    const plannedQty = parsed.data.plannedQty ?? existing.plannedQty;
    const actualQty = parsed.data.actualQty ?? existing.actualQty;
    const unitRate = parsed.data.unitRate ?? existing.unitRate;
    const plannedTotal = Math.round(plannedQty * unitRate);
    const actualTotal = Math.round(parsed.data.actualTotal ?? actualQty * unitRate);

    const [row] = await db
      .update(estimates)
      .set({ ...parsed.data, plannedTotal, actualTotal, updatedAt: new Date() })
      .where(eq(estimates.id, id))
      .returning();
    await recalculateProjectMetrics(row!.projectId);
    await recordAudit(req, 'UPDATE', 'estimates', 'estimate', row!.code, `Обновлена позиция сметы: ${row!.title}`);
    res.json({ estimate: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/estimates/:id', error);
  }
});

app.delete('/api/estimates/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid estimate ID' });
    return;
  }
  try {
    const [row] = await db.delete(estimates).where(eq(estimates.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Estimate item not found' });
      return;
    }
    await recalculateProjectMetrics(row.projectId);
    await recordAudit(req, 'DELETE', 'estimates', 'estimate', row.code, `Удалена позиция сметы: ${row.title}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/estimates/:id', error);
  }
});

// ---- MATERIALS ----
const materialSchema = z.object({
  projectId: z.number().int().positive().nullable().optional().default(null),
  sku: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(30),
  normPerUnit: z.number().finite().min(0).default(1),
  requiredQty: z.number().finite().min(0).default(0),
  stockQty: z.number().finite().min(0).default(0),
  procuredQty: z.number().finite().min(0).default(0),
  minStockQty: z.number().finite().min(0).default(0),
  unitPrice: z.number().finite().min(0).default(0),
  supplier: z.string().trim().max(160).default(''),
  warehouseLocation: z.string().trim().max(160).default(''),
});

app.post('/api/materials', async (req: AuthRequest, res) => {
  const parsed = materialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid material payload' });
    return;
  }
  try {
    const status = computeMaterialStatus(
      parsed.data.stockQty,
      parsed.data.minStockQty,
      parsed.data.procuredQty,
      parsed.data.requiredQty,
    );
    const [row] = await db.insert(materials).values({ ...parsed.data, status }).returning();
    await recordAudit(req, 'CREATE', 'materials', 'material', row!.sku, `Добавлен материал: ${row!.name}`);
    res.status(201).json({ material: row });
  } catch (error) {
    handleDbError(res, 'POST /api/materials', error);
  }
});

app.patch('/api/materials/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid material ID' });
    return;
  }
  const parsed = materialSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid material update payload' });
    return;
  }
  try {
    const [existing] = await db.select().from(materials).where(eq(materials.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }
    const status = computeMaterialStatus(
      parsed.data.stockQty ?? existing.stockQty,
      parsed.data.minStockQty ?? existing.minStockQty,
      parsed.data.procuredQty ?? existing.procuredQty,
      parsed.data.requiredQty ?? existing.requiredQty,
    );
    const [row] = await db
      .update(materials)
      .set({ ...parsed.data, status, updatedAt: new Date() })
      .where(eq(materials.id, id))
      .returning();
    await recordAudit(req, 'UPDATE', 'materials', 'material', row!.sku, `Обновлён материал: ${row!.name}`);
    res.json({ material: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/materials/:id', error);
  }
});

app.delete('/api/materials/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid material ID' });
    return;
  }
  try {
    const [row] = await db.delete(materials).where(eq(materials.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'materials', 'material', row.sku, `Удалён материал: ${row.name}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/materials/:id', error);
  }
});

// ---- PERSONNEL ----
const personnelSchema = z.object({
  projectId: z.number().int().positive().nullable().optional().default(null),
  fullName: z.string().trim().min(2).max(150),
  crewName: z.string().trim().min(1).max(150),
  tradeRole: z.string().trim().min(1).max(150),
  headcount: z.number().int().min(1).max(500).default(1),
  phone: z.string().trim().max(40).default(''),
  dailyRate: z.number().finite().min(0).default(0),
  utilizationPercent: z.number().finite().min(0).max(150).default(80),
  loggedHours: z.number().finite().min(0).default(0),
  plannedHours: z.number().finite().min(0).default(168),
  status: z.enum(['active', 'standby', 'on_leave']).default('active'),
});

app.post('/api/personnel', async (req: AuthRequest, res) => {
  const parsed = personnelSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid personnel payload' });
    return;
  }
  try {
    const [row] = await db.insert(personnel).values(parsed.data).returning();
    await recordAudit(req, 'CREATE', 'personnel', 'crew', row!.id, `Добавлена бригада/сотрудник: ${row!.crewName}`);
    res.status(201).json({ person: row });
  } catch (error) {
    handleDbError(res, 'POST /api/personnel', error);
  }
});

app.patch('/api/personnel/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid personnel ID' });
    return;
  }
  const parsed = personnelSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid personnel update payload' });
    return;
  }
  try {
    const [row] = await db
      .update(personnel)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(personnel.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ error: 'Personnel record not found' });
      return;
    }
    await recordAudit(req, 'UPDATE', 'personnel', 'crew', row.id, `Обновлена бригада: ${row.crewName}`);
    res.json({ person: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/personnel/:id', error);
  }
});

app.delete('/api/personnel/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid personnel ID' });
    return;
  }
  try {
    const [row] = await db.delete(personnel).where(eq(personnel.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Personnel record not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'personnel', 'crew', row.id, `Удалена бригада: ${row.crewName}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/personnel/:id', error);
  }
});

// ---- EQUIPMENT ----
const equipmentSchema = z.object({
  projectId: z.number().int().positive().nullable().optional().default(null),
  inventoryCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(1).max(120),
  model: z.string().trim().max(120).default(''),
  operatorName: z.string().trim().max(120).default(''),
  hourlyRate: z.number().finite().min(0).default(0),
  operatingHours: z.number().finite().min(0).default(0),
  utilizationPercent: z.number().finite().min(0).max(100).default(0),
  scheduleStart: z.string().trim().max(20).default(''),
  scheduleEnd: z.string().trim().max(20).default(''),
  nextMaintenanceDate: z.string().trim().max(20).default(''),
  status: z.enum(['operational', 'deployed', 'maintenance', 'idle']).default('deployed'),
});

app.post('/api/equipment', async (req: AuthRequest, res) => {
  const parsed = equipmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid equipment payload' });
    return;
  }
  try {
    const [row] = await db.insert(equipment).values(parsed.data).returning();
    await recordAudit(req, 'CREATE', 'equipment', 'equipment', row!.inventoryCode, `Добавлена техника: ${row!.name}`);
    res.status(201).json({ equipment: row });
  } catch (error) {
    handleDbError(res, 'POST /api/equipment', error);
  }
});

app.patch('/api/equipment/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid equipment ID' });
    return;
  }
  const parsed = equipmentSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid equipment update payload' });
    return;
  }
  try {
    const [row] = await db
      .update(equipment)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(equipment.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ error: 'Equipment not found' });
      return;
    }
    await recordAudit(req, 'UPDATE', 'equipment', 'equipment', row.inventoryCode, `Обновлена техника: ${row.name}`);
    res.json({ equipment: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/equipment/:id', error);
  }
});

app.delete('/api/equipment/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid equipment ID' });
    return;
  }
  try {
    const [row] = await db.delete(equipment).where(eq(equipment.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Equipment not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'equipment', 'equipment', row.inventoryCode, `Удалена техника: ${row.name}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/equipment/:id', error);
  }
});

// ---- INSPECTIONS / CONTROL ----
const inspectionSchema = z.object({
  projectId: z.number().int().positive(),
  code: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(240),
  inspectionType: z.enum(['quality', 'safety', 'geodesy', 'acceptance']).default('quality'),
  normReference: z.string().trim().max(100).default(''),
  plannedVolume: z.number().finite().min(0).default(0),
  actualVolume: z.number().finite().min(0).default(0),
  unit: z.string().trim().max(30).default('м³'),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  inspectorName: z.string().trim().max(120).default(''),
  responsibleName: z.string().trim().max(120).default(''),
  dueDate: z.string().trim().min(8).max(20),
  status: z.enum(['open', 'in_review', 'resolved']).default('open'),
  remarks: z.string().trim().max(1000).default(''),
});

app.post('/api/inspections', async (req: AuthRequest, res) => {
  const parsed = inspectionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid inspection payload' });
    return;
  }
  try {
    const deviationPercent =
      parsed.data.plannedVolume > 0
        ? Math.round(((parsed.data.actualVolume - parsed.data.plannedVolume) / parsed.data.plannedVolume) * 1000) / 10
        : 0;
    const [row] = await db.insert(inspections).values({ ...parsed.data, deviationPercent }).returning();
    await recordAudit(req, 'CREATE', 'control', 'inspection', row!.code, `Создано замечание/проверка: ${row!.title}`);
    res.status(201).json({ inspection: row });
  } catch (error) {
    handleDbError(res, 'POST /api/inspections', error);
  }
});

app.patch('/api/inspections/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid inspection ID' });
    return;
  }
  const parsed = inspectionSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid inspection update payload' });
    return;
  }
  try {
    const [existing] = await db.select().from(inspections).where(eq(inspections.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Inspection not found' });
      return;
    }
    const planned = parsed.data.plannedVolume ?? existing.plannedVolume;
    const actual = parsed.data.actualVolume ?? existing.actualVolume;
    const deviationPercent = planned > 0 ? Math.round(((actual - planned) / planned) * 1000) / 10 : 0;

    const [row] = await db
      .update(inspections)
      .set({ ...parsed.data, deviationPercent, updatedAt: new Date() })
      .where(eq(inspections.id, id))
      .returning();
    await recordAudit(req, 'UPDATE', 'control', 'inspection', row!.code, `Статус проверки: ${row!.status}`);
    res.json({ inspection: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/inspections/:id', error);
  }
});

app.delete('/api/inspections/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid inspection ID' });
    return;
  }
  try {
    const [row] = await db.delete(inspections).where(eq(inspections.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Inspection not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'control', 'inspection', row.code, `Удалено замечание: ${row.title}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/inspections/:id', error);
  }
});

// ---- DOCUMENTS ----
const documentSchema = z.object({
  projectId: z.number().int().positive().nullable().optional().default(null),
  code: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(240),
  docType: z.enum(['drawing', 'estimate', 'act', 'contract', 'protocol', 'permit']).default('drawing'),
  version: z.string().trim().min(1).max(20).default('1.0'),
  authorName: z.string().trim().max(140).default(''),
  fileSizeLabel: z.string().trim().max(30).default('1.0 MB'),
  fileFormat: z.string().trim().max(20).default('PDF'),
  status: z.enum(['draft', 'approved', 'archived']).default('draft'),
  summary: z.string().trim().max(1000).default(''),
  documentDate: z.string().trim().min(8).max(20),
});

app.post('/api/documents', async (req: AuthRequest, res) => {
  const parsed = documentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid document payload' });
    return;
  }
  try {
    const [row] = await db.insert(documents).values(parsed.data).returning();
    await recordAudit(req, 'CREATE', 'documents', 'document', row!.code, `Зарегистрирован документ: ${row!.title}`);
    res.status(201).json({ document: row });
  } catch (error) {
    handleDbError(res, 'POST /api/documents', error);
  }
});

app.patch('/api/documents/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid document ID' });
    return;
  }
  const parsed = documentSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid document update payload' });
    return;
  }
  try {
    const [row] = await db.update(documents).set(parsed.data).where(eq(documents.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    await recordAudit(req, 'UPDATE', 'documents', 'document', row.code, `Обновлён документ: ${row.title}`);
    res.json({ document: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/documents/:id', error);
  }
});

app.delete('/api/documents/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid document ID' });
    return;
  }
  try {
    const [row] = await db.delete(documents).where(eq(documents.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'documents', 'document', row.code, `Удалён документ: ${row.title}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/documents/:id', error);
  }
});

// ---- REGULATIONS ----
const regulationSchema = z.object({
  code: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(300),
  authority: z.string().trim().min(2).max(200),
  editionYear: z.string().trim().min(4).max(40),
  jurisdiction: z.string().trim().min(2).max(160).default('Республика Узбекистан'),
  category: z.string().trim().min(2).max(120),
  applicabilityStatus: z.enum(['mandatory', 'reference', 'verify_edition']).default('reference'),
  notes: z.string().trim().max(1000).default(''),
});

app.post('/api/regulations', async (req: AuthRequest, res) => {
  const parsed = regulationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid regulation payload' });
    return;
  }
  try {
    const [row] = await db.insert(regulations).values(parsed.data).returning();
    await recordAudit(req, 'CREATE', 'documents', 'regulation', row!.code, `Добавлен норматив: ${row!.code}`);
    res.status(201).json({ regulation: row });
  } catch (error) {
    handleDbError(res, 'POST /api/regulations', error);
  }
});

app.delete('/api/regulations/:id', async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid regulation ID' });
    return;
  }
  try {
    const [row] = await db.delete(regulations).where(eq(regulations.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'Regulation not found' });
      return;
    }
    await recordAudit(req, 'DELETE', 'documents', 'regulation', row.code, `Удалён норматив: ${row.code}`);
    res.json({ deleted: row });
  } catch (error) {
    handleDbError(res, 'DELETE /api/regulations/:id', error);
  }
});

// ---- ADMINISTRATION / USERS / BACKUPS ----
const userUpdateSchema = z.object({
  role: z.enum(ROLES).optional(),
  department: z.string().trim().min(1).max(120).optional(),
  isActive: z.boolean().optional(),
});

app.patch('/api/users/:id', async (req: AuthRequest, res) => {
  if (req.appUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can manage user roles and access.' });
    return;
  }
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }
  const parsed = userUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid user update payload' });
    return;
  }
  try {
    const [row] = await db.update(users).set(parsed.data).where(eq(users.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    await recordAudit(req, 'UPDATE', 'administration', 'user', row.email, `Обновлён доступ: роль=${row.role}, активен=${row.isActive}`);
    res.json({ user: row });
  } catch (error) {
    handleDbError(res, 'PATCH /api/users/:id', error);
  }
});

app.post('/api/backups', async (req: AuthRequest, res) => {
  const label = typeof req.body?.label === 'string' && req.body.label.trim()
    ? req.body.label.trim().slice(0, 140)
    : `Резервная копия ${new Date().toISOString().slice(0, 10)}`;
  try {
    const [p, t, e, m, pe, eqR, ins, doc, reg] = await Promise.all([
      db.select({ value: count() }).from(projects),
      db.select({ value: count() }).from(tasks),
      db.select({ value: count() }).from(estimates),
      db.select({ value: count() }).from(materials),
      db.select({ value: count() }).from(personnel),
      db.select({ value: count() }).from(equipment),
      db.select({ value: count() }).from(inspections),
      db.select({ value: count() }).from(documents),
      db.select({ value: count() }).from(regulations),
    ]);
    const counts = {
      projects: p[0]?.value ?? 0,
      tasks: t[0]?.value ?? 0,
      estimates: e[0]?.value ?? 0,
      materials: m[0]?.value ?? 0,
      personnel: pe[0]?.value ?? 0,
      equipment: eqR[0]?.value ?? 0,
      inspections: ins[0]?.value ?? 0,
      documents: doc[0]?.value ?? 0,
      regulations: reg[0]?.value ?? 0,
    };
    const totalRecords = Object.values(counts).reduce((a, b) => a + b, 0);
    const [snapshot] = await db
      .insert(backupSnapshots)
      .values({
        label,
        createdByEmail: req.appUser!.email,
        recordCountsJson: JSON.stringify(counts),
        sizeBytes: totalRecords * 1820 + 24576,
        status: 'completed',
      })
      .returning();
    await recordAudit(req, 'BACKUP', 'administration', 'backup', snapshot!.id, `Создан снимок БД: ${label} (${totalRecords} записей)`);
    res.status(201).json({ backup: snapshot });
  } catch (error) {
    handleDbError(res, 'POST /api/backups', error);
  }
});

// ---- AI GATEWAY (Section 13 of TZ-PUS-001) ----
async function ensureAiSeeded() {
  const [pCount] = await db.select({ value: count() }).from(aiProviders);
  if ((pCount?.value ?? 0) === 0) {
    await db
      .insert(aiProviders)
      .values(
        DEFAULT_AI_PROVIDERS.map((p) => ({
          ...p,
          encryptedApiKey: '',
          keyMask: p.providerKey === 'gemini' ? 'server-env' : '',
        })),
      )
      .onConflictDoNothing();
  }
  const [fCount] = await db.select({ value: count() }).from(aiFeatureConfig);
  if ((fCount?.value ?? 0) === 0) {
    await db
      .insert(aiFeatureConfig)
      .values(
        DEFAULT_AI_FEATURES.map((f) => ({
          ...f,
          isEnabled: true,
          preferredProviderKey: null,
          preferredModel: null,
          systemPromptOverride: '',
        })),
      )
      .onConflictDoNothing();
  }
}

function serializeAiProvider(p: typeof aiProviders.$inferSelect) {
  const resolved = resolveProviderApiKey(p);
  let availableModels: string[] = [];
  try {
    availableModels = JSON.parse(p.availableModelsJson) as string[];
  } catch {
    availableModels = [p.defaultModel];
  }
  return {
    id: p.id,
    providerKey: p.providerKey,
    displayName: p.displayName,
    adapterType: p.adapterType,
    baseUrl: p.baseUrl,
    defaultModel: p.defaultModel,
    availableModels,
    hasKey: resolved.source !== 'none',
    keySource: resolved.source,
    keyMask:
      p.providerKey === 'gemini'
        ? resolved.source === 'env'
          ? 'server-env'
          : ''
        : resolved.source === 'env'
          ? 'server-env'
          : p.keyMask,
    isEnabled: p.isEnabled,
    isDefault: p.isDefault,
    temperature: p.temperature,
    maxTokens: p.maxTokens,
    timeoutMs: p.timeoutMs,
    allowExternalData: p.allowExternalData,
    costPer1kInputUsd: p.costPer1kInputUsd,
    costPer1kOutputUsd: p.costPer1kOutputUsd,
  };
}

app.get('/api/ai/config', async (_req: AuthRequest, res) => {
  try {
    await ensureAiSeeded();
    const [providersRows, featuresRows, logsRows] = await Promise.all([
      db.select().from(aiProviders).orderBy(asc(aiProviders.id)),
      db.select().from(aiFeatureConfig).orderBy(asc(aiFeatureConfig.id)),
      db.select().from(aiRequestLogs).orderBy(desc(aiRequestLogs.createdAt)).limit(60),
    ]);

    const totalRequests = logsRows.length;
    const totalInputTokens = logsRows.reduce((a, l) => a + l.inputTokens, 0);
    const totalOutputTokens = logsRows.reduce((a, l) => a + l.outputTokens, 0);
    const totalCostUsd =
      Math.round(logsRows.reduce((a, l) => a + l.estimatedCostUsd, 0) * 1000000) / 1000000;
    const avgLatencyMs =
      totalRequests > 0
        ? Math.round(logsRows.reduce((a, l) => a + l.latencyMs, 0) / totalRequests)
        : 0;

    res.json({
      providers: providersRows.map(serializeAiProvider),
      features: featuresRows,
      logs: logsRows,
      summary: {
        totalRequests,
        totalInputTokens,
        totalOutputTokens,
        totalCostUsd,
        avgLatencyMs,
      },
    });
  } catch (error) {
    handleDbError(res, 'GET /api/ai/config', error);
  }
});

const aiProviderUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(120).optional(),
  baseUrl: z.string().trim().max(300).optional(),
  defaultModel: z.string().trim().min(1).max(120).optional(),
  availableModels: z.array(z.string().trim().min(1).max(120)).min(1).max(20).optional(),
  apiKey: z.string().trim().min(4).max(300).optional(),
  isEnabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  temperature: z.number().finite().min(0).max(2).optional(),
  maxTokens: z.number().int().min(128).max(16384).optional(),
  timeoutMs: z.number().int().min(3000).max(60000).optional(),
  allowExternalData: z.boolean().optional(),
  costPer1kInputUsd: z.number().finite().min(0).max(10).optional(),
  costPer1kOutputUsd: z.number().finite().min(0).max(10).optional(),
});

app.patch('/api/ai/providers/:providerKey', async (req: AuthRequest, res) => {
  if (req.appUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can modify AI Gateway settings.' });
    return;
  }
  const providerKey = String(req.params.providerKey || '').trim().toLowerCase();
  const parsed = aiProviderUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI provider settings payload' });
    return;
  }
  try {
    await ensureAiSeeded();
    const [existing] = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.providerKey, providerKey))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'AI provider not found' });
      return;
    }

    const updates: Partial<typeof aiProviders.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;
    if (parsed.data.defaultModel !== undefined) updates.defaultModel = parsed.data.defaultModel;
    if (parsed.data.availableModels !== undefined) {
      updates.availableModelsJson = JSON.stringify(parsed.data.availableModels);
    }
    if (parsed.data.baseUrl !== undefined) {
      if (parsed.data.baseUrl.trim()) {
        validateExternalEndpoint(parsed.data.baseUrl.trim());
      }
      updates.baseUrl = parsed.data.baseUrl.trim();
    }
    if (parsed.data.isEnabled !== undefined) updates.isEnabled = parsed.data.isEnabled;
    if (parsed.data.temperature !== undefined) updates.temperature = parsed.data.temperature;
    if (parsed.data.maxTokens !== undefined) updates.maxTokens = parsed.data.maxTokens;
    if (parsed.data.timeoutMs !== undefined) updates.timeoutMs = parsed.data.timeoutMs;
    if (parsed.data.allowExternalData !== undefined) {
      updates.allowExternalData = parsed.data.allowExternalData;
    }
    if (parsed.data.costPer1kInputUsd !== undefined) {
      updates.costPer1kInputUsd = parsed.data.costPer1kInputUsd;
    }
    if (parsed.data.costPer1kOutputUsd !== undefined) {
      updates.costPer1kOutputUsd = parsed.data.costPer1kOutputUsd;
    }

    // Write-only encrypted vault key ONLY for external third-party providers (never Gemini)
    if (parsed.data.apiKey && providerKey !== 'gemini') {
      updates.encryptedApiKey = encryptSecret(parsed.data.apiKey);
      updates.keyMask = maskSecret(parsed.data.apiKey);
    }

    if (parsed.data.isDefault === true) {
      await db.update(aiProviders).set({ isDefault: false });
      updates.isDefault = true;
      updates.isEnabled = true;
    }

    const [updated] = await db
      .update(aiProviders)
      .set(updates)
      .where(eq(aiProviders.providerKey, providerKey))
      .returning();

    await recordAudit(
      req,
      'UPDATE',
      'administration',
      'ai_provider',
      providerKey,
      `Обновлены настройки AI-провайдера ${updated!.displayName} (модель: ${updated!.defaultModel})`,
    );
    res.json({ provider: serializeAiProvider(updated!) });
  } catch (error) {
    if (error instanceof Error && /URL|HTTP|host|metadata/i.test(error.message)) {
      res.status(400).json({ error: error.message });
      return;
    }
    handleDbError(res, 'PATCH /api/ai/providers/:providerKey', error);
  }
});

app.delete('/api/ai/providers/:providerKey/key', async (req: AuthRequest, res) => {
  if (req.appUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can remove stored provider keys.' });
    return;
  }
  const providerKey = String(req.params.providerKey || '').trim().toLowerCase();
  if (providerKey === 'gemini') {
    res.status(400).json({ error: 'Built-in Gemini key is managed by server environment.' });
    return;
  }
  try {
    const [updated] = await db
      .update(aiProviders)
      .set({ encryptedApiKey: '', keyMask: '', updatedAt: new Date() })
      .where(eq(aiProviders.providerKey, providerKey))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'AI provider not found' });
      return;
    }
    await recordAudit(
      req,
      'DELETE',
      'administration',
      'ai_provider_key',
      providerKey,
      `Удалён сохранённый API-ключ провайдера ${updated.displayName}`,
    );
    res.json({ provider: serializeAiProvider(updated) });
  } catch (error) {
    handleDbError(res, 'DELETE /api/ai/providers/:providerKey/key', error);
  }
});

const aiFeatureUpdateSchema = z.object({
  isEnabled: z.boolean().optional(),
  preferredProviderKey: z.string().trim().max(40).nullable().optional(),
  preferredModel: z.string().trim().max(120).nullable().optional(),
  systemPromptOverride: z.string().trim().max(1500).optional(),
});

app.patch('/api/ai/features/:featureKey', async (req: AuthRequest, res) => {
  if (req.appUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can configure AI features.' });
    return;
  }
  const featureKey = String(req.params.featureKey || '').trim();
  const parsed = aiFeatureUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI feature payload' });
    return;
  }
  try {
    const [updated] = await db
      .update(aiFeatureConfig)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(aiFeatureConfig.featureKey, featureKey))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'AI feature not found' });
      return;
    }
    await recordAudit(
      req,
      'UPDATE',
      'administration',
      'ai_feature',
      featureKey,
      `Функция AI "${updated.labelRu}": активна=${updated.isEnabled}`,
    );
    res.json({ feature: updated });
  } catch (error) {
    handleDbError(res, 'PATCH /api/ai/features/:featureKey', error);
  }
});

app.post('/api/ai/test/:providerKey', async (req: AuthRequest, res) => {
  if (req.appUser!.role !== 'admin') {
    res.status(403).json({ error: 'Only administrators can test AI provider connections.' });
    return;
  }
  const providerKey = String(req.params.providerKey || '').trim().toLowerCase();
  try {
    await ensureAiSeeded();
    const [provider] = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.providerKey, providerKey))
      .limit(1);
    if (!provider) {
      res.status(404).json({ error: 'AI provider not found' });
      return;
    }
    const result = await invokeAiGateway({
      provider,
      model: provider.defaultModel,
      systemPrompt: 'Respond with exactly: OK',
      userPrompt: 'Connection check for CONSTRIX AI Gateway.',
    });
    const cost = estimateCostUsd(provider, result.inputTokens, result.outputTokens);
    await db.insert(aiRequestLogs).values({
      userId: req.appUser!.id,
      userEmail: req.appUser!.email,
      providerKey: provider.providerKey,
      model: result.model,
      featureKey: 'connection_test',
      promptPreview: 'Connection check',
      responseText: result.text.slice(0, 200),
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      estimatedCostUsd: cost,
      latencyMs: result.latencyMs,
      status: 'success',
      errorMessage: '',
    });
    res.json({
      ok: true,
      providerKey: provider.providerKey,
      model: result.model,
      latencyMs: result.latencyMs,
      reply: result.text.slice(0, 100),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Connection failed';
    await db.insert(aiRequestLogs).values({
      userId: req.appUser!.id,
      userEmail: req.appUser!.email,
      providerKey,
      model: '—',
      featureKey: 'connection_test',
      promptPreview: 'Connection check',
      responseText: '',
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      latencyMs: 0,
      status: msg.toLowerCase().includes('timed out') ? 'timeout' : 'error',
      errorMessage: msg.slice(0, 300),
    }).catch(() => undefined);
    res.status(502).json({ ok: false, error: msg });
  }
});

const aiAttachmentSchema = z.object({
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(160).default(''),
  dataBase64: z.string().min(1).max(12_000_000),
});

const aiAskSchema = z.object({
  featureKey: z.string().trim().min(2).max(60).default('natural_qa'),
  prompt: z.string().trim().max(4000).default(''),
  projectId: z.number().int().positive().nullable().optional().default(null),
  providerKey: z.string().trim().max(40).optional(),
  model: z.string().trim().max(120).optional(),
  language: z.enum(['ru', 'uz', 'en', 'tr']).default('ru'),
  attachments: z.array(aiAttachmentSchema).max(3).optional().default([]),
  buildSchedule: z.boolean().optional().default(false),
});

const proposedScheduleSchema = z.array(
  z.object({
    code: z.string().trim().min(1).max(30),
    title: z.string().trim().min(2).max(200),
    phase: z.string().trim().min(1).max(120).default('Основные работы'),
    assigneeName: z.string().trim().max(120).optional().default(''),
    startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
    durationDays: z.number().finite().min(1).max(3650).optional(),
    progressPercent: z.number().finite().min(0).max(100).optional().default(0),
    isMilestone: z.boolean().optional().default(false),
    isCritical: z.boolean().optional().default(false),
    dependencyCode: z.string().trim().max(30).nullable().optional().default(null),
  }),
).max(60);

const proposedChartSchema = z.object({
  title: z.string().trim().min(1).max(160),
  chartType: z.enum(['bar', 'line']).default('bar'),
  unit: z.string().trim().max(40).default(''),
  primaryLabel: z.string().trim().min(1).max(60).default('План'),
  comparisonLabel: z.string().trim().max(60).optional(),
  data: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.number().finite(),
        comparisonValue: z.number().finite().optional(),
      }),
    )
    .min(1)
    .max(40),
});

function extractStructuredBlocks(rawText: string): {
  cleanText: string;
  proposedSchedule: z.infer<typeof proposedScheduleSchema> | null;
  proposedChart: z.infer<typeof proposedChartSchema> | null;
} {
  let cleanText = rawText;
  let proposedSchedule: z.infer<typeof proposedScheduleSchema> | null = null;
  let proposedChart: z.infer<typeof proposedChartSchema> | null = null;

  const scheduleMatch = rawText.match(/```constrix_schedule\s*([\s\S]*?)```/i);
  if (scheduleMatch && scheduleMatch[1]) {
    try {
      const parsedJson = JSON.parse(scheduleMatch[1].trim());
      const valid = proposedScheduleSchema.safeParse(parsedJson);
      if (valid.success && valid.data.length > 0) {
        proposedSchedule = valid.data.map((t) => ({
          ...t,
          endDate: t.endDate >= t.startDate ? t.endDate : t.startDate,
          durationDays: Math.max(
            1,
            Math.round(t.durationDays ?? calcDuration(t.startDate, t.endDate >= t.startDate ? t.endDate : t.startDate)),
          ),
        }));
        cleanText = cleanText.replace(scheduleMatch[0], '');
      }
    } catch {
      // Leave text intact if model emitted malformed JSON
    }
  }

  const chartMatch = rawText.match(/```constrix_chart\s*([\s\S]*?)```/i);
  if (chartMatch && chartMatch[1]) {
    try {
      const parsedJson = JSON.parse(chartMatch[1].trim());
      const valid = proposedChartSchema.safeParse(parsedJson);
      if (valid.success) {
        proposedChart = valid.data;
        cleanText = cleanText.replace(chartMatch[0], '');
      }
    } catch {
      // Leave text intact if model emitted malformed JSON
    }
  }

  return {
    cleanText: cleanText.replace(/\n{3,}/g, '\n\n').trim() || rawText.trim(),
    proposedSchedule,
    proposedChart,
  };
}

app.post('/api/ai/ask', async (req: AuthRequest, res) => {
  const parsed = aiAskSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI request payload' });
    return;
  }

  const effectivePrompt =
    parsed.data.prompt.trim() ||
    (parsed.data.attachments.length > 0
      ? 'Проанализируй прикреплённые файлы: извлеки ключевые работы, объёмы, суммы, риски и построй календарный график работ и сводную диаграмму.'
      : '');

  if (effectivePrompt.length < 2) {
    res.status(400).json({ error: 'Введите запрос или прикрепите файл для анализа.' });
    return;
  }

  let selectedProvider: typeof aiProviders.$inferSelect | undefined;
  let attachmentLogSuffix = '';
  try {
    await ensureAiSeeded();
    const [feature] = await db
      .select()
      .from(aiFeatureConfig)
      .where(eq(aiFeatureConfig.featureKey, parsed.data.featureKey))
      .limit(1);

    if (feature && !feature.isEnabled) {
      res.status(403).json({ error: `AI feature "${feature.labelRu}" is disabled by administrator.` });
      return;
    }

    const allProviders = await db.select().from(aiProviders).orderBy(asc(aiProviders.id));
    const requestedKey = parsed.data.providerKey || feature?.preferredProviderKey || undefined;
    selectedProvider =
      (requestedKey
        ? allProviders.find((p) => p.providerKey === requestedKey && p.isEnabled)
        : undefined) ??
      allProviders.find((p) => p.isDefault && p.isEnabled) ??
      allProviders.find((p) => p.isEnabled);

    if (!selectedProvider) {
      res.status(503).json({ error: 'No enabled AI providers configured in AI Gateway.' });
      return;
    }

    // Validate & parse uploaded attachments (JPG/PNG/PDF/DOCX/XLSX/CSV)
    let processedAttachments: Awaited<ReturnType<typeof processAiAttachments>> | null = null;
    if (parsed.data.attachments.length > 0) {
      if (!selectedProvider.allowExternalData) {
        res.status(403).json({
          error: `Передача файлов и данных проектов запрещена для провайдера "${selectedProvider.displayName}". Включите разрешение в настройках AI Gateway или переключитесь на Gemini.`,
        });
        return;
      }
      try {
        processedAttachments = await processAiAttachments(parsed.data.attachments);
      } catch (attErr) {
        res.status(400).json({
          error: attErr instanceof Error ? attErr.message : 'Ошибка обработки прикреплённых файлов.',
        });
        return;
      }
      attachmentLogSuffix = ` [Файлы: ${processedAttachments.metadata.map((m) => m.name).join(', ')}]`;
    }

    const targetModel =
      parsed.data.model || feature?.preferredModel || selectedProvider.defaultModel;

    // Fetch live project context from PostgreSQL & compute deterministic verified metrics
    const [allProj, allTasks, allEst, allMat, allPers, allEquip, allInsp, allRegs] =
      await Promise.all([
        db.select().from(projects),
        db.select().from(tasks),
        db.select().from(estimates),
        db.select().from(materials),
        db.select().from(personnel),
        db.select().from(equipment),
        db.select().from(inspections),
        db.select().from(regulations),
      ]);

    const pid = parsed.data.projectId;
    const sProj = pid ? allProj.filter((p) => p.id === pid) : allProj;
    const sTasks = pid ? allTasks.filter((t) => t.projectId === pid) : allTasks;
    const sEst = pid ? allEst.filter((e) => e.projectId === pid) : allEst;
    const sMat = pid ? allMat.filter((m) => m.projectId === pid) : allMat;
    const sPers = pid ? allPers.filter((p) => p.projectId === pid) : allPers;
    const sEquip = pid ? allEquip.filter((e) => e.projectId === pid) : allEquip;
    const sInsp = pid ? allInsp.filter((i) => i.projectId === pid) : allInsp;

    const totalPlannedBudgetUzs = sProj.reduce((a, p) => a + p.plannedBudget, 0);
    const totalActualSpentUzs = sProj.reduce((a, p) => a + p.actualSpent, 0);
    const budgetVariancePct =
      totalPlannedBudgetUzs > 0
        ? Math.round(((totalActualSpentUzs - totalPlannedBudgetUzs) / totalPlannedBudgetUzs) * 1000) / 10
        : 0;
    const avgProgressPct =
      sProj.length > 0
        ? Math.round((sProj.reduce((a, p) => a + p.progressPercent, 0) / sProj.length) * 10) / 10
        : 0;
    const delayedTasks = sTasks.filter((t) => t.status === 'delayed');
    const criticalTasks = sTasks.filter((t) => t.isCritical);
    const shortageMaterials = sMat.filter((m) => m.status === 'low_stock' || m.status === 'critical');
    const openInspections = sInsp.filter((i) => i.status !== 'resolved');
    const totalWorkers = sPers.reduce((a, p) => a + p.headcount, 0);

    const dataScopeSent: 'full' | 'sanitized' = selectedProvider.allowExternalData
      ? 'full'
      : 'sanitized';

    const verifiedMetrics = {
      projectsCount: sProj.length,
      totalPlannedBudgetUzs,
      totalActualSpentUzs,
      budgetVariancePct,
      avgProgressPct,
      delayedTasksCount: delayedTasks.length,
      criticalTasksCount: criticalTasks.length,
      shortageMaterialsCount: shortageMaterials.length,
      openInspectionsCount: openInspections.length,
      totalWorkers,
      dataScopeSent,
    };

    const langNames: Record<string, string> = {
      ru: 'Russian',
      uz: 'Uzbek (Latin)',
      en: 'English',
      tr: 'Turkish',
    };

    const todayIso = new Date().toISOString().slice(0, 10);
    const shouldOfferStructuredVisuals =
      parsed.data.buildSchedule ||
      parsed.data.featureKey === 'schedule_planning' ||
      (processedAttachments !== null && processedAttachments.metadata.length > 0) ||
      /график|ганта|gantt|диаграмм|chart|schedule|kalendar|jadval|takvim|смет|boq|план работ/i.test(effectivePrompt);

    const structuredInstructions = shouldOfferStructuredVisuals
      ? [
          '',
          'VISUAL & SCHEDULE OUTPUT FORMAT (use when the request or attached files contain tasks/stages/dates or numeric series):',
          '1) If you can extract or propose a construction work schedule (календарный график / диаграмма Ганта), include EXACTLY one fenced block tagged `constrix_schedule` containing a valid JSON array (no comments, no trailing commas):',
          '```constrix_schedule',
          `[{"code":"1.1","title":"Наименование этапа/работы","phase":"Этап","assigneeName":"","startDate":"${todayIso}","endDate":"${todayIso}","durationDays":14,"progressPercent":0,"isMilestone":false,"isCritical":false,"dependencyCode":null}]`,
          '```',
          'Use ISO dates YYYY-MM-DD (starting from the project startDate or document dates, or today if unspecified). Include logical dependencies using `dependencyCode`.',
          '2) If you can extract numeric metrics/comparisons suitable for a bar or line chart (costs, volumes, quantities, progress, materials), include EXACTLY one fenced block tagged `constrix_chart` containing valid JSON:',
          '```constrix_chart',
          '{"title":"Название диаграммы","chartType":"bar","unit":"UZS / м³ / %","primaryLabel":"План","comparisonLabel":"Факт","data":[{"label":"Позиция 1","value":100,"comparisonValue":85}]}',
          '```',
          'Omit `comparisonLabel`/`comparisonValue` if only one numeric series exists.',
        ].join('\n')
      : '';

    const baseSystem = [
      'You are the CONSTRIX Construction Management AI Assistant (TZ-PUS-001, Republic of Uzbekistan).',
      `Reply strictly in ${langNames[parsed.data.language] ?? 'Russian'}.`,
      'Ground every figure in the provided verified database snapshot and attached files. Cite Uzbekistan construction norms (ШНК 3.01.01-22, ШНК 3.01.02-23, ШНҚ 3.01.03-24, ШНК 3.01.04-19, O‘z DSt, СПДС, Градостроительный кодекс РУз) where relevant.',
      'When files (drawings, photos, PDFs, Word docs, Excel BOQs) are attached, thoroughly extract works, volumes, dates, costs, material needs, and potential risks.',
      'Be concise, structured with clear headings and bullet points. Never fabricate figures not present in the context; if estimating schedule durations from work scope, clearly note they are preliminary.',
      'Always remind concisely at the end that AI recommendations require specialist verification before modifying schedules, estimates, or budgets.',
      feature?.systemPromptOverride ? `Additional task guidance: ${feature.systemPromptOverride}` : '',
      structuredInstructions,
    ]
      .filter(Boolean)
      .join('\n');

    const contextBlock =
      dataScopeSent === 'full'
        ? JSON.stringify(
            {
              verifiedSummary: verifiedMetrics,
              projects: sProj.map((p) => ({
                code: p.code,
                name: p.name,
                region: p.region,
                status: p.status,
                plannedBudgetUZS: p.plannedBudget,
                actualSpentUZS: p.actualSpent,
                progressPct: p.progressPercent,
                startDate: p.startDate,
                endDate: p.endDate,
              })),
              tasks: sTasks.slice(0, 30).map((t) => ({
                wbs: t.code,
                title: t.title,
                phase: t.phase,
                start: t.startDate,
                end: t.endDate,
                progressPct: t.progressPercent,
                critical: t.isCritical,
                status: t.status,
              })),
              estimates: sEst.slice(0, 25).map((e) => ({
                code: e.code,
                category: e.category,
                title: e.title,
                unit: e.unit,
                plannedQty: e.plannedQty,
                actualQty: e.actualQty,
                plannedTotalUZS: e.plannedTotal,
                actualTotalUZS: e.actualTotal,
                varianceUZS: e.actualTotal - e.plannedTotal,
              })),
              materialsShortages: shortageMaterials.map((m) => ({
                sku: m.sku,
                name: m.name,
                unit: m.unit,
                required: m.requiredQty,
                stock: m.stockQty,
                procured: m.procuredQty,
                deficit: Math.max(0, m.requiredQty - m.procuredQty),
                status: m.status,
              })),
              crews: sPers.map((p) => ({
                crew: p.crewName,
                role: p.tradeRole,
                headcount: p.headcount,
                utilizationPct: p.utilizationPercent,
                loggedHours: p.loggedHours,
                plannedHours: p.plannedHours,
                status: p.status,
              })),
              equipment: sEquip.map((e) => ({
                code: e.inventoryCode,
                name: e.name,
                utilizationPct: e.utilizationPercent,
                nextMaintenance: e.nextMaintenanceDate,
                status: e.status,
              })),
              openInspections: openInspections.map((i) => ({
                code: i.code,
                title: i.title,
                type: i.inspectionType,
                norm: i.normReference,
                deviationPct: i.deviationPercent,
                severity: i.severity,
                dueDate: i.dueDate,
                status: i.status,
              })),
              regulations: allRegs.map((r) => ({
                code: r.code,
                title: r.title,
                status: r.applicabilityStatus,
              })),
            },
            null,
            0,
          )
        : JSON.stringify({
            notice: 'External data sharing disabled for this provider. Confidential project names, clients, and financial amounts withheld.',
            verifiedSummary: {
              projectsCount: verifiedMetrics.projectsCount,
              avgProgressPct: verifiedMetrics.avgProgressPct,
              delayedTasksCount: verifiedMetrics.delayedTasksCount,
              shortageMaterialsCount: verifiedMetrics.shortageMaterialsCount,
              openInspectionsCount: verifiedMetrics.openInspectionsCount,
            },
            regulations: allRegs.map((r) => `${r.code}: ${r.title}`),
          });

    const docTextSection =
      processedAttachments && processedAttachments.extractedTextBlocks.length > 0
        ? `\n\nExtracted document contents:\n${processedAttachments.extractedTextBlocks.join('\n\n')}`
        : '';

    const userPrompt = `Data snapshot:\n${contextBlock}${docTextSection}\n\nUser request (${parsed.data.featureKey}):\n${effectivePrompt}`;

    // Give providers slightly higher token ceiling when building structured schedules/charts
    const effectiveProvider = shouldOfferStructuredVisuals
      ? { ...selectedProvider, maxTokens: Math.max(selectedProvider.maxTokens, 4096) }
      : selectedProvider;

    const result = await invokeAiGateway({
      provider: effectiveProvider,
      model: targetModel,
      systemPrompt: baseSystem,
      userPrompt,
      attachments: processedAttachments?.multimodalParts ?? [],
    });

    const { cleanText, proposedSchedule, proposedChart } = extractStructuredBlocks(result.text);
    const cost = estimateCostUsd(selectedProvider, result.inputTokens, result.outputTokens);

    await db.insert(aiRequestLogs).values({
      userId: req.appUser!.id,
      userEmail: req.appUser!.email,
      providerKey: selectedProvider.providerKey,
      model: result.model,
      featureKey: parsed.data.featureKey,
      projectId: parsed.data.projectId,
      promptPreview: `${effectivePrompt}${attachmentLogSuffix}`.slice(0, 180),
      responseText: cleanText.slice(0, 2000),
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      estimatedCostUsd: cost,
      latencyMs: result.latencyMs,
      status: 'success',
      errorMessage: '',
    });

    await recordAudit(
      req,
      'AI_QUERY',
      'ai',
      parsed.data.featureKey,
      selectedProvider.providerKey,
      `Запрос к AI Gateway (${selectedProvider.providerKey}/${result.model}, ${result.inputTokens + result.outputTokens} токенов${attachmentLogSuffix})`,
    );

    res.json({
      answer: cleanText,
      providerKey: selectedProvider.providerKey,
      providerName: selectedProvider.displayName,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      estimatedCostUsd: cost,
      latencyMs: result.latencyMs,
      advisoryOnly: true,
      verifiedMetrics,
      attachments: processedAttachments?.metadata ?? [],
      proposedSchedule,
      proposedChart,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'AI Gateway request failed';
    if (selectedProvider) {
      await db.insert(aiRequestLogs).values({
        userId: req.appUser!.id,
        userEmail: req.appUser!.email,
        providerKey: selectedProvider.providerKey,
        model: parsed.data.model || selectedProvider.defaultModel,
        featureKey: parsed.data.featureKey,
        projectId: parsed.data.projectId,
        promptPreview: `${effectivePrompt}${attachmentLogSuffix}`.slice(0, 180),
        responseText: '',
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
        latencyMs: 0,
        status: msg.toLowerCase().includes('timed out') ? 'timeout' : 'error',
        errorMessage: msg.slice(0, 300),
      }).catch(() => undefined);
    }
    res.status(502).json({ error: msg });
  }
});

// Mount Vite middleware in dev, serve static dist in prod
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`CONSTRIX server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CONSTRIX server:', err);
  process.exit(1);
});
