import { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lock,
  Package,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  GateCustody,
  GateCustodyType,
} from '../types';
import { GATE_CUSTODY_TYPE_LABELS } from '../types';
import { computeDurationHours, downloadCsv, formatDurationAr } from '../lib/time';

interface GateCustodiesSectionProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEditTime: boolean;
  custodies: GateCustody[];
  onAddCustody: (payload: {
    custodyType: GateCustodyType;
    description: string;
    gate: string;
    fromPerson: string;
    notes: string;
    receivedTime?: string;
  }) => Promise<void>;
  onDeliverCustody: (
    custody: GateCustody,
    deliveredTo: string,
    deliveredNotes: string,
    deliveredTime?: string,
  ) => Promise<void>;
  onUpdateCustody: (
    custody: GateCustody,
    patch: {
      custodyType: GateCustodyType;
      description: string;
      fromPerson: string;
      receivedTime: string;
      deliveredTo: string;
      deliveredTime: string;
      notes: string;
      deliveredNotes: string;
    },
  ) => Promise<void>;
  onDeleteCustody: (custody: GateCustody) => void;
}

const TYPE_ICONS: Record<GateCustodyType, typeof Banknote> = {
  money: Banknote,
  package: Package,
  documents: FileText,
  tools: Wrench,
  other: Package,
};

export function GateCustodiesSection({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  canEditTime,
  custodies,
  onAddCustody,
  onDeliverCustody,
  onUpdateCustody,
  onDeleteCustody,
}: GateCustodiesSectionProps) {
  // Add form state
  const [custodyType, setCustodyType] = useState<GateCustodyType>('money');
  const [description, setDescription] = useState('');
  const [gate, setGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [fromPerson, setFromPerson] = useState('');
  const [notes, setNotes] = useState('');
  const [manualTime, setManualTime] = useState('');
  const [saving, setSaving] = useState(false);

  // Deliver modal ("تم التسلم")
  const [deliverTarget, setDeliverTarget] = useState<GateCustody | null>(null);
  const [deliveredTo, setDeliveredTo] = useState('');
  const [deliveredNotes, setDeliveredNotes] = useState('');
  const [deliveredTimeInput, setDeliveredTimeInput] = useState('');
  const [savingDeliver, setSavingDeliver] = useState(false);

  // Edit modal (Supervisor & Control Room only)
  const [editing, setEditing] = useState<GateCustody | null>(null);
  const [editType, setEditType] = useState<GateCustodyType>('money');
  const [editDesc, setEditDesc] = useState('');
  const [editFrom, setEditFrom] = useState('');
  const [editReceivedTime, setEditReceivedTime] = useState('');
  const [editDeliveredTo, setEditDeliveredTo] = useState('');
  const [editDeliveredTime, setEditDeliveredTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editDeliveredNotes, setEditDeliveredNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const heldCount = useMemo(
    () => custodies.filter((c) => c.status === 'held').length,
    [custodies],
  );

  const getCustodyDuration = (c: GateCustody) =>
    formatDurationAr(
      computeDurationHours(
        c.dateKey,
        c.receivedTime,
        { dateKey: todayKey, timeStr: nowTimeStr },
        c.status === 'handed_over' ? c.deliveredTime : undefined,
        c.status === 'handed_over' ? c.deliveredDateKey || c.dateKey : undefined,
      ),
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    setSaving(true);
    try {
      await onAddCustody({
        custodyType,
        description,
        gate,
        fromPerson,
        notes,
        receivedTime: canEditTime && /^\d{2}:\d{2}$/.test(manualTime) ? manualTime : undefined,
      });
      setDescription('');
      setFromPerson('');
      setNotes('');
      setManualTime('');
    } finally {
      setSaving(false);
    }
  };

  const openDeliverModal = (c: GateCustody) => {
    setDeliverTarget(c);
    setDeliveredTo('');
    setDeliveredNotes('');
    setDeliveredTimeInput(nowTimeStr);
  };

  const handleDeliverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliverTarget || !deliveredTo.trim()) return;
    setSavingDeliver(true);
    try {
      await onDeliverCustody(
        deliverTarget,
        deliveredTo,
        deliveredNotes,
        canEditTime && /^\d{2}:\d{2}$/.test(deliveredTimeInput) ? deliveredTimeInput : undefined,
      );
      setDeliverTarget(null);
    } finally {
      setSavingDeliver(false);
    }
  };

  const openEditModal = (c: GateCustody) => {
    setEditing(c);
    setEditType(c.custodyType);
    setEditDesc(c.description);
    setEditFrom(c.fromPerson || '');
    setEditReceivedTime(c.receivedTime);
    setEditDeliveredTo(c.deliveredTo || '');
    setEditDeliveredTime(c.deliveredTime || '');
    setEditNotes(c.notes || '');
    setEditDeliveredNotes(c.deliveredNotes || '');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEditTime || !editDesc.trim() || !/^\d{2}:\d{2}$/.test(editReceivedTime)) return;
    setSavingEdit(true);
    try {
      await onUpdateCustody(editing, {
        custodyType: editType,
        description: editDesc,
        fromPerson: editFrom,
        receivedTime: editReceivedTime,
        deliveredTo: editDeliveredTo,
        deliveredTime: editDeliveredTime,
        notes: editNotes,
        deliveredNotes: editDeliveredNotes,
      });
      setEditing(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `gate-custodies-${todayKey}.csv`,
      [
        'التاريخ',
        'النوع',
        'وصف العهدة / المبلغ',
        'البوابة',
        'استُلمت من',
        'وقت الاستلام',
        'الحالة',
        'تم التسلم إلى',
        'وقت التسلم',
        'المدة',
        'ملاحظات الاستلام',
        'ملاحظات التسلم',
        'مسجل بواسطة',
      ],
      custodies.map((c) => [
        c.dateKey,
        GATE_CUSTODY_TYPE_LABELS[c.custodyType],
        c.description,
        c.gate,
        c.fromPerson || '',
        c.receivedTime,
        c.status === 'handed_over' ? 'تم التسلم' : 'في العهدة',
        c.deliveredTo || '',
        c.deliveredTime ? `${c.deliveredDateKey || c.dateKey} ${c.deliveredTime}` : '',
        getCustodyDuration(c),
        c.notes || '',
        c.deliveredNotes || '',
        c.recordedByName,
      ]),
    );
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl p-5 space-y-4 border border-amber-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Banknote className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                أحوال طول مدة استلام البوابة (عُهد / مبالغ مالية / أمانات)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                سجّل أي مبلغ مالي أو أمانة أو شيء استلمته أثناء نوبتجيتك، وبعد تسليمه اضغط «تم التسلم»
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-extrabold px-3 py-1 rounded-xl border ${
              heldCount > 0
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
            }`}
          >
            {heldCount > 0 ? `في العهدة الآن: ${heldCount}` : 'لا توجد عُهد معلّقة'}
          </span>
        </div>

        {/* Add Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(GATE_CUSTODY_TYPE_LABELS) as GateCustodyType[]).map((t) => {
              const Icon = TYPE_ICONS[t];
              const active = custodyType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCustodyType(t)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{GATE_CUSTODY_TYPE_LABELS[t]}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                custodyType === 'money'
                  ? 'المبلغ والتفاصيل (مثال: مبلغ 500 جنيه باسم أ. أحمد) *'
                  : 'وصف العهدة / الشيء المستلم *'
              }
              className="lg:col-span-2 bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
            <input
              type="text"
              maxLength={120}
              value={fromPerson}
              onChange={(e) => setFromPerson(e.target.value)}
              placeholder="استُلمت من (اختياري)"
              className="bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
            <select
              value={gate}
              onChange={(e) => setGate(e.target.value)}
              className="bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            >
              {settings.gates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات إضافية (اختياري: مظروف مغلق، لمن تُسلَّم...)"
              className="flex-1 bg-slate-950/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
            {canEditTime && (
              <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-500/50 rounded-xl px-3 py-2">
                <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <input
                  type="time"
                  value={manualTime}
                  onChange={(e) => setManualTime(e.target.value)}
                  title="وقت الاستلام اليدوي (للمشرف وغرفة التحكم فقط)"
                  className="bg-transparent text-xs font-mono text-white outline-none"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'جاري التسجيل...' : 'تسجيل استلام عهدة'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Custody List */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-white">
            سجل عُهد وأمانات البوابة ({custodies.length})
          </h3>
          {custodies.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          )}
        </div>

        {custodies.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            لا توجد عُهد أو مبالغ مالية مسجلة أثناء استلام البوابة حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4 font-semibold">الاستلام والمدة</th>
                  <th className="py-3 px-3 font-semibold">النوع والعهدة</th>
                  <th className="py-3 px-3 font-semibold">البوابة / المُودِع</th>
                  <th className="py-3 px-3 font-semibold">المُسلَّم له</th>
                  <th className="py-3 px-4 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {custodies.map((c) => {
                  const isHeld = c.status === 'held';
                  const durStr = getCustodyDuration(c);
                  return (
                    <tr
                      key={c.id}
                      className={
                        isHeld ? 'bg-amber-950/15 hover:bg-amber-950/25' : 'hover:bg-slate-800/35'
                      }
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-slate-200">
                          {c.dateKey} · {c.receivedTime}
                        </div>
                        {isHeld ? (
                          <div className="text-[11px] font-bold text-amber-300 mt-0.5 tabular-nums">
                            في العهدة منذ {durStr}
                          </div>
                        ) : (
                          <div className="text-[11px] font-bold text-emerald-400 mt-0.5 tabular-nums">
                            سُلّمت ({c.deliveredTime || '—'}) · المدة: {durStr}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="text-[11px] font-bold text-amber-300/90">
                          {GATE_CUSTODY_TYPE_LABELS[c.custodyType]}
                        </div>
                        <div className="font-bold text-white mt-0.5">{c.description}</div>
                        {c.notes && (
                          <div className="text-[11px] text-slate-400 mt-0.5">{c.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-slate-200 font-semibold">{c.gate}</div>
                        <div className="text-[11px] text-slate-400">
                          {c.fromPerson ? `من: ${c.fromPerson}` : '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {isHeld ? (
                          <span className="text-slate-500">لم تُسلّم بعد</span>
                        ) : (
                          <div>
                            <div className="font-bold text-emerald-300">{c.deliveredTo}</div>
                            {c.deliveredNotes && (
                              <div className="text-[11px] text-slate-400">{c.deliveredNotes}</div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isHeld ? (
                            <button
                              type="button"
                              onClick={() => openDeliverModal(c)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>تم التسلم</span>
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-400 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                              تم التسلم
                            </span>
                          )}
                          {canEditTime && (
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
                              title="تعديل الوقت أو التفاصيل (المشرف وغرفة التحكم)"
                            >
                              <Clock className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustody(c)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              title="حذف العهدة"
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

      {/* Deliver Modal ("تم التسلم") */}
      {deliverTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingDeliver && setDeliverTarget(null)}
        >
          <form
            onSubmit={handleDeliverSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-4 border border-emerald-400/40"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">تأكيد تسليم العهدة</h3>
                <p className="text-[11px] text-amber-300 mt-0.5">{deliverTarget.description}</p>
              </div>
              <button
                type="button"
                disabled={savingDeliver}
                onClick={() => setDeliverTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                تم التسلم إلى (اسم المستلم) *
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={120}
                value={deliveredTo}
                onChange={(e) => setDeliveredTo(e.target.value)}
                placeholder="اكتب اسم الشخص المستلم..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
              />
            </div>

            {canEditTime ? (
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت التسلم (المشرف وغرفة التحكم)
                </label>
                <input
                  type="time"
                  required
                  value={deliveredTimeInput}
                  onChange={(e) => setDeliveredTimeInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 font-mono tabular-nums">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>وقت التسلم التلقائي: {nowTimeStr}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                ملاحظات التسلم (اختياري)
              </label>
              <input
                type="text"
                maxLength={300}
                value={deliveredNotes}
                onChange={(e) => setDeliveredNotes(e.target.value)}
                placeholder="تم الاستلام كاملاً بدون ملاحظات..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingDeliver}
                onClick={() => setDeliverTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingDeliver}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingDeliver ? 'جاري الحفظ...' : 'تأكيد التسلم'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal (Supervisor & Control Room only) */}
      {editing && canEditTime && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEdit && setEditing(null)}
        >
          <form
            onSubmit={handleEditSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <h3 className="text-sm font-extrabold text-white">تعديل سجل العهدة</h3>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">النوع</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as GateCustodyType)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {(Object.keys(GATE_CUSTODY_TYPE_LABELS) as GateCustodyType[]).map((t) => (
                    <option key={t} value={t}>
                      {GATE_CUSTODY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت الاستلام *
                </label>
                <input
                  type="time"
                  required
                  value={editReceivedTime}
                  onChange={(e) => setEditReceivedTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                وصف العهدة / المبلغ *
              </label>
              <input
                type="text"
                required
                maxLength={300}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  استُلمت من
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={editFrom}
                  onChange={(e) => setEditFrom(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  ملاحظات الاستلام
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  تم التسلم إلى
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={editDeliveredTo}
                  onChange={(e) => setEditDeliveredTo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت التسلم
                </label>
                <input
                  type="time"
                  value={editDeliveredTime}
                  onChange={(e) => setEditDeliveredTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                ملاحظات التسلم
              </label>
              <input
                type="text"
                maxLength={300}
                value={editDeliveredNotes}
                onChange={(e) => setEditDeliveredNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
