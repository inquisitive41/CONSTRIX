import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiFeatureConfig,
  aiProviders,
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
} from './schema.ts';
import { DEFAULT_AI_FEATURES, DEFAULT_AI_PROVIDERS } from '../lib/ai-gateway.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureInitialData(userId: number, userEmail: string, userRole: string) {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = runSeed(userId, userEmail, userRole).finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}

async function runSeed(userId: number, userEmail: string, userRole: string) {
  const [aiProvCount] = await db.select({ value: count() }).from(aiProviders);
  if ((aiProvCount?.value ?? 0) === 0) {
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

  const [aiFeatCount] = await db.select({ value: count() }).from(aiFeatureConfig);
  if ((aiFeatCount?.value ?? 0) === 0) {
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

  const [regCount] = await db.select({ value: count() }).from(regulations);
  if ((regCount?.value ?? 0) === 0) {
    await db
      .insert(regulations)
      .values([
        {
          code: 'ГОСТ 34.602-2020',
          title: 'Информационные технологии. Комплекс стандартов на автоматизированные системы. Техническое задание на создание автоматизированной системы',
          authority: 'Межгосударственный совет по стандартизации (МГС)',
          editionYear: '2020',
          jurisdiction: 'Межгосударственный / РУз (основа структуры ТЗ)',
          category: 'IT и АСУ',
          applicabilityStatus: 'verify_edition',
          notes: 'Используется как основа структуры технического задания. Обязательность и статус применения в юрисдикции РУз подтверждаются отдельно.',
        },
        {
          code: 'Градостроительный кодекс РУз',
          title: 'Градостроительный кодекс Республики Узбекистан (Закон № ЗРУ-676)',
          authority: 'Олий Мажлис Республики Узбекистан',
          editionYear: '2021 (действ. ред.)',
          jurisdiction: 'Республика Узбекистан',
          category: 'Законодательство',
          applicabilityStatus: 'mandatory',
          notes: 'Правовые основы градостроительной деятельности, порядок экспертизы, разрешения на строительство и государственного надзора.',
        },
        {
          code: 'ШНК 3.01.01-22',
          title: 'Организация строительного производства',
          authority: 'Министерство строительства и ЖКХ РУз',
          editionYear: '2022',
          jurisdiction: 'Республика Узбекистан',
          category: 'Организация строительства',
          applicabilityStatus: 'mandatory',
          notes: 'Правила подготовки и организации строительства, составление ПОС и ППР, календарное планирование и логистика площадки.',
        },
        {
          code: 'ШНК 3.01.02-23',
          title: 'Техника безопасности в строительстве',
          authority: 'Министерство строительства и ЖКХ РУз',
          editionYear: '2023',
          jurisdiction: 'Республика Узбекистан',
          category: 'Охрана труда и ТБ',
          applicabilityStatus: 'mandatory',
          notes: 'Обязательные требования безопасности при земляных, монтажных, высотных, бетонных и сварочных работах.',
        },
        {
          code: 'ШНҚ 3.01.03-24',
          title: 'Геодезические работы в строительстве',
          authority: 'Министерство строительства и ЖКХ РУз',
          editionYear: '2024',
          jurisdiction: 'Республика Узбекистан',
          category: 'Геодезия',
          applicabilityStatus: 'mandatory',
          notes: 'Требования к геодезической разбивочной основе, контролю геометрических параметров и исполнительной геодезической съёмке.',
        },
        {
          code: 'ШНК 3.01.04-19',
          title: 'Приёмка завершённых строительством объектов',
          authority: 'Министерство строительства и ЖКХ РУз',
          editionYear: '2019',
          jurisdiction: 'Республика Узбекистан',
          category: 'Приёмка и ввод',
          applicabilityStatus: 'mandatory',
          notes: 'Регламент работы рабочих и приёмочных комиссий, оформление актов приёмки и ввод объектов в эксплуатацию.',
        },
        {
          code: 'O‘z DSt',
          title: 'Национальные стандарты Республики Узбекистан (строительные материалы и испытания)',
          authority: 'Узбекское агентство по техническому регулированию',
          editionYear: 'Актуальная ред.',
          jurisdiction: 'Республика Узбекистан',
          category: 'Стандарты материалов',
          applicabilityStatus: 'reference',
          notes: 'Применимые стандарты на бетон, арматуру, цемент, теплоизоляцию и методы неразрушающего контроля.',
        },
        {
          code: 'СПДС / ГОСТ Р 21',
          title: 'Система проектной документации для строительства',
          authority: 'Межгосударственные стандарты / МГС',
          editionYear: '2020–2024',
          jurisdiction: 'Межгосударственный / Справочно',
          category: 'Проектная документация',
          applicabilityStatus: 'verify_edition',
          notes: 'Правила оформления, маркировки, спецификаций и ведомостей объёмов работ в рабочей документации.',
        },
      ])
      .onConflictDoNothing();
  }

  const [projCount] = await db.select({ value: count() }).from(projects);
  if ((projCount?.value ?? 0) > 0) {
    return;
  }

  const insertedProjects = await db
    .insert(projects)
    .values([
      {
        code: 'PRJ-TSH-01',
        name: 'Бизнес-центр «Амир Темур Плаза»',
        location: 'пр. Амира Темура, 108',
        region: 'Ташкент',
        projectType: 'Коммерческое здание (класс A)',
        clientName: 'ООО «Tashkent Urban Development»',
        managerName: 'Алишер Каримов',
        status: 'in_progress',
        currency: 'UZS',
        plannedBudget: 185000000000,
        actualSpent: 118400000000,
        progressPercent: 64,
        startDate: '2026-01-15',
        endDate: '2027-04-30',
        imageUrl: '/src/assets/images/project_tashkent_tower_1798214668722.jpg',
        description: 'Строительство 16-этажного делового центра с двухуровневым подземным паркингом, витражным остеклением и энергоэффективными инженерными системами.',
        createdByUserId: userId,
      },
      {
        code: 'PRJ-SMK-02',
        name: 'Логистический хаб «Самарканд Карго»',
        location: 'Трасса М-39, км 14',
        region: 'Самарканд',
        projectType: 'Промышленно-логистический комплекс',
        clientName: 'СП «SilkRoad Logistics Group»',
        managerName: 'Рустам Ходжаев',
        status: 'in_progress',
        currency: 'UZS',
        plannedBudget: 96000000000,
        actualSpent: 74880000000,
        progressPercent: 78,
        startDate: '2025-11-01',
        endDate: '2027-01-20',
        imageUrl: '/src/assets/images/project_samarkand_logistics_1798214667327.jpg',
        description: 'Многофункциональный распределительный центр площадью 28 000 м² со стальными фермами, рампой для 24 фур и холодильной секцией.',
        createdByUserId: userId,
      },
      {
        code: 'PRJ-BKH-03',
        name: 'Медицинский центр «Бухара Мед»',
        location: 'ул. Ибн Сино, 42',
        region: 'Бухара',
        projectType: 'Социальный объект (здравоохранение)',
        clientName: 'Фонд развития медицины Бухары',
        managerName: 'Дилноза Рахимова',
        status: 'in_progress',
        currency: 'UZS',
        plannedBudget: 64000000000,
        actualSpent: 29120000000,
        progressPercent: 41,
        startDate: '2026-03-01',
        endDate: '2027-06-15',
        imageUrl: '/src/assets/images/project_bukhara_medical_1798214667855.jpg',
        description: 'Трёхэтажный диагностико-лечебный корпус из архитектурного бетона с отделением МРТ, чистыми помещениями и автономным энергоцентром.',
        createdByUserId: userId,
      },
    ])
    .returning();

  const p1 = insertedProjects[0]!;
  const p2 = insertedProjects[1]!;
  const p3 = insertedProjects[2]!;

  // Tasks for Project 1 (Tashkent)
  const p1t1 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.1', title: 'Подготовка площадки и геодезическая разбивка', phase: 'Подготовка',
    assigneeName: 'Шерзод Тошев', startDate: '2026-01-15', endDate: '2026-02-20', durationDays: 36,
    progressPercent: 100, isMilestone: false, isCritical: true, status: 'completed', sortOrder: 1,
  }).returning())[0]!;
  const p1t2 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.2', title: 'Котлован и свайное основание', phase: 'Нулевой цикл',
    assigneeName: 'Бахтиёр Юлдашев', startDate: '2026-02-21', endDate: '2026-04-15', durationDays: 53,
    progressPercent: 100, dependencyTaskId: p1t1.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'completed', sortOrder: 2,
  }).returning())[0]!;
  const p1t3 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.3', title: 'Монолитный каркас (1–16 этажи)', phase: 'Конструктив',
    assigneeName: 'Отабек Сафаров', startDate: '2026-04-16', endDate: '2026-10-10', durationDays: 177,
    progressPercent: 92, dependencyTaskId: p1t2.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'in_progress', sortOrder: 3,
  }).returning())[0]!;
  const p1t4 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.4', title: 'Приёмка несущего каркаса (веха)', phase: 'Конструктив',
    assigneeName: 'Алишер Каримов', startDate: '2026-10-11', endDate: '2026-10-15', durationDays: 4,
    progressPercent: 0, dependencyTaskId: p1t3.id, dependencyType: 'FS', isMilestone: true, isCritical: true, status: 'not_started', sortOrder: 4,
  }).returning())[0]!;
  const p1t5 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.5', title: 'Монтаж витражного фасада', phase: 'Фасад и кровля',
    assigneeName: 'Эркин Муродов', startDate: '2026-08-15', endDate: '2027-01-20', durationDays: 158,
    progressPercent: 58, dependencyTaskId: p1t3.id, dependencyType: 'SS', isMilestone: false, isCritical: true, status: 'in_progress', sortOrder: 5,
  }).returning())[0]!;
  const p1t6 = (await db.insert(tasks).values({
    projectId: p1.id, code: '1.6', title: 'Инженерные сети (ОВиК, ВК, ЭОМ)', phase: 'Инженерия',
    assigneeName: 'Фарход Абдуллаев', startDate: '2026-10-16', endDate: '2027-03-10', durationDays: 145,
    progressPercent: 34, dependencyTaskId: p1t4.id, dependencyType: 'FS', isMilestone: false, isCritical: false, status: 'in_progress', sortOrder: 6,
  }).returning())[0]!;
  await db.insert(tasks).values({
    projectId: p1.id, code: '1.7', title: 'Чистовая отделка и ввод в эксплуатацию', phase: 'Завершение',
    assigneeName: 'Алишер Каримов', startDate: '2027-01-21', endDate: '2027-04-30', durationDays: 99,
    progressPercent: 10, dependencyTaskId: p1t5.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'delayed', sortOrder: 7,
  });

  // Tasks for Project 2 (Samarkand)
  const p2t1 = (await db.insert(tasks).values({
    projectId: p2.id, code: '2.1', title: 'Вертикальная планировка и уплотнение грунта', phase: 'Подготовка',
    assigneeName: 'Джасур Исмоилов', startDate: '2025-11-01', endDate: '2026-01-10', durationDays: 70,
    progressPercent: 100, isMilestone: false, isCritical: true, status: 'completed', sortOrder: 1,
  }).returning())[0]!;
  const p2t2 = (await db.insert(tasks).values({
    projectId: p2.id, code: '2.2', title: 'Фундаменты стаканного типа и бетонная плита', phase: 'Нулевой цикл',
    assigneeName: 'Санжар Норматов', startDate: '2026-01-11', endDate: '2026-04-20', durationDays: 99,
    progressPercent: 100, dependencyTaskId: p2t1.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'completed', sortOrder: 2,
  }).returning())[0]!;
  const p2t3 = (await db.insert(tasks).values({
    projectId: p2.id, code: '2.3', title: 'Монтаж стальных ферм и кровельного пирога', phase: 'Металлоконструкции',
    assigneeName: 'Илхом Кадыров', startDate: '2026-04-21', endDate: '2026-09-15', durationDays: 147,
    progressPercent: 86, dependencyTaskId: p2t2.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'in_progress', sortOrder: 3,
  }).returning())[0]!;
  const p2t4 = (await db.insert(tasks).values({
    projectId: p2.id, code: '2.4', title: 'Монтаж сэндвич-панелей и докшелтеров', phase: 'Ограждающие конструкции',
    assigneeName: 'Илхом Кадыров', startDate: '2026-08-01', endDate: '2026-11-25', durationDays: 116,
    progressPercent: 65, dependencyTaskId: p2t3.id, dependencyType: 'SS', isMilestone: false, isCritical: false, status: 'in_progress', sortOrder: 4,
  }).returning())[0]!;
  await db.insert(tasks).values({
    projectId: p2.id, code: '2.5', title: 'Пусконаладка холодильных камер и сдача', phase: 'Завершение',
    assigneeName: 'Рустам Ходжаев', startDate: '2026-11-26', endDate: '2027-01-20', durationDays: 55,
    progressPercent: 20, dependencyTaskId: p2t4.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'in_progress', sortOrder: 5,
  });

  // Tasks for Project 3 (Bukhara)
  const p3t1 = (await db.insert(tasks).values({
    projectId: p3.id, code: '3.1', title: 'Инженерные изыскания и разбивочная сеть', phase: 'Подготовка',
    assigneeName: 'Тимур Азизов', startDate: '2026-03-01', endDate: '2026-04-10', durationDays: 40,
    progressPercent: 100, isMilestone: false, isCritical: true, status: 'completed', sortOrder: 1,
  }).returning())[0]!;
  const p3t2 = (await db.insert(tasks).values({
    projectId: p3.id, code: '3.2', title: 'Фундаментная плита и гидроизоляция', phase: 'Нулевой цикл',
    assigneeName: 'Камол Эргашев', startDate: '2026-04-11', endDate: '2026-06-30', durationDays: 80,
    progressPercent: 100, dependencyTaskId: p3t1.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'completed', sortOrder: 2,
  }).returning())[0]!;
  const p3t3 = (await db.insert(tasks).values({
    projectId: p3.id, code: '3.3', title: 'Монолитные стены и фасадный бетон', phase: 'Конструктив',
    assigneeName: 'Камол Эргашев', startDate: '2026-07-01', endDate: '2026-12-20', durationDays: 172,
    progressPercent: 52, dependencyTaskId: p3t2.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'in_progress', sortOrder: 3,
  }).returning())[0]!;
  const p3t4 = (await db.insert(tasks).values({
    projectId: p3.id, code: '3.4', title: 'Спецсети медгазов и вентиляции', phase: 'Инженерия',
    assigneeName: 'Фарход Абдуллаев', startDate: '2026-12-21', endDate: '2027-04-10', durationDays: 110,
    progressPercent: 5, dependencyTaskId: p3t3.id, dependencyType: 'FS', isMilestone: false, isCritical: true, status: 'not_started', sortOrder: 4,
  }).returning())[0]!;
  await db.insert(tasks).values({
    projectId: p3.id, code: '3.5', title: 'Сдача комиссии по ШНК 3.01.04-19', phase: 'Приёмка',
    assigneeName: 'Дилноза Рахимова', startDate: '2027-06-01', endDate: '2027-06-15', durationDays: 14,
    progressPercent: 0, dependencyTaskId: p3t4.id, dependencyType: 'FS', isMilestone: true, isCritical: true, status: 'not_started', sortOrder: 5,
  });

  void p1t6;

  // Estimates / BOQ
  await db.insert(estimates).values([
    { projectId: p1.id, code: 'EST-01.01', category: 'Земляные работы', title: 'Разработка котлована с вывозом грунта', unit: 'м³', plannedQty: 18500, actualQty: 19200, unitRate: 145000, plannedTotal: 2682500000, actualTotal: 2784000000, notes: 'Небольшой перерасход из-за укрепления откосов' },
    { projectId: p1.id, code: 'EST-01.02', category: 'Фундамент', title: 'Буронабивные сваи Ø800 мм', unit: 'п.м.', plannedQty: 3200, actualQty: 3200, unitRate: 1850000, plannedTotal: 5920000000, actualTotal: 5920000000, notes: 'По проекту' },
    { projectId: p1.id, code: 'EST-01.03', category: 'Монолитные работы', title: 'Бетонирование каркаса В30 с армированием', unit: 'м³', plannedQty: 14800, actualQty: 13650, unitRate: 2950000, plannedTotal: 43660000000, actualTotal: 40267500000, notes: 'Выполнено 92%' },
    { projectId: p1.id, code: 'EST-01.04', category: 'Фасадные работы', title: 'Алюминиевые витражные системы Schüco', unit: 'м²', plannedQty: 11200, actualQty: 6500, unitRate: 4850000, plannedTotal: 54320000000, actualTotal: 31525000000, notes: 'Поставка стеклопакетов в графике' },
    { projectId: p1.id, code: 'EST-01.05', category: 'Инженерные системы', title: 'Вентиляция, кондиционирование VRF и электрика', unit: 'компл.', plannedQty: 1, actualQty: 0.42, unitRate: 46500000000, plannedTotal: 46500000000, actualTotal: 19530000000, notes: 'Монтаж магистральных стояков' },
    { projectId: p1.id, code: 'EST-01.06', category: 'Отделка и благоустройство', title: 'Чистовая отделка МОП и благоустройство', unit: 'м²', plannedQty: 9400, actualQty: 1150, unitRate: 3395000, plannedTotal: 31917500000, actualTotal: 3904250000, notes: 'Начаты работы на 1–2 этажах' },

    { projectId: p2.id, code: 'EST-02.01', category: 'Земляные работы', title: 'Устройство щебёночного основания и планировка', unit: 'м³', plannedQty: 26000, actualQty: 26000, unitRate: 240000, plannedTotal: 6240000000, actualTotal: 6240000000, notes: 'Завершено' },
    { projectId: p2.id, code: 'EST-02.02', category: 'Фундамент', title: 'Топпинговые промышленные полы В25', unit: 'м²', plannedQty: 28000, actualQty: 28000, unitRate: 820000, plannedTotal: 22960000000, actualTotal: 23450000000, notes: 'Корректировка толщины слоя' },
    { projectId: p2.id, code: 'EST-02.03', category: 'Металлоконструкции', title: 'Изготовление и монтаж стальных ферм', unit: 'т', plannedQty: 1450, actualQty: 1250, unitRate: 24800000, plannedTotal: 35960000000, actualTotal: 31000000000, notes: 'Остаток монтажа секции С' },
    { projectId: p2.id, code: 'EST-02.04', category: 'Ограждающие конструкции', title: 'Сэндвич-панели PIR 120 мм и кровля', unit: 'м²', plannedQty: 32500, actualQty: 21100, unitRate: 948000, plannedTotal: 30840000000, actualTotal: 14190000000, notes: 'В процессе' },

    { projectId: p3.id, code: 'EST-03.01', category: 'Фундамент', title: 'Монолитная фундаментная плита 900 мм', unit: 'м³', plannedQty: 4200, actualQty: 4200, unitRate: 2650000, plannedTotal: 11130000000, actualTotal: 11130000000, notes: 'Завершено без отклонений' },
    { projectId: p3.id, code: 'EST-03.02', category: 'Монолитные работы', title: 'Архитектурный светлый бетон фасада', unit: 'м³', plannedQty: 6800, actualQty: 3550, unitRate: 3450000, plannedTotal: 23460000000, actualTotal: 12247500000, notes: 'Этажи 1–2 готовы' },
    { projectId: p3.id, code: 'EST-03.03', category: 'Инженерные системы', title: 'Медицинские газы, вентиляция и ЧП', unit: 'компл.', plannedQty: 1, actualQty: 0.18, unitRate: 18500000000, plannedTotal: 18500000000, actualTotal: 3330000000, notes: 'Закупка оборудования' },
    { projectId: p3.id, code: 'EST-03.04', category: 'Отделка и благоустройство', title: 'Спецпокрытия и остекление палат', unit: 'м²', plannedQty: 7400, actualQty: 1120, unitRate: 1474000, plannedTotal: 10910000000, actualTotal: 2412500000, notes: 'В работе' },
  ]);

  // Materials
  await db.insert(materials).values([
    { projectId: p1.id, sku: 'MAT-CON-30', name: 'Бетон товарный В30 (М400)', category: 'Бетон и растворы', unit: 'м³', normPerUnit: 1.02, requiredQty: 15100, stockQty: 420, procuredQty: 13800, minStockQty: 500, unitPrice: 920000, supplier: 'ООО «Binokor Beton»', warehouseLocation: 'Узел Ташкент-1', status: 'low_stock' },
    { projectId: p1.id, sku: 'MAT-REB-500', name: 'Арматура рифлёная А500С Ø16–25', category: 'Металлопрокат', unit: 'т', normPerUnit: 0.11, requiredQty: 1628, stockQty: 215, procuredQty: 1510, minStockQty: 120, unitPrice: 10800000, supplier: 'АО «Узметкомбинат»', warehouseLocation: 'Склад №1, сектор А', status: 'in_stock' },
    { projectId: p1.id, sku: 'MAT-GLS-01', name: 'Энергосберегающий стеклопакет 3-камерный', category: 'Фасады', unit: 'м²', normPerUnit: 1.03, requiredQty: 11536, stockQty: 1240, procuredQty: 7800, minStockQty: 1500, unitPrice: 2150000, supplier: 'СП «Imzo Facade Systems»', warehouseLocation: 'Крытый склад №2', status: 'ordered' },
    { projectId: p1.id, sku: 'MAT-CEM-400', name: 'Портландцемент ПЦ-400 Д20', category: 'Вяжущие', unit: 'т', normPerUnit: 0.35, requiredQty: 2400, stockQty: 380, procuredQty: 2100, minStockQty: 200, unitPrice: 1280000, supplier: 'АО «Кызылкумцемент»', warehouseLocation: 'Склад №1, силос 2', status: 'in_stock' },
    { projectId: p2.id, sku: 'MAT-STL-345', name: 'Фермы стальные оцинкованные С345', category: 'Металлоконструкции', unit: 'т', normPerUnit: 1.0, requiredQty: 1450, stockQty: 68, procuredQty: 1320, minStockQty: 100, unitPrice: 18400000, supplier: 'ООО «Bekabad Steel»', warehouseLocation: 'Площадка Самарканд-С', status: 'critical' },
    { projectId: p2.id, sku: 'MAT-SND-120', name: 'Сэндвич-панель кровельная PIR 120 мм', category: 'Кровля и стены', unit: 'м²', normPerUnit: 1.04, requiredQty: 33800, stockQty: 4100, procuredQty: 25200, minStockQty: 2500, unitPrice: 485000, supplier: 'ООО «ThermoPanel UZ»', warehouseLocation: 'Открытая рампа 3', status: 'in_stock' },
    { projectId: p2.id, sku: 'MAT-TOP-05', name: 'Упрочнитель пола корундовый (топпинг)', category: 'Полы', unit: 'кг', normPerUnit: 5.0, requiredQty: 140000, stockQty: 12000, procuredQty: 140000, minStockQty: 10000, unitPrice: 14500, supplier: 'ООО «Sika Uzbekistan»', warehouseLocation: 'Склад Самарканд-А', status: 'in_stock' },
    { projectId: p3.id, sku: 'MAT-ARC-25', name: 'Архитектурный белый бетон В25 (травертин)', category: 'Бетон и растворы', unit: 'м³', normPerUnit: 1.03, requiredQty: 7004, stockQty: 180, procuredQty: 3730, minStockQty: 300, unitPrice: 1450000, supplier: 'ООО «Bukhara Concrete»', warehouseLocation: 'БСУ Бухара-Запад', status: 'low_stock' },
    { projectId: p3.id, sku: 'MAT-INS-100', name: 'Базальтовый утеплитель 100 мм (130 кг/м³)', category: 'Изоляция', unit: 'м³', normPerUnit: 1.05, requiredQty: 1850, stockQty: 460, procuredQty: 1200, minStockQty: 250, unitPrice: 1120000, supplier: 'ООО «Basalt Wool»', warehouseLocation: 'Склад Бухара №1', status: 'in_stock' },
    { projectId: p3.id, sku: 'MAT-COP-MED', name: 'Медные трубы медицинских газов Ø22–42', category: 'Инженерия', unit: 'п.м.', normPerUnit: 1.05, requiredQty: 4200, stockQty: 350, procuredQty: 1800, minStockQty: 600, unitPrice: 285000, supplier: 'ООО «MedTech Engineering»', warehouseLocation: 'Контейнер №4', status: 'critical' },
  ]);

  // Personnel / Crews
  await db.insert(personnel).values([
    { projectId: p1.id, fullName: 'Отабек Сафаров', crewName: 'Бригада монолитчиков №1', tradeRole: 'Прораб / Монолитные работы', headcount: 28, phone: '+998 90 112 44 10', dailyRate: 850000, utilizationPercent: 94, loggedHours: 168, plannedHours: 176, status: 'active' },
    { projectId: p1.id, fullName: 'Эркин Муродов', crewName: 'Бригада фасадчиков №3', tradeRole: 'Монтажник СПК и витражей', headcount: 16, phone: '+998 93 514 22 08', dailyRate: 780000, utilizationPercent: 88, loggedHours: 152, plannedHours: 176, status: 'active' },
    { projectId: p1.id, fullName: 'Шерзод Тошев', crewName: 'Геодезическая служба', tradeRole: 'Ведущий инженер-геодезист', headcount: 4, phone: '+998 97 701 33 19', dailyRate: 920000, utilizationPercent: 82, loggedHours: 144, plannedHours: 168, status: 'active' },
    { projectId: p1.id, fullName: 'Фарход Абдуллаев', crewName: 'Звено ЭОМ / ОВиК', tradeRole: 'Инженер-монтажник сетей', headcount: 14, phone: '+998 94 608 15 90', dailyRate: 740000, utilizationPercent: 79, loggedHours: 136, plannedHours: 168, status: 'active' },
    { projectId: p2.id, fullName: 'Илхом Кадыров', crewName: 'Бригада монтажников МК', tradeRole: 'Сварщик-монтажник 5 разр.', headcount: 22, phone: '+998 91 555 09 42', dailyRate: 810000, utilizationPercent: 96, loggedHours: 174, plannedHours: 176, status: 'active' },
    { projectId: p2.id, fullName: 'Санжар Норматов', crewName: 'Бригада бетонщиков полов', tradeRole: 'Оператор затирочных машин', headcount: 12, phone: '+998 90 480 61 77', dailyRate: 690000, utilizationPercent: 65, loggedHours: 112, plannedHours: 168, status: 'standby' },
    { projectId: p3.id, fullName: 'Камол Эргашев', crewName: 'Бригада архбетона №2', tradeRole: 'Прораб / Опалубочные работы', headcount: 18, phone: '+998 93 960 28 31', dailyRate: 800000, utilizationPercent: 91, loggedHours: 160, plannedHours: 176, status: 'active' },
    { projectId: p3.id, fullName: 'Нигора Саидова', crewName: 'Служба ПТО и качества', tradeRole: 'Инженер ПТО / технадзор', headcount: 3, phone: '+998 99 810 47 55', dailyRate: 880000, utilizationPercent: 86, loggedHours: 150, plannedHours: 168, status: 'active' },
  ]);

  // Equipment
  await db.insert(equipment).values([
    { projectId: p1.id, inventoryCode: 'EQ-CRN-001', name: 'Башенный кран Liebherr', category: 'Грузоподъёмная техника', model: '150 EC-B 8', operatorName: 'Умид Хакимов', hourlyRate: 950000, operatingHours: 1480, utilizationPercent: 92, scheduleStart: '2026-03-01', scheduleEnd: '2027-02-28', nextMaintenanceDate: '2027-01-15', status: 'deployed' },
    { projectId: p1.id, inventoryCode: 'EQ-PMP-002', name: 'Автобетононасос Putzmeister', category: 'Бетонная техника', model: 'BSF 47-5', operatorName: 'Муроджон Алиев', hourlyRate: 1200000, operatingHours: 860, utilizationPercent: 76, scheduleStart: '2026-04-15', scheduleEnd: '2026-12-30', nextMaintenanceDate: '2027-01-08', status: 'deployed' },
    { projectId: p1.id, inventoryCode: 'EQ-GEO-003', name: 'Роботизированный тахеометр', category: 'Геодезическое оборудование', model: 'Trimble S7', operatorName: 'Шерзод Тошев', hourlyRate: 180000, operatingHours: 540, utilizationPercent: 68, scheduleStart: '2026-01-15', scheduleEnd: '2027-04-30', nextMaintenanceDate: '2027-03-01', status: 'operational' },
    { projectId: p2.id, inventoryCode: 'EQ-CRN-004', name: 'Автокран XCMG 50т', category: 'Грузоподъёмная техника', model: 'QY50KH', operatorName: 'Бахром Салимов', hourlyRate: 780000, operatingHours: 1120, utilizationPercent: 89, scheduleStart: '2026-04-20', scheduleEnd: '2026-12-15', nextMaintenanceDate: '2027-01-10', status: 'deployed' },
    { projectId: p2.id, inventoryCode: 'EQ-EXC-005', name: 'Гусеничный экскаватор CAT', category: 'Землеройная техника', model: '320 GC', operatorName: 'Жахонгир Пулатов', hourlyRate: 640000, operatingHours: 1940, utilizationPercent: 54, scheduleStart: '2025-11-10', scheduleEnd: '2026-05-01', nextMaintenanceDate: '2026-12-29', status: 'maintenance' },
    { projectId: p2.id, inventoryCode: 'EQ-LFT-006', name: 'Ножничный подъёмник Haulotte', category: 'Высотная техника', model: 'Compact 14', operatorName: 'Илхом Кадыров', hourlyRate: 320000, operatingHours: 610, utilizationPercent: 82, scheduleStart: '2026-06-01', scheduleEnd: '2027-01-15', nextMaintenanceDate: '2027-02-10', status: 'deployed' },
    { projectId: p3.id, inventoryCode: 'EQ-CRN-007', name: 'Башенный кран Potain', category: 'Грузоподъёмная техника', model: 'MCT 88', operatorName: 'Сардор Набиев', hourlyRate: 840000, operatingHours: 910, utilizationPercent: 84, scheduleStart: '2026-05-01', scheduleEnd: '2027-03-30', nextMaintenanceDate: '2027-01-25', status: 'deployed' },
    { projectId: p3.id, inventoryCode: 'EQ-MIX-008', name: 'Автобетоносмеситель Howo 10 м³', category: 'Бетонная техника', model: 'ZZ5257GJB', operatorName: 'Дилшод Закиров', hourlyRate: 420000, operatingHours: 1290, utilizationPercent: 71, scheduleStart: '2026-04-10', scheduleEnd: '2027-02-20', nextMaintenanceDate: '2027-01-12', status: 'operational' },
  ]);

  // Inspections / Control
  await db.insert(inspections).values([
    { projectId: p1.id, code: 'QC-101', title: 'Отклонение вертикальности колонны К-14 (ось В/5)', inspectionType: 'geodesy', normReference: 'ШНҚ 3.01.03-24', plannedVolume: 14, actualVolume: 14, unit: 'эт.', deviationPercent: 2.1, severity: 'high', inspectorName: 'Шерзод Тошев', responsibleName: 'Отабек Сафаров', dueDate: '2027-01-05', status: 'open', remarks: 'Превышение допуска на 6 мм. Требуется исполнительная схема и заключение конструктора.' },
    { projectId: p1.id, code: 'QC-102', title: 'Проверка ограждения монтажного горизонта 15 этажа', inspectionType: 'safety', normReference: 'ШНК 3.01.02-23', plannedVolume: 120, actualVolume: 102, unit: 'п.м.', deviationPercent: -15, severity: 'critical', inspectorName: 'Нигора Саидова', responsibleName: 'Отабек Сафаров', dueDate: '2026-12-28', status: 'in_review', remarks: 'Отсутствует инвентарное ограждение на восточной захватке. Работы приостановлены до устранения.' },
    { projectId: p1.id, code: 'QC-103', title: 'Лабораторные испытания кубов бетона В30 (28 суток)', inspectionType: 'quality', normReference: 'O‘z DSt', plannedVolume: 30, actualVolume: 33.4, unit: 'МПа', deviationPercent: 11.3, severity: 'low', inspectorName: 'Лаборатория «UzTest»', responsibleName: 'Отабек Сафаров', dueDate: '2026-12-18', status: 'resolved', remarks: 'Прочность соответствует классу В30 с запасом.' },
    { projectId: p2.id, code: 'QC-201', title: 'Ультразвуковой контроль сварных швов фермы Ф-8', inspectionType: 'quality', normReference: 'ШНК 3.01.01-22', plannedVolume: 48, actualVolume: 46, unit: 'швов', deviationPercent: -4.2, severity: 'medium', inspectorName: 'Нигора Саидова', responsibleName: 'Илхом Кадыров', dueDate: '2027-01-04', status: 'open', remarks: 'Выявлены поры в 2 стыках. Назначена переварка и повторный УЗК.' },
    { projectId: p2.id, code: 'QC-202', title: 'Проверка плоскостности промышленного пола (допуск 2 мм/2м)', inspectionType: 'acceptance', normReference: 'ШНК 3.01.04-19', plannedVolume: 28000, actualVolume: 28000, unit: 'м²', deviationPercent: 0, severity: 'low', inspectorName: 'Рустам Ходжаев', responsibleName: 'Санжар Норматов', dueDate: '2026-12-10', status: 'resolved', remarks: 'Секторы А и В приняты без замечаний.' },
    { projectId: p3.id, code: 'QC-301', title: 'Качество лицевой поверхности архитектурного бетона 2 эт.', inspectionType: 'quality', normReference: 'ШНК 3.01.01-22', plannedVolume: 840, actualVolume: 790, unit: 'м²', deviationPercent: -5.9, severity: 'medium', inspectorName: 'Нигора Саидова', responsibleName: 'Камол Эргашев', dueDate: '2027-01-09', status: 'open', remarks: 'Незначительные раковины у оконных откосов; выполнить локальную шлифовку.' },
    { projectId: p3.id, code: 'QC-302', title: 'Инструктаж по ТБ при работе на строительных лесах', inspectionType: 'safety', normReference: 'ШНК 3.01.02-23', plannedVolume: 18, actualVolume: 18, unit: 'чел.', deviationPercent: 0, severity: 'low', inspectorName: 'Нигора Саидова', responsibleName: 'Камол Эргашев', dueDate: '2026-12-20', status: 'resolved', remarks: 'Журнал инструктажа заполнен и подписан.' },
  ]);

  // Documents
  await db.insert(documents).values([
    { projectId: p1.id, code: 'DOC-AR-001', title: 'Архитектурные решения (стадия РД)', docType: 'drawing', version: '2.4', authorName: 'ГПИ «Tashkent Design»', fileSizeLabel: '18.4 MB', fileFormat: 'PDF', status: 'approved', summary: 'Планы этажей, разрезы и спецификации витражного остекления по СПДС.', documentDate: '2026-01-12' },
    { projectId: p1.id, code: 'DOC-SM-002', title: 'Локальная смета на монолитный каркас и фасад', docType: 'estimate', version: '1.8', authorName: 'Сметный отдел', fileSizeLabel: '3.2 MB', fileFormat: 'XLSX', status: 'approved', summary: 'Ведомость объёмов работ и расценки в национальной валюте UZS.', documentDate: '2026-02-05' },
    { projectId: p1.id, code: 'DOC-ACT-003', title: 'Акт освидетельствования скрытых работ №14 (сваи)', docType: 'act', version: '1.0', authorName: 'Шерзод Тошев', fileSizeLabel: '1.9 MB', fileFormat: 'PDF', status: 'approved', summary: 'Подтверждение армирования и бетонирования буронабивных свай.', documentDate: '2026-04-12' },
    { projectId: p2.id, code: 'DOC-KM-004', title: 'Чертежи металлоконструкций каркаса (КМ/КМД)', docType: 'drawing', version: '3.1', authorName: 'ООО «SteelPro»', fileSizeLabel: '24.6 MB', fileFormat: 'DWG / PDF', status: 'approved', summary: 'Рабочие чертежи стальных ферм пролётом 24 метра.', documentDate: '2026-03-18' },
    { projectId: p2.id, code: 'DOC-PRT-005', title: 'Протокол УЗК сварных соединений (сектор В)', docType: 'protocol', version: '1.1', authorName: 'Лаборатория НК', fileSizeLabel: '2.4 MB', fileFormat: 'PDF', status: 'draft', summary: 'Промежуточный протокол контроля; требуется повторный осмотр 2 стыков.', documentDate: '2026-12-20' },
    { projectId: p3.id, code: 'DOC-PRM-006', title: 'Разрешение на строительство №БХ-2026-0412', docType: 'permit', version: '1.0', authorName: 'ГАСН Бухарской обл.', fileSizeLabel: '1.1 MB', fileFormat: 'PDF', status: 'approved', summary: 'Положительное заключение экспертизы и разрешение на СМР.', documentDate: '2026-02-22' },
    { projectId: p3.id, code: 'DOC-CNT-007', title: 'Договор генподряда №08/2026-BM', docType: 'contract', version: '1.2', authorName: 'Юридический отдел', fileSizeLabel: '4.5 MB', fileFormat: 'PDF', status: 'approved', summary: 'Условия финансирования, график авансирования и гарантийные сроки.', documentDate: '2026-02-27' },
  ]);

  // Initial Audit Log & Backup
  await db.insert(auditLogs).values([
    { userId, userEmail, userRole, action: 'INITIALIZE', module: 'administration', entityType: 'system', entityId: 'TZ-PUS-001', details: 'Первичная инициализация рабочего пространства CONSTRIX и загрузка реестра нормативов РУз.' },
    { userId, userEmail, userRole, action: 'CREATE', module: 'projects', entityType: 'project', entityId: p1.code, details: `Создан объект: ${p1.name}` },
    { userId, userEmail, userRole, action: 'CREATE', module: 'projects', entityType: 'project', entityId: p2.code, details: `Создан объект: ${p2.name}` },
    { userId, userEmail, userRole, action: 'CREATE', module: 'projects', entityType: 'project', entityId: p3.code, details: `Создан объект: ${p3.name}` },
  ]);

  await db.insert(backupSnapshots).values({
    label: 'Автоматический снимок при инициализации',
    createdByEmail: userEmail,
    recordCountsJson: JSON.stringify({ projects: 3, tasks: 17, estimates: 14, materials: 10, personnel: 8, equipment: 8, inspections: 7, documents: 7, regulations: 8 }),
    sizeBytes: 184320,
    status: 'completed',
  });
}
