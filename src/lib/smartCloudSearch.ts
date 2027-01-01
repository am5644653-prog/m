import {
  downloadDriveBackupJson,
  listAllDriveFilesForSearch,
  type DriveIndexedFile,
  type FullDriveBackupPayload,
} from './googleDrive';
import {
  readAllSpreadsheetsWithMeta,
  type SheetReadError,
  type SheetsSearchSnapshot,
} from './googleSheets';

export type CloudRecordSource = 'sheet' | 'drive_backup' | 'drive_file';

export interface CloudSearchRecord {
  id: string;
  source: CloudRecordSource;
  category: string;
  title: string;
  subtitle: string;
  dateKey?: string;
  details: Array<{ label: string; value: string }>;
  webViewLink?: string;
  searchBlob: string;
  tabKey?: string;
  spreadsheetId?: string;
}

export interface IndexedSheetTab {
  key: string;
  title: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  rowCount: number;
}

export interface IndexedSpreadsheet {
  id: string;
  title: string;
  url: string;
  tabCount: number;
  rowCount: number;
  isMaster: boolean;
  isExtra: boolean;
}

export interface CloudSearchIndex {
  sheetsUrl: string | null;
  driveFolderUrl: string | null;
  sheetRecords: CloudSearchRecord[];
  driveRecords: CloudSearchRecord[];
  spreadsheets: IndexedSpreadsheet[];
  sheetTabs: IndexedSheetTab[];
  sheetErrors: SheetReadError[];
  spreadsheetCount: number;
  sheetTabCount: number;
  sheetRowCount: number;
  driveFileCount: number;
  driveBackupCount: number;
  backupDateLabel: string | null;
  loadedAt: string;
}

let cachedIndex: CloudSearchIndex | null = null;

export function getCachedCloudSearchIndex(): CloudSearchIndex | null {
  return cachedIndex;
}

export function clearCloudSearchIndexCache(): void {
  cachedIndex = null;
}

/**
 * Arabic-aware normalization: unifies alef/ya/taa-marbuta, strips diacritics & tatweel,
 * lowercases, and normalizes whitespace.
 */
export function normalizeSearchText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeQuery(rawQuery: string): string[] {
  const norm = normalizeSearchText(rawQuery);
  if (!norm) return [];
  return norm.split(' ').filter(Boolean);
}

export function matchesSmartQuery(blob: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  return tokens.every((t) => blob.includes(t));
}

function buildSearchBlob(parts: Array<string | number | null | undefined>): string {
  return normalizeSearchText(parts.filter((p) => p !== null && p !== undefined && p !== '').join(' '));
}

function pickTitleFromDetails(details: Array<{ label: string; value: string }>, fallback: string): string {
  const preferredLabels = [
    'الاسم',
    'الاسم الكامل',
    'اسم المورد',
    'اسم الطالب',
    'اسم المقيم',
    'اسم الفرد',
    'العنوان',
    'وصف العهدة / المبلغ',
    'نقطة التفقد',
    'رقم المحضر / الإذن',
    'الغرفة',
    'الغرفة / الموقع',
  ];
  for (const label of preferredLabels) {
    const match = details.find((d) => d.label === label && d.value.trim());
    if (match) return match.value;
  }
  const second = details.find(
    (d) =>
      d.label !== 'المعرف' &&
      d.value.trim() &&
      !/^https?:\/\//i.test(d.value.trim()),
  );
  return second?.value || fallback;
}

function pickDateFromDetails(details: Array<{ label: string; value: string }>): string | undefined {
  const dateField = details.find((d) => d.label.includes('التاريخ') || d.label.includes('تاريخ'));
  const val = dateField?.value?.trim();
  return val && /\d{4}-\d{2}-\d{2}/.test(val) ? val : undefined;
}

function buildSheetRecords(
  snapshot: SheetsSearchSnapshot,
  includeSpreadsheetTitle = false,
): { records: CloudSearchRecord[]; tabs: IndexedSheetTab[] } {
  const out: CloudSearchRecord[] = [];
  const indexedTabs: IndexedSheetTab[] = [];
  for (const tab of snapshot.tabs) {
    const compositeTabKey = `${snapshot.spreadsheetId}::${tab.title}`;
    const categoryLabel = includeSpreadsheetTitle
      ? `${snapshot.spreadsheetTitle} · ${tab.title}`
      : tab.title;
    let tabRowCount = 0;

    tab.rows.forEach((row, rowIdx) => {
      const details: Array<{ label: string; value: string }> = [];
      tab.headers.forEach((header, colIdx) => {
        const val = String(row[colIdx] ?? '').trim();
        if (val) {
          details.push({ label: header || `عمود ${colIdx + 1}`, value: val });
        }
      });
      if (details.length === 0) return;

      tabRowCount += 1;
      const rowId = String(row[0] ?? '').trim() || `${tab.key}_${rowIdx}`;
      const title = pickTitleFromDetails(details, tab.title);
      const dateKey = pickDateFromDetails(details);
      const subtitleParts = details
        .filter((d) => d.label !== 'المعرف' && d.value !== title && !/^https?:\/\//i.test(d.value))
        .slice(0, 3)
        .map((d) => `${d.label}: ${d.value}`);

      out.push({
        id: `sheet_${snapshot.spreadsheetId}_${tab.key}_${rowId}_${rowIdx}`,
        source: 'sheet',
        category: categoryLabel,
        title,
        subtitle: subtitleParts.join(' · ') || categoryLabel,
        dateKey,
        details,
        webViewLink: snapshot.spreadsheetUrl,
        searchBlob: buildSearchBlob([snapshot.spreadsheetTitle, tab.title, ...row]),
        tabKey: compositeTabKey,
        spreadsheetId: snapshot.spreadsheetId,
      });
    });

    if (tabRowCount > 0) {
      indexedTabs.push({
        key: compositeTabKey,
        title: tab.title,
        spreadsheetId: snapshot.spreadsheetId,
        spreadsheetTitle: snapshot.spreadsheetTitle,
        rowCount: tabRowCount,
      });
    }
  }
  return { records: out, tabs: indexedTabs };
}

const BACKUP_SECTION_LABELS: Record<string, string> = {
  attendance: 'سجل الحضور والانصراف',
  permits: 'الزوار والعمال والمركبات',
  keys: 'المفاتيح',
  keyLogs: 'حركة المفاتيح',
  patrols: 'جولات التفقد',
  gateHandovers: 'أحوال وتسليم البوابات',
  gateCustodies: 'عهد البوابات',
  incidents: 'البلاغات والحوادث',
  officialReports: 'المحاضر الرسمية',
  roster: 'قائمة الموظفين والعمال',
  regularVisitors: 'الزوار الدائمون',
  residents: 'دليل المقيمين',
  residentLogs: 'حركة وسفر المقيمين',
  securityShifts: 'الأمن والشرطة',
  students: 'الطلاب',
  sosAlerts: 'إنذارات الطوارئ SOS',
  gateInstructions: 'التعليمات والتوجيهات',
  fireAlarms: 'إنذارات الحريق',
  schoolEvents: 'الحفلات والإيفنتات',
};

const FIELD_LABELS: Record<string, string> = {
  id: 'المعرف',
  personName: 'الاسم',
  fullName: 'الاسم الكامل',
  name: 'الاسم',
  residentName: 'اسم المقيم',
  department: 'القسم',
  gate: 'البوابة',
  postOrGate: 'نقطة الخدمة',
  zone: 'المنطقة',
  dateKey: 'التاريخ',
  docDate: 'تاريخ المحضر',
  checkInTime: 'وقت الحضور',
  checkOutTime: 'وقت الانصراف',
  entryTime: 'وقت الدخول',
  exitTime: 'وقت الخروج',
  startTime: 'وقت البدء',
  endTime: 'وقت الانتهاء',
  timeStr: 'الوقت',
  status: 'الحالة',
  notes: 'ملاحظات',
  purpose: 'الغرض',
  vehiclePlate: 'رقم اللوحة',
  phone: 'الهاتف',
  badgeNumber: 'رقم البادج',
  idNumber: 'رقم الهوية',
  companyOrRelation: 'الجهة / الشركة',
  hostOrDepartment: 'المستضيف / القسم',
  keyCode: 'رمز المفتاح',
  roomName: 'الغرفة',
  building: 'المبنى',
  buildingApt: 'المبنى / الشقة',
  currentHolder: 'المستلم الحالي',
  holderName: 'اسم المستلم',
  title: 'العنوان',
  description: 'الوصف',
  actionTaken: 'الإجراء المتخذ',
  severity: 'الخطورة',
  checkpoint: 'نقطة التفقد',
  inspectorName: 'المفتش',
  result: 'النتيجة',
  handedOverBy: 'المسلِّم',
  receivedBy: 'المستلِم',
  statusDetails: 'تفاصيل الحالة',
  destination: 'جهة السفر',
  returnDateKey: 'تاريخ العودة',
  returnTime: 'وقت العودة',
  unit: 'الجهة',
  shiftLabel: 'الوردية',
  shift: 'الوردية',
  durationMinutes: 'المدة (د)',
  grade: 'الصف',
  recordedByName: 'مسجل بواسطة',
  docNumber: 'رقم المحضر',
  officerName: 'ضابط الأمن',
  partyPrimary: 'الطرف الأول',
  partySecondary: 'الطرف الثاني',
  message: 'الرسالة',
  authorName: 'الكاتب',
  guardName: 'اسم الفرد',
  note: 'ملاحظة',
};

function formatBackupRecord(
  sectionKey: string,
  item: Record<string, unknown>,
  idx: number,
  backupFileLink?: string,
): CloudSearchRecord | null {
  const category = BACKUP_SECTION_LABELS[sectionKey] || sectionKey;
  const details: Array<{ label: string; value: string }> = [];
  const rawParts: string[] = [category];

  for (const [k, v] of Object.entries(item)) {
    if (k === 'orgId' || k === 'recordedByUid' || k === 'updatedByUid' || k === 'createdByUid' || k === 'createdAt' || k === 'updatedAt') {
      continue;
    }
    if (v === null || v === undefined || v === '') continue;
    let str = '';
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      str = String(v).trim();
    } else if (Array.isArray(v) && v.length > 0) {
      str = v
        .map((entry) => (typeof entry === 'object' && entry !== null ? Object.values(entry).filter(Boolean).join(' - ') : String(entry)))
        .filter(Boolean)
        .join(' | ');
    }
    if (!str) continue;
    details.push({ label: FIELD_LABELS[k] || k, value: str.slice(0, 260) });
    rawParts.push(str);
  }
  if (details.length === 0) return null;

  const title =
    String(
      item.personName ||
        item.fullName ||
        item.residentName ||
        item.name ||
        item.title ||
        item.checkpoint ||
        item.roomName ||
        item.description ||
        item.docNumber ||
        category,
    ).trim() || category;

  const dateKeyRaw = String(item.dateKey || item.docDate || '').trim();
  const dateKey = /\d{4}-\d{2}-\d{2}/.test(dateKeyRaw) ? dateKeyRaw : undefined;
  const subtitleParts = details
    .filter((d) => d.label !== 'المعرف' && d.value !== title)
    .slice(0, 3)
    .map((d) => `${d.label}: ${d.value}`);

  return {
    id: `drv_bak_${sectionKey}_${String(item.id || idx)}_${idx}`,
    source: 'drive_backup',
    category: `نسخة Drive · ${category}`,
    title,
    subtitle: subtitleParts.join(' · ') || category,
    dateKey,
    details,
    webViewLink: backupFileLink,
    searchBlob: buildSearchBlob(rawParts),
  };
}

function buildDriveFileRecord(file: DriveIndexedFile): CloudSearchRecord {
  const createdDate = file.createdTime ? file.createdTime.slice(0, 10) : undefined;
  const mimeLabel = file.mimeType?.includes('image/')
    ? 'صورة'
    : file.mimeType?.includes('html')
      ? 'تقرير / محضر'
      : file.mimeType?.includes('json')
        ? 'نسخة احتياطية كاملة'
        : file.mimeType?.includes('spreadsheet')
          ? 'جدول Google Sheet'
          : 'ملف Drive';
  const details: Array<{ label: string; value: string }> = [
    { label: 'اسم الملف', value: file.name },
    { label: 'المجلد', value: file.folderName },
    { label: 'النوع', value: mimeLabel },
  ];
  if (createdDate) {
    details.push({ label: 'تاريخ الحفظ', value: createdDate });
  }
  return {
    id: `drv_file_${file.id}`,
    source: 'drive_file',
    category: `ملف Drive · ${file.folderName}`,
    title: file.name,
    subtitle: `${mimeLabel}${createdDate ? ` · ${createdDate}` : ''}`,
    dateKey: createdDate,
    details,
    webViewLink: file.webViewLink,
    searchBlob: buildSearchBlob([file.name, file.folderName, mimeLabel, createdDate]),
  };
}

/**
 * Loads (or refreshes) the full smart search index from EVERY tab of EVERY accessible
 * Google Spreadsheet AND Google Drive (files + latest JSON backup).
 *
 * Read-only and cached in memory for instant subsequent searches.
 */
export async function loadCloudSearchIndex(params: {
  allowPrompt: boolean;
}): Promise<CloudSearchIndex> {
  const [sheetsBundle, driveMeta] = await Promise.all([
    readAllSpreadsheetsWithMeta(params.allowPrompt),
    listAllDriveFilesForSearch(params.allowPrompt),
  ]);

  const sheetsSnapshots = sheetsBundle.snapshots;
  const multiSheet = sheetsSnapshots.length > 1;
  const sheetRecords: CloudSearchRecord[] = [];
  const sheetTabs: IndexedSheetTab[] = [];
  const spreadsheets: IndexedSpreadsheet[] = [];
  let sheetTabCount = 0;

  for (const snap of sheetsSnapshots) {
    const built = buildSheetRecords(snap, multiSheet);
    sheetTabCount += built.tabs.length;
    sheetRecords.push(...built.records);
    sheetTabs.push(...built.tabs);
    spreadsheets.push({
      id: snap.spreadsheetId,
      title: snap.spreadsheetTitle,
      url: snap.spreadsheetUrl,
      tabCount: built.tabs.length,
      rowCount: built.records.length,
      isMaster: snap.spreadsheetId === sheetsBundle.masterSpreadsheetId,
      isExtra: sheetsBundle.extraSpreadsheetIds.includes(snap.spreadsheetId),
    });
  }

  const driveRecords: CloudSearchRecord[] = [];
  let driveBackupCount = 0;
  let backupDateLabel: string | null = null;

  if (driveMeta) {
    for (const f of driveMeta.files) {
      driveRecords.push(buildDriveFileRecord(f));
    }

    if (driveMeta.latestBackupFile) {
      try {
        const rawJson = await downloadDriveBackupJson(driveMeta.latestBackupFile.id);
        const payload = JSON.parse(rawJson) as FullDriveBackupPayload;
        if (payload?.data && typeof payload.data === 'object') {
          backupDateLabel = [payload.dateKey, payload.timeStr].filter(Boolean).join(' ') || null;
          for (const sectionKey of Object.keys(BACKUP_SECTION_LABELS)) {
            const list = (payload.data as Record<string, unknown>)[sectionKey];
            if (!Array.isArray(list)) continue;
            list.forEach((rawItem, idx) => {
              if (rawItem && typeof rawItem === 'object') {
                const rec = formatBackupRecord(
                  sectionKey,
                  rawItem as Record<string, unknown>,
                  idx,
                  driveMeta.latestBackupFile?.webViewLink,
                );
                if (rec) {
                  driveRecords.push(rec);
                  driveBackupCount += 1;
                }
              }
            });
          }
        }
      } catch (err) {
        console.warn('Could not parse Drive backup JSON for search:', err);
      }
    }
  }

  const now = new Date();
  const loadedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const index: CloudSearchIndex = {
    sheetsUrl: sheetsSnapshots[0]?.spreadsheetUrl || null,
    driveFolderUrl: driveMeta?.folderUrl || null,
    sheetRecords,
    driveRecords,
    spreadsheets,
    sheetTabs,
    sheetErrors: sheetsBundle.errors,
    spreadsheetCount: sheetsSnapshots.length,
    sheetTabCount,
    sheetRowCount: sheetRecords.length,
    driveFileCount: driveMeta?.files.length || 0,
    driveBackupCount,
    backupDateLabel,
    loadedAt,
  };
  cachedIndex = index;
  return index;
}
