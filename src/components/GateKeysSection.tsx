import { useMemo, useState } from 'react';
import {
  Building2,
  History,
  KeyRound,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  KeyLog,
  SecurityKey,
} from '../types';
import { KEY_STATUS_LABELS } from '../types';
import {
  DEFAULT_SCHOOL_KEYS,
  defaultEntryToSecurityKey,
  KEY_BOARD_GROUPS,
} from '../lib/defaultKeys';
import { normalizeArabicName } from '../lib/defaultWorkers';
import { ALL_SECURITY_PERSONNEL } from '../lib/defaultSecurity';

interface GateKeysSectionProps {
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  keys: SecurityKey[];
  keyLogs: KeyLog[];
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
}

const BOARD_BADGE_COLORS: Record<string, string> = {
  'مبنى الحضانة': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'مبنى الإعدادي': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'البوابات': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  'مبنى الفيلا': 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  'الملعب والعيادة والمسبح': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'مبنى الثانوي': 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  'شقق الإقامة': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'مبنى روي والورش': 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  'مفاتيح مجمعة وإضافية': 'bg-indigo-500/15 text-indigo-200 border-indigo-500/30',
};

export function GateKeysSection({
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  keys,
  keyLogs,
  onAddKey,
  onCheckoutKey,
  onReturnKey,
  onDeleteKey,
}: GateKeysSectionProps) {
  const [roomName, setRoomName] = useState('');
  const [newBuilding, setNewBuilding] = useState<string>('مبنى الحضانة');
  const [savingKey, setSavingKey] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [boardFilter, setBoardFilter] = useState<string>('all');

  const [activeCheckoutKey, setActiveCheckoutKey] = useState<SecurityKey | null>(null);
  const [holderName, setHolderName] = useState('');
  const [processingKey, setProcessingKey] = useState(false);

  // Merge bundled official catalog (218 real keys) with live Firestore records
  const persistedIds = useMemo(() => new Set(keys.map((k) => k.id)), [keys]);

  const allKeys = useMemo(() => {
    const byId = new Map<string, SecurityKey>();
    const byCode = new Map<string, SecurityKey>();
    keys.forEach((k) => {
      byId.set(k.id, k);
      byCode.set(k.keyCode.trim().toUpperCase(), k);
    });

    const merged: SecurityKey[] = DEFAULT_SCHOOL_KEYS.map((entry) => {
      const liveById = byId.get(entry.id);
      if (liveById) {
        return {
          ...liveById,
          notes: liveById.notes || entry.section,
        };
      }
      const liveByCode = byCode.get(entry.keyCode.trim().toUpperCase());
      if (liveByCode) {
        return liveByCode;
      }
      return defaultEntryToSecurityKey(entry);
    });

    const catalogIds = new Set(merged.map((k) => k.id));
    const catalogCodes = new Set(merged.map((k) => k.keyCode.trim().toUpperCase()));
    keys.forEach((k) => {
      if (!catalogIds.has(k.id) && !catalogCodes.has(k.keyCode.trim().toUpperCase())) {
        merged.push(k);
      }
    });

    return merged;
  }, [keys]);

  const boardCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allKeys.forEach((k) => {
      counts[k.building] = (counts[k.building] || 0) + 1;
    });
    return counts;
  }, [allKeys]);

  const keyStats = useMemo(
    () => ({
      total: allKeys.length,
      checkedOut: allKeys.filter((k) => k.status === 'checked_out').length,
    }),
    [allKeys],
  );

  const filteredKeys = useMemo(() => {
    const q = normalizeArabicName(searchQuery.trim().toLowerCase());
    return allKeys.filter((k) => {
      if (boardFilter === 'checked_out' && k.status !== 'checked_out') return false;
      if (boardFilter !== 'all' && boardFilter !== 'checked_out' && k.building !== boardFilter) {
        return false;
      }
      if (!q) return true;
      return normalizeArabicName(
        `${k.keyCode} ${k.roomName} ${k.building} ${k.notes} ${k.currentHolder}`.toLowerCase(),
      ).includes(q);
    });
  }, [allKeys, boardFilter, searchQuery]);

  const generateNextKeyCode = () => {
    const existingCodes = new Set(allKeys.map((k) => k.keyCode.trim().toUpperCase()));
    let num = keys.length + 1;
    while (existingCodes.has(`K-${String(num).padStart(2, '0')}`)) {
      num += 1;
    }
    return `K-${String(num).padStart(2, '0')}`;
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = roomName.trim();
    if (!cleanName) return;
    setSavingKey(true);
    try {
      await onAddKey({
        keyCode: generateNextKeyCode(),
        roomName: cleanName,
        building: newBuilding || 'عام',
        totalCopies: 1,
        notes: '',
      });
      setRoomName('');
    } finally {
      setSavingKey(false);
    }
  };

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHolder = holderName.trim();
    if (!activeCheckoutKey || !cleanHolder) return;
    setProcessingKey(true);
    try {
      await onCheckoutKey(
        activeCheckoutKey,
        cleanHolder,
        '',
        '',
        operator.gate || settings.gates[0] || 'البوابة الرئيسية',
        activeCheckoutKey.notes || '',
      );
      setActiveCheckoutKey(null);
      setHolderName('');
    } finally {
      setProcessingKey(false);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4 border border-teal-500/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-amber-300 shrink-0" />
          <div>
            <h2 className="text-base font-extrabold text-white">
              عهدة المفاتيح ضمن أحوال البوابة
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              مفاتيح مُسلّمة حالياً:{' '}
              <strong className="text-amber-300">{keyStats.checkedOut}</strong> من أصل{' '}
              <strong className="text-white">{keyStats.total}</strong> مفتاح
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowLogs((prev) => !prev)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
            showLogs
              ? 'bg-teal-500 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>{showLogs ? 'إخفاء سجل المفاتيح' : `سجل التسليم والاستلام (${keyLogs.length})`}</span>
        </button>
      </div>

      {/* Quick Add Custom Key Bar */}
      <form
        onSubmit={handleCreateKey}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <select
          value={newBuilding}
          onChange={(e) => setNewBuilding(e.target.value)}
          aria-label="المبنى / اللوحة"
          className="bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-slate-200 outline-none sm:w-48"
        >
          {KEY_BOARD_GROUPS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
          <option value="عام">عام / أخرى</option>
        </select>
        <input
          type="text"
          required
          maxLength={120}
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="إضافة مفتاح جديد (مثال: غرفة الأرشيف الجديدة / بوابة الطوارئ)"
          className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
        />
        <button
          type="submit"
          disabled={savingKey}
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{savingKey ? 'جاري الإضافة...' : 'إضافة مفتاح'}</span>
        </button>
      </form>

      {/* Search + Board Filter Chips */}
      <div className="space-y-2.5 pt-1 border-t border-slate-800/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الغرفة، الكود (N-11، G-04، H-14)، الشقة، أو المستلم..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-8 py-2 text-xs text-white outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="text-[11px] font-bold text-slate-400">
            المعروض: <strong className="text-white font-mono">{filteredKeys.length}</strong> مفتاح
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBoardFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
              boardFilter === 'all'
                ? 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            الكل ({allKeys.length})
          </button>

          <button
            type="button"
            onClick={() => setBoardFilter('checked_out')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
              boardFilter === 'checked_out'
                ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                : 'bg-slate-950/60 text-amber-300/80 border-slate-800 hover:text-amber-200'
            }`}
          >
            مُسلّمة الآن ({keyStats.checkedOut})
          </button>

          {KEY_BOARD_GROUPS.map((board) => {
            const count = boardCounts[board] || 0;
            if (count === 0) return null;
            const active = boardFilter === board;
            return (
              <button
                key={board}
                type="button"
                onClick={() => setBoardFilter(board)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  active
                    ? BOARD_BADGE_COLORS[board] || 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {board} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Keys Grid */}
      {filteredKeys.length === 0 ? (
        <div className="rounded-xl bg-slate-950/50 border border-slate-800/80 p-6 text-center text-slate-400 text-xs space-y-1.5">
          <KeyRound className="w-6 h-6 text-slate-600 mx-auto" />
          <p>لا توجد مفاتيح مطابقة للبحث أو اللوحة المختارة.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[600px] overflow-y-auto pl-1">
          {filteredKeys.map((k) => {
            const isOut = k.status === 'checked_out';
            const isPersisted = persistedIds.has(k.id);
            const badgeStyle =
              BOARD_BADGE_COLORS[k.building] || 'bg-slate-800 text-slate-300 border-slate-700';

            return (
              <div
                key={k.id}
                className={`rounded-xl p-3 flex flex-col justify-between gap-2 border ${
                  isOut
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded-md border text-[10px] font-black font-mono ${badgeStyle}`}
                        >
                          {k.keyCode}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 truncate">
                          <Building2 className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">
                            {k.building}
                            {k.notes ? ` · ${k.notes}` : ''}
                          </span>
                        </span>
                      </div>
                      <h3 className="text-xs font-extrabold text-white leading-snug">
                        {k.roomName}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold whitespace-nowrap ${
                        isOut ? 'text-amber-300' : 'text-emerald-400'
                      }`}
                    >
                      {KEY_STATUS_LABELS[k.status]}
                    </span>
                  </div>

                  {isOut && (
                    <div className="pt-1.5 border-t border-slate-800/80 text-[11px] flex items-center justify-between gap-2">
                      <div className="text-slate-300 truncate">
                        المستلم: <strong className="text-white">{k.currentHolder}</strong>
                      </div>
                      {k.checkedOutAt && (
                        <span className="text-[10px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                          {k.checkedOutAt.split(' ')[1] || k.checkedOutAt}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800/60">
                  {isOut ? (
                    <button
                      type="button"
                      onClick={() => onReturnKey(k, operator.gate || k.lastGate, k.notes || '')}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>استلام</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setHolderName('');
                        setActiveCheckoutKey(k);
                      }}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>تسليم</span>
                    </button>
                  )}
                  {isAdmin && isPersisted && (
                    <button
                      type="button"
                      onClick={() => onDeleteKey(k)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                      title="حذف المفتاح من قاعدة البيانات"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Keys Log Table */}
      {showLogs && (
        <div className="rounded-xl overflow-hidden border border-slate-800/80 bg-slate-950/60">
          {keyLogs.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs">
              لا توجد حركات مفاتيح مسجلة حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800/80 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">التاريخ والوقت</th>
                    <th className="py-2.5 px-3 font-semibold">الكود</th>
                    <th className="py-2.5 px-3 font-semibold">اسم المفتاح</th>
                    <th className="py-2.5 px-3 font-semibold">العملية</th>
                    <th className="py-2.5 px-3 font-semibold">المستلم</th>
                    <th className="py-2.5 px-4 font-semibold">مسجل بواسطة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {keyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/35">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {log.dateKey} · {log.timeStr}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-300 whitespace-nowrap">
                        {log.keyCode}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-100 whitespace-nowrap">
                        {log.roomName}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            log.action === 'checkout' ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {log.action === 'checkout' ? 'تسليم' : 'استلام'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-200">{log.holderName || '—'}</td>
                      <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                        {log.recordedByName}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
          onClick={() => !processingKey && setActiveCheckoutKey(null)}
        >
          <form
            onSubmit={handleConfirmCheckout}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-sm w-full p-6 border border-amber-500/35 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-[11px] font-black">
                    {activeCheckoutKey.keyCode}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {activeCheckoutKey.building}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">
                  تسليم مفتاح: {activeCheckoutKey.roomName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  وقت التسليم: {nowTimeStr}
                </p>
              </div>
              <button
                type="button"
                disabled={processingKey}
                onClick={() => setActiveCheckoutKey(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                اسم المستلم *
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={120}
                list="key-holder-security-list"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="اكتب اسم المستلم أو اختر من القائمة..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
              />
              <datalist id="key-holder-security-list">
                {ALL_SECURITY_PERSONNEL.map((m) => (
                  <option key={m.username} value={m.fullName}>
                    {m.unitLabel}
                  </option>
                ))}
              </datalist>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={processingKey}
                onClick={() => setActiveCheckoutKey(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={processingKey}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {processingKey ? 'جاري التسليم...' : 'تأكيد التسليم'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
