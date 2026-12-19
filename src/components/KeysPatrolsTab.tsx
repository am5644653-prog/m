import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  History,
  KeyRound,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  KeyLog,
  PatrolResult,
  PatrolRound,
  SecurityKey,
} from '../types';
import { KEY_STATUS_LABELS, PATROL_RESULT_LABELS } from '../types';

interface KeysPatrolsTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  keys: SecurityKey[];
  keyLogs: KeyLog[];
  patrols: PatrolRound[];
  onAddKey: (payload: {
    keyCode: string;
    roomName: string;
    building: string;
    totalCopies: number;
    notes: string;
  }) => Promise<void>;
  onCheckoutKey: (
    key: SecurityKey,
    holderName: string,
    holderDept: string,
    holderPhone: string,
    gate: string,
    notes: string,
  ) => Promise<void>;
  onReturnKey: (key: SecurityKey, gate: string, notes: string) => Promise<void>;
  onDeleteKey: (key: SecurityKey) => void;
  onAddPatrol: (payload: {
    checkpoint: string;
    zone: string;
    inspectorName: string;
    gate: string;
    result: PatrolResult;
    notes: string;
  }) => Promise<void>;
  onUpdatePatrolResult: (patrol: PatrolRound, result: PatrolResult) => Promise<void>;
  onDeletePatrol: (patrol: PatrolRound) => void;
}

type SubView = 'keys' | 'key_logs' | 'patrols';

export function KeysPatrolsTab({
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  keys,
  keyLogs,
  patrols,
  onAddKey,
  onCheckoutKey,
  onReturnKey,
  onDeleteKey,
  onAddPatrol,
  onUpdatePatrolResult,
  onDeletePatrol,
}: KeysPatrolsTabProps) {
  const [subView, setSubView] = useState<SubView>('keys');

  // Add Key Form
  const [showAddKey, setShowAddKey] = useState(false);
  const [keyCode, setKeyCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [building, setBuilding] = useState('');
  const [totalCopies, setTotalCopies] = useState(2);
  const [keyNotes, setKeyNotes] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  // Checkout Modal State
  const [activeCheckoutKey, setActiveCheckoutKey] = useState<SecurityKey | null>(null);
  const [holderName, setHolderName] = useState('');
  const [holderDept, setHolderDept] = useState('');
  const [holderPhone, setHolderPhone] = useState('');
  const [checkoutGate, setCheckoutGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [processingKey, setProcessingKey] = useState(false);

  // Patrol Form State
  const [checkpoint, setCheckpoint] = useState('');
  const [zone, setZone] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [inspectorName, setInspectorName] = useState(operator.name);
  const [patrolResult, setPatrolResult] = useState<PatrolResult>('normal');
  const [patrolNotes, setPatrolNotes] = useState('');
  const [savingPatrol, setSavingPatrol] = useState(false);

  const keyStats = useMemo(
    () => ({
      total: keys.length,
      available: keys.filter((k) => k.status === 'available').length,
      checkedOut: keys.filter((k) => k.status === 'checked_out').length,
    }),
    [keys],
  );

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyCode.trim() || !roomName.trim() || !building.trim()) return;
    setSavingKey(true);
    try {
      await onAddKey({ keyCode, roomName, building, totalCopies, notes: keyNotes });
      setKeyCode('');
      setRoomName('');
      setBuilding('');
      setTotalCopies(2);
      setKeyNotes('');
      setShowAddKey(false);
    } finally {
      setSavingKey(false);
    }
  };

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCheckoutKey || !holderName.trim()) return;
    setProcessingKey(true);
    try {
      await onCheckoutKey(
        activeCheckoutKey,
        holderName,
        holderDept,
        holderPhone,
        checkoutGate,
        checkoutNotes,
      );
      setActiveCheckoutKey(null);
      setHolderName('');
      setHolderDept('');
      setHolderPhone('');
      setCheckoutNotes('');
    } finally {
      setProcessingKey(false);
    }
  };

  const handleCreatePatrol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkpoint.trim() || !inspectorName.trim()) return;
    setSavingPatrol(true);
    try {
      await onAddPatrol({
        checkpoint,
        zone,
        inspectorName,
        gate: operator.gate || settings.gates[0] || 'البوابة الرئيسية',
        result: patrolResult,
        notes: patrolNotes,
      });
      setCheckpoint('');
      setPatrolNotes('');
      setPatrolResult('normal');
    } finally {
      setSavingPatrol(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setSubView('keys')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'keys' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>عهدة المفاتيح ({keyStats.checkedOut}/{keyStats.total})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('key_logs')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'key_logs' ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>سجل التسليم والاستلام</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('patrols')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'patrols' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>التفقدات والجولات ({patrols.length})</span>
          </button>
        </div>

        {subView === 'keys' && (
          <button
            type="button"
            onClick={() => setShowAddKey((v) => !v)}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مفتاح جديد</span>
          </button>
        )}
      </div>

      {/* KEYS INVENTORY VIEW */}
      {subView === 'keys' && (
        <div className="space-y-4">
          {showAddKey && (
            <form onSubmit={handleCreateKey} className="glass-panel rounded-2xl p-5 space-y-3 border border-amber-500/30">
              <h3 className="text-sm font-extrabold text-white">تعريف مفتاح جديد بغرفة الأمن</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={keyCode}
                  onChange={(e) => setKeyCode(e.target.value)}
                  placeholder="الرمز (مثال: K-07)"
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="اسم الغرفة / المعمل *"
                  className="lg:col-span-2 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="المبنى / الدور *"
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={totalCopies}
                  onChange={(e) => setTotalCopies(parseInt(e.target.value, 10) || 1)}
                  placeholder="عدد النسخ"
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={300}
                  value={keyNotes}
                  onChange={(e) => setKeyNotes(e.target.value)}
                  placeholder="ملاحظات (اختياري)"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddKey(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={savingKey}
                    className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    {savingKey ? 'جاري الحفظ...' : 'حفظ المفتاح'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {keys.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-slate-400 text-xs space-y-2">
              <KeyRound className="w-8 h-8 text-slate-600 mx-auto" />
              <p>لا توجد مفاتيح مسجلة بعد. أضف مفتاحاً جديداً أو قم بتهيئة الإعدادات الأساسية من لوحة القيادة.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {keys.map((k) => {
                const isOut = k.status === 'checked_out';
                return (
                  <div
                    key={k.id}
                    className={`glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 border ${
                      isOut ? 'border-amber-500/45 bg-amber-950/10' : 'border-slate-800/80'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-black text-amber-300">{k.keyCode}</span>
                        <span
                          className={`text-[11px] font-bold ${
                            isOut ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {KEY_STATUS_LABELS[k.status]}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white">{k.roomName}</h3>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {k.building} · {k.totalCopies} نسخة
                      </p>

                      {isOut && (
                        <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-200 space-y-0.5">
                          <div>
                            المستلم: <strong className="text-white">{k.currentHolder}</strong>
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {k.holderDepartment || 'عام'} · {k.checkedOutAt}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                      {isOut ? (
                        <button
                          type="button"
                          onClick={() => onReturnKey(k, operator.gate || k.lastGate, '')}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>استلام المفتاح</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveCheckoutKey(k)}
                          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>صرف كعهدة</span>
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteKey(k)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                          title="حذف المفتاح"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Checkout Modal */}
      {activeCheckoutKey && (
        <div
          className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmCheckout}
            className="glass-panel rounded-2xl max-w-md w-full p-6 border border-amber-500/35 space-y-4 shadow-2xl"
          >
            <div>
              <h3 className="text-base font-extrabold text-white">
                صرف مفتاح {activeCheckoutKey.keyCode} — {activeCheckoutKey.roomName}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                وقت الصرف: {nowTimeStr} · يُسجل تلقائياً في سجل التدقيق
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المستلم *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="الاسم الكامل للمستلم"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">القسم / الجهة</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={holderDept}
                    onChange={(e) => setHolderDept(e.target.value)}
                    placeholder="صيانة / تدريس"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">رقم الهاتف</label>
                  <input
                    type="tel"
                    maxLength={32}
                    value={holderPhone}
                    onChange={(e) => setHolderPhone(e.target.value)}
                    placeholder="اختياري"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">البوابة / الغرفة</label>
                <select
                  value={checkoutGate}
                  onChange={(e) => setCheckoutGate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">ملاحظات التسليم</label>
                <input
                  type="text"
                  maxLength={300}
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  placeholder="سبب استلام المفتاح..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveCheckoutKey(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={processingKey}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {processingKey ? 'جاري الصرف...' : 'تأكيد الصرف'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* KEY AUDIT LOG VIEW */}
      {subView === 'key_logs' && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80">
            <h2 className="text-sm font-extrabold text-white">سجل تدقيق حركة المفاتيح (غير قابل للتعديل)</h2>
            <p className="text-xs text-slate-400 mt-0.5">يوثق كل عملية صرف واستلام باسم الضابط والتوقيت</p>
          </div>
          {keyLogs.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs">لا توجد حركات مفاتيح مسجلة حتى الآن.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">التاريخ والوقت</th>
                    <th className="py-3 px-3 font-semibold">المفتاح</th>
                    <th className="py-3 px-3 font-semibold">العملية</th>
                    <th className="py-3 px-3 font-semibold">المستلم / المسلّم</th>
                    <th className="py-3 px-3 font-semibold">البوابة</th>
                    <th className="py-3 px-4 font-semibold">ضابط الأمن</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {keyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {log.dateKey} · {log.timeStr}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-amber-300">{log.keyCode}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-200">{log.roomName}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            log.action === 'checkout' ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {log.action === 'checkout' ? 'صرف عهدة' : 'استلام وعودة'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-200">
                        {log.holderName}
                        {log.holderDepartment ? ` (${log.holderDepartment})` : ''}
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap">{log.gate}</td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{log.recordedByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PATROLS VIEW */}
      {subView === 'patrols' && (
        <div className="space-y-5">
          <form onSubmit={handleCreatePatrol} className="glass-panel rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white">تسجيل جولة تفقد أمني جديدة</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">نقطة التفقد *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={checkpoint}
                  onChange={(e) => setCheckpoint(e.target.value)}
                  placeholder="مثال: السور الشمالي / غرفة الكهرباء"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">القطاع / المنطقة</label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="المحيط والسور الخارجي">المحيط والسور الخارجي</option>
                  <option value="الملاعب والصالة الرياضية">الملاعب والصالة الرياضية</option>
                  <option value="المباني والفصول الدراسية">المباني والفصول الدراسية</option>
                  <option value="المخازن والمولدات">المخازن والمولدات</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المفتش / الضابط *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">نتيجة الفحص</label>
                <select
                  value={patrolResult}
                  onChange={(e) => setPatrolResult(e.target.value as PatrolResult)}
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  <option value="normal">آمن / سليم</option>
                  <option value="issue">ملاحظة أمنية</option>
                  <option value="resolved">تمت المعالجة</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                maxLength={400}
                value={patrolNotes}
                onChange={(e) => setPatrolNotes(e.target.value)}
                placeholder="ملاحظات الإضاءة، الأبواب، الطفايات، الكاميرات..."
                className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
              />
              <button
                type="submit"
                disabled={savingPatrol}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{savingPatrol ? 'جاري التسجيل...' : 'توثيق الجولة'}</span>
              </button>
            </div>
          </form>

          <div className="glass-panel rounded-2xl overflow-hidden">
            {patrols.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs">لم تُسجل جولات تفقد أمنية بعد.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                    <tr>
                      <th className="py-3 px-4 font-semibold">التاريخ والوقت</th>
                      <th className="py-3 px-3 font-semibold">النقطة والمنطقة</th>
                      <th className="py-3 px-3 font-semibold">المفتش</th>
                      <th className="py-3 px-3 font-semibold">النتيجة</th>
                      <th className="py-3 px-3 font-semibold">ملاحظات</th>
                      <th className="py-3 px-4 font-semibold text-left">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {patrols.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-800/35">
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {p.dateKey} · {p.timeStr}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-100">{p.checkpoint}</div>
                          <div className="text-[11px] text-slate-400">{p.zone}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{p.inspectorName}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              p.result === 'issue'
                                ? 'text-red-400'
                                : p.result === 'resolved'
                                  ? 'text-teal-300'
                                  : 'text-emerald-400'
                            }`}
                          >
                            {PATROL_RESULT_LABELS[p.result]}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-300 max-w-xs truncate">
                          {p.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {p.result === 'issue' && (
                              <button
                                type="button"
                                onClick={() => onUpdatePatrolResult(p, 'resolved')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تمت المعالجة</span>
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onDeletePatrol(p)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                title="حذف الجولة"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
