import * as XLSX from 'xlsx';
import type { WorkspaceData } from '../types';

export function exportWorkspaceXlsx(data: WorkspaceData, scopeName = 'CONSTRIX_Report') {
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.projects.map((p) => ({
        Code: p.code,
        Name: p.name,
        Region: p.region,
        Client: p.clientName,
        Manager: p.managerName,
        Status: p.status,
        PlannedBudget_UZS: p.plannedBudget,
        ActualSpent_UZS: p.actualSpent,
        Progress_Pct: p.progressPercent,
        StartDate: p.startDate,
        EndDate: p.endDate,
      })),
    ),
    'Projects',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.tasks.map((t) => ({
        ProjectId: t.projectId,
        WBS: t.code,
        Title: t.title,
        Phase: t.phase,
        Assignee: t.assigneeName,
        StartDate: t.startDate,
        EndDate: t.endDate,
        DurationDays: t.durationDays,
        Progress_Pct: t.progressPercent,
        Critical: t.isCritical ? 'YES' : 'NO',
        Status: t.status,
      })),
    ),
    'Tasks_Gantt',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.estimates.map((e) => ({
        ProjectId: e.projectId,
        Code: e.code,
        Category: e.category,
        Title: e.title,
        Unit: e.unit,
        PlannedQty: e.plannedQty,
        ActualQty: e.actualQty,
        UnitRate_UZS: e.unitRate,
        PlannedTotal_UZS: e.plannedTotal,
        ActualTotal_UZS: e.actualTotal,
        Variance_UZS: e.actualTotal - e.plannedTotal,
      })),
    ),
    'Estimates_BOQ',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.materials.map((m) => ({
        SKU: m.sku,
        Name: m.name,
        Category: m.category,
        Unit: m.unit,
        RequiredQty: m.requiredQty,
        StockQty: m.stockQty,
        ProcuredQty: m.procuredQty,
        MinStockQty: m.minStockQty,
        UnitPrice_UZS: m.unitPrice,
        Supplier: m.supplier,
        Status: m.status,
      })),
    ),
    'Materials',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.personnel.map((p) => ({
        Crew: p.crewName,
        Lead: p.fullName,
        Role: p.tradeRole,
        Headcount: p.headcount,
        DailyRate_UZS: p.dailyRate,
        Utilization_Pct: p.utilizationPercent,
        LoggedHours: p.loggedHours,
        PlannedHours: p.plannedHours,
        Status: p.status,
      })),
    ),
    'Personnel',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.equipment.map((e) => ({
        Code: e.inventoryCode,
        Name: e.name,
        Model: e.model,
        Operator: e.operatorName,
        HourlyRate_UZS: e.hourlyRate,
        OperatingHours: e.operatingHours,
        Utilization_Pct: e.utilizationPercent,
        NextMaintenance: e.nextMaintenanceDate,
        Status: e.status,
      })),
    ),
    'Equipment',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.inspections.map((i) => ({
        Code: i.code,
        Title: i.title,
        Type: i.inspectionType,
        Norm: i.normReference,
        PlannedVol: i.plannedVolume,
        ActualVol: i.actualVolume,
        Deviation_Pct: i.deviationPercent,
        Severity: i.severity,
        DueDate: i.dueDate,
        Status: i.status,
      })),
    ),
    'Control',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      data.regulations.map((r) => ({
        Code: r.code,
        Title: r.title,
        Authority: r.authority,
        Edition: r.editionYear,
        Jurisdiction: r.jurisdiction,
        Applicability: r.applicabilityStatus,
      })),
    ),
    'Regulations',
  );

  const safeName = scopeName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${safeName}_${dateStr}.xlsx`);
}

export function exportSheetXlsx(rows: Record<string, unknown>[], sheetName: string, fileName: string) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export interface ImportedEstimateRow {
  code: string;
  category: string;
  title: string;
  unit: string;
  plannedQty: number;
  actualQty: number;
  unitRate: number;
  notes: string;
}

export async function parseEstimateSpreadsheet(file: File): Promise<ImportedEstimateRow[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet]!);
  return raw
    .map((r, idx) => {
      const code = String(r.code ?? r.Code ?? r['Код'] ?? `IMP-${idx + 1}`).trim();
      const category = String(r.category ?? r.Category ?? r['Раздел'] ?? 'Общестроительные работы').trim();
      const title = String(r.title ?? r.Title ?? r['Наименование'] ?? '').trim();
      const unit = String(r.unit ?? r.Unit ?? r['Ед.'] ?? 'шт.').trim();
      const plannedQty = Number(r.plannedQty ?? r.PlannedQty ?? r['План'] ?? 0) || 0;
      const actualQty = Number(r.actualQty ?? r.ActualQty ?? r['Факт'] ?? 0) || 0;
      const unitRate = Number(r.unitRate ?? r.UnitRate ?? r['Расценка'] ?? 0) || 0;
      const notes = String(r.notes ?? r.Notes ?? r['Примечание'] ?? '').trim();
      return { code, category, title, unit, plannedQty, actualQty, unitRate, notes };
    })
    .filter((row) => row.title.length >= 2);
}

export function downloadTextCard(filename: string, lines: string[]) {
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
