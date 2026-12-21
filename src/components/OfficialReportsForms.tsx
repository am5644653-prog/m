import { useEffect, useState } from 'react';
import { CloudUpload, Eraser, FilePlus2, FolderOpen, Plus, Save, Trash2 } from 'lucide-react';
import { SchutzLogo } from './SchutzLogo';
import { buildOfficialReportHtml } from '../lib/googleDrive';
import {
  OFFICIAL_REPORT_LABELS,
  type ActiveOperator,
  type CampusSettings,
  type OfficialReport,
  type OfficialReportItem,
  type OfficialReportType,
} from '../types';

interface WarehouseRow {
  code: string;
  nameAndSpec: string;
  unit: string;
  qty: string;
  notes: string;
}

interface ItemRow {
  name: string;
  spec: string;
  count: string;
  notes: string;
}

interface OfficialReportsFormsProps {
  reportType: OfficialReportType;
  onSelectReportType: (type: OfficialReportType) => void;
  defaultDate: string;
  defaultTime: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  savedReports: OfficialReport[];
  currentUserUid: string;
  isAdmin: boolean;
  driveSaving: boolean;
  onSaveReport: (payload: {
    id?: string;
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
  }) => Promise<string | null>;
  onUploadToDrive: (fileName: string, htmlContent: string) => Promise<void>;
  onDeleteReport: (report: OfficialReport) => void;
}

const NAVY = '#163C63';
const NAVY_BORDER = '#1F4B78';
const GOLD = '#C99A2E';

function getArabicWeekday(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(parsed);
}

function makeWarehouseRows(count = 10): WarehouseRow[] {
  return Array.from({ length: count }, () => ({
    code: '',
    nameAndSpec: '',
    unit: '',
    qty: '',
    notes: '',
  }));
}

function makeItemRows(count = 10): ItemRow[] {
  return Array.from({ length: count }, () => ({
    name: '',
    spec: '',
    count: '',
    notes: '',
  }));
}

const inputCls =
  'w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none';

const labelCls = 'block text-[11px] font-bold text-slate-300 mb-1';

export function OfficialReportsForms({
  reportType,
  onSelectReportType,
  defaultDate,
  defaultTime,
  settings,
  operator,
  savedReports,
  currentUserUid,
  isAdmin,
  driveSaving,
  onSaveReport,
  onUploadToDrive,
  onDeleteReport,
}: OfficialReportsFormsProps) {
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [editingOwnerUid, setEditingOwnerUid] = useState<string | null>(null);
  const [editingReportType, setEditingReportType] = useState<OfficialReportType | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedFilter, setSavedFilter] = useState<'all' | OfficialReportType>('all');

  // Shared header metadata
  const [docNumber, setDocNumber] = useState('001 / ');
  const [docDate, setDocDate] = useState(defaultDate);
  const [docDay, setDocDay] = useState(() => getArabicWeekday(defaultDate));
  const [docTime, setDocTime] = useState(defaultTime);
  const [officerName, setOfficerName] = useState(operator.name);

  // Warehouse receipt fields
  const [whRequestedBy, setWhRequestedBy] = useState('');
  const [whDepartment, setWhDepartment] = useState('');
  const [whMoveType, setWhMoveType] = useState<'إضافة' | 'صرف' | ''>('');
  const [whRows, setWhRows] = useState<WarehouseRow[]>(() => makeWarehouseRows(10));

  // Personal exit permit fields
  const [empName, setEmpName] = useState('');
  const [empTitle, setEmpTitle] = useState('');
  const [empDepartment, setEmpDepartment] = useState('');
  const [exitTime, setExitTime] = useState(defaultTime);
  const [returnTime, setReturnTime] = useState('');
  const [exitReason, setExitReason] = useState('');
  const [exitNotes, setExitNotes] = useState('');

  // Items exit report fields
  const [exPersonName, setExPersonName] = useState('');
  const [exDepartment, setExDepartment] = useState('');
  const [exDestination, setExDestination] = useState('');
  const [exPurpose, setExPurpose] = useState('');
  const [exVehicle, setExVehicle] = useState('');
  const [exRows, setExRows] = useState<ItemRow[]>(() => makeItemRows(10));

  // Items receipt report fields
  const [rcSupplier, setRcSupplier] = useState('');
  const [rcDepartment, setRcDepartment] = useState('');
  const [rcReceiver, setRcReceiver] = useState('');
  const [rcPurpose, setRcPurpose] = useState('');
  const [rcLocation, setRcLocation] = useState('');
  const [rcRows, setRcRows] = useState<ItemRow[]>(() => makeItemRows(10));

  // Detach editing state if user switches to a different report type tab manually
  useEffect(() => {
    if (editingReportId && editingReportType && editingReportType !== reportType) {
      setEditingReportId(null);
      setEditingOwnerUid(null);
      setEditingReportType(null);
    }
  }, [reportType, editingReportId, editingReportType]);

  const canUpdateEditing =
    Boolean(editingReportId) && (isAdmin || editingOwnerUid === currentUserUid);

  const handleDateChange = (nextDate: string) => {
    setDocDate(nextDate);
    setDocDay(getArabicWeekday(nextDate));
  };

  const handleNewReport = () => {
    setEditingReportId(null);
    setEditingOwnerUid(null);
    setEditingReportType(null);
    setDocNumber('001 / ');
    setDocDate(defaultDate);
    setDocDay(getArabicWeekday(defaultDate));
    setDocTime(defaultTime);
    setOfficerName(operator.name);

    setWhRequestedBy('');
    setWhDepartment('');
    setWhMoveType('');
    setWhRows(makeWarehouseRows(10));

    setEmpName('');
    setEmpTitle('');
    setEmpDepartment('');
    setExitTime(defaultTime);
    setReturnTime('');
    setExitReason('');
    setExitNotes('');

    setExPersonName('');
    setExDepartment('');
    setExDestination('');
    setExPurpose('');
    setExVehicle('');
    setExRows(makeItemRows(10));

    setRcSupplier('');
    setRcDepartment('');
    setRcReceiver('');
    setRcPurpose('');
    setRcLocation('');
    setRcRows(makeItemRows(10));
  };

  const handleClearForBlankPrint = () => {
    setEditingReportId(null);
    setEditingOwnerUid(null);
    setEditingReportType(null);
    setDocNumber('');
    setDocDate('');
    setDocDay('');
    setDocTime('');
    setOfficerName('');

    setWhRequestedBy('');
    setWhDepartment('');
    setWhMoveType('');
    setWhRows(makeWarehouseRows(10));

    setEmpName('');
    setEmpTitle('');
    setEmpDepartment('');
    setExitTime('');
    setReturnTime('');
    setExitReason('');
    setExitNotes('');

    setExPersonName('');
    setExDepartment('');
    setExDestination('');
    setExPurpose('');
    setExVehicle('');
    setExRows(makeItemRows(10));

    setRcSupplier('');
    setRcDepartment('');
    setRcReceiver('');
    setRcPurpose('');
    setRcLocation('');
    setRcRows(makeItemRows(10));
  };

  const handleResetDefaults = () => {
    setDocNumber('001 / ');
    setDocDate(defaultDate);
    setDocDay(getArabicWeekday(defaultDate));
    setDocTime(defaultTime);
    setOfficerName(operator.name);
    setExitTime(defaultTime);
  };

  const collectPayload = () => {
    let partyPrimary = '';
    let partySecondary = '';
    let partyTertiary = '';
    let detailPrimary = '';
    let detailSecondary = '';
    let detailTertiary = '';
    let notes = '';
    let items: OfficialReportItem[] = [];

    if (reportType === 'warehouse_receipt') {
      partyPrimary = whRequestedBy;
      partySecondary = whDepartment;
      partyTertiary = whMoveType;
      items = whRows.map((r) => ({
        code: r.code,
        name: r.nameAndSpec,
        spec: '',
        unit: r.unit,
        qty: r.qty,
        notes: r.notes,
      }));
    } else if (reportType === 'personal_exit_permit') {
      partyPrimary = empName;
      partySecondary = empTitle;
      partyTertiary = empDepartment;
      detailPrimary = exitTime;
      detailSecondary = returnTime;
      detailTertiary = exitReason;
      notes = exitNotes;
    } else if (reportType === 'items_exit_report') {
      partyPrimary = exPersonName;
      partySecondary = exDepartment;
      partyTertiary = exDestination;
      detailPrimary = exPurpose;
      detailSecondary = exVehicle;
      items = exRows.map((r) => ({
        code: '',
        name: r.name,
        spec: r.spec,
        unit: '',
        qty: r.count,
        notes: r.notes,
      }));
    } else {
      partyPrimary = rcSupplier;
      partySecondary = rcDepartment;
      partyTertiary = rcReceiver;
      detailPrimary = rcPurpose;
      detailSecondary = rcLocation;
      items = rcRows.map((r) => ({
        code: '',
        name: r.name,
        spec: r.spec,
        unit: '',
        qty: r.count,
        notes: r.notes,
      }));
    }

    return {
      reportType,
      docNumber,
      docDate,
      docDay,
      docTime,
      officerName,
      partyPrimary,
      partySecondary,
      partyTertiary,
      detailPrimary,
      detailSecondary,
      detailTertiary,
      notes,
      items,
    };
  };

  const handleSaveCurrent = async () => {
    setSaving(true);
    try {
      const payload = collectPayload();
      const targetId = canUpdateEditing && editingReportId ? editingReportId : undefined;
      const savedId = await onSaveReport({
        id: targetId,
        ...payload,
      });

      if (savedId) {
        setEditingReportId(savedId);
        setEditingReportType(reportType);
        if (!targetId) {
          setEditingOwnerUid(currentUserUid);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToDrive = async () => {
    const payload = collectPayload();
    const nonEmptyItems = payload.items.filter((item) =>
      [item.code, item.name, item.spec, item.unit, item.qty, item.notes].some((v) => v.trim()),
    );
    const { fileName, html } = buildOfficialReportHtml({
      ...payload,
      items: nonEmptyItems,
      settings,
    });
    await onUploadToDrive(fileName, html);
  };

  const handleLoadReport = (report: OfficialReport) => {
    setEditingReportId(report.id);
    setEditingOwnerUid(report.recordedByUid);
    setEditingReportType(report.reportType);
    onSelectReportType(report.reportType);

    setDocNumber(report.docNumber);
    setDocDate(report.docDate);
    setDocDay(report.docDay);
    setDocTime(report.docTime);
    setOfficerName(report.officerName);

    if (report.reportType === 'warehouse_receipt') {
      setWhRequestedBy(report.partyPrimary);
      setWhDepartment(report.partySecondary);
      setWhMoveType(
        report.partyTertiary === 'إضافة' || report.partyTertiary === 'صرف'
          ? report.partyTertiary
          : '',
      );
      const loadedRows: WarehouseRow[] = report.items.map((item) => ({
        code: item.code || '',
        nameAndSpec: item.name || '',
        unit: item.unit || '',
        qty: item.qty || '',
        notes: item.notes || '',
      }));
      while (loadedRows.length < 10) {
        loadedRows.push({ code: '', nameAndSpec: '', unit: '', qty: '', notes: '' });
      }
      setWhRows(loadedRows);
    } else if (report.reportType === 'personal_exit_permit') {
      setEmpName(report.partyPrimary);
      setEmpTitle(report.partySecondary);
      setEmpDepartment(report.partyTertiary);
      setExitTime(report.detailPrimary);
      setReturnTime(report.detailSecondary);
      setExitReason(report.detailTertiary);
      setExitNotes(report.notes);
    } else if (report.reportType === 'items_exit_report') {
      setExPersonName(report.partyPrimary);
      setExDepartment(report.partySecondary);
      setExDestination(report.partyTertiary);
      setExPurpose(report.detailPrimary);
      setExVehicle(report.detailSecondary);
      const loadedRows: ItemRow[] = report.items.map((item) => ({
        name: item.name || '',
        spec: item.spec || '',
        count: item.qty || '',
        notes: item.notes || '',
      }));
      while (loadedRows.length < 10) {
        loadedRows.push({ name: '', spec: '', count: '', notes: '' });
      }
      setExRows(loadedRows);
    } else {
      setRcSupplier(report.partyPrimary);
      setRcDepartment(report.partySecondary);
      setRcReceiver(report.partyTertiary);
      setRcPurpose(report.detailPrimary);
      setRcLocation(report.detailSecondary);
      const loadedRows: ItemRow[] = report.items.map((item) => ({
        name: item.name || '',
        spec: item.spec || '',
        count: item.qty || '',
        notes: item.notes || '',
      }));
      while (loadedRows.length < 10) {
        loadedRows.push({ name: '', spec: '', count: '', notes: '' });
      }
      setRcRows(loadedRows);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredSavedReports =
    savedFilter === 'all' ? savedReports : savedReports.filter((r) => r.reportType === savedFilter);

  const isPermit = reportType === 'personal_exit_permit';

  const titles: Record<OfficialReportType, { main: string; sub?: string; numLabel: string }> = {
    warehouse_receipt: {
      main: 'محضر استلام مخازن',
      sub: 'الأصناف والمواد والمعدات',
      numLabel: 'رقم المحضر',
    },
    personal_exit_permit: {
      main: 'إذن انصراف شخصي',
      numLabel: 'رقم الإذن',
    },
    items_exit_report: {
      main: 'محضر خروج',
      sub: 'الأصناف والمواد والمعدات',
      numLabel: 'رقم المحضر',
    },
    items_receipt_report: {
      main: 'محضر استلام',
      sub: 'الأصناف والمواد والمعدات',
      numLabel: 'رقم المحضر',
    },
  };

  const formattedDate = docDate ? docDate.split('-').reverse().join(' / ') : '...... / ...... / 202.. م';

  const meta = titles[reportType];

  const updateWhRow = (index: number, field: keyof WarehouseRow, value: string) => {
    setWhRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  const updateExRow = (index: number, field: keyof ItemRow, value: string) => {
    setExRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  const updateRcRow = (index: number, field: keyof ItemRow, value: string) => {
    setRcRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  const renderDots = (value: string, placeholder = '') => {
    if (value.trim()) {
      return (
        <span className="font-bold text-slate-900 px-1.5">{value}</span>
      );
    }
    return placeholder ? <span className="text-slate-400 text-[11px]">{placeholder}</span> : null;
  };

  const renderDottedField = (label: string, value: string) => (
    <div className="flex items-end gap-2 text-[13px] leading-snug">
      <span className="font-extrabold text-slate-900 whitespace-nowrap">{label}:</span>
      <span
        className="flex-1 border-b border-dotted border-slate-500 min-h-[20px] pb-0.5 text-slate-900 font-bold"
      >
        {value}
      </span>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Interactive Form Editor (hidden on print) */}
      <div className="no-print glass-panel rounded-2xl p-4 sm:p-5 space-y-4 border border-slate-700/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-white">
              بيانات {meta.main} {meta.sub ? `— ${meta.sub}` : ''}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              املأ الحقول للطباعة الجاهزة، أو اضغط «تفريغ للطباعة الورقية» لطباعة النموذج فارغاً للكتابة باليد.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveCurrent}
              disabled={saving}
              className="px-4 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'جاري الحفظ...'
                  : canUpdateEditing
                    ? 'تحديث المحضر المحفوظ'
                    : 'حفظ المحضر'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleSaveToDrive}
              disabled={driveSaving}
              className="px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{driveSaving ? 'جاري الرفع...' : 'حفظ في Google Drive'}</span>
            </button>
            {editingReportId && (
              <button
                type="button"
                onClick={handleNewReport}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>محضر جديد</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              تعبئة التاريخ والوقت
            </button>
            <button
              type="button"
              onClick={handleClearForBlankPrint}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>تفريغ للطباعة الورقية</span>
            </button>
          </div>
        </div>

        {/* Common metadata inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className={labelCls}>{meta.numLabel}</label>
            <input
              type="text"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="001 / 2026"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>التاريخ</label>
            <input
              type="date"
              value={docDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>اليوم</label>
            <input
              type="text"
              value={docDay}
              onChange={(e) => setDocDay(e.target.value)}
              placeholder="الأحد"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>التوقيت</label>
            <input
              type="time"
              value={docTime}
              onChange={(e) => setDocTime(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={labelCls}>ضابط الأمن المراجع</label>
            <input
              type="text"
              value={officerName}
              onChange={(e) => setOfficerName(e.target.value)}
              placeholder="الاسم"
              className={inputCls}
            />
          </div>
        </div>

        {/* Form-specific inputs */}
        {reportType === 'warehouse_receipt' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>بناءً على طلب</label>
                <input
                  type="text"
                  value={whRequestedBy}
                  onChange={(e) => setWhRequestedBy(e.target.value)}
                  placeholder="اسم الطالب أو رقم الطلب"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>القسم</label>
                <input
                  type="text"
                  value={whDepartment}
                  onChange={(e) => setWhDepartment(e.target.value)}
                  placeholder="الصيانة / الإدارة / ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>نوع الحركة (إضافة / صرف)</label>
                <select
                  value={whMoveType}
                  onChange={(e) => setWhMoveType(e.target.value as 'إضافة' | 'صرف' | '')}
                  className={inputCls}
                >
                  <option value="">غير محدد (للكتابة باليد)</option>
                  <option value="إضافة">إضافة</option>
                  <option value="صرف">صرف</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-300">صفوف الأصناف المخزنية</span>
                <button
                  type="button"
                  onClick={() =>
                    setWhRows((prev) => [
                      ...prev,
                      { code: '', nameAndSpec: '', unit: '', qty: '', notes: '' },
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة صف</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/90 text-slate-300">
                    <tr>
                      <th className="p-2 w-8">م</th>
                      <th className="p-2 min-w-[90px]">كود الصنف</th>
                      <th className="p-2 min-w-[180px]">اسم الصنف والمواصفات</th>
                      <th className="p-2 min-w-[80px]">الوحدة</th>
                      <th className="p-2 min-w-[70px]">الكمية</th>
                      <th className="p-2 min-w-[160px]">ملاحظات وحالة الصنف</th>
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {whRows.map((row, idx) => (
                      <tr key={idx} className="border-t border-slate-800/80">
                        <td className="p-1.5 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.code}
                            onChange={(e) => updateWhRow(idx, 'code', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.nameAndSpec}
                            onChange={(e) => updateWhRow(idx, 'nameAndSpec', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.unit}
                            onChange={(e) => updateWhRow(idx, 'unit', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.qty}
                            onChange={(e) => updateWhRow(idx, 'qty', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400 font-mono"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={(e) => updateWhRow(idx, 'notes', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1 text-center">
                          {whRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setWhRows((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                              title="حذف الصف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {reportType === 'personal_exit_permit' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>الاسم</label>
                <input
                  type="text"
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="اسم الموظف / طالب الإذن"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>الوظيفة / المسمى الوظيفي</label>
                <input
                  type="text"
                  value={empTitle}
                  onChange={(e) => setEmpTitle(e.target.value)}
                  placeholder="معلم / فني / ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>القسم / الإدارة</label>
                <input
                  type="text"
                  value={empDepartment}
                  onChange={(e) => setEmpDepartment(e.target.value)}
                  placeholder="الإدارة / المرحلة / ..."
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>وقت الخروج</label>
                <input
                  type="time"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>وقت العودة (إن وجد)</label>
                <input
                  type="time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>سبب الانصراف</label>
                <input
                  type="text"
                  value={exitReason}
                  onChange={(e) => setExitReason(e.target.value)}
                  placeholder="ظرف شخصي / مأمورية / ..."
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>بيانات إضافية وملاحظات</label>
              <textarea
                rows={3}
                value={exitNotes}
                onChange={(e) => setExitNotes(e.target.value)}
                placeholder="اكتب أي ملاحظات إضافية أو اتركها فارغة للكتابة باليد..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {reportType === 'items_exit_report' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>الاسم</label>
                <input
                  type="text"
                  value={exPersonName}
                  onChange={(e) => setExPersonName(e.target.value)}
                  placeholder="اسم الخارج / المستلم"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>القسم / الجهة</label>
                <input
                  type="text"
                  value={exDepartment}
                  onChange={(e) => setExDepartment(e.target.value)}
                  placeholder="القسم أو الشركة"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>الجهة المنقول إليها</label>
                <input
                  type="text"
                  value={exDestination}
                  onChange={(e) => setExDestination(e.target.value)}
                  placeholder="جهة التسليم / الورشة"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>الغرض من الخروج</label>
                <input
                  type="text"
                  value={exPurpose}
                  onChange={(e) => setExPurpose(e.target.value)}
                  placeholder="إصلاح / نقل / استبدال / ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>رقم السيارة / وسيلة النقل</label>
                <input
                  type="text"
                  value={exVehicle}
                  onChange={(e) => setExVehicle(e.target.value)}
                  placeholder="رقم اللوحة أو نوع السيارة"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-300">صفوف الأصناف الخارجة</span>
                <button
                  type="button"
                  onClick={() =>
                    setExRows((prev) => [...prev, { name: '', spec: '', count: '', notes: '' }])
                  }
                  className="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة صف</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/90 text-slate-300">
                    <tr>
                      <th className="p-2 w-8">م</th>
                      <th className="p-2 min-w-[160px]">اسم الصنف</th>
                      <th className="p-2 min-w-[140px]">النوع / المواصفات</th>
                      <th className="p-2 min-w-[70px]">العدد</th>
                      <th className="p-2 min-w-[160px]">ملاحظات وحالة الصنف</th>
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {exRows.map((row, idx) => (
                      <tr key={idx} className="border-t border-slate-800/80">
                        <td className="p-1.5 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateExRow(idx, 'name', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.spec}
                            onChange={(e) => updateExRow(idx, 'spec', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.count}
                            onChange={(e) => updateExRow(idx, 'count', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400 font-mono"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={(e) => updateExRow(idx, 'notes', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1 text-center">
                          {exRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setExRows((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                              title="حذف الصف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {reportType === 'items_receipt_report' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>اسم المورد</label>
                <input
                  type="text"
                  value={rcSupplier}
                  onChange={(e) => setRcSupplier(e.target.value)}
                  placeholder="اسم المورد أو الشركة"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>القسم / الجهة</label>
                <input
                  type="text"
                  value={rcDepartment}
                  onChange={(e) => setRcDepartment(e.target.value)}
                  placeholder="القسم المستفيد"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>المستلِم</label>
                <input
                  type="text"
                  value={rcReceiver}
                  onChange={(e) => setRcReceiver(e.target.value)}
                  placeholder="اسم المستلم"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>الغرض</label>
                <input
                  type="text"
                  value={rcPurpose}
                  onChange={(e) => setRcPurpose(e.target.value)}
                  placeholder="توريد / صيانة / شراء مباشر"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>موقع التسليم</label>
                <input
                  type="text"
                  value={rcLocation}
                  onChange={(e) => setRcLocation(e.target.value)}
                  placeholder="المخزن الرئيسي / المبنى الإداري"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-300">صفوف الأصناف المستلمة</span>
                <button
                  type="button"
                  onClick={() =>
                    setRcRows((prev) => [...prev, { name: '', spec: '', count: '', notes: '' }])
                  }
                  className="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة صف</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/90 text-slate-300">
                    <tr>
                      <th className="p-2 w-8">م</th>
                      <th className="p-2 min-w-[160px]">اسم الصنف</th>
                      <th className="p-2 min-w-[140px]">النوع / المواصفات</th>
                      <th className="p-2 min-w-[70px]">العدد</th>
                      <th className="p-2 min-w-[160px]">ملاحظات وحالة الصنف</th>
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rcRows.map((row, idx) => (
                      <tr key={idx} className="border-t border-slate-800/80">
                        <td className="p-1.5 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateRcRow(idx, 'name', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.spec}
                            onChange={(e) => updateRcRow(idx, 'spec', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.count}
                            onChange={(e) => updateRcRow(idx, 'count', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400 font-mono"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={(e) => updateRcRow(idx, 'notes', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-teal-400"
                          />
                        </td>
                        <td className="p-1 text-center">
                          {rcRows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setRcRows((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                              title="حذف الصف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Saved Official Reports List (hidden on print) */}
      <div className="no-print glass-panel rounded-2xl p-4 sm:p-5 space-y-3 border border-slate-700/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-extrabold text-white">
              المحاضر والأذون المحفوظة ({savedReports.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'warehouse_receipt', label: 'استلام مخازن' },
                { id: 'personal_exit_permit', label: 'انصراف شخصي' },
                { id: 'items_exit_report', label: 'خروج أصناف' },
                { id: 'items_receipt_report', label: 'استلام أصناف' },
              ] as Array<{ id: 'all' | OfficialReportType; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSavedFilter(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  savedFilter === item.id
                    ? 'bg-teal-500 text-slate-950'
                    : 'bg-slate-950/70 text-slate-300 border border-slate-800 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSavedReports.length === 0 ? (
          <p className="text-xs text-slate-400 py-3 text-center">
            لا توجد محاضر محفوظة في هذا القسم بعد. املأ النموذج بالأعلى واضغط «حفظ المحضر».
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/90 text-slate-300">
                <tr>
                  <th className="p-2.5">النوع</th>
                  <th className="p-2.5">الرقم</th>
                  <th className="p-2.5">الاسم / الجهة</th>
                  <th className="p-2.5">التاريخ</th>
                  <th className="p-2.5">الأصناف</th>
                  <th className="p-2.5">حفظ بواسطة</th>
                  <th className="p-2.5 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredSavedReports.map((rep) => {
                  const isActiveRow = editingReportId === rep.id;
                  return (
                    <tr
                      key={rep.id}
                      className={`border-t border-slate-800/80 ${
                        isActiveRow ? 'bg-teal-500/10' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-2.5 font-bold text-amber-300 whitespace-nowrap">
                        {OFFICIAL_REPORT_LABELS[rep.reportType]}
                      </td>
                      <td className="p-2.5 font-mono text-slate-200 whitespace-nowrap">
                        {rep.docNumber || '—'}
                      </td>
                      <td className="p-2.5 text-white font-semibold">
                        {rep.partyPrimary || rep.partySecondary || '—'}
                      </td>
                      <td className="p-2.5 font-mono text-slate-300 whitespace-nowrap">
                        {rep.docDate || rep.dateKey}
                      </td>
                      <td className="p-2.5 font-mono text-slate-300">
                        {rep.reportType === 'personal_exit_permit' ? '—' : rep.items.length}
                      </td>
                      <td className="p-2.5 text-slate-400 whitespace-nowrap">
                        {rep.recordedByName}
                      </td>
                      <td className="p-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadReport(rep)}
                            className="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                          >
                            فتح / طباعة
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                if (editingReportId === rep.id) {
                                  setEditingReportId(null);
                                  setEditingOwnerUid(null);
                                  setEditingReportType(null);
                                }
                                onDeleteReport(rep);
                              }}
                              className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 cursor-pointer"
                              title="حذف المحضر"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Official A4 Preview matching the attached Schutz templates */}
      <div id="print-sheet-wrapper" className="flex justify-center">
        <article
          id="a4-document"
          dir="rtl"
          className="official-report-a4 bg-white text-slate-900 w-full max-w-[210mm] min-h-[290mm] rounded-xl shadow-2xl border border-slate-300 overflow-hidden flex flex-col justify-between"
        >
          <div>
            {/* Top Navy Accent Bar */}
            <div className="h-2.5 w-full" style={{ backgroundColor: NAVY }} />

            <div className="px-7 sm:px-9 pt-6 pb-4 space-y-5">
              {/* Official Header */}
              <header className="flex items-start justify-between gap-4">
                <div className="text-right space-y-0.5 pt-1">
                  <div className="text-xl font-black leading-tight text-slate-900">
                    مدرسة شوتس الأمريكية
                  </div>
                  <div className="text-lg font-extrabold text-slate-900">إدارة الأمن</div>
                  <div
                    className="h-[3px] w-16 mt-2"
                    style={{ backgroundColor: reportType === 'warehouse_receipt' ? GOLD : '#6BA1C9' }}
                  />
                </div>

                <div className="flex items-center gap-3" dir="ltr">
                  <div className="w-16 h-16 shrink-0">
                    <SchutzLogo />
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-2xl font-black tracking-tight" style={{ color: NAVY }}>
                      SCHUTZ
                    </div>
                    <div className="text-[11px] font-bold tracking-wide text-slate-700">
                      AMERICAN SCHOOL
                    </div>
                    <div className="text-[11px] font-bold text-slate-800" dir="rtl">
                      مدرسة شوتس الأمريكية
                    </div>
                    {isPermit && (
                      <div className="text-[10px] font-bold text-slate-700" dir="rtl">
                        إدارة الأمن
                      </div>
                    )}
                  </div>
                </div>
              </header>

              {/* Title + Meta Block */}
              <div className="grid grid-cols-12 items-center gap-3 pt-1">
                <div className="col-span-4 text-[12px] space-y-1.5 text-right">
                  <div className="flex items-end gap-1.5">
                    <span className="font-extrabold whitespace-nowrap">{meta.numLabel}:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 min-h-[17px] font-mono text-[11px] font-bold px-1">
                      {docNumber || '001 / ....'}
                    </span>
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="font-extrabold whitespace-nowrap">التاريخ:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 min-h-[17px] font-mono text-[11px] font-bold px-1">
                      {formattedDate}
                    </span>
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="font-extrabold whitespace-nowrap">اليوم:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 min-h-[17px] text-[11px] font-bold px-1">
                      {docDay}
                    </span>
                  </div>
                  <div className="flex items-end gap-1.5">
                    <span className="font-extrabold whitespace-nowrap">التوقيت:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 min-h-[17px] font-mono text-[11px] font-bold px-1">
                      {docTime}
                    </span>
                  </div>
                </div>

                <div className="col-span-4 sm:col-span-5 text-center">
                  <div
                    className="inline-block px-5 py-2 border-t-2 border-b-2"
                    style={{ borderColor: NAVY_BORDER }}
                  >
                    <h2 className="text-2xl sm:text-[26px] font-black text-slate-900 leading-tight whitespace-nowrap">
                      {meta.main}
                    </h2>
                    {meta.sub && (
                      <p className="text-sm font-extrabold text-slate-700 mt-0.5">{meta.sub}</p>
                    )}
                  </div>
                </div>

                <div className="col-span-4 sm:col-span-3" />
              </div>

              {/* ---------------- FORM 1: WAREHOUSE RECEIPT ---------------- */}
              {reportType === 'warehouse_receipt' && (
                <div className="space-y-4">
                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-white text-center font-extrabold text-sm py-1.5"
                      style={{ backgroundColor: NAVY }}
                    >
                      بيانات المحضر والحركة
                    </div>
                    <div className="p-3.5 space-y-2.5 bg-white">
                      {renderDottedField('بناءً على طلب', whRequestedBy)}
                      {renderDottedField('القسم', whDepartment)}
                      {renderDottedField('نوع الحركة (إضافة / صرف)', whMoveType)}
                    </div>
                  </div>

                  <div className="border-2 overflow-hidden relative" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-white text-center font-extrabold text-sm py-1.5"
                      style={{ backgroundColor: NAVY }}
                    >
                      جدول الأصناف المخزنية
                    </div>

                    {/* Watermark logo behind table */}
                    <div className="relative">
                      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-10">
                        <div className="w-64 h-64">
                          <SchutzLogo />
                        </div>
                      </div>
                      <table className="relative z-10 w-full border-collapse text-right text-xs">
                        <thead>
                          <tr className="text-white" style={{ backgroundColor: NAVY }}>
                            <th className="border border-slate-400/70 p-2 w-10 text-center font-extrabold">
                              م
                            </th>
                            <th className="border border-slate-400/70 p-2 w-28 text-center font-extrabold">
                              كود الصنف
                            </th>
                            <th className="border border-slate-400/70 p-2 text-center font-extrabold">
                              اسم الصنف والمواصفات
                            </th>
                            <th className="border border-slate-400/70 p-2 w-16 text-center font-extrabold">
                              الوحدة
                            </th>
                            <th className="border border-slate-400/70 p-2 w-16 text-center font-extrabold">
                              الكمية
                            </th>
                            <th className="border border-slate-400/70 p-2 w-48 text-center font-extrabold">
                              ملاحظات وحالة الصنف
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {whRows.map((row, idx) => (
                            <tr key={idx} className="h-9 bg-transparent">
                              <td
                                className="border p-1.5 text-center font-mono text-[11px] text-slate-700"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.code || row.nameAndSpec || row.unit || row.qty || row.notes
                                  ? idx + 1
                                  : ''}
                              </td>
                              <td
                                className="border p-1.5 font-mono text-[11px]"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.code}
                              </td>
                              <td
                                className="border p-1.5 font-bold"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.nameAndSpec}
                              </td>
                              <td
                                className="border p-1.5 text-center"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.unit}
                              </td>
                              <td
                                className="border p-1.5 text-center font-mono font-bold"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.qty}
                              </td>
                              <td
                                className="border p-1.5"
                                style={{ borderColor: NAVY_BORDER }}
                              >
                                {row.notes}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex items-end gap-2 text-[12.5px] font-bold text-slate-900 pt-1">
                    <span className="whitespace-nowrap">
                      تم مراجعة الأصناف المذكورة أعلاه ومطابقتها للرصيد الفعلي وذلك بمعرفة /
                    </span>
                    <span className="flex-1 border-b border-dotted border-slate-600 min-h-[18px] px-1">
                      {renderDots(officerName)}
                    </span>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-white text-center font-extrabold text-sm py-1.5"
                      style={{ backgroundColor: NAVY }}
                    >
                      التوقيعات والاعتماد
                    </div>
                    <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 text-center text-xs bg-white">
                      {[
                        'توقيع ضابط الأمن:',
                        'توقيع المستلم:',
                        'توقيع مدير المشتريات:',
                        'اعتماد إدارة الأمن / مدير المدرسة:',
                      ].map((sig) => (
                        <div key={sig} className="p-3 flex flex-col justify-between min-h-[78px]">
                          <div className="font-extrabold text-slate-900 leading-snug">{sig}</div>
                          <div className="border-b border-dotted border-slate-600 h-5" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- FORM 2: PERSONAL EXIT PERMIT ---------------- */}
              {reportType === 'personal_exit_permit' && (
                <div className="space-y-5 pt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                      <div
                        className="text-white text-center font-extrabold text-sm py-1.5"
                        style={{ backgroundColor: NAVY }}
                      >
                        بيانات الموظف / طالب الإذن
                      </div>
                      <div className="p-4 space-y-4 bg-white">
                        {renderDottedField('الاسم', empName)}
                        {renderDottedField('الوظيفة / المسمى الوظيفي', empTitle)}
                        {renderDottedField('القسم / الإدارة', empDepartment)}
                      </div>
                    </div>

                    <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                      <div
                        className="text-white text-center font-extrabold text-sm py-1.5"
                        style={{ backgroundColor: NAVY }}
                      >
                        تفاصيل الانصراف
                      </div>
                      <div className="p-4 space-y-4 bg-white">
                        {renderDottedField('وقت الخروج', exitTime)}
                        {renderDottedField('وقت العودة (إن وجد)', returnTime)}
                        {renderDottedField('سبب الانصراف', exitReason)}
                      </div>
                    </div>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-white text-center font-extrabold text-sm py-1.5"
                      style={{ backgroundColor: NAVY }}
                    >
                      بيانات إضافية وملاحظات
                    </div>
                    <div className="p-5 bg-white min-h-[290px]">
                      {exitNotes.trim() ? (
                        <div className="text-sm font-bold text-slate-900 whitespace-pre-wrap leading-8 border-b border-dotted border-slate-400">
                          {exitNotes}
                        </div>
                      ) : (
                        <div className="space-y-8 pt-2">
                          {Array.from({ length: 8 }).map((_, idx) => (
                            <div key={idx} className="border-b border-dotted border-slate-400" />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-end gap-2 text-[12.5px] font-bold text-slate-900 pt-2">
                    <span className="whitespace-nowrap">
                      تم مراجعة الإذن والتصريح بالانصراف عند البوابة بمعرفة ضابط أمن المدرسة /
                    </span>
                    <span className="flex-1 border-b border-dotted border-slate-600 min-h-[18px] px-1">
                      {renderDots(officerName)}
                    </span>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-white text-center font-extrabold text-sm py-1.5"
                      style={{ backgroundColor: NAVY }}
                    >
                      التوقيعات والاعتماد
                    </div>
                    <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 text-center text-xs bg-white">
                      {[
                        'توقيع طالب الإذن:',
                        'توقيع المدير المباشر:',
                        'توقيع ضابط الأمن:',
                        'اعتماد إدارة الأمن / مدير المدرسة:',
                      ].map((sig) => (
                        <div key={sig} className="p-3 flex flex-col justify-between min-h-[82px]">
                          <div className="font-extrabold text-slate-900 leading-snug">{sig}</div>
                          <div className="border-b border-dotted border-slate-600 h-5" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- FORM 3: ITEMS EXIT REPORT ---------------- */}
              {reportType === 'items_exit_report' && (
                <div className="space-y-4">
                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="grid grid-cols-2 divide-x divide-x-reverse bg-slate-50 border-b text-center text-sm font-extrabold text-slate-800"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      <div className="py-1.5">بيانات الخارج والمستلم</div>
                      <div className="py-1.5">تفاصيل الخروج</div>
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-x-reverse bg-white">
                      <div className="p-3.5 space-y-2.5">
                        {renderDottedField('الاسم', exPersonName)}
                        {renderDottedField('القسم / الجهة', exDepartment)}
                        {renderDottedField('الجهة المنقول إليها', exDestination)}
                      </div>
                      <div className="p-3.5 space-y-2.5 flex flex-col justify-center">
                        {renderDottedField('الغرض من الخروج', exPurpose)}
                        {renderDottedField('رقم السيارة / وسيلة النقل', exVehicle)}
                      </div>
                    </div>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-center font-extrabold text-sm py-1.5 bg-slate-50 text-slate-900 border-b"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      جدول الأصناف الخارجة
                    </div>
                    <table className="w-full border-collapse text-right text-xs bg-white">
                      <thead>
                        <tr className="text-white" style={{ backgroundColor: NAVY }}>
                          <th className="border border-slate-400/70 p-2 w-10 text-center font-extrabold">
                            م
                          </th>
                          <th className="border border-slate-400/70 p-2 text-center font-extrabold">
                            اسم الصنف
                          </th>
                          <th className="border border-slate-400/70 p-2 w-40 text-center font-extrabold">
                            النوع / المواصفات
                          </th>
                          <th className="border border-slate-400/70 p-2 w-20 text-center font-extrabold">
                            العدد
                          </th>
                          <th className="border border-slate-400/70 p-2 w-52 text-center font-extrabold">
                            ملاحظات وحالة الصنف
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {exRows.map((row, idx) => (
                          <tr key={idx} className="h-9">
                            <td
                              className="border p-1.5 text-center font-mono text-[11px]"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.name || row.spec || row.count || row.notes ? idx + 1 : ''}
                            </td>
                            <td
                              className="border p-1.5 font-bold"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.name}
                            </td>
                            <td
                              className="border p-1.5"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.spec}
                            </td>
                            <td
                              className="border p-1.5 text-center font-mono font-bold"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.count}
                            </td>
                            <td
                              className="border p-1.5"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.notes}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-end gap-2 text-[12.5px] font-bold text-slate-900 pt-1">
                    <span className="whitespace-nowrap">
                      تم مراجعة وفحص الأصناف المذكورة أعلاه والتصريح بخروجها وذلك بمعرفة ضابط أمن المدرسة /
                    </span>
                    <span className="flex-1 border-b border-dotted border-slate-600 min-h-[18px] px-1">
                      {renderDots(officerName)}
                    </span>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-center font-extrabold text-sm py-1.5 bg-slate-50 text-slate-900 border-b"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      التوقيعات والاعتماد
                    </div>
                    <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 text-center text-xs bg-white">
                      {[
                        'توقيع المستلم:',
                        'توقيع ضابط الأمن:',
                        'توقيع مدير المشتريات:',
                        'اعتماد إدارة الأمن / مدير المدرسة:',
                      ].map((sig) => (
                        <div key={sig} className="p-3 flex flex-col justify-between min-h-[78px]">
                          <div className="font-extrabold text-slate-900 leading-snug">{sig}</div>
                          <div className="border-b border-dotted border-slate-600 h-5" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- FORM 4: ITEMS RECEIPT REPORT ---------------- */}
              {reportType === 'items_receipt_report' && (
                <div className="space-y-4">
                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="grid grid-cols-2 divide-x divide-x-reverse bg-slate-50 border-b text-center text-sm font-extrabold text-slate-800"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      <div className="py-1.5">بيانات المورد والمستلم</div>
                      <div className="py-1.5">تفاصيل العملية</div>
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-x-reverse bg-white">
                      <div className="p-3.5 space-y-2.5">
                        {renderDottedField('اسم المورد', rcSupplier)}
                        {renderDottedField('القسم / الجهة', rcDepartment)}
                        {renderDottedField('المستلِم', rcReceiver)}
                      </div>
                      <div className="p-3.5 space-y-2.5 flex flex-col justify-center">
                        {renderDottedField('الغرض', rcPurpose)}
                        {renderDottedField('موقع التسليم', rcLocation)}
                      </div>
                    </div>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-center font-extrabold text-sm py-1.5 bg-slate-50 text-slate-900 border-b"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      جدول الأصناف المستلمة
                    </div>
                    <table className="w-full border-collapse text-right text-xs bg-white">
                      <thead>
                        <tr className="text-white" style={{ backgroundColor: NAVY }}>
                          <th className="border border-slate-400/70 p-2 w-10 text-center font-extrabold">
                            م
                          </th>
                          <th className="border border-slate-400/70 p-2 text-center font-extrabold">
                            اسم الصنف
                          </th>
                          <th className="border border-slate-400/70 p-2 w-40 text-center font-extrabold">
                            النوع / المواصفات
                          </th>
                          <th className="border border-slate-400/70 p-2 w-20 text-center font-extrabold">
                            العدد
                          </th>
                          <th className="border border-slate-400/70 p-2 w-52 text-center font-extrabold">
                            ملاحظات وحالة الصنف
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rcRows.map((row, idx) => (
                          <tr key={idx} className="h-9">
                            <td
                              className="border p-1.5 text-center font-mono text-[11px]"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.name || row.spec || row.count || row.notes ? idx + 1 : ''}
                            </td>
                            <td
                              className="border p-1.5 font-bold"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.name}
                            </td>
                            <td
                              className="border p-1.5"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.spec}
                            </td>
                            <td
                              className="border p-1.5 text-center font-mono font-bold"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.count}
                            </td>
                            <td
                              className="border p-1.5"
                              style={{ borderColor: NAVY_BORDER }}
                            >
                              {row.notes}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-end gap-2 text-[12.5px] font-bold text-slate-900 pt-1">
                    <span className="whitespace-nowrap">
                      تم مراجعة الأصناف المذكورة أعلاه بواسطة ضابط أمن /
                    </span>
                    <span className="flex-1 border-b border-dotted border-slate-600 min-h-[18px] px-1">
                      {renderDots(officerName)}
                    </span>
                  </div>

                  <div className="border-2 overflow-hidden" style={{ borderColor: NAVY_BORDER }}>
                    <div
                      className="text-center font-extrabold text-sm py-1.5 bg-slate-50 text-slate-900 border-b"
                      style={{ borderColor: NAVY_BORDER }}
                    >
                      الأسماء والاعتماد
                    </div>
                    <div className="grid grid-cols-5 divide-x divide-x-reverse divide-slate-400 text-center text-[11px] bg-white">
                      {[
                        'اسم المستلم:',
                        'اسم ضابط الأمن:',
                        'اسم مسؤول القسم:',
                        'اسم مدير المشتريات:',
                        'اعتماد إدارة الأمن / مدير المدرسة:',
                      ].map((sig) => (
                        <div key={sig} className="p-2.5 flex flex-col justify-between min-h-[78px]">
                          <div className="font-extrabold text-slate-900 leading-snug">{sig}</div>
                          <div className="border-b border-dotted border-slate-600 h-5" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Official Footer Bar */}
          <footer
            className="text-white text-center py-2.5 px-4 text-xs font-bold tracking-wide"
            style={{ backgroundColor: NAVY }}
          >
            {settings.schoolNameAr.includes('شودس') ? 'مدرسة شوتس الأمريكية' : settings.schoolNameAr} - إدارة الأمن •{' '}
            <span dir="ltr">{settings.schoolNameEn} - Security Department</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
