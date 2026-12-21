import { clearDriveAccessToken, getCachedDriveToken } from './firebase';
import { ensureDriveAccessToken, DriveAuthError } from './googleDrive';
import {
  GATE_CONDITION_LABELS,
  GATE_CUSTODY_TYPE_LABELS,
  isWorkerRoleType,
  KEY_STATUS_LABELS,
  OFFICIAL_REPORT_LABELS,
  PATROL_RESULT_LABELS,
  PERMIT_CATEGORY_LABELS,
  PERMIT_STATUS_LABELS,
  RESIDENT_LOG_STATUS_LABELS,
  RESIDENT_MOVEMENT_LABELS,
  RESIDENT_STATUS_LABELS,
  RESIDENT_TYPE_LABELS,
  ROLE_TYPE_LABELS,
  SEVERITY_LABELS,
  type AttendanceRecord,
  type GateCustody,
  type GateHandover,
  type GatePermit,
  type IncidentReport,
  type KeyLog,
  type OfficialReport,
  type PatrolRound,
  type RegularVisitor,
  type ResidentLog,
  type ResidentRecord,
  type RosterPerson,
  type SecurityKey,
} from '../types';

export const SHEETS_TITLE = 'SCHUTZ SECURITY - السجل الكامل';
const SHEETS_STORAGE_KEY = 'schutz_linked_spreadsheet_id';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';

export const SHEET_TABS = {
  staffAttendance: 'حضور الموظفين والمعلمين',
  workerAttendance: 'حضور العمال والسائقين',
  permits: 'تصاريح البوابات والزوار',
  keys: 'عهدة المفاتيح',
  keyLogs: 'حركة المفاتيح',
  patrols: 'الجولات والتفقدات',
  handovers: 'أحوال البوابة والتسليم',
  gateCustodies: 'عهد وأحوال مدة البوابة',
  incidents: 'البلاغات والحوادث',
  officialReports: 'المحاضر والأذون الرسمية',
  staffRoster: 'قائمة الموظفين الثابتة',
  workerRoster: 'قائمة العمال الثابتة',
  regularVisitors: 'الزيارات الأساسية اليومية',
  residents: 'المقيمين والسيارات',
  residentLogs: 'حركة وسفر المقيمين',
} as const;

export type SheetTabKey = keyof typeof SHEET_TABS;

const TAB_HEADERS: Record<SheetTabKey, string[]> = {
  staffAttendance: [
    'المعرف',
    'التاريخ',
    'الاسم',
    'القسم',
    'الفئة',
    'وقت الحضور',
    'وقت الانصراف',
    'الحالة',
    'متأخر',
    'دقائق التأخير',
    'أوفر تايم (د)',
    'سبب الأوفر تايم',
    'سبب الحضور المبكر',
    'وقت إذن الخروج',
    'وقت العودة',
    'سبب إذن الخروج',
    'البوابة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
  workerAttendance: [
    'المعرف',
    'التاريخ',
    'الاسم',
    'القسم',
    'الفئة',
    'وقت الحضور',
    'وقت الانصراف',
    'الحالة',
    'متأخر',
    'دقائق التأخير',
    'أوفر تايم (د)',
    'سبب الأوفر تايم',
    'سبب الحضور المبكر',
    'وقت إذن الخروج',
    'وقت العودة',
    'سبب إذن الخروج',
    'البوابة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
  permits: [
    'المعرف',
    'التاريخ',
    'الفئة',
    'الاسم',
    'الشركة / الصفة',
    'رقم الهوية',
    'الهاتف',
    'رقم السيارة',
    'الغرض',
    'الجهة المستضيفة',
    'البوابة',
    'وقت الدخول',
    'وقت الخروج',
    'الساعات المتوقعة',
    'رقم البطاقة',
    'الحالة',
    'ملاحظات',
    'مسجل بواسطة',
    'بطاقة وجه',
    'بطاقة ظهر',
  ],
  keys: [
    'المعرف',
    'كود المفتاح',
    'الغرفة / الموقع',
    'المبنى',
    'عدد النسخ',
    'الحالة',
    'المستلم الحالي',
    'القسم',
    'الهاتف',
    'وقت الصرف',
    'آخر بوابة',
    'ملاحظات',
  ],
  keyLogs: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'كود المفتاح',
    'الغرفة',
    'العملية',
    'اسم المستلم',
    'القسم',
    'البوابة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
  patrols: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'نقطة التفقد',
    'المنطقة',
    'المفتش',
    'البوابة',
    'النتيجة',
    'ملاحظات',
  ],
  handovers: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'البوابة',
    'الوردية',
    'حالة البوابة',
    'أحوال البوابة والملاحظات',
    'المسلِّم',
    'المستلِم',
    'العهدة المسلمة',
    'مسجل بواسطة',
    'حالة السجل',
    'وقت الانتهاء',
    'أحوال طول المدة',
    'تم رفع بلاغ',
  ],
  gateCustodies: [
    'المعرف',
    'التاريخ',
    'النوع',
    'وصف العهدة / المبلغ',
    'البوابة',
    'استُلمت من',
    'وقت الاستلام',
    'الحالة',
    'تم التسلم إلى',
    'وقت التسلم',
    'ملاحظات الاستلام',
    'ملاحظات التسلم',
    'مسجل بواسطة',
  ],
  incidents: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'العنوان',
    'درجة الخطورة',
    'المنطقة',
    'الحالة',
    'الوصف',
    'الإجراء المتخذ',
    'مسجل بواسطة',
    'صور البلاغ',
  ],
  officialReports: [
    'المعرف',
    'النوع',
    'رقم المحضر / الإذن',
    'التاريخ',
    'اليوم',
    'التوقيت',
    'ضابط الأمن',
    'الطرف الأول / الاسم',
    'الطرف الثاني / القسم',
    'الطرف الثالث / الجهة',
    'تفصيل 1',
    'تفصيل 2',
    'السبب',
    'ملاحظات',
    'عدد الأصناف',
    'ملخص الأصناف',
    'مسجل بواسطة',
  ],
  staffRoster: ['المعرف', 'الاسم الكامل', 'القسم / الوظيفة', 'الفئة', 'الهاتف', 'الوردية', 'الحالة'],
  workerRoster: ['المعرف', 'الاسم الكامل', 'القسم / الوظيفة', 'الفئة', 'الهاتف', 'الوردية', 'الحالة'],
  regularVisitors: ['المعرف', 'الاسم الكامل', 'الصفة', 'الغرض', 'الهاتف', 'الحالة'],
  residents: [
    'المعرف',
    'الاسم الكامل',
    'الصفة',
    'المبنى / الشقة / القسم',
    'الهاتف',
    'رقم اللوحة',
    'نوع / موديل السيارة',
    'لون السيارة',
    'رقم الملصق',
    'الحالة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
  residentLogs: [
    'المعرف',
    'اسم المقيم',
    'المبنى / الشقة',
    'النوع',
    'تاريخ الخروج / السفر',
    'وقت الخروج',
    'جهة السفر',
    'تاريخ العودة',
    'وقت العودة',
    'الحالة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
};

const ALL_TAB_KEYS = Object.keys(SHEET_TABS) as SheetTabKey[];

let cachedSpreadsheetId: string | null = null;
let cachedSpreadsheetUrl: string | null = null;

export function getSavedSpreadsheetId(): string | null {
  if (cachedSpreadsheetId) return cachedSpreadsheetId;
  try {
    const stored = window.localStorage.getItem(SHEETS_STORAGE_KEY);
    if (stored && /^[a-zA-Z0-9_-]{15,120}$/.test(stored)) {
      cachedSpreadsheetId = stored;
      cachedSpreadsheetUrl = `https://docs.google.com/spreadsheets/d/${stored}/edit`;
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getSavedSpreadsheetUrl(): string | null {
  const id = getSavedSpreadsheetId();
  return id ? cachedSpreadsheetUrl || `https://docs.google.com/spreadsheets/d/${id}/edit` : null;
}

export function setSavedSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    cachedSpreadsheetId = null;
    cachedSpreadsheetUrl = null;
    try {
      window.localStorage.removeItem(SHEETS_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  const extracted = urlMatch ? urlMatch[1] : trimmed;
  if (!/^[a-zA-Z0-9_-]{15,120}$/.test(extracted)) {
    throw new Error('رابط أو معرف Google Sheet غير صالح.');
  }
  cachedSpreadsheetId = extracted;
  cachedSpreadsheetUrl = `https://docs.google.com/spreadsheets/d/${extracted}/edit`;
  try {
    window.localStorage.setItem(SHEETS_STORAGE_KEY, extracted);
  } catch {
    // ignore
  }
  return extracted;
}

async function sheetsFetch(url: string, init: RequestInit, token: string): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 401) {
    clearDriveAccessToken();
    throw new DriveAuthError('انتهت صلاحية ربط Google Sheets. اضغط زر المزامنة لإعادة الربط.');
  }
  return res;
}

function buildHeaderStyleRequest(sheetId: number, colCount: number) {
  return {
    repeatCell: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: colCount,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: { red: 0.086, green: 0.235, blue: 0.388 }, // #163C63
          textFormat: {
            foregroundColor: { red: 1, green: 1, blue: 1 },
            bold: true,
            fontSize: 10,
          },
          horizontalAlignment: 'CENTER',
          verticalAlignment: 'MIDDLE',
        },
      },
      fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
    },
  };
}

interface SpreadsheetMeta {
  spreadsheetId: string;
  spreadsheetUrl?: string;
  sheets?: Array<{
    properties: {
      sheetId: number;
      title: string;
    };
  }>;
}

async function ensureTabsAndHeaders(spreadsheetId: string, token: string): Promise<string> {
  const metaRes = await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,sheets.properties`,
    { method: 'GET' },
    token,
  );
  if (!metaRes.ok) {
    throw new Error(`تعذر قراءة بيانات ملف Google Sheets (${metaRes.status}).`);
  }
  const meta = (await metaRes.json()) as SpreadsheetMeta;
  const existingTitles = new Map<string, number>();
  (meta.sheets || []).forEach((s) => existingTitles.set(s.properties.title, s.properties.sheetId));

  const addRequests: unknown[] = [];
  ALL_TAB_KEYS.forEach((key) => {
    const title = SHEET_TABS[key];
    if (!existingTitles.has(title)) {
      addRequests.push({
        addSheet: {
          properties: {
            title,
            rightToLeft: true,
            gridProperties: { frozenRowCount: 1 },
          },
        },
      });
    }
  });

  if (addRequests.length > 0) {
    const addRes = await sheetsFetch(
      `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: addRequests }),
      },
      token,
    );
    if (!addRes.ok) {
      throw new Error(`تعذر إضافة الأوراق في Google Sheets (${addRes.status}).`);
    }
    const addData = (await addRes.json()) as {
      replies?: Array<{ addSheet?: { properties: { sheetId: number; title: string } } }>;
    };
    const styleRequests: unknown[] = [];
    const headerValueData: Array<{ range: string; values: string[][] }> = [];

    (addData.replies || []).forEach((reply) => {
      const props = reply.addSheet?.properties;
      if (!props) return;
      const key = ALL_TAB_KEYS.find((k) => SHEET_TABS[k] === props.title);
      if (!key) return;
      const headers = TAB_HEADERS[key];
      styleRequests.push(buildHeaderStyleRequest(props.sheetId, headers.length));
      headerValueData.push({
        range: `'${props.title}'!A1`,
        values: [headers],
      });
    });

    if (styleRequests.length > 0) {
      await sheetsFetch(
        `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requests: styleRequests }),
        },
        token,
      );
    }

    if (headerValueData.length > 0) {
      await sheetsFetch(
        `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: headerValueData }),
        },
        token,
      );
    }
  }

  const url = meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
  cachedSpreadsheetId = spreadsheetId;
  cachedSpreadsheetUrl = url;
  return url;
}

async function createMasterSpreadsheet(token: string): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await sheetsFetch(
    SHEETS_API,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        properties: {
          title: SHEETS_TITLE,
          locale: 'ar_EG',
        },
        sheets: ALL_TAB_KEYS.map((key, idx) => ({
          properties: {
            sheetId: idx + 1,
            title: SHEET_TABS[key],
            rightToLeft: true,
            gridProperties: {
              frozenRowCount: 1,
              columnCount: Math.max(20, TAB_HEADERS[key].length + 2),
              rowCount: 200,
            },
          },
        })),
      }),
    },
    token,
  );
  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`تعذر إنشاء ملف Google Sheets (${createRes.status}): ${errText}`);
  }
  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
  };
  const spreadsheetUrl =
    created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`;

  // Style headers + insert Arabic column headers across all 11 tabs
  const styleRequests = ALL_TAB_KEYS.map((key, idx) =>
    buildHeaderStyleRequest(idx + 1, TAB_HEADERS[key].length),
  );
  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(created.spreadsheetId)}:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: styleRequests }),
    },
    token,
  );

  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(created.spreadsheetId)}/values:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: ALL_TAB_KEYS.map((key) => ({
          range: `'${SHEET_TABS[key]}'!A1`,
          values: [TAB_HEADERS[key]],
        })),
      }),
    },
    token,
  );

  setSavedSpreadsheetId(created.spreadsheetId);
  cachedSpreadsheetUrl = spreadsheetUrl;
  return { spreadsheetId: created.spreadsheetId, spreadsheetUrl };
}

export async function ensureMasterSpreadsheet(
  allowPrompt = true,
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; token: string } | null> {
  const token = allowPrompt ? await ensureDriveAccessToken() : getCachedDriveToken();
  if (!token) return null;

  // 1. Check explicitly saved/linked spreadsheet ID
  const savedId = getSavedSpreadsheetId();
  if (savedId) {
    try {
      const url = await ensureTabsAndHeaders(savedId, token);
      return { spreadsheetId: savedId, spreadsheetUrl: url, token };
    } catch (err) {
      if (err instanceof DriveAuthError) throw err;
      // Fall through to search/create if linked sheet was deleted
      setSavedSpreadsheetId('');
    }
  }

  // 2. Search Drive for existing master sheet created by this app
  const escaped = SHEETS_TITLE.replace(/'/g, "\\'");
  const q = encodeURIComponent(
    `name = '${escaped}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
  );
  const searchRes = await sheetsFetch(
    `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=3`,
    { method: 'GET' },
    token,
  );
  if (searchRes.ok) {
    const data = (await searchRes.json()) as { files?: Array<{ id: string }> };
    if (data.files && data.files.length > 0) {
      const foundId = data.files[0].id;
      setSavedSpreadsheetId(foundId);
      const url = await ensureTabsAndHeaders(foundId, token);
      return { spreadsheetId: foundId, spreadsheetUrl: url, token };
    }
  }

  // 3. Create new master spreadsheet with all 11 separated tabs
  const created = await createMasterSpreadsheet(token);
  return { ...created, token };
}

// ------------------------------------------------------------------
// Row Formatters (1 row per record, ID strictly in Column A for upsert)
// ------------------------------------------------------------------
export function formatAttendanceRow(r: AttendanceRecord): Array<string | number> {
  return [
    r.id,
    r.dateKey,
    r.personName,
    r.department,
    ROLE_TYPE_LABELS[r.roleType],
    r.checkInTime,
    r.checkOutTime || '',
    r.status === 'in' ? 'بالداخل' : 'انصرف',
    r.isLate ? 'نعم' : 'لا',
    r.lateMinutes || 0,
    r.overtimeMinutes || 0,
    r.overtimeReason || '',
    r.earlyReason || '',
    r.exitPermitTime || '',
    r.exitReturnTime || '',
    r.exitPermitReason || '',
    r.gate,
    r.notes || '',
    r.recordedByName,
  ];
}

export function formatPermitRow(p: GatePermit): Array<string | number> {
  return [
    p.id,
    p.dateKey,
    PERMIT_CATEGORY_LABELS[p.category],
    p.fullName,
    p.companyOrRelation,
    p.idNumber,
    p.phone,
    p.vehiclePlate,
    p.purpose,
    p.hostOrDepartment,
    p.gate,
    p.entryTime,
    p.exitTime || '',
    p.expectedHours,
    p.badgeNumber,
    PERMIT_STATUS_LABELS[p.status],
    p.notes || '',
    p.recordedByName,
    p.idCardFrontUrl || '',
    p.idCardBackUrl || '',
  ];
}

export function formatKeyRow(k: SecurityKey): Array<string | number> {
  return [
    k.id,
    k.keyCode,
    k.roomName,
    k.building,
    k.totalCopies,
    KEY_STATUS_LABELS[k.status],
    k.currentHolder || '',
    k.holderDepartment || '',
    k.holderPhone || '',
    k.checkedOutAt || '',
    k.lastGate || '',
    k.notes || '',
  ];
}

export function formatKeyLogRow(l: KeyLog): Array<string | number> {
  return [
    l.id,
    l.dateKey,
    l.timeStr,
    l.keyCode,
    l.roomName,
    l.action === 'checkout' ? 'صرف عهدة' : 'استلام / إرجاع',
    l.holderName,
    l.holderDepartment || '',
    l.gate,
    l.notes || '',
    l.recordedByName,
  ];
}

export function formatPatrolRow(p: PatrolRound): Array<string | number> {
  return [
    p.id,
    p.dateKey,
    p.timeStr,
    p.checkpoint,
    p.zone,
    p.inspectorName,
    p.gate,
    PATROL_RESULT_LABELS[p.result],
    p.notes || '',
  ];
}

export function formatGateHandoverRow(h: GateHandover): Array<string | number> {
  return [
    h.id,
    h.dateKey,
    h.timeStr,
    h.gate,
    h.shift,
    GATE_CONDITION_LABELS[h.gateCondition],
    h.statusDetails,
    h.handedOverBy,
    h.receivedBy,
    h.custodyItems || '',
    h.recordedByName,
    h.status === 'ended' ? 'منتهي' : 'مستمر',
    h.endTime ? `${h.endDateKey || h.dateKey} ${h.endTime}` : '',
    h.durationNote || '',
    h.reportedIncidentId ? 'نعم' : 'لا',
  ];
}

export function formatGateCustodyRow(c: GateCustody): Array<string | number> {
  return [
    c.id,
    c.dateKey,
    GATE_CUSTODY_TYPE_LABELS[c.custodyType],
    c.description,
    c.gate,
    c.fromPerson || '',
    c.receivedTime,
    c.status === 'handed_over' ? 'تم التسلم' : 'في العهدة',
    c.deliveredTo || '',
    c.deliveredTime ? `${c.deliveredDateKey || c.dateKey} ${c.deliveredTime}` : '',
    c.notes || '',
    c.deliveredNotes || '',
    c.recordedByName,
  ];
}

export function formatIncidentRow(i: IncidentReport): Array<string | number> {
  return [
    i.id,
    i.dateKey,
    i.timeStr,
    i.title,
    SEVERITY_LABELS[i.severity],
    i.zone,
    i.status === 'open' ? 'مفتوح' : 'تمت المعالجة',
    i.description,
    i.actionTaken || '',
    i.recordedByName,
    (i.photoUrls || []).join(' | '),
  ];
}

export function formatOfficialReportRow(r: OfficialReport): Array<string | number> {
  const itemsSummary = r.items
    .map((item) => [item.code, item.name, item.spec, item.qty, item.unit].filter(Boolean).join(' '))
    .join(' | ');
  return [
    r.id,
    OFFICIAL_REPORT_LABELS[r.reportType],
    r.docNumber,
    r.docDate || r.dateKey,
    r.docDay,
    r.docTime,
    r.officerName,
    r.partyPrimary,
    r.partySecondary,
    r.partyTertiary,
    r.detailPrimary,
    r.detailSecondary,
    r.detailTertiary,
    r.notes,
    r.items.length,
    itemsSummary,
    r.recordedByName,
  ];
}

export function formatRosterRow(r: RosterPerson): Array<string | number> {
  return [
    r.id,
    r.fullName,
    r.department,
    ROLE_TYPE_LABELS[r.roleType],
    r.phone || '',
    r.shift || '',
    r.active ? 'نشط' : 'موقوف',
  ];
}

export function formatRegularVisitorRow(v: RegularVisitor): Array<string | number> {
  return [v.id, v.fullName, v.role, v.purpose || '', v.phone || '', v.active ? 'نشط' : 'موقوف'];
}

export function formatResidentRow(r: ResidentRecord): Array<string | number> {
  return [
    r.id,
    r.fullName,
    RESIDENT_TYPE_LABELS[r.residentType],
    r.unitOrDept || '',
    r.phone || '',
    r.vehiclePlate || '',
    r.vehicleModel || '',
    r.vehicleColor || '',
    r.stickerNumber || '',
    RESIDENT_STATUS_LABELS[r.status],
    r.notes || '',
    r.recordedByName,
  ];
}

export function formatResidentLogRow(l: ResidentLog): Array<string | number> {
  return [
    l.id,
    l.residentName,
    l.buildingApt || '',
    RESIDENT_MOVEMENT_LABELS[l.movementType],
    l.dateKey,
    l.exitTime,
    l.destination || '',
    l.returnDateKey || '',
    l.returnTime || '',
    RESIDENT_LOG_STATUS_LABELS[l.status],
    l.notes || '',
    l.recordedByName,
  ];
}

export function getAttendanceTabKey(roleType: AttendanceRecord['roleType']): SheetTabKey {
  return isWorkerRoleType(roleType) ? 'workerAttendance' : 'staffAttendance';
}

export function getRosterTabKey(group: RosterPerson['group']): SheetTabKey {
  return group === 'worker' ? 'workerRoster' : 'staffRoster';
}

/**
 * Silent background upsert by record ID (Column A) when the user already has an active
 * Google Sheets token in memory. Never forces a login popup on its own.
 */
export async function upsertSheetRowIfConnected(
  tabKey: SheetTabKey,
  row: Array<string | number>,
): Promise<boolean> {
  try {
    const ctx = await ensureMasterSpreadsheet(false);
    if (!ctx) return false;
    const title = SHEET_TABS[tabKey];
    const id = String(row[0] ?? '');

    // Read column A to check if this ID already exists
    const colRes = await sheetsFetch(
      `${SHEETS_API}/${encodeURIComponent(ctx.spreadsheetId)}/values/${encodeURIComponent(`'${title}'!A:A`)}`,
      { method: 'GET' },
      ctx.token,
    );
    let existingRowIndex = -1;
    if (colRes.ok) {
      const colData = (await colRes.json()) as { values?: string[][] };
      const rows = colData.values || [];
      for (let i = 1; i < rows.length; i++) {
        if (rows[i]?.[0] === id) {
          existingRowIndex = i + 1; // 1-indexed sheet row
          break;
        }
      }
    }

    if (existingRowIndex > 1) {
      const updateRes = await sheetsFetch(
        `${SHEETS_API}/${encodeURIComponent(ctx.spreadsheetId)}/values/${encodeURIComponent(`'${title}'!A${existingRowIndex}`)}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: [row] }),
        },
        ctx.token,
      );
      return updateRes.ok;
    }

    const appendRes = await sheetsFetch(
      `${SHEETS_API}/${encodeURIComponent(ctx.spreadsheetId)}/values/${encodeURIComponent(`'${title}'!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [row] }),
      },
      ctx.token,
    );
    return appendRes.ok;
  } catch (err) {
    console.warn('Background Google Sheets sync skipped:', err);
    return false;
  }
}

/**
 * Full sync of all 15 separated tabs (requires explicit user action & confirmation).
 */
export async function syncAllToGoogleSheets(data: {
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  keyLogs: KeyLog[];
  patrols: PatrolRound[];
  handovers: GateHandover[];
  gateCustodies: GateCustody[];
  incidents: IncidentReport[];
  officialReports: OfficialReport[];
  roster: RosterPerson[];
  regularVisitors: RegularVisitor[];
  residents: ResidentRecord[];
  residentLogs: ResidentLog[];
}): Promise<{ spreadsheetId: string; spreadsheetUrl: string; totalRows: number }> {
  const ctx = await ensureMasterSpreadsheet(true);
  if (!ctx) {
    throw new DriveAuthError('تعذر الاتصال بـ Google Sheets.');
  }

  const tabRows: Record<SheetTabKey, Array<Array<string | number>>> = {
    staffAttendance: data.attendance
      .filter((a) => !isWorkerRoleType(a.roleType))
      .map(formatAttendanceRow),
    workerAttendance: data.attendance
      .filter((a) => isWorkerRoleType(a.roleType))
      .map(formatAttendanceRow),
    permits: data.permits.map(formatPermitRow),
    keys: data.keys.map(formatKeyRow),
    keyLogs: data.keyLogs.map(formatKeyLogRow),
    patrols: data.patrols.map(formatPatrolRow),
    handovers: data.handovers.map(formatGateHandoverRow),
    gateCustodies: data.gateCustodies.map(formatGateCustodyRow),
    incidents: data.incidents.map(formatIncidentRow),
    officialReports: data.officialReports.map(formatOfficialReportRow),
    staffRoster: data.roster.filter((r) => r.group !== 'worker').map(formatRosterRow),
    workerRoster: data.roster.filter((r) => r.group === 'worker').map(formatRosterRow),
    regularVisitors: data.regularVisitors.map(formatRegularVisitorRow),
    residents: data.residents.map(formatResidentRow),
    residentLogs: data.residentLogs.map(formatResidentLogRow),
  };

  // Clear existing data ranges (keeping header rows in row 1)
  await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(ctx.spreadsheetId)}/values:batchClear`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ranges: ALL_TAB_KEYS.map((key) => `'${SHEET_TABS[key]}'!A1:Z5000`),
      }),
    },
    ctx.token,
  );

  // Batch write headers + rows for every tab
  const batchData = ALL_TAB_KEYS.map((key) => ({
    range: `'${SHEET_TABS[key]}'!A1`,
    values: [TAB_HEADERS[key], ...tabRows[key]],
  }));

  const writeRes = await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(ctx.spreadsheetId)}/values:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: batchData,
      }),
    },
    ctx.token,
  );

  if (!writeRes.ok) {
    const errText = await writeRes.text().catch(() => '');
    throw new Error(`تعذر تحديث بيانات Google Sheets (${writeRes.status}): ${errText}`);
  }

  const totalRows = ALL_TAB_KEYS.reduce((sum, key) => sum + tabRows[key].length, 0);
  return {
    spreadsheetId: ctx.spreadsheetId,
    spreadsheetUrl: ctx.spreadsheetUrl,
    totalRows,
  };
}
