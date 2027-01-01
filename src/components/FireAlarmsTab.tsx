import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Flame,
  List,
  MapPin,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  FIRE_ALARM_CAUSE_LABELS,
  FIRE_ALARM_STATUS_LABELS,
  type FireAlarmCause,
  type FireAlarmRecord,
  type FireAlarmStatus,
} from '../types';
import {
  findFireDetector,
  FIRE_ALARM_DETECTORS,
  FIRE_LOOP_COUNTS,
  FIRE_LOOP_SHORT_LABELS,
  FIRE_LOOP_TITLES,
  type FireDetector,
  type FireLoopNumber,
} from '../lib/fireAlarmDetectors';
import { normalizeSearchText, tokenizeQuery, matchesSmartQuery } from '../lib/smartCloudSearch';

export interface FireAlarmPayload {
  loop: FireLoopNumber;
  detectorNo: string;
  zoneAr: string;
  zoneEn: string;
  floorAr: string;
  placeAr: string;
  placeEn: string;
  placeNumber: string;
  isCallPoint: boolean;
  dateKey: string;
  timeStr: string;
  status: FireAlarmStatus;
  cause: FireAlarmCause;
  actionTaken: string;
  notes: string;
}

interface FireAlarmsTabProps {
  records: FireAlarmRecord[];
  todayKey: string;
  nowTimeStr: string;
  isAdmin: boolean;
  canEdit: boolean;
  schoolNameAr: string;
  schoolNameEn: string;
  operatorName: string;
  onCreateAlarm: (payload: FireAlarmPayload) => Promise<void>;
  onUpdateAlarm: (id: string, payload: FireAlarmPayload) => Promise<void>;
  onQuickStatus: (record: FireAlarmRecord, nextStatus: FireAlarmStatus) => Promise<void>;
  onDeleteAlarm: (record: FireAlarmRecord) => Promise<void>;
}

const LOOP_NUMBERS: FireLoopNumber[] = [1, 2, 3, 4];

const STATUS_BADGE_CLASSES: Record<FireAlarmStatus, string> = {
  active: 'bg-red-500/20 text-red-200 border-red-500/50',
  false_alarm: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
  resolved: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35',
};

const LOOP_COLORS: Record<FireLoopNumber, string> = {
  1: 'bg-sky-500/15 text-sky-200 border-sky-500/35',
  2: 'bg-violet-500/15 text-violet-200 border-violet-500/35',
  3: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
  4: 'bg-teal-500/15 text-teal-200 border-teal-500/35',
};

export function FireAlarmsTab({
  records,
  todayKey,
  nowTimeStr,
  isAdmin,
  canEdit,
  schoolNameAr,
  schoolNameEn,
  operatorName,
  onCreateAlarm,
  onUpdateAlarm,
  onQuickStatus,
  onDeleteAlarm,
}: FireAlarmsTabProps) {
  // Inner view switcher: Log Alarm + History vs Full Detector Directory
  const [innerView, setInnerView] = useState<'log' | 'directory'>('log');

  // Form state for registering a new fire alarm activation
  const [selectedLoop, setSelectedLoop] = useState<FireLoopNumber>(1);
  const [detectorInput, setDetectorInput] = useState('');
  const [quickPickQuery, setQuickPickQuery] = useState('');
  const [customZoneAr, setCustomZoneAr] = useState('');
  const [customFloorAr, setCustomFloorAr] = useState('');
  const [customPlaceAr, setCustomPlaceAr] = useState('');
  const [customPlaceEn, setCustomPlaceEn] = useState('');
  const [customPlaceNumber, setCustomPlaceNumber] = useState('');
  const [customIsCallPoint, setCustomIsCallPoint] = useState(false);

  const [alarmDate, setAlarmDate] = useState(todayKey);
  const [alarmTime, setAlarmTime] = useState(nowTimeStr);
  const [alarmStatus, setAlarmStatus] = useState<FireAlarmStatus>('active');
  const [alarmCause, setAlarmCause] = useState<FireAlarmCause>('other');
  const [actionTaken, setActionTaken] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters for History Log
  const [historyLoopFilter, setHistoryLoopFilter] = useState<'all' | FireLoopNumber>('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | FireAlarmStatus>('all');
  const [historySearch, setHistorySearch] = useState('');

  // Filters for Detector Directory
  const [dirLoopFilter, setDirLoopFilter] = useState<'all' | FireLoopNumber>('all');
  const [dirTypeFilter, setDirTypeFilter] = useState<'all' | 'detector' | 'call_point'>('all');
  const [dirSearch, setDirSearch] = useState('');

  // Edit modal state
  const [editingRecord, setEditingRecord] = useState<FireAlarmRecord | null>(null);
  const [editStatus, setEditStatus] = useState<FireAlarmStatus>('active');
  const [editCause, setEditCause] = useState<FireAlarmCause>('other');
  const [editTime, setEditTime] = useState('');
  const [editAction, setEditAction] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Printable preview
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const matchedDetector = useMemo(
    () => findFireDetector(selectedLoop, detectorInput),
    [selectedLoop, detectorInput],
  );

  const applyDetector = (det: FireDetector) => {
    setSelectedLoop(det.loop);
    setDetectorInput(det.detectorNo);
    setCustomZoneAr(det.zoneAr);
    setCustomFloorAr(det.floorAr);
    setCustomPlaceAr(det.placeAr);
    setCustomPlaceEn(det.placeEn);
    setCustomPlaceNumber(det.placeNumber || det.roomCodeAr);
    setCustomIsCallPoint(det.isCallPoint);
    setAlarmCause(det.isCallPoint ? 'call_point_pressed' : 'other');
    setQuickPickQuery('');
  };

  const quickPickResults = useMemo(() => {
    const tokens = tokenizeQuery(quickPickQuery);
    if (tokens.length === 0) return [];
    return FIRE_ALARM_DETECTORS.filter((d) => {
      const blob = normalizeSearchText(
        `loop ${d.loop} لوب ${d.loop} ${d.detectorNo} ${d.zoneAr} ${d.zoneEn} ${d.floorAr} ${d.floorEn} ${d.placeAr} ${d.placeEn} ${d.placeNumber} ${d.roomCodeAr}`,
      );
      return matchesSmartQuery(blob, tokens);
    }).slice(0, 10);
  }, [quickPickQuery]);

  const handleDetectorNumberChange = (val: string) => {
    setDetectorInput(val);
    const det = findFireDetector(selectedLoop, val);
    if (det) {
      setCustomZoneAr(det.zoneAr);
      setCustomFloorAr(det.floorAr);
      setCustomPlaceAr(det.placeAr);
      setCustomPlaceEn(det.placeEn);
      setCustomPlaceNumber(det.placeNumber || det.roomCodeAr);
      setCustomIsCallPoint(det.isCallPoint);
      if (det.isCallPoint && alarmCause === 'other') {
        setAlarmCause('call_point_pressed');
      }
    }
  };

  const handleLoopChange = (loop: FireLoopNumber) => {
    setSelectedLoop(loop);
    const det = findFireDetector(loop, detectorInput);
    if (det) {
      setCustomZoneAr(det.zoneAr);
      setCustomFloorAr(det.floorAr);
      setCustomPlaceAr(det.placeAr);
      setCustomPlaceEn(det.placeEn);
      setCustomPlaceNumber(det.placeNumber || det.roomCodeAr);
      setCustomIsCallPoint(det.isCallPoint);
    } else {
      setCustomZoneAr('');
      setCustomFloorAr('');
      setCustomPlaceAr('');
      setCustomPlaceEn('');
      setCustomPlaceNumber('');
      setCustomIsCallPoint(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const detNo = detectorInput.trim();
    const placeAr = (matchedDetector?.placeAr || customPlaceAr).trim();
    if (!detNo || !placeAr) return;

    setSubmitting(true);
    try {
      await onCreateAlarm({
        loop: selectedLoop,
        detectorNo: detNo,
        zoneAr: (matchedDetector?.zoneAr || customZoneAr || FIRE_LOOP_TITLES[selectedLoop]).trim(),
        zoneEn: (matchedDetector?.zoneEn || '').trim(),
        floorAr: (matchedDetector?.floorAr || customFloorAr).trim(),
        placeAr,
        placeEn: (matchedDetector?.placeEn || customPlaceEn).trim(),
        placeNumber: (matchedDetector?.placeNumber || matchedDetector?.roomCodeAr || customPlaceNumber).trim(),
        isCallPoint: matchedDetector ? matchedDetector.isCallPoint : customIsCallPoint,
        dateKey: alarmDate || todayKey,
        timeStr: alarmTime || nowTimeStr,
        status: alarmStatus,
        cause: alarmCause,
        actionTaken: actionTaken.trim(),
        notes: notes.trim(),
      });
      setDetectorInput('');
      setCustomZoneAr('');
      setCustomFloorAr('');
      setCustomPlaceAr('');
      setCustomPlaceEn('');
      setCustomPlaceNumber('');
      setCustomIsCallPoint(false);
      setActionTaken('');
      setNotes('');
      setAlarmCause('other');
      setAlarmStatus('active');
      setAlarmTime(nowTimeStr);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (rec: FireAlarmRecord) => {
    setEditingRecord(rec);
    setEditStatus(rec.status);
    setEditCause(rec.cause);
    setEditTime(rec.timeStr);
    setEditAction(rec.actionTaken || '');
    setEditNotes(rec.notes || '');
  };

  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    setBusyId(editingRecord.id);
    try {
      await onUpdateAlarm(editingRecord.id, {
        loop: editingRecord.loop,
        detectorNo: editingRecord.detectorNo,
        zoneAr: editingRecord.zoneAr,
        zoneEn: editingRecord.zoneEn,
        floorAr: editingRecord.floorAr,
        placeAr: editingRecord.placeAr,
        placeEn: editingRecord.placeEn,
        placeNumber: editingRecord.placeNumber,
        isCallPoint: editingRecord.isCallPoint,
        dateKey: editingRecord.dateKey,
        timeStr: editTime || editingRecord.timeStr,
        status: editStatus,
        cause: editCause,
        actionTaken: editAction.trim(),
        notes: editNotes.trim(),
      });
      setEditingRecord(null);
    } finally {
      setBusyId(null);
    }
  };

  const activeAlarms = useMemo(
    () => records.filter((r) => r.status === 'active'),
    [records],
  );
  const todayCount = useMemo(
    () => records.filter((r) => r.dateKey === todayKey).length,
    [records, todayKey],
  );
  const falseAlarmCount = useMemo(
    () => records.filter((r) => r.status === 'false_alarm').length,
    [records],
  );

  const filteredHistory = useMemo(() => {
    const tokens = tokenizeQuery(historySearch);
    return records.filter((r) => {
      if (historyLoopFilter !== 'all' && r.loop !== historyLoopFilter) return false;
      if (historyStatusFilter !== 'all' && r.status !== historyStatusFilter) return false;
      if (tokens.length === 0) return true;
      const blob = normalizeSearchText(
        `loop ${r.loop} ${r.detectorNo} ${r.zoneAr} ${r.zoneEn} ${r.floorAr} ${r.placeAr} ${r.placeEn} ${r.placeNumber} ${r.dateKey} ${FIRE_ALARM_CAUSE_LABELS[r.cause]} ${FIRE_ALARM_STATUS_LABELS[r.status]} ${r.actionTaken} ${r.notes} ${r.recordedByName}`,
      );
      return matchesSmartQuery(blob, tokens);
    });
  }, [records, historyLoopFilter, historyStatusFilter, historySearch]);

  const filteredDirectory = useMemo(() => {
    const tokens = tokenizeQuery(dirSearch);
    return FIRE_ALARM_DETECTORS.filter((d) => {
      if (dirLoopFilter !== 'all' && d.loop !== dirLoopFilter) return false;
      if (dirTypeFilter === 'detector' && d.isCallPoint) return false;
      if (dirTypeFilter === 'call_point' && !d.isCallPoint) return false;
      if (tokens.length === 0) return true;
      const blob = normalizeSearchText(
        `loop ${d.loop} ${d.detectorNo} ${d.zoneAr} ${d.zoneEn} ${d.floorAr} ${d.floorEn} ${d.placeAr} ${d.placeEn} ${d.placeNumber} ${d.roomCodeAr}`,
      );
      return matchesSmartQuery(blob, tokens);
    });
  }, [dirLoopFilter, dirTypeFilter, dirSearch]);

  if (showPrintPreview) {
    const printedAt = new Date().toLocaleString('ar-EG');
    return (
      <div className="space-y-3">
        <div className="no-print glass-panel rounded-2xl p-3 border border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-black text-white flex items-center gap-2">
            <Printer className="w-4 h-4 text-amber-400" />
            <span>سجل إنذارات الحريق ({filteredHistory.length} سجل)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.setTimeout(() => window.print(), 120)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPrintPreview(false)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              رجوع للسجل
            </button>
          </div>
        </div>

        <div id="print-sheet-wrapper">
          <article
            id="a4-document"
            dir="rtl"
            className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-300 space-y-4"
          >
            <header className="flex items-start justify-between gap-4 border-b-2 border-red-700 pb-4">
              <div>
                <h1 className="text-xl font-black">{schoolNameAr}</h1>
                <p className="text-sm font-bold text-red-700">غرفة التحكم — سجل إنذارات الحريق (Loops 1–4)</p>
              </div>
              <div className="text-left" dir="ltr">
                <div className="text-base font-black text-red-700">FIRE ALARM LOG</div>
                <div className="text-xs font-bold text-slate-600">{schoolNameEn}</div>
              </div>
            </header>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-lg p-3 text-xs">
              <div><span className="text-slate-500 block">عدد السجلات</span><strong>{filteredHistory.length}</strong></div>
              <div><span className="text-slate-500 block">إنذارات نشطة</span><strong className="text-red-700">{activeAlarms.length}</strong></div>
              <div><span className="text-slate-500 block">تاريخ الطباعة</span><strong>{printedAt}</strong></div>
              <div><span className="text-slate-500 block">المسؤول</span><strong>{operatorName || 'غرفة التحكم'}</strong></div>
            </div>

            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="border border-slate-700 p-2">م</th>
                  <th className="border border-slate-700 p-2">التاريخ / الوقت</th>
                  <th className="border border-slate-700 p-2">اللوب / الكاشف</th>
                  <th className="border border-slate-700 p-2">المبنى والدور</th>
                  <th className="border border-slate-700 p-2">المكان</th>
                  <th className="border border-slate-700 p-2">السبب والحالة</th>
                  <th className="border border-slate-700 p-2">الإجراء المتخذ</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((r, i) => (
                  <tr key={r.id} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="border border-slate-300 p-2 text-center font-mono">{i + 1}</td>
                    <td className="border border-slate-300 p-2 font-mono text-[11px] whitespace-nowrap">
                      {r.dateKey}<br />{r.timeStr}
                    </td>
                    <td className="border border-slate-300 p-2 text-center font-bold">
                      LOOP {r.loop}<br />
                      <span className="font-mono">NO. {r.detectorNo}</span>
                    </td>
                    <td className="border border-slate-300 p-2">
                      {r.zoneAr}<br />
                      <span className="text-slate-600">{r.floorAr}</span>
                    </td>
                    <td className="border border-slate-300 p-2 font-semibold">
                      {r.placeAr}
                      {r.placeNumber ? ` (${r.placeNumber})` : ''}
                    </td>
                    <td className="border border-slate-300 p-2">
                      <div className="font-bold">{FIRE_ALARM_STATUS_LABELS[r.status]}</div>
                      <div className="text-[11px] text-slate-600">{FIRE_ALARM_CAUSE_LABELS[r.cause]}</div>
                    </td>
                    <td className="border border-slate-300 p-2">
                      {r.actionTaken || r.notes || '—'}
                      {r.resolvedBy && (
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          أُغلق بواسطة: {r.resolvedBy} {r.resolvedTime ? `(${r.resolvedTime})` : ''}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <footer className="pt-4 border-t border-slate-300 grid grid-cols-3 gap-4 text-center text-xs font-bold text-slate-700">
              <div><div className="mb-8">مشغل غرفة التحكم</div><div className="border-b border-dotted border-slate-500 mx-4" /></div>
              <div><div className="mb-8">مسؤول السلامة والصيانة</div><div className="border-b border-dotted border-slate-500 mx-4" /></div>
              <div><div className="mb-8">اعتماد مدير الأمن</div><div className="border-b border-dotted border-slate-500 mx-4" /></div>
            </footer>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & KPI Strip */}
      <div className="glass-panel rounded-2xl p-4 border border-red-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-500/15 border border-red-500/35 flex items-center justify-center shrink-0">
              <Flame className={`w-6 h-6 text-red-400 ${activeAlarms.length > 0 ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                إنذارات الحريق — غرفة التحكم
              </h2>
              <p className="text-xs text-slate-400">
                اختر اللوب ورقم الكاشف لتحديد المكان فوراً وتسجيل الإنذار ({FIRE_ALARM_DETECTORS.length} كاشف وكاسر مسجل)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInnerView('log')}
              className={`px-3 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition ${
                innerView === 'log'
                  ? 'bg-red-500 text-white border-transparent'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>تسجيل وسجل الإنذارات</span>
            </button>
            <button
              type="button"
              onClick={() => setInnerView('directory')}
              className={`px-3 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition ${
                innerView === 'directory'
                  ? 'bg-teal-500 text-slate-950 border-transparent'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>دليل الكواشف ({FIRE_ALARM_DETECTORS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPrintPreview(true)}
              className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة السجل</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className={`rounded-xl border p-3 ${activeAlarms.length > 0 ? 'bg-red-500/15 border-red-500/50' : 'bg-slate-900/70 border-slate-800'}`}>
            <div className="text-[11px] text-slate-400">إنذارات نشطة الآن</div>
            <div className={`text-xl font-black font-mono mt-0.5 ${activeAlarms.length > 0 ? 'text-red-300' : 'text-white'}`}>
              {activeAlarms.length}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">بلاغات اليوم</div>
            <div className="text-xl font-black font-mono text-sky-300 mt-0.5">{todayCount}</div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">إنذارات كاذبة</div>
            <div className="text-xl font-black font-mono text-amber-300 mt-0.5">{falseAlarmCount}</div>
          </div>
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400">إجمالي الكواشف (4 Loops)</div>
            <div className="text-xl font-black font-mono text-emerald-300 mt-0.5">
              {FIRE_ALARM_DETECTORS.length}
            </div>
          </div>
        </div>
      </div>

      {/* Live Active Alarms Banner */}
      {activeAlarms.length > 0 && innerView === 'log' && (
        <div className="rounded-2xl bg-red-950/50 border-2 border-red-500/60 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-red-200 font-black text-sm">
            <ShieldAlert className="w-5 h-5 text-red-400 animate-pulse" />
            <span>إنذارات حريق نشطة حالياً ({activeAlarms.length}) — يرجى الفحص والإغلاق بعد التأكد</span>
          </div>
          <div className="space-y-2">
            {activeAlarms.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl bg-slate-950/85 border border-red-500/40 p-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded border ${LOOP_COLORS[rec.loop]}`}>
                      LOOP {rec.loop}
                    </span>
                    <span className="text-xs font-black font-mono bg-red-500/20 text-red-200 border border-red-500/40 px-2 py-0.5 rounded">
                      كاشف NO. {rec.detectorNo}
                    </span>
                    {rec.isCallPoint && (
                      <span className="text-[10px] font-bold bg-orange-500/20 text-orange-200 border border-orange-500/40 px-1.5 py-0.5 rounded">
                        كاسر زجاج
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-400">{rec.dateKey} · {rec.timeStr}</span>
                  </div>
                  <div className="text-sm font-black text-white">
                    {rec.placeAr} {rec.placeNumber ? `— (${rec.placeNumber})` : ''}
                  </div>
                  <div className="text-xs text-slate-300">
                    {rec.zoneAr} {rec.floorAr ? `· الدور: ${rec.floorAr}` : ''}
                    {rec.notes ? ` · ${rec.notes}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={async () => {
                      setBusyId(rec.id);
                      try {
                        await onQuickStatus(rec, 'false_alarm');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    إنذار كاذب
                  </button>
                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={async () => {
                      setBusyId(rec.id);
                      try {
                        await onQuickStatus(rec, 'resolved');
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>تمت المعالجة</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {innerView === 'log' ? (
        <>
          {/* Quick Fire Alarm Entry Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-700/80 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>تسجيل إنذار حريق جديد</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAlarmDate(todayKey);
                  setAlarmTime(nowTimeStr);
                }}
                className="text-[11px] font-bold text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تحديث للوقت الحالي</span>
              </button>
            </div>

            {/* Instant Cross-Loop Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 right-3" />
              <input
                type="search"
                value={quickPickQuery}
                onChange={(e) => setQuickPickQuery(e.target.value)}
                placeholder="بحث سريع عن كاشف أو مكان في كل اللوبات (مثال: M 105، شقة 14، المكتبة، المطبخ، 62)..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl py-2.5 pr-9 pl-3 text-xs text-white outline-none"
              />
              {quickPickResults.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl max-h-64 overflow-y-auto divide-y divide-slate-800">
                  {quickPickResults.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => applyDetector(d)}
                      className="w-full px-3 py-2 text-right hover:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-black ${LOOP_COLORS[d.loop]}`}>
                            L{d.loop}
                          </span>
                          <span className="font-mono text-red-300">NO. {d.detectorNo}</span>
                          <span>{d.placeAr}</span>
                          {d.placeNumber && <span className="text-slate-400">({d.placeNumber})</span>}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {d.zoneAr} · الدور: {d.floorAr} · {d.placeEn}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-teal-300">اختيار</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Loop Selector */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {LOOP_NUMBERS.map((loop) => {
                const active = selectedLoop === loop;
                return (
                  <button
                    key={loop}
                    type="button"
                    onClick={() => handleLoopChange(loop)}
                    className={`rounded-xl border px-3 py-2.5 text-right transition cursor-pointer ${
                      active
                        ? 'bg-red-500/20 border-red-400 text-white shadow-sm'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black">LOOP {loop}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {FIRE_LOOP_COUNTS[loop]} كاشف
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {FIRE_LOOP_SHORT_LABELS[loop].split('—')[1]?.trim()}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detector Number + Auto-resolved Location Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  رقم الكاشف (Detector NO.) *
                </label>
                <input
                  type="text"
                  required
                  value={detectorInput}
                  onChange={(e) => handleDetectorNumberChange(e.target.value)}
                  placeholder="مثال: 1 ، 46 ، 110"
                  dir="ltr"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2.5 text-base font-black font-mono text-white outline-none text-center"
                />
              </div>

              <div className="md:col-span-2">
                {matchedDetector ? (
                  <div className="h-full rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-3 flex flex-col justify-center space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="font-black text-white">{matchedDetector.placeAr}</span>
                      {matchedDetector.placeNumber && (
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-200">
                          {matchedDetector.placeNumber}
                        </span>
                      )}
                      {matchedDetector.isCallPoint && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200 border border-orange-500/40">
                          كاسر زجاج يدوي (Call Point)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-200/90">
                      {matchedDetector.zoneAr} · الدور: <strong>{matchedDetector.floorAr}</strong> ·{' '}
                      <span dir="ltr">{matchedDetector.placeEn}</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">المكان *</label>
                      <input
                        type="text"
                        required={!matchedDetector}
                        value={customPlaceAr}
                        onChange={(e) => setCustomPlaceAr(e.target.value)}
                        placeholder={detectorInput ? 'غير موجود بالقائمة — اكتبه يدوياً' : 'اكتب رقم الكاشف أعلاه'}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">المبنى / المنطقة</label>
                      <input
                        type="text"
                        value={customZoneAr}
                        onChange={(e) => setCustomZoneAr(e.target.value)}
                        placeholder="مثال: مبني الثانوي"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">الدور</label>
                      <input
                        type="text"
                        value={customFloorAr}
                        onChange={(e) => setCustomFloorAr(e.target.value)}
                        placeholder="الأرضي / الأول..."
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Date / Time / Status / Cause */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">التاريخ</label>
                <input
                  type="date"
                  value={alarmDate}
                  onChange={(e) => setAlarmDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">وقت الإنذار</label>
                <input
                  type="time"
                  value={alarmTime}
                  onChange={(e) => setAlarmTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الحالة</label>
                <select
                  value={alarmStatus}
                  onChange={(e) => setAlarmStatus(e.target.value as FireAlarmStatus)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {(Object.keys(FIRE_ALARM_STATUS_LABELS) as FireAlarmStatus[]).map((st) => (
                    <option key={st} value={st}>{FIRE_ALARM_STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">السبب المتوقع</label>
                <select
                  value={alarmCause}
                  onChange={(e) => setAlarmCause(e.target.value as FireAlarmCause)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {(Object.keys(FIRE_ALARM_CAUSE_LABELS) as FireAlarmCause[]).map((c) => (
                    <option key={c} value={c}>{FIRE_ALARM_CAUSE_LABELS[c]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الإجراء المتخذ</label>
                <input
                  type="text"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="مثال: تم إرسال فرد الأمن للفحص وعمل Reset للوحة..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">ملاحظات إضافية</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي تفاصيل إضافية..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !detectorInput.trim() || (!matchedDetector && !customPlaceAr.trim())}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-45 text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer transition shadow-lg shadow-red-900/30"
              >
                <Flame className="w-4 h-4" />
                <span>{submitting ? 'جاري التسجيل...' : 'تسجيل إنذار الحريق'}</span>
              </button>
            </div>
          </form>

          {/* Alarm History Log */}
          <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white">
                سجل إنذارات الحريق ({filteredHistory.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="بحث في السجل..."
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white outline-none w-44"
                />
                <select
                  value={historyLoopFilter}
                  onChange={(e) =>
                    setHistoryLoopFilter(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as FireLoopNumber),
                    )
                  }
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
                >
                  <option value="all">كل اللوبات</option>
                  {LOOP_NUMBERS.map((l) => (
                    <option key={l} value={l}>LOOP {l}</option>
                  ))}
                </select>
                <select
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value as 'all' | FireAlarmStatus)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
                >
                  <option value="all">كل الحالات</option>
                  {(Object.keys(FIRE_ALARM_STATUS_LABELS) as FireAlarmStatus[]).map((st) => (
                    <option key={st} value={st}>{FIRE_ALARM_STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                لا توجد إنذارات حريق مسجلة مطابقة للبحث.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredHistory.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl bg-slate-950/75 border border-slate-800 hover:border-slate-700 p-3 flex flex-wrap items-start justify-between gap-3 transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${LOOP_COLORS[rec.loop]}`}>
                          LOOP {rec.loop}
                        </span>
                        <span className="text-[11px] font-black font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-white">
                          NO. {rec.detectorNo}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${STATUS_BADGE_CLASSES[rec.status]}`}>
                          {FIRE_ALARM_STATUS_LABELS[rec.status]}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {rec.dateKey} · {rec.timeStr}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {rec.placeAr} {rec.placeNumber ? `(${rec.placeNumber})` : ''}
                        {rec.isCallPoint && (
                          <span className="mr-1.5 text-[10px] font-bold text-orange-300">• كاسر زجاج</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {rec.zoneAr} {rec.floorAr ? `· الدور: ${rec.floorAr}` : ''} · السبب: {FIRE_ALARM_CAUSE_LABELS[rec.cause]}
                      </div>
                      {(rec.actionTaken || rec.notes) && (
                        <div className="text-[11px] text-slate-300">
                          {rec.actionTaken && <span>الإجراء: {rec.actionTaken}</span>}
                          {rec.actionTaken && rec.notes && <span> · </span>}
                          {rec.notes && <span>ملاحظات: {rec.notes}</span>}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500">
                        سُجل بواسطة: {rec.recordedByName}
                        {rec.resolvedBy && ` · أُغلق بواسطة: ${rec.resolvedBy}${rec.resolvedTime ? ` (${rec.resolvedTime})` : ''}`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 shrink-0">
                      {rec.status === 'active' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={async () => {
                              setBusyId(rec.id);
                              try {
                                await onQuickStatus(rec, 'false_alarm');
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/35 text-[11px] font-bold cursor-pointer transition"
                          >
                            كاذب
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={async () => {
                              setBusyId(rec.id);
                              try {
                                await onQuickStatus(rec, 'resolved');
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-slate-950 border border-emerald-500/35 text-[11px] font-bold cursor-pointer transition"
                          >
                            معالج
                          </button>
                        </>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void onDeleteAlarm(rec)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Full Searchable Detector Directory (Loops 1–4) */
        <div className="glass-panel rounded-2xl p-4 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white">
              دليل كواشف وكواسر الحريق ({filteredDirectory.length} من {FIRE_ALARM_DETECTORS.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="ابحث بالرقم، المكان، رقم الغرفة، الدور..."
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white outline-none w-56"
              />
              <select
                value={dirTypeFilter}
                onChange={(e) => setDirTypeFilter(e.target.value as 'all' | 'detector' | 'call_point')}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
              >
                <option value="all">الكل (كواشف + كواسر)</option>
                <option value="detector">كواشف فقط</option>
                <option value="call_point">كواسر زجاج فقط</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDirLoopFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                dirLoopFilter === 'all'
                  ? 'bg-teal-500 text-slate-950 border-transparent'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              كل اللوبات ({FIRE_ALARM_DETECTORS.length})
            </button>
            {LOOP_NUMBERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setDirLoopFilter(l)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  dirLoopFilter === l
                    ? 'bg-red-500 text-white border-transparent'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                LOOP {l} ({FIRE_LOOP_COUNTS[l]})
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-900 text-slate-300 border-b border-slate-800">
                <tr>
                  <th className="p-2.5">اللوب</th>
                  <th className="p-2.5">رقم الكاشف</th>
                  <th className="p-2.5">المبنى / المنطقة</th>
                  <th className="p-2.5">الدور</th>
                  <th className="p-2.5">المكان (عربي / English)</th>
                  <th className="p-2.5">رقم المكان</th>
                  <th className="p-2.5 text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredDirectory.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-900/50">
                    <td className="p-2.5 whitespace-nowrap">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${LOOP_COLORS[d.loop]}`}>
                        LOOP {d.loop}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono font-black text-white whitespace-nowrap">
                      NO. {d.detectorNo}
                      {d.isCallPoint && (
                        <span className="mr-1 text-[9px] font-bold text-orange-300 bg-orange-500/15 border border-orange-500/35 px-1 py-0.5 rounded">
                          كاسر
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 text-slate-300">{d.zoneAr}</td>
                    <td className="p-2.5 text-slate-300 whitespace-nowrap">{d.floorAr}</td>
                    <td className="p-2.5">
                      <div className="font-bold text-white">{d.placeAr}</div>
                      <div className="text-[10px] text-slate-400" dir="ltr">{d.placeEn}</div>
                    </td>
                    <td className="p-2.5 font-mono text-amber-200 whitespace-nowrap">
                      {d.placeNumber || d.roomCodeAr || '—'}
                    </td>
                    <td className="p-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          applyDetector(d);
                          setInnerView('log');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Flame className="w-3 h-3" />
                        <span>تسجيل إنذار</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Fire Alarm Modal */}
      {editingRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingRecord(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl border border-slate-700 w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-black text-white">
                تعديل سجل إنذار — LOOP {editingRecord.loop} / NO. {editingRecord.detectorNo}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-slate-300">
              {editingRecord.placeAr} — {editingRecord.zoneAr} ({editingRecord.floorAr})
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">وقت الإنذار</label>
                <input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الحالة</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as FireAlarmStatus)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {(Object.keys(FIRE_ALARM_STATUS_LABELS) as FireAlarmStatus[]).map((st) => (
                    <option key={st} value={st}>{FIRE_ALARM_STATUS_LABELS[st]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">السبب</label>
              <select
                value={editCause}
                onChange={(e) => setEditCause(e.target.value as FireAlarmCause)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                {(Object.keys(FIRE_ALARM_CAUSE_LABELS) as FireAlarmCause[]).map((c) => (
                  <option key={c} value={c}>{FIRE_ALARM_CAUSE_LABELS[c]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">الإجراء المتخذ</label>
              <input
                type="text"
                value={editAction}
                onChange={(e) => setEditAction(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">ملاحظات</label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyId === editingRecord.id}
                onClick={() => void handleSaveEdit()}
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                حفظ التعديل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
