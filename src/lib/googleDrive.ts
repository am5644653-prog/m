import { GoogleAuthProvider, reauthenticateWithPopup, signInWithPopup } from 'firebase/auth';
import {
  auth,
  clearDriveAccessToken,
  getCachedDriveToken,
  googleProvider,
  setDriveAccessToken,
} from './firebase';
import {
  KEY_STATUS_LABELS,
  OFFICIAL_REPORT_LABELS,
  PATROL_RESULT_LABELS,
  PERMIT_CATEGORY_LABELS,
  PERMIT_STATUS_LABELS,
  ROLE_TYPE_LABELS,
  type ActiveOperator,
  type AttendanceRecord,
  type CampusSettings,
  type GatePermit,
  type IncidentReport,
  type OfficialReportItem,
  type OfficialReportType,
  type PatrolRound,
  type SecurityKey,
} from '../types';

export const DRIVE_FOLDER_NAME = 'SCHUTZ SECURITY - المحاضر والتقارير';
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,createdTime,mimeType';

export interface DriveFileSummary {
  id: string;
  name: string;
  webViewLink: string;
  createdTime?: string;
  mimeType?: string;
}

export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveAuthError';
  }
}

function escapeHtml(raw: string | number | null | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/**
 * Ensures we have a valid in-memory Google Drive access token.
 * Must be triggered by an explicit user click (opens Google popup if token is missing/expired).
 */
export async function ensureDriveAccessToken(forcePrompt = false): Promise<string> {
  const existing = getCachedDriveToken();
  if (existing && !forcePrompt) {
    return existing;
  }

  const currentUser = auth.currentUser;
  let result;
  try {
    result =
      currentUser && !currentUser.isAnonymous
        ? await reauthenticateWithPopup(currentUser, googleProvider)
        : await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/user-mismatch') {
      try {
        result = await signInWithPopup(auth, googleProvider);
      } catch (retryErr) {
        const retryCode = (retryErr as { code?: string })?.code || '';
        throw new DriveAuthError(mapGoogleAuthError(retryCode));
      }
    } else {
      throw new DriveAuthError(mapGoogleAuthError(code));
    }
  }
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new DriveAuthError('تعذر الحصول على صلاحية الوصول إلى Google Drive. حاول مرة أخرى.');
  }
  setDriveAccessToken(credential.accessToken);
  return credential.accessToken;
}

function mapGoogleAuthError(code: string): string {
  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'خدمة تسجيل الدخول عبر Google غير مفعّلة في Firebase Console (Authentication ← Sign-in method ← Google ← Enable). يرجى تفعيلها ثم إعادة المحاولة.';
    case 'auth/popup-blocked':
      return 'تم حجب نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة أو افتح التطبيق في متصفح Chrome ثم حاول مرة أخرى.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'تم إغلاق نافذة تسجيل دخول Google قبل الإكمال.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مضاف في Authorized domains داخل إعدادات Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالإنترنت — تحقق من الشبكة وحاول مرة أخرى.';
    default:
      return `تعذر ربط حساب Google (${code || 'خطأ غير معروف'}). حاول مرة أخرى.`;
  }
}

async function driveFetch(url: string, init: RequestInit, token: string): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    clearDriveAccessToken();
    throw new DriveAuthError('انتهت صلاحية جلسة Google Drive. اضغط مرة أخرى لإعادة الربط.');
  }
  return res;
}

async function findOrCreateFolder(token: string): Promise<string> {
  const escapedName = DRIVE_FOLDER_NAME.replace(/'/g, "\\'");
  const q = encodeURIComponent(
    `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const searchRes = await driveFetch(
    `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=5`,
    { method: 'GET' },
    token,
  );
  if (!searchRes.ok) {
    const errText = await searchRes.text().catch(() => '');
    throw new Error(`تعذر البحث عن مجلد Google Drive (${searchRes.status}): ${errText}`);
  }
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch(
    `${DRIVE_FILES_API}?fields=id,name`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
    token,
  );
  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`تعذر إنشاء مجلد Google Drive (${createRes.status}): ${errText}`);
  }
  const folder = (await createRes.json()) as { id: string };
  return folder.id;
}

export async function uploadHtmlReportToDrive(
  fileName: string,
  htmlContent: string,
): Promise<DriveFileSummary> {
  const token = await ensureDriveAccessToken();
  const folderId = await findOrCreateFolder(token);

  const safeName = sanitizeFileName(fileName).endsWith('.html')
    ? sanitizeFileName(fileName)
    : `${sanitizeFileName(fileName)}.html`;

  const metadata = {
    name: safeName,
    mimeType: 'text/html',
    parents: [folderId],
  };

  const boundary = `schutz_boundary_${Date.now().toString(36)}`;
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/html; charset=UTF-8\r\n\r\n` +
    `${htmlContent}\r\n` +
    `--${boundary}--`;

  const uploadRes = await driveFetch(
    DRIVE_UPLOAD_API,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
    token,
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(`تعذر حفظ الملف في Google Drive (${uploadRes.status}): ${errText}`);
  }

  const created = (await uploadRes.json()) as DriveFileSummary;
  return {
    id: created.id,
    name: created.name,
    webViewLink: created.webViewLink || `https://drive.google.com/file/d/${created.id}/view`,
    createdTime: created.createdTime,
    mimeType: created.mimeType,
  };
}

export const DRIVE_PHOTOS_SUBFOLDER_NAME = 'صور البلاغات';

async function findOrCreateSubfolder(
  token: string,
  parentId: string,
  subfolderName: string,
): Promise<string> {
  const escapedName = subfolderName.replace(/'/g, "\\'");
  const q = encodeURIComponent(
    `name = '${escapedName}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const searchRes = await driveFetch(
    `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=5`,
    { method: 'GET' },
    token,
  );
  if (searchRes.ok) {
    const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id;
    }
  }
  const createRes = await driveFetch(
    `${DRIVE_FILES_API}?fields=id,name`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: subfolderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId],
      }),
    },
    token,
  );
  if (!createRes.ok) {
    return parentId;
  }
  const folder = (await createRes.json()) as { id: string };
  return folder.id;
}

async function compressImageToJpeg(file: File, maxDim = 1400, quality = 0.8): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    );
    if (blob && blob.size > 0 && blob.size < file.size) {
      return blob;
    }
    return file;
  } catch {
    return file;
  }
}

export async function uploadIncidentPhotosToDrive(
  files: File[],
  labelPrefix = 'بلاغ',
): Promise<string[]> {
  if (!files.length) return [];
  const token = await ensureDriveAccessToken();
  const rootFolderId = await findOrCreateFolder(token);
  const photosFolderId = await findOrCreateSubfolder(
    token,
    rootFolderId,
    DRIVE_PHOTOS_SUBFOLDER_NAME,
  );

  const limited = files.slice(0, 5);
  const urls: string[] = [];

  for (let i = 0; i < limited.length; i += 1) {
    const file = limited[i];
    const compressed = await compressImageToJpeg(file);
    const mimeType = compressed.type || file.type || 'image/jpeg';
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
    const stamp = `${Date.now().toString(36)}-${i + 1}`;
    const safeName = `${sanitizeFileName(labelPrefix).slice(0, 60)}-${stamp}.${ext}`;

    const formData = new FormData();
    formData.append(
      'metadata',
      new Blob(
        [
          JSON.stringify({
            name: safeName,
            mimeType,
            parents: [photosFolderId],
          }),
        ],
        { type: 'application/json' },
      ),
    );
    formData.append('file', compressed, safeName);

    const res = await driveFetch(
      DRIVE_UPLOAD_API,
      {
        method: 'POST',
        body: formData,
      },
      token,
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`تعذر رفع الصورة إلى Google Drive (${res.status}): ${errText}`);
    }

    const created = (await res.json()) as DriveFileSummary;
    urls.push(`https://drive.google.com/file/d/${created.id}/view`);
  }

  return urls;
}

export function extractDriveFileId(url: string): string | null {
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function getDriveThumbnailUrl(url: string, width = 800): string | null {
  const fileId = extractDriveFileId(url);
  if (!fileId) return null;
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

export const DRIVE_ID_CARDS_SUBFOLDER_NAME = 'صور البطاقات';
export const DEFAULT_ID_CARDS_DRIVE_FOLDER_ID = '1eOB-2uwe5HxRrPRI_EoOvNrEc1rpg3Sj';
export const DEFAULT_ID_CARDS_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1eOB-2uwe5HxRrPRI_EoOvNrEc1rpg3Sj?usp=drive_link';
const ID_CARDS_FOLDER_STORAGE_KEY = 'schutz_id_cards_drive_folder';

export function parseDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const folderMatch =
    trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  return null;
}

export function getStoredIdCardsFolderLink(): string {
  try {
    return localStorage.getItem(ID_CARDS_FOLDER_STORAGE_KEY) || DEFAULT_ID_CARDS_DRIVE_FOLDER_URL;
  } catch {
    return DEFAULT_ID_CARDS_DRIVE_FOLDER_URL;
  }
}

export function setStoredIdCardsFolderLink(value: string): void {
  try {
    const clean = value.trim();
    if (clean) {
      localStorage.setItem(ID_CARDS_FOLDER_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(ID_CARDS_FOLDER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function uploadSingleDriveImage(
  token: string,
  parentFolderId: string,
  file: File,
  fileNameBase: string,
): Promise<{ url: string; status: number }> {
  const compressed = await compressImageToJpeg(file, 1400, 0.82);
  const mimeType = compressed.type || file.type || 'image/jpeg';
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const safeName = `${sanitizeFileName(fileNameBase).slice(0, 80)}-${Date.now().toString(36)}.${ext}`;

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob(
      [
        JSON.stringify({
          name: safeName,
          mimeType,
          parents: [parentFolderId],
        }),
      ],
      { type: 'application/json' },
    ),
  );
  formData.append('file', compressed, safeName);

  const res = await driveFetch(
    DRIVE_UPLOAD_API,
    {
      method: 'POST',
      body: formData,
    },
    token,
  );

  if (!res.ok) {
    if (res.status === 403 || res.status === 404) {
      return { url: '', status: res.status };
    }
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر رفع صورة البطاقة إلى Google Drive (${res.status}): ${errText}`);
  }

  const created = (await res.json()) as DriveFileSummary;
  return { url: `https://drive.google.com/file/d/${created.id}/view`, status: res.status };
}

export async function uploadIdCardPhotosToDrive(params: {
  frontFile?: File | null;
  backFile?: File | null;
  visitorName: string;
  idNumber?: string;
  targetFolderLinkOrId?: string;
}): Promise<{ frontUrl?: string; backUrl?: string; usedFallbackFolder?: boolean }> {
  if (!params.frontFile && !params.backFile) return {};
  const token = await ensureDriveAccessToken();

  const preferredFolderId =
    parseDriveFolderId(params.targetFolderLinkOrId ?? getStoredIdCardsFolderLink()) ||
    DEFAULT_ID_CARDS_DRIVE_FOLDER_ID;

  let activeFolderId = preferredFolderId;
  let usedFallbackFolder = false;

  const ensureFallbackFolder = async () => {
    const rootFolderId = await findOrCreateFolder(token);
    activeFolderId = await findOrCreateSubfolder(
      token,
      rootFolderId,
      DRIVE_ID_CARDS_SUBFOLDER_NAME,
    );
    usedFallbackFolder = true;
    return activeFolderId;
  };

  const uploadWithFallback = async (file: File, nameBase: string): Promise<string> => {
    let attempt = await uploadSingleDriveImage(token, activeFolderId, file, nameBase);
    if (!attempt.url && !usedFallbackFolder && (attempt.status === 403 || attempt.status === 404)) {
      const fallbackId = await ensureFallbackFolder();
      attempt = await uploadSingleDriveImage(token, fallbackId, file, nameBase);
    }
    if (!attempt.url) {
      throw new Error(`تعذر رفع صورة البطاقة إلى Google Drive (${attempt.status}).`);
    }
    return attempt.url;
  };

  const label = [params.visitorName, params.idNumber].filter(Boolean).join('-');
  const result: { frontUrl?: string; backUrl?: string; usedFallbackFolder?: boolean } = {};

  if (params.frontFile) {
    result.frontUrl = await uploadWithFallback(params.frontFile, `بطاقة-وش-${label}`);
  }
  if (params.backFile) {
    result.backUrl = await uploadWithFallback(params.backFile, `بطاقة-ظهر-${label}`);
  }
  result.usedFallbackFolder = usedFallbackFolder;
  return result;
}

export interface IdCardDriveSearchResult {
  files: DriveFileSummary[];
  primaryFolderUrl: string;
  primaryFolderAccessible: boolean;
  searchedFallbackFolder: boolean;
}

async function listImagesInFolder(
  token: string,
  folderId: string,
  searchTerm: string,
): Promise<{ ok: boolean; files: DriveFileSummary[] }> {
  const escaped = searchTerm.replace(/'/g, "\\'").trim();
  const baseQuery = `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`;
  const q = encodeURIComponent(escaped ? `${baseQuery} and name contains '${escaped}'` : baseQuery);
  const res = await driveFetch(
    `${DRIVE_FILES_API}?q=${q}&orderBy=createdTime desc&pageSize=30&fields=files(id,name,webViewLink,createdTime,mimeType)`,
    { method: 'GET' },
    token,
  );
  if (!res.ok) {
    if (res.status === 403 || res.status === 404) {
      return { ok: false, files: [] };
    }
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر البحث في Google Drive (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return {
    ok: true,
    files: (data.files || []).map((f) => ({
      ...f,
      webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
    })),
  };
}

export async function searchIdCardPhotosInDrive(
  visitorNameQuery: string,
  targetFolderLinkOrId?: string,
): Promise<IdCardDriveSearchResult> {
  const cleanQuery = visitorNameQuery.trim();
  const token = await ensureDriveAccessToken();

  const preferredFolderId =
    parseDriveFolderId(targetFolderLinkOrId ?? getStoredIdCardsFolderLink()) ||
    DEFAULT_ID_CARDS_DRIVE_FOLDER_ID;
  const primaryFolderUrl = `https://drive.google.com/drive/folders/${preferredFolderId}`;

  const seen = new Set<string>();
  const merged: DriveFileSummary[] = [];
  const pushUnique = (list: DriveFileSummary[]) => {
    for (const f of list) {
      if (!seen.has(f.id)) {
        seen.add(f.id);
        merged.push(f);
      }
    }
  };

  // Search primary configured Drive folder (e.g. user-sent link)
  const primaryRes = await listImagesInFolder(token, preferredFolderId, cleanQuery);
  let primaryFolderAccessible = primaryRes.ok;
  pushUnique(primaryRes.files);

  // Also check app-owned "صور البطاقات" subfolder if it exists
  let searchedFallbackFolder = false;
  try {
    const escapedRoot = DRIVE_FOLDER_NAME.replace(/'/g, "\\'");
    const rootSearchQ = encodeURIComponent(
      `name = '${escapedRoot}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    );
    const rootSearchRes = await driveFetch(
      `${DRIVE_FILES_API}?q=${rootSearchQ}&fields=files(id)&pageSize=3`,
      { method: 'GET' },
      token,
    );
    if (rootSearchRes.ok) {
      const rootData = (await rootSearchRes.json()) as { files?: Array<{ id: string }> };
      const rootId = rootData.files?.[0]?.id;
      if (rootId) {
        const escapedSub = DRIVE_ID_CARDS_SUBFOLDER_NAME.replace(/'/g, "\\'");
        const subQ = encodeURIComponent(
          `name = '${escapedSub}' and '${rootId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
        );
        const subRes = await driveFetch(
          `${DRIVE_FILES_API}?q=${subQ}&fields=files(id)&pageSize=3`,
          { method: 'GET' },
          token,
        );
        if (subRes.ok) {
          const subData = (await subRes.json()) as { files?: Array<{ id: string }> };
          const subId = subData.files?.[0]?.id;
          if (subId && subId !== preferredFolderId) {
            searchedFallbackFolder = true;
            const fallbackRes = await listImagesInFolder(token, subId, cleanQuery);
            pushUnique(fallbackRes.files);
          }
        }
      }
    }
  } catch {
    // Non-blocking fallback check
  }

  return {
    files: merged,
    primaryFolderUrl,
    primaryFolderAccessible,
    searchedFallbackFolder,
  };
}

export async function listDriveReports(): Promise<{ folderId: string; folderUrl: string; files: DriveFileSummary[] }> {
  const token = await ensureDriveAccessToken();
  const folderId = await findOrCreateFolder(token);
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const res = await driveFetch(
    `${DRIVE_FILES_API}?q=${q}&orderBy=createdTime desc&pageSize=30&fields=files(id,name,webViewLink,createdTime,mimeType)`,
    { method: 'GET' },
    token,
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر جلب ملفات Google Drive (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return {
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
    files: (data.files || []).map((f) => ({
      ...f,
      webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
    })),
  };
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const token = await ensureDriveAccessToken();
  const res = await driveFetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' },
    token,
  );
  if (!res.ok && res.status !== 204) {
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر حذف الملف من Google Drive (${res.status}): ${errText}`);
  }
}

export const DRIVE_BACKUPS_SUBFOLDER_NAME = 'النسخ الاحتياطية الكاملة';

export interface FullDriveBackupPayload {
  schemaVersion: 1;
  orgId: string;
  schoolNameAr: string;
  schoolNameEn: string;
  exportedAt: string;
  dateKey: string;
  timeStr: string;
  exportedBy: string;
  totalRecords: number;
  data: {
    settings: CampusSettings;
    attendance: unknown[];
    permits: unknown[];
    keys: unknown[];
    keyLogs: unknown[];
    patrols: unknown[];
    gateHandovers: unknown[];
    gateCustodies: unknown[];
    incidents: unknown[];
    officialReports: unknown[];
    roster: unknown[];
    regularVisitors: unknown[];
    residents: unknown[];
    residentLogs: unknown[];
    securityShifts: unknown[];
    students: unknown[];
    teamProfiles: unknown[];
    sosAlerts: unknown[];
    gateInstructions: unknown[];
    fireAlarms?: unknown[];
    schoolEvents?: unknown[];
  };
}

async function uploadJsonMultipart(params: {
  token: string;
  folderId: string;
  fileName: string;
  jsonString: string;
  existingFileId?: string;
}): Promise<DriveFileSummary> {
  const boundary = `schutz_json_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const metadata = params.existingFileId
    ? { name: params.fileName, mimeType: 'application/json' }
    : { name: params.fileName, mimeType: 'application/json', parents: [params.folderId] };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${params.jsonString}\r\n` +
    `--${boundary}--`;

  const url = params.existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(params.existingFileId)}?uploadType=multipart&fields=id,name,webViewLink,createdTime,mimeType`
    : DRIVE_UPLOAD_API;

  const uploadRes = await driveFetch(
    url,
    {
      method: params.existingFileId ? 'PATCH' : 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
    params.token,
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(`تعذر حفظ النسخة الاحتياطية في Google Drive (${uploadRes.status}): ${errText}`);
  }

  const saved = (await uploadRes.json()) as DriveFileSummary;
  return {
    id: saved.id,
    name: saved.name,
    webViewLink: saved.webViewLink || `https://drive.google.com/file/d/${saved.id}/view`,
    createdTime: saved.createdTime,
    mimeType: saved.mimeType,
  };
}

export async function uploadFullBackupToDrive(
  payload: FullDriveBackupPayload,
): Promise<{ file: DriveFileSummary; latestFile: DriveFileSummary; folderUrl: string }> {
  const token = await ensureDriveAccessToken();
  const rootFolderId = await findOrCreateFolder(token);
  const backupsFolderId = await findOrCreateSubfolder(token, rootFolderId, DRIVE_BACKUPS_SUBFOLDER_NAME);
  const folderUrl = `https://drive.google.com/drive/folders/${backupsFolderId}`;
  const jsonString = JSON.stringify(payload, null, 2);

  const safeTime = payload.timeStr.replace(/:/g, '-');
  const datedName = sanitizeFileName(`schutz-backup-${payload.dateKey}_${safeTime}.json`);
  const file = await uploadJsonMultipart({
    token,
    folderId: backupsFolderId,
    fileName: datedName,
    jsonString,
  });

  // Also keep a fixed latest snapshot file updated inside the same Drive folder
  const latestName = 'schutz-latest-backup.json';
  const q = encodeURIComponent(
    `name = '${latestName}' and '${backupsFolderId}' in parents and trashed = false`,
  );
  let existingLatestId: string | undefined;
  try {
    const searchRes = await driveFetch(
      `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=3`,
      { method: 'GET' },
      token,
    );
    if (searchRes.ok) {
      const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
      existingLatestId = searchData.files?.[0]?.id;
    }
  } catch {
    // Fallback to creating a fresh latest file
  }

  const latestFile = await uploadJsonMultipart({
    token,
    folderId: backupsFolderId,
    fileName: latestName,
    jsonString,
    existingFileId: existingLatestId,
  });

  return { file, latestFile, folderUrl };
}

export async function listDriveBackups(): Promise<{
  folderId: string;
  folderUrl: string;
  files: DriveFileSummary[];
}> {
  const token = await ensureDriveAccessToken();
  const rootFolderId = await findOrCreateFolder(token);
  const backupsFolderId = await findOrCreateSubfolder(token, rootFolderId, DRIVE_BACKUPS_SUBFOLDER_NAME);
  const q = encodeURIComponent(`'${backupsFolderId}' in parents and trashed = false`);
  const res = await driveFetch(
    `${DRIVE_FILES_API}?q=${q}&orderBy=createdTime desc&pageSize=25&fields=files(id,name,webViewLink,createdTime,mimeType)`,
    { method: 'GET' },
    token,
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر جلب النسخ الاحتياطية من Google Drive (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return {
    folderId: backupsFolderId,
    folderUrl: `https://drive.google.com/drive/folders/${backupsFolderId}`,
    files: (data.files || []).map((f) => ({
      ...f,
      webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
    })),
  };
}

export async function downloadDriveBackupJson(fileId: string): Promise<string> {
  const token = await ensureDriveAccessToken();
  const res = await driveFetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`,
    { method: 'GET' },
    token,
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`تعذر تحميل النسخة الاحتياطية من Google Drive (${res.status}): ${errText}`);
  }
  return res.text();
}

export interface DriveIndexedFile extends DriveFileSummary {
  folderName: string;
}

export interface DriveSearchIndexMeta {
  folderUrl: string;
  files: DriveIndexedFile[];
  latestBackupFile?: DriveIndexedFile;
}

/**
 * Lists files across the app's root Google Drive folder and its immediate subfolders.
 * Read-only: never creates new folders.
 */
export async function listAllDriveFilesForSearch(
  allowPrompt = false,
): Promise<DriveSearchIndexMeta | null> {
  const token = allowPrompt ? await ensureDriveAccessToken() : getCachedDriveToken();
  if (!token) return null;

  const escapedRoot = DRIVE_FOLDER_NAME.replace(/'/g, "\\'");
  const rootQ = encodeURIComponent(
    `name = '${escapedRoot}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const rootRes = await driveFetch(
    `${DRIVE_FILES_API}?q=${rootQ}&fields=files(id,name)&pageSize=3`,
    { method: 'GET' },
    token,
  );
  if (!rootRes.ok) {
    throw new Error(`تعذر الوصول إلى مجلد Google Drive (${rootRes.status}).`);
  }
  const rootData = (await rootRes.json()) as { files?: Array<{ id: string; name: string }> };
  const rootId = rootData.files?.[0]?.id;
  if (!rootId) return null;

  const folderUrl = `https://drive.google.com/drive/folders/${rootId}`;
  const files: DriveIndexedFile[] = [];

  const listChildren = async (parentId: string, folderName: string) => {
    const q = encodeURIComponent(`'${parentId}' in parents and trashed = false`);
    const res = await driveFetch(
      `${DRIVE_FILES_API}?q=${q}&orderBy=createdTime desc&pageSize=100&fields=files(id,name,webViewLink,createdTime,mimeType)`,
      { method: 'GET' },
      token,
    );
    if (!res.ok) return [] as DriveFileSummary[];
    const data = (await res.json()) as { files?: DriveFileSummary[] };
    return (data.files || []).map((f) => ({
      ...f,
      folderName,
      webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
    }));
  };

  const rootChildren = (await listChildren(rootId, 'المحاضر والتقارير')) as DriveIndexedFile[];
  const subfolders: DriveIndexedFile[] = [];
  for (const item of rootChildren) {
    if (item.mimeType === 'application/vnd.google-apps.folder') {
      subfolders.push(item);
    } else {
      files.push(item);
    }
  }

  const subResults = await Promise.all(
    subfolders.slice(0, 6).map(async (sub) => {
      const children = (await listChildren(sub.id, sub.name)) as DriveIndexedFile[];
      return children.filter((c) => c.mimeType !== 'application/vnd.google-apps.folder');
    }),
  );
  for (const group of subResults) {
    files.push(...group);
  }

  // Prefer schutz-latest-backup.json, otherwise newest JSON backup
  const jsonBackups = files.filter(
    (f) => f.mimeType === 'application/json' || f.name.toLowerCase().endsWith('.json'),
  );
  const latestBackupFile =
    jsonBackups.find((f) => f.name === 'schutz-latest-backup.json') || jsonBackups[0];

  return {
    folderUrl,
    files,
    latestBackupFile,
  };
}


function wrapA4Html(title: string, settings: CampusSettings, bodyHtml: string, footerHtml?: string): string {
  const schoolAr = settings.schoolNameAr.includes('شودس')
    ? 'مدرسة شوتس الأمريكية'
    : settings.schoolNameAr;
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  body { font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif; direction: rtl; color: #0f172a; background: #f1f5f9; margin: 0; padding: 16px; }
  .sheet { max-width: 210mm; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; box-shadow: 0 4px 16px rgba(15,23,42,.08); overflow: hidden; }
  .bar { height: 10px; background: #163C63; }
  .content { padding: 20px 26px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #163C63; padding-bottom: 12px; margin-bottom: 16px; }
  .school-ar { font-size: 20px; font-weight: 800; color: #0f172a; }
  .sub-ar { font-size: 15px; font-weight: 700; color: #163C63; margin-top: 2px; }
  .school-en { font-size: 12px; font-weight: 700; color: #163C63; text-align: left; direction: ltr; }
  .title-box { text-align: center; border-top: 2px solid #1F4B78; border-bottom: 2px solid #1F4B78; padding: 8px 18px; margin: 12px auto 16px; width: fit-content; }
  .title-main { font-size: 22px; font-weight: 900; margin: 0; }
  .title-sub { font-size: 13px; font-weight: 700; color: #334155; margin: 2px 0 0; }
  .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 12px; border-radius: 6px; font-size: 12px; margin-bottom: 14px; }
  .box { border: 2px solid #1F4B78; margin-bottom: 14px; }
  .box-head { background: #163C63; color: #fff; text-align: center; font-weight: 800; font-size: 13px; padding: 6px 10px; }
  .box-body { padding: 10px 14px; font-size: 13px; }
  .field { display: flex; gap: 6px; margin-bottom: 8px; border-bottom: 1px dotted #64748b; padding-bottom: 3px; }
  .field b { white-space: nowrap; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; text-align: center; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; }
  .kpi .num { font-size: 22px; font-weight: 900; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
  th { background: #163C63; color: #fff; border: 1px solid #1F4B78; padding: 7px; font-weight: 700; }
  td { border: 1px solid #1F4B78; padding: 7px; vertical-align: top; }
  .notes { min-height: 110px; white-space: pre-wrap; line-height: 1.9; font-size: 13px; }
  .verify { font-size: 12.5px; font-weight: 700; margin: 12px 0; border-bottom: 1px dotted #475569; padding-bottom: 4px; }
  .sigs { display: grid; gap: 0; text-align: center; font-size: 11.5px; }
  .sig { border-left: 1px solid #94a3b8; padding: 10px 6px; min-height: 70px; display: flex; flex-direction: column; justify-content: space-between; }
  .sig:last-child { border-left: none; }
  .sig-line { border-bottom: 1px dotted #475569; height: 22px; }
  .footer { background: #163C63; color: #fff; text-align: center; padding: 8px 12px; font-size: 11.5px; font-weight: 700; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; box-shadow: none; } }
</style>
</head>
<body>
<div class="sheet">
  <div class="bar"></div>
  <div class="content">
    <div class="header">
      <div>
        <div class="school-ar">${escapeHtml(schoolAr)}</div>
        <div class="sub-ar">إدارة الأمن والعمليات</div>
      </div>
      <div class="school-en">
        <div style="font-size:18px;font-weight:900;">SCHUTZ</div>
        <div>AMERICAN SCHOOL</div>
        <div>Security Department</div>
      </div>
    </div>
    ${bodyHtml}
    ${footerHtml || ''}
  </div>
  <div class="footer">${escapeHtml(schoolAr)} - إدارة الأمن • ${escapeHtml(settings.schoolNameEn)} - Security Department</div>
</div>
</body>
</html>`;
}

export function buildOfficialReportHtml(params: {
  reportType: OfficialReportType;
  docNumber: string;
  docDate: string;
  docDay: string;
  docTime: string;
  officerName: string;
  partyPrimary: string;
  partySecondary: string;
  partyTertiary: string;
  detailPrimary: string;
  detailSecondary: string;
  detailTertiary: string;
  notes: string;
  items: OfficialReportItem[];
  settings: CampusSettings;
}): { fileName: string; html: string } {
  const { reportType, settings } = params;
  const label = OFFICIAL_REPORT_LABELS[reportType];
  const dateLabel = params.docDate || 'بدون-تاريخ';
  const numLabel = params.docNumber.replace(/\//g, '-').trim() || '001';
  const fileName = `${label} - ${numLabel} - ${dateLabel}.html`;

  const metaHtml = `
    <div class="title-box">
      <div class="title-main">${escapeHtml(label)}</div>
      ${reportType !== 'personal_exit_permit' ? '<div class="title-sub">الأصناف والمواد والمعدات</div>' : ''}
    </div>
    <div class="meta">
      <div><span>${reportType === 'personal_exit_permit' ? 'رقم الإذن' : 'رقم المحضر'}:</span><br><strong>${escapeHtml(params.docNumber || '—')}</strong></div>
      <div><span>التاريخ:</span><br><strong>${escapeHtml(params.docDate || '—')}</strong></div>
      <div><span>اليوم:</span><br><strong>${escapeHtml(params.docDay || '—')}</strong></div>
      <div><span>التوقيت:</span><br><strong>${escapeHtml(params.docTime || '—')}</strong></div>
    </div>
  `;

  let bodyDetails = '';
  let sigTitles: string[] = [];
  let verifyText = '';

  if (reportType === 'warehouse_receipt') {
    bodyDetails = `
      <div class="box">
        <div class="box-head">بيانات المحضر والحركة</div>
        <div class="box-body">
          <div class="field"><b>بناءً على طلب:</b><span>${escapeHtml(params.partyPrimary)}</span></div>
          <div class="field"><b>القسم:</b><span>${escapeHtml(params.partySecondary)}</span></div>
          <div class="field"><b>نوع الحركة (إضافة / صرف):</b><span>${escapeHtml(params.partyTertiary)}</span></div>
        </div>
      </div>
      <div class="box">
        <div class="box-head">جدول الأصناف المخزنية</div>
        <table>
          <thead><tr><th style="width:36px">م</th><th style="width:90px">كود الصنف</th><th>اسم الصنف والمواصفات</th><th style="width:65px">الوحدة</th><th style="width:65px">الكمية</th><th style="width:160px">ملاحظات وحالة الصنف</th></tr></thead>
          <tbody>
            ${Array.from({ length: Math.max(10, params.items.length) })
              .map((_, i) => {
                const r = params.items[i];
                return `<tr><td style="text-align:center">${r ? i + 1 : '&nbsp;'}</td><td>${escapeHtml(r?.code)}</td><td>${escapeHtml(r?.name)}</td><td style="text-align:center">${escapeHtml(r?.unit)}</td><td style="text-align:center">${escapeHtml(r?.qty)}</td><td>${escapeHtml(r?.notes)}</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    verifyText = `تم مراجعة الأصناف المذكورة أعلاه ومطابقتها للرصيد الفعلي وذلك بمعرفة / ${escapeHtml(params.officerName)}`;
    sigTitles = ['توقيع ضابط الأمن:', 'توقيع المستلم:', 'توقيع مدير المشتريات:', 'اعتماد إدارة الأمن / مدير المدرسة:'];
  } else if (reportType === 'personal_exit_permit') {
    bodyDetails = `
      <div class="grid2">
        <div class="box">
          <div class="box-head">بيانات الموظف / طالب الإذن</div>
          <div class="box-body">
            <div class="field"><b>الاسم:</b><span>${escapeHtml(params.partyPrimary)}</span></div>
            <div class="field"><b>الوظيفة / المسمى الوظيفي:</b><span>${escapeHtml(params.partySecondary)}</span></div>
            <div class="field"><b>القسم / الإدارة:</b><span>${escapeHtml(params.partyTertiary)}</span></div>
          </div>
        </div>
        <div class="box">
          <div class="box-head">تفاصيل الانصراف</div>
          <div class="box-body">
            <div class="field"><b>وقت الخروج:</b><span>${escapeHtml(params.detailPrimary)}</span></div>
            <div class="field"><b>وقت العودة (إن وجد):</b><span>${escapeHtml(params.detailSecondary)}</span></div>
            <div class="field"><b>سبب الانصراف:</b><span>${escapeHtml(params.detailTertiary)}</span></div>
          </div>
        </div>
      </div>
      <div class="box">
        <div class="box-head">بيانات إضافية وملاحظات</div>
        <div class="box-body notes">${escapeHtml(params.notes)}</div>
      </div>
    `;
    verifyText = `تم مراجعة الإذن والتصريح بالانصراف عند البوابة بمعرفة ضابط أمن المدرسة / ${escapeHtml(params.officerName)}`;
    sigTitles = ['توقيع طالب الإذن:', 'توقيع المدير المباشر:', 'توقيع ضابط الأمن:', 'اعتماد إدارة الأمن / مدير المدرسة:'];
  } else if (reportType === 'items_exit_report') {
    bodyDetails = `
      <div class="grid2">
        <div class="box">
          <div class="box-head">بيانات الخارج والمستلم</div>
          <div class="box-body">
            <div class="field"><b>الاسم:</b><span>${escapeHtml(params.partyPrimary)}</span></div>
            <div class="field"><b>القسم / الجهة:</b><span>${escapeHtml(params.partySecondary)}</span></div>
            <div class="field"><b>الجهة المنقول إليها:</b><span>${escapeHtml(params.partyTertiary)}</span></div>
          </div>
        </div>
        <div class="box">
          <div class="box-head">تفاصيل الخروج</div>
          <div class="box-body">
            <div class="field"><b>الغرض من الخروج:</b><span>${escapeHtml(params.detailPrimary)}</span></div>
            <div class="field"><b>رقم السيارة / وسيلة النقل:</b><span>${escapeHtml(params.detailSecondary)}</span></div>
          </div>
        </div>
      </div>
      <div class="box">
        <div class="box-head">جدول الأصناف الخارجة</div>
        <table>
          <thead><tr><th style="width:36px">م</th><th>اسم الصنف</th><th style="width:150px">النوع / المواصفات</th><th style="width:65px">العدد</th><th style="width:170px">ملاحظات وحالة الصنف</th></tr></thead>
          <tbody>
            ${Array.from({ length: Math.max(10, params.items.length) })
              .map((_, i) => {
                const r = params.items[i];
                return `<tr><td style="text-align:center">${r ? i + 1 : '&nbsp;'}</td><td>${escapeHtml(r?.name)}</td><td>${escapeHtml(r?.spec)}</td><td style="text-align:center">${escapeHtml(r?.qty)}</td><td>${escapeHtml(r?.notes)}</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    verifyText = `تم مراجعة وفحص الأصناف المذكورة أعلاه والتصريح بخروجها وذلك بمعرفة ضابط أمن المدرسة / ${escapeHtml(params.officerName)}`;
    sigTitles = ['توقيع المستلم:', 'توقيع ضابط الأمن:', 'توقيع مدير المشتريات:', 'اعتماد إدارة الأمن / مدير المدرسة:'];
  } else {
    bodyDetails = `
      <div class="grid2">
        <div class="box">
          <div class="box-head">بيانات المورد والمستلم</div>
          <div class="box-body">
            <div class="field"><b>اسم المورد:</b><span>${escapeHtml(params.partyPrimary)}</span></div>
            <div class="field"><b>القسم / الجهة:</b><span>${escapeHtml(params.partySecondary)}</span></div>
            <div class="field"><b>المستلِم:</b><span>${escapeHtml(params.partyTertiary)}</span></div>
          </div>
        </div>
        <div class="box">
          <div class="box-head">تفاصيل العملية</div>
          <div class="box-body">
            <div class="field"><b>الغرض:</b><span>${escapeHtml(params.detailPrimary)}</span></div>
            <div class="field"><b>موقع التسليم:</b><span>${escapeHtml(params.detailSecondary)}</span></div>
          </div>
        </div>
      </div>
      <div class="box">
        <div class="box-head">جدول الأصناف المستلمة</div>
        <table>
          <thead><tr><th style="width:36px">م</th><th>اسم الصنف</th><th style="width:150px">النوع / المواصفات</th><th style="width:65px">العدد</th><th style="width:170px">ملاحظات وحالة الصنف</th></tr></thead>
          <tbody>
            ${Array.from({ length: Math.max(10, params.items.length) })
              .map((_, i) => {
                const r = params.items[i];
                return `<tr><td style="text-align:center">${r ? i + 1 : '&nbsp;'}</td><td>${escapeHtml(r?.name)}</td><td>${escapeHtml(r?.spec)}</td><td style="text-align:center">${escapeHtml(r?.qty)}</td><td>${escapeHtml(r?.notes)}</td></tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    verifyText = `تم مراجعة الأصناف المذكورة أعلاه بواسطة ضابط أمن / ${escapeHtml(params.officerName)}`;
    sigTitles = ['اسم المستلم:', 'اسم ضابط الأمن:', 'اسم مسؤول القسم:', 'اسم مدير المشتريات:', 'اعتماد إدارة الأمن / مدير المدرسة:'];
  }

  const sigBox = `
    <div class="verify">${verifyText}</div>
    <div class="box">
      <div class="box-head">${reportType === 'items_receipt_report' ? 'الأسماء والاعتماد' : 'التوقيعات والاعتماد'}</div>
      <div class="sigs" style="grid-template-columns: repeat(${sigTitles.length}, 1fr);">
        ${sigTitles.map((s) => `<div class="sig"><div><strong>${escapeHtml(s)}</strong></div><div class="sig-line"></div></div>`).join('')}
      </div>
    </div>
  `;

  return {
    fileName,
    html: wrapA4Html(label, settings, metaHtml + bodyDetails, sigBox),
  };
}

export function buildDailyReportHtml(params: {
  formType: 'shift_summary' | 'attendance_sheet' | 'gates_sheet' | 'keys_patrols_sheet';
  reportDate: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  patrols: PatrolRound[];
  incidents: IncidentReport[];
}): { fileName: string; html: string } {
  const titles = {
    shift_summary: 'التقرير اليومي الشامل للعمليات والأمن',
    attendance_sheet: 'كشف الحضور والانصراف والتأخيرات اليومي',
    gates_sheet: 'سجل حركة البوابات والعمال والزوار والمركبات',
    keys_patrols_sheet: 'كشف عهدة المفاتيح والتفقدات الأمنية',
  };

  const title = titles[params.formType];
  const fileName = `${title} - ${params.reportDate}.html`;

  const dayAtt = params.attendance.filter((a) => a.dateKey === params.reportDate);
  const dayPermits = params.permits.filter((p) => p.dateKey === params.reportDate);
  const dayPatrols = params.patrols.filter((p) => p.dateKey === params.reportDate);
  const dayIncidents = params.incidents.filter((i) => i.dateKey === params.reportDate);
  const outKeys = params.keys.filter((k) => k.status === 'checked_out');

  const metaHtml = `
    <div class="title-box">
      <div class="title-main" style="font-size:19px">${escapeHtml(title)}</div>
    </div>
    <div class="meta">
      <div>تاريخ التقرير:<br><strong>${escapeHtml(params.reportDate)}</strong></div>
      <div>وقت الإصدار:<br><strong>${escapeHtml(params.nowTimeStr)}</strong></div>
      <div>مسؤول الإعداد:<br><strong>${escapeHtml(params.operator.name)}</strong></div>
      <div>البوابة:<br><strong>${escapeHtml(params.operator.gate)}</strong></div>
    </div>
  `;

  let body = '';
  if (params.formType === 'shift_summary') {
    body = `
      <div class="kpis">
        <div class="kpi"><div>إجمالي الحضور</div><div class="num">${dayAtt.length}</div></div>
        <div class="kpi"><div>حالات التأخير</div><div class="num">${dayAtt.filter((a) => a.isLate).length}</div></div>
        <div class="kpi"><div>حركة البوابات</div><div class="num">${dayPermits.length}</div></div>
        <div class="kpi"><div>الجولات الأمنية</div><div class="num">${dayPatrols.length}</div></div>
      </div>
      <div class="box">
        <div class="box-head">المفاتيح المصروفة (عهدة مفتوحة)</div>
        ${outKeys.length === 0 ? '<div class="box-body">جميع المفاتيح مودعة بالكامل داخل غرفة الأمن.</div>' : `<table><thead><tr><th>الرمز</th><th>الغرفة</th><th>المستلم</th><th>وقت الصرف</th></tr></thead><tbody>${outKeys.map((k) => `<tr><td>${escapeHtml(k.keyCode)}</td><td>${escapeHtml(k.roomName)}</td><td>${escapeHtml(k.currentHolder)}</td><td>${escapeHtml(k.checkedOutAt)}</td></tr>`).join('')}</tbody></table>`}
      </div>
      <div class="box">
        <div class="box-head">البلاغات والملاحظات (${escapeHtml(params.reportDate)})</div>
        ${dayIncidents.length === 0 ? '<div class="box-body">لا توجد حوادث أو ملاحظات غير اعتيادية خلال الوردية.</div>' : `<table><thead><tr><th>الوقت</th><th>العنوان</th><th>التفاصيل</th><th>الإجراء</th></tr></thead><tbody>${dayIncidents.map((i) => `<tr><td>${escapeHtml(i.timeStr)}</td><td>${escapeHtml(i.title)}</td><td>${escapeHtml(i.description)}</td><td>${escapeHtml(i.actionTaken || 'قيد المتابعة')}</td></tr>`).join('')}</tbody></table>`}
      </div>
    `;
  } else if (params.formType === 'attendance_sheet') {
    body = `
      <table>
        <thead><tr><th>#</th><th>الاسم</th><th>القسم</th><th>الفئة</th><th>الحضور</th><th>الانصراف</th><th>تأخير</th></tr></thead>
        <tbody>
          ${dayAtt.length === 0 ? '<tr><td colspan="7" style="text-align:center">لا توجد سجلات حضور لهذا التاريخ.</td></tr>' : dayAtt.map((a, idx) => `<tr><td>${idx + 1}</td><td>${escapeHtml(a.personName)}</td><td>${escapeHtml(a.department)}</td><td>${escapeHtml(ROLE_TYPE_LABELS[a.roleType])}</td><td>${escapeHtml(a.checkInTime)}</td><td>${escapeHtml(a.checkOutTime || '-')}</td><td>${a.isLate ? `${a.lateMinutes} د` : '—'}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  } else if (params.formType === 'gates_sheet') {
    body = `
      <table>
        <thead><tr><th>#</th><th>الاسم / الشركة</th><th>النوع</th><th>الغرض</th><th>دخول</th><th>خروج</th><th>الحالة</th></tr></thead>
        <tbody>
          ${dayPermits.length === 0 ? '<tr><td colspan="7" style="text-align:center">لا توجد تصاريح أو حركة بوابات لهذا التاريخ.</td></tr>' : dayPermits.map((p, idx) => `<tr><td>${idx + 1}</td><td><strong>${escapeHtml(p.fullName)}</strong>${p.companyOrRelation ? ` — ${escapeHtml(p.companyOrRelation)}` : ''}</td><td>${escapeHtml(PERMIT_CATEGORY_LABELS[p.category])}</td><td>${escapeHtml(p.purpose)}</td><td>${escapeHtml(p.entryTime)}</td><td>${escapeHtml(p.exitTime || '-')}</td><td>${escapeHtml(PERMIT_STATUS_LABELS[p.status])}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  } else {
    body = `
      <div class="box">
        <div class="box-head">حالة جميع المفاتيح</div>
        <table><thead><tr><th>الرمز</th><th>الغرفة</th><th>الحالة</th><th>المستلم الحالي</th></tr></thead><tbody>${params.keys.map((k) => `<tr><td>${escapeHtml(k.keyCode)}</td><td>${escapeHtml(k.roomName)}</td><td>${escapeHtml(KEY_STATUS_LABELS[k.status])}</td><td>${escapeHtml(k.currentHolder || '—')}</td></tr>`).join('')}</tbody></table>
      </div>
      <div class="box">
        <div class="box-head">جولات التفقد الأمني (${escapeHtml(params.reportDate)})</div>
        <table><thead><tr><th>الوقت</th><th>النقطة</th><th>المفتش</th><th>النتيجة</th><th>ملاحظات</th></tr></thead><tbody>${dayPatrols.length === 0 ? '<tr><td colspan="5" style="text-align:center">لا توجد جولات تفقد مسجلة لهذا التاريخ.</td></tr>' : dayPatrols.map((p) => `<tr><td>${escapeHtml(p.timeStr)}</td><td>${escapeHtml(p.checkpoint)}</td><td>${escapeHtml(p.inspectorName)}</td><td>${escapeHtml(PATROL_RESULT_LABELS[p.result])}</td><td>${escapeHtml(p.notes || '—')}</td></tr>`).join('')}</tbody></table>
      </div>
    `;
  }

  const footer = `
    <div class="box">
      <div class="box-head">التوقيعات والاعتماد</div>
      <div class="sigs" style="grid-template-columns: repeat(3, 1fr);">
        <div class="sig"><div><strong>توقيع ضابط الأمن المناوب</strong></div><div class="sig-line">${escapeHtml(params.operator.name)}</div></div>
        <div class="sig"><div><strong>مراجعة مشرف الوردية</strong></div><div class="sig-line"></div></div>
        <div class="sig"><div><strong>اعتماد مدير الأمن</strong></div><div class="sig-line"></div></div>
      </div>
    </div>
  `;

  return {
    fileName,
    html: wrapA4Html(title, params.settings, metaHtml + body, footer),
  };
}
