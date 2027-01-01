import { clearDriveAccessToken, getCachedDriveToken } from './firebase';
import { ensureDriveAccessToken, DriveAuthError } from './googleDrive';
import {
  EVENT_STATUS_LABELS,
  FIRE_ALARM_CAUSE_LABELS,
  FIRE_ALARM_STATUS_LABELS,
  GATE_CONDITION_LABELS,
  GATE_CUSTODY_TYPE_LABELS,
  INSTRUCTION_PRIORITY_LABELS,
  INSTRUCTION_TARGET_LABELS,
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
  SECURITY_SHIFT_STATUS_LABELS,
  SECURITY_UNIT_LABELS,
  SEVERITY_LABELS,
  SOS_CATEGORY_LABELS,
  SOS_STATUS_LABELS,
  type AttendanceRecord,
  type FireAlarmRecord,
  type GateCustody,
  type GateHandover,
  type GateInstruction,
  type GatePermit,
  type IncidentReport,
  type KeyLog,
  type OfficialReport,
  type PatrolRound,
  type RegularVisitor,
  type ResidentLog,
  type ResidentRecord,
  type RosterPerson,
  type SchoolEvent,
  type SecurityKey,
  type SecurityShift,
  type SosAlert,
  type StudentOverrideDoc,
} from '../types';
import type { SchoolSupplier } from './defaultSuppliers';

export const SHEETS_TITLE = 'SCHUTZ SECURITY - السجل الكامل';
const SHEETS_STORAGE_KEY = 'schutz_linked_spreadsheet_id';
const EXTRA_SEARCH_SHEETS_STORAGE_KEY = 'schutz_extra_search_spreadsheet_ids';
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
  securityShifts: 'الأمن والشرطة',
  suppliers: 'موردين المدرسة',
  students: 'الطلاب والسائقين',
  sosAlerts: 'إنذارات الطوارئ SOS',
  gateInstructions: 'التعليمات والتوجيهات',
  fireAlarms: 'إنذارات الحريق',
  schoolEvents: 'الحفلات والإيفنتات',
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
  securityShifts: [
    'المعرف',
    'التاريخ',
    'الجهة',
    'الاسم',
    'نقطة الخدمة',
    'الوردية',
    'وقت البدء',
    'تاريخ الانتهاء',
    'وقت الانتهاء',
    'المدة (د)',
    'الحالة',
    'ملاحظات',
    'مسجل بواسطة',
  ],
  suppliers: [
    'المعرف',
    'اسم المورد',
    'الوصف / الجهة',
    'رقم التليفون / الموعد',
    'وش البطاقة (Drive)',
    'ظهر البطاقة (Drive)',
    'ملاحظات',
  ],
  students: [
    'المعرف',
    'اسم الطالب',
    'الصف',
    'البوابة',
    'السائقون المعتمدون',
    'ملاحظات',
    'معدل بواسطة',
  ],
  sosAlerts: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'التصنيف',
    'البوابة',
    'الفرد',
    'الحالة',
    'ملاحظة',
    'تم الاستلام بواسطة',
    'تم الإنهاء بواسطة',
    'وقت الإنهاء',
  ],
  gateInstructions: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'العنوان',
    'الأهمية',
    'البوابة المستهدفة',
    'الحالة',
    'مثبّت',
    'الرسالة',
    'الكاتب',
  ],
  fireAlarms: [
    'المعرف',
    'التاريخ',
    'الوقت',
    'الـ Loop',
    'رقم الكاشف',
    'النوع',
    'المبنى / المنطقة',
    'الدور',
    'المكان (عربي)',
    'المكان (إنجليزي)',
    'رقم المكان',
    'الحالة',
    'السبب',
    'الإجراء المتخذ',
    'ملاحظات',
    'تمت المعالجة بواسطة',
    'وقت المعالجة',
    'سجله',
  ],
  schoolEvents: [
    'المعرف',
    'اسم الحفلة / الإيفنت',
    'اليوم',
    'تاريخ البدء',
    'تاريخ الانتهاء',
    'من الساعة',
    'إلى الساعة',
    'الفئة / الجمهور',
    'المكان',
    'الحالة',
    'التذكير (قبل أيام)',
    'روابط Drive',
    'رابط الإعلان',
    'ملاحظات',
    'سجله',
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

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  const extracted = urlMatch ? urlMatch[1] : trimmed;
  if (!/^[a-zA-Z0-9_-]{15,120}$/.test(extracted)) {
    throw new Error('رابط أو معرف Google Sheet غير صالح.');
  }
  return extracted;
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
  const extracted = extractSpreadsheetId(trimmed);
  cachedSpreadsheetId = extracted;
  cachedSpreadsheetUrl = `https://docs.google.com/spreadsheets/d/${extracted}/edit`;
  try {
    window.localStorage.setItem(SHEETS_STORAGE_KEY, extracted);
  } catch {
    // ignore
  }
  return extracted;
}

export function getSavedExtraSearchSpreadsheetIds(): string[] {
  try {
    const raw = window.localStorage.getItem(EXTRA_SEARCH_SHEETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === 'string' && /^[a-zA-Z0-9_-]{15,120}$/.test(id),
    );
  } catch {
    return [];
  }
}

export function addExtraSearchSpreadsheetId(input: string): { id: string; url: string } {
  const id = extractSpreadsheetId(input);
  const current = getSavedExtraSearchSpreadsheetIds();
  if (!current.includes(id)) {
    try {
      window.localStorage.setItem(
        EXTRA_SEARCH_SHEETS_STORAGE_KEY,
        JSON.stringify([id, ...current].slice(0, 15)),
      );
    } catch {
      // ignore
    }
  }
  return { id, url: `https://docs.google.com/spreadsheets/d/${id}/edit` };
}

export function removeExtraSearchSpreadsheetId(id: string): void {
  const next = getSavedExtraSearchSpreadsheetIds().filter((item) => item !== id);
  try {
    if (next.length === 0) {
      window.localStorage.removeItem(EXTRA_SEARCH_SHEETS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(EXTRA_SEARCH_SHEETS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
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

export function formatSecurityShiftRow(s: SecurityShift): Array<string | number> {
  return [
    s.id,
    s.dateKey,
    SECURITY_UNIT_LABELS[s.unit],
    s.personName,
    s.postOrGate,
    s.shiftLabel || '',
    s.startTime,
    s.endDateKey || '',
    s.endTime || '',
    s.durationMinutes || 0,
    SECURITY_SHIFT_STATUS_LABELS[s.status],
    s.notes || '',
    s.recordedByName,
  ];
}

export function formatSupplierRow(s: SchoolSupplier): Array<string | number> {
  return [
    s.id,
    s.name,
    s.description || '',
    s.phone || '',
    s.idFrontUrl || '',
    s.idBackUrl || '',
    s.notes || '',
  ];
}

export function formatStudentRow(s: StudentOverrideDoc): Array<string | number> {
  const driversSummary = (s.drivers || [])
    .map((d) => [d.name, d.phone].filter(Boolean).join(' - '))
    .filter(Boolean)
    .join(' | ');
  return [
    s.id,
    s.name,
    s.grade || '',
    s.gate || '',
    driversSummary,
    (s.notes || []).join(' | '),
    s.updatedByName || '',
  ];
}

export function formatSosAlertRow(a: SosAlert): Array<string | number> {
  return [
    a.id,
    a.dateKey,
    a.timeStr,
    SOS_CATEGORY_LABELS[a.category]?.ar || a.category,
    a.gate,
    a.guardName,
    SOS_STATUS_LABELS[a.status]?.ar || a.status,
    a.note || '',
    a.acknowledgedBy || '',
    a.resolvedBy || '',
    a.resolvedTime || '',
  ];
}

export function formatGateInstructionRow(g: GateInstruction): Array<string | number> {
  return [
    g.id,
    g.dateKey,
    g.timeStr,
    g.title,
    INSTRUCTION_PRIORITY_LABELS[g.priority]?.ar || g.priority,
    INSTRUCTION_TARGET_LABELS[g.targetGate]?.ar || g.targetGate,
    g.active ? 'نشط' : 'مؤرشف',
    g.pinned ? 'نعم' : 'لا',
    g.message,
    g.authorName,
  ];
}

export function formatFireAlarmRow(f: FireAlarmRecord): Array<string | number> {
  return [
    f.id,
    f.dateKey,
    f.timeStr,
    `LOOP ${f.loop}`,
    f.detectorNo,
    f.isCallPoint ? 'كاسر زجاج' : 'كاشف',
    f.zoneAr,
    f.floorAr || '',
    f.placeAr,
    f.placeEn || '',
    f.placeNumber || '',
    FIRE_ALARM_STATUS_LABELS[f.status] || f.status,
    FIRE_ALARM_CAUSE_LABELS[f.cause] || f.cause,
    f.actionTaken || '',
    f.notes || '',
    f.resolvedBy || '',
    f.resolvedTime || '',
    f.recordedByName,
  ];
}

export function formatSchoolEventRow(e: SchoolEvent): Array<string | number> {
  return [
    e.id,
    e.title,
    e.dayLabel || '',
    e.startDate,
    e.endDate || '',
    e.startTime || '',
    e.endTime || '',
    e.audience || '',
    e.location || '',
    EVENT_STATUS_LABELS[e.status] || e.status,
    e.reminderDaysBefore,
    (e.driveLinks || []).join(' | '),
    e.posterUrl || '',
    e.notes || '',
    e.recordedByName,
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
 * Full sync of all 21 separated tabs (requires explicit user action & confirmation).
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
  securityShifts: SecurityShift[];
  suppliers?: SchoolSupplier[];
  students?: StudentOverrideDoc[];
  sosAlerts?: SosAlert[];
  gateInstructions?: GateInstruction[];
  fireAlarms?: FireAlarmRecord[];
  schoolEvents?: SchoolEvent[];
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
    securityShifts: data.securityShifts.map(formatSecurityShiftRow),
    suppliers: (data.suppliers || []).map(formatSupplierRow),
    students: (data.students || []).map(formatStudentRow),
    sosAlerts: (data.sosAlerts || []).map(formatSosAlertRow),
    gateInstructions: (data.gateInstructions || []).map(formatGateInstructionRow),
    fireAlarms: (data.fireAlarms || []).map(formatFireAlarmRow),
    schoolEvents: (data.schoolEvents || []).map(formatSchoolEventRow),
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

export interface SheetTabSnapshot {
  key: string;
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SheetsSearchSnapshot {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  tabs: SheetTabSnapshot[];
}

export interface SheetReadError {
  id: string;
  title: string;
  error: string;
}

export interface SpreadsheetsSearchBundle {
  snapshots: SheetsSearchSnapshot[];
  errors: SheetReadError[];
  masterSpreadsheetId: string | null;
  extraSpreadsheetIds: string[];
}

function parseTabValuesToSnapshot(title: string, rawValues: string[][]): SheetTabSnapshot | null {
  const nonEmptyRows = rawValues.filter((r) =>
    r.some((cell) => String(cell ?? '').trim().length > 0),
  );
  if (nonEmptyRows.length === 0) return null;

  const knownKey = ALL_TAB_KEYS.find((k) => SHEET_TABS[k] === title);

  // Detect optional title/banner row (e.g. ",موردين المدرسه,,,,," above the real header row)
  const row0NonEmpty = nonEmptyRows[0].filter((c) => String(c ?? '').trim().length > 0).length;
  const row1NonEmpty =
    nonEmptyRows.length > 1
      ? nonEmptyRows[1].filter((c) => String(c ?? '').trim().length > 0).length
      : 0;
  const hasBannerRow =
    !knownKey && nonEmptyRows.length >= 3 && row0NonEmpty <= 2 && row1NonEmpty >= 3 && row1NonEmpty > row0NonEmpty;

  const headerRowIdx = hasBannerRow ? 1 : 0;
  const headerSource = nonEmptyRows[headerRowIdx].map((h) => String(h ?? '').trim());
  const dataSource = nonEmptyRows
    .slice(headerRowIdx + 1)
    .map((r) => r.map((cell) => String(cell ?? '')));

  if (dataSource.length === 0) {
    // Single-row sheet with no header separation: still make it searchable!
    if (nonEmptyRows.length === 1) {
      const single = nonEmptyRows[0].map((cell) => String(cell ?? ''));
      return {
        key: knownKey || title,
        title,
        headers: single.map((_, idx) => `عمود ${idx + 1}`),
        rows: [single],
      };
    }
    return null;
  }

  const maxCols = Math.max(
    headerSource.length,
    ...dataSource.map((r) => r.length),
  );
  const headers = Array.from({ length: maxCols }, (_, colIdx) => {
    const h = headerSource[colIdx];
    if (h) return h;
    if (knownKey && TAB_HEADERS[knownKey][colIdx]) return TAB_HEADERS[knownKey][colIdx];
    return `عمود ${colIdx + 1}`;
  });

  return {
    key: knownKey || title,
    title,
    headers,
    rows: dataSource,
  };
}

async function readSingleSpreadsheetSnapshot(
  spreadsheetId: string,
  fallbackTitle: string,
  token: string,
): Promise<SheetsSearchSnapshot | null> {
  const metaRes = await sheetsFetch(
    `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(title,sheetType)`,
    { method: 'GET' },
    token,
  );
  if (!metaRes.ok) {
    if (metaRes.status === 403) {
      throw new Error('لا توجد صلاحية لقراءة هذا الشيت بحساب Google الحالي.');
    }
    if (metaRes.status === 404) {
      throw new Error('الملف غير موجود أو تم حذفه.');
    }
    throw new Error(`تعذر قراءة بيانات ملف Google Sheets (${metaRes.status}).`);
  }
  const meta = (await metaRes.json()) as {
    spreadsheetId?: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties: { title?: string; sheetType?: string } }>;
  };
  const spreadsheetTitle = meta.properties?.title || fallbackTitle || 'Google Sheets';
  const spreadsheetUrl =
    meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // Read EVERY grid tab present in the spreadsheet (both app tabs and any custom/extra sheets)
  const existingTitles = (meta.sheets || [])
    .filter((s) => !s.properties.sheetType || s.properties.sheetType === 'GRID')
    .map((s) => s.properties.title)
    .filter((t): t is string => Boolean(t));

  if (existingTitles.length === 0) {
    return { spreadsheetId, spreadsheetTitle, spreadsheetUrl, tabs: [] };
  }

  const tabs: SheetTabSnapshot[] = [];
  // Batch in chunks of 15 tabs so URL length stays safe even for large workbooks.
  // Use bare sheet names ('Tab Name') so Google Sheets API returns the entire used range (no row/col cap).
  const chunkSize = 15;
  for (let start = 0; start < existingTitles.length; start += chunkSize) {
    const chunk = existingTitles.slice(start, start + chunkSize);
    const params = chunk
      .map((title) => `ranges=${encodeURIComponent(`'${title.replace(/'/g, "''")}'`)}`)
      .join('&');
    const valuesRes = await sheetsFetch(
      `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${params}`,
      { method: 'GET' },
      token,
    );

    if (valuesRes.ok) {
      const valuesData = (await valuesRes.json()) as {
        valueRanges?: Array<{ range?: string; values?: string[][] }>;
      };
      chunk.forEach((title, idx) => {
        const rawValues = valuesData.valueRanges?.[idx]?.values || [];
        const parsed = parseTabValuesToSnapshot(title, rawValues);
        if (parsed) tabs.push(parsed);
      });
    } else {
      // Fallback per-tab so one failing tab never hides the rest of the workbook
      for (const title of chunk) {
        try {
          const singleRes = await sheetsFetch(
            `${SHEETS_API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`'${title.replace(/'/g, "''")}'`)}`,
            { method: 'GET' },
            token,
          );
          if (!singleRes.ok) continue;
          const singleData = (await singleRes.json()) as { values?: string[][] };
          const parsed = parseTabValuesToSnapshot(title, singleData.values || []);
          if (parsed) tabs.push(parsed);
        } catch (err) {
          if (err instanceof DriveAuthError) throw err;
        }
      }
    }
  }

  return { spreadsheetId, spreadsheetTitle, spreadsheetUrl, tabs };
}

/**
 * Reads EVERY tab from the linked master Google Sheet.
 * Read-only: never creates a new spreadsheet if none exists yet.
 */
export async function readAllTabsFromGoogleSheets(
  allowPrompt = false,
): Promise<SheetsSearchSnapshot | null> {
  const token = allowPrompt ? await ensureDriveAccessToken() : getCachedDriveToken();
  if (!token) return null;

  let spreadsheetId = getSavedSpreadsheetId();
  if (!spreadsheetId) {
    const escaped = SHEETS_TITLE.replace(/'/g, "\\'");
    const q = encodeURIComponent(
      `name = '${escaped}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
    );
    const searchRes = await sheetsFetch(
      `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=3`,
      { method: 'GET' },
      token,
    );
    if (!searchRes.ok) {
      throw new Error(`تعذر البحث عن ملف Google Sheets (${searchRes.status}).`);
    }
    const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
    spreadsheetId = searchData.files?.[0]?.id || null;
    if (spreadsheetId) {
      setSavedSpreadsheetId(spreadsheetId);
    }
  }
  if (!spreadsheetId) return null;
  try {
    return await readSingleSpreadsheetSnapshot(spreadsheetId, SHEETS_TITLE, token);
  } catch (err) {
    if (err instanceof DriveAuthError) throw err;
    return null;
  }
}

/**
 * Discovers ALL accessible Google Spreadsheets (linked master sheet + extra user-linked sheets
 * + any other Google Sheets accessible in Drive) and reads EVERY tab from each one.
 * Read-only: never creates or modifies files.
 */
export async function readAllSpreadsheetsWithMeta(
  allowPrompt = false,
): Promise<SpreadsheetsSearchBundle> {
  const masterSpreadsheetId = getSavedSpreadsheetId();
  const extraSpreadsheetIds = getSavedExtraSearchSpreadsheetIds();
  const token = allowPrompt ? await ensureDriveAccessToken() : getCachedDriveToken();
  if (!token) {
    return {
      snapshots: [],
      errors: [],
      masterSpreadsheetId,
      extraSpreadsheetIds,
    };
  }

  const targetFiles: Array<{ id: string; name: string }> = [];
  const seen = new Set<string>();

  if (masterSpreadsheetId) {
    seen.add(masterSpreadsheetId);
    targetFiles.push({ id: masterSpreadsheetId, name: SHEETS_TITLE });
  }

  for (const extraId of extraSpreadsheetIds) {
    if (!seen.has(extraId)) {
      seen.add(extraId);
      targetFiles.push({ id: extraId, name: 'شيت مرتبط للبحث' });
    }
  }

  try {
    const q = encodeURIComponent(
      `mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
    );
    const listRes = await sheetsFetch(
      `${DRIVE_FILES_API}?q=${q}&orderBy=modifiedTime desc&pageSize=25&fields=files(id,name)`,
      { method: 'GET' },
      token,
    );
    if (listRes.ok) {
      const listData = (await listRes.json()) as { files?: Array<{ id: string; name: string }> };
      for (const f of listData.files || []) {
        if (f.id && !seen.has(f.id) && targetFiles.length < 25) {
          seen.add(f.id);
          targetFiles.push({ id: f.id, name: f.name || 'Google Sheets' });
        }
      }
    }
  } catch {
    // Fallback to linked spreadsheets only if listing fails
  }

  const snapshots: SheetsSearchSnapshot[] = [];
  const errors: SheetReadError[] = [];

  await Promise.all(
    targetFiles.map(async (f) => {
      try {
        const snap = await readSingleSpreadsheetSnapshot(f.id, f.name, token);
        if (snap) snapshots.push(snap);
      } catch (err) {
        if (err instanceof DriveAuthError) throw err;
        errors.push({
          id: f.id,
          title: f.name,
          error: err instanceof Error ? err.message : 'تعذر قراءة الملف',
        });
      }
    }),
  );

  // Preserve deterministic order: master first, then extra linked, then Drive-discovered
  const orderMap = new Map<string, number>(targetFiles.map((f, idx) => [f.id, idx]));
  snapshots.sort((a, b) => (orderMap.get(a.spreadsheetId) ?? 999) - (orderMap.get(b.spreadsheetId) ?? 999));

  return {
    snapshots,
    errors,
    masterSpreadsheetId,
    extraSpreadsheetIds,
  };
}

export async function readAllSpreadsheetsForSearch(
  allowPrompt = false,
): Promise<SheetsSearchSnapshot[]> {
  const bundle = await readAllSpreadsheetsWithMeta(allowPrompt);
  return bundle.snapshots;
}


