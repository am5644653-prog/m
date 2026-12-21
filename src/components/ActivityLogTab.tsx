import { useMemo, useState } from 'react';
import {
  Download,
  History,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORY_LABELS,
  type ActivityCategory,
  type ActivityLogEntry,
} from '../lib/activityLog';
import { translateGateName, useLang } from '../lib/i18n';

interface ActivityLogTabProps {
  todayKey: string;
  entries: ActivityLogEntry[];
}

export function ActivityLogTab({ todayKey, entries }: ActivityLogTabProps) {
  const { isEn, tr } = useLang();
  const [scope, setScope] = useState<'today' | 'all'>('today');
  const [operatorFilter, setOperatorFilter] = useState<string>('all');
  const [gateFilter, setGateFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const scopedEntries = useMemo(
    () => (scope === 'today' ? entries.filter((e) => e.dateKey === todayKey) : entries),
    [entries, scope, todayKey],
  );

  const operatorCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of scopedEntries) {
      map.set(e.operatorName, (map.get(e.operatorName) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [scopedEntries]);

  const gatesList = useMemo(() => {
    const set = new Set<string>();
    for (const e of scopedEntries) {
      if (e.gate) set.add(e.gate);
    }
    return [...set].sort();
  }, [scopedEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedEntries.filter((e) => {
      if (operatorFilter !== 'all' && e.operatorName !== operatorFilter) return false;
      if (gateFilter !== 'all' && e.gate !== gateFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (q) {
        const hay = `${e.operatorName} ${e.gate} ${e.summaryAr} ${e.summaryEn} ${e.detailAr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedEntries, operatorFilter, gateFilter, categoryFilter, search]);

  const todayCount = useMemo(
    () => entries.filter((e) => e.dateKey === todayKey).length,
    [entries, todayKey],
  );

  const hasFilters =
    operatorFilter !== 'all' ||
    gateFilter !== 'all' ||
    categoryFilter !== 'all' ||
    search.trim().length > 0;

  const handleExportCsv = () => {
    const headers = isEn
      ? ['Date', 'Time', 'Recorded By', 'Gate', 'Category', 'Action', 'Details']
      : ['التاريخ', 'الوقت', 'مسجل بواسطة', 'البوابة', 'القسم', 'العملية', 'التفاصيل'];
    const escapeCell = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filtered.map((e) => [
      e.dateKey,
      e.timeStr,
      e.operatorName,
      translateGateName(e.gate, isEn),
      isEn ? ACTIVITY_CATEGORY_LABELS[e.category].en : ACTIVITY_CATEGORY_LABELS[e.category].ar,
      isEn ? e.summaryEn : e.summaryAr,
      isEn ? e.detailEn : e.detailAr,
    ]);
    const csv = `\uFEFF${[headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-log-${scope === 'today' ? todayKey : 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header + Stats */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-teal-500/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-black text-white">
                {tr('سجل التسجيل (من سجّل ماذا)', 'Activity Log (Who Recorded What)')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr(
                  'كل حركة أو تسجيل من أي بوابة يظهر هنا فوراً باسم الشخص الذي سجّله',
                  'Every entry from every gate appears here immediately with the operator name',
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScope('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                scope === 'today'
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
              }`}
            >
              {tr(`اليوم (${todayCount})`, `Today (${todayCount})`)}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                scope === 'all'
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
              }`}
            >
              {tr(`كل السجل (${entries.length})`, `All (${entries.length})`)}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-300" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Operator quick-filter chips */}
        {operatorCounts.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 ml-1">
              {tr('المسجِّلون:', 'Operators:')}
            </span>
            <button
              type="button"
              onClick={() => setOperatorFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                operatorFilter === 'all'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900/80 text-slate-300 border border-slate-700/80 hover:border-slate-500'
              }`}
            >
              {tr('الكل', 'All')} ({scopedEntries.length})
            </button>
            {operatorCounts.map(([opName, count]) => {
              const active = operatorFilter === opName;
              return (
                <button
                  key={opName}
                  type="button"
                  onClick={() => setOperatorFilter(active ? 'all' : opName)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900/80 text-slate-200 border border-slate-700/80 hover:border-sky-400/50'
                  }`}
                >
                  <UserIcon className="w-3 h-3 opacity-80" />
                  <span>{opName}</span>
                  <span
                    className={`font-mono px-1 rounded text-[10px] ${
                      active ? 'bg-slate-950/20' : 'bg-slate-800 text-teal-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
              isEn ? 'left-3' : 'right-3'
            }`}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('ابحث باسم المسجِّل أو الحركة أو التفاصيل...', 'Search by operator, action, or details...')}
            className={`w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl py-2 text-xs text-white outline-none ${
              isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
            }`}
          />
        </div>
        <select
          value={operatorFilter}
          onChange={(e) => setOperatorFilter(e.target.value)}
          className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
        >
          <option value="all">{tr('كل المسجِّلين', 'All Operators')}</option>
          {operatorCounts.map(([opName]) => (
            <option key={opName} value={opName}>
              {opName}
            </option>
          ))}
        </select>
        <select
          value={gateFilter}
          onChange={(e) => setGateFilter(e.target.value)}
          className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
        >
          <option value="all">{tr('كل البوابات', 'All Gates')}</option>
          {gatesList.map((g) => (
            <option key={g} value={g}>
              {translateGateName(g, isEn)}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
        >
          <option value="all">{tr('كل الأقسام', 'All Categories')}</option>
          {(Object.keys(ACTIVITY_CATEGORY_LABELS) as ActivityCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {isEn ? ACTIVITY_CATEGORY_LABELS[cat].en : ACTIVITY_CATEGORY_LABELS[cat].ar}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setOperatorFilter('all');
              setGateFilter('all');
              setCategoryFilter('all');
              setSearch('');
            }}
            className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{tr('مسح', 'Clear')}</span>
          </button>
        )}
      </div>

      {/* Activity Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            {tr('لا توجد تسجيلات مطابقة للتصفية الحالية.', 'No activity records match the current filter.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs`}>
              <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-bold">{tr('مسجّل باسم', 'Recorded By')}</th>
                  <th className="py-3 px-3 font-bold">{tr('القسم', 'Category')}</th>
                  <th className="py-3 px-3 font-bold">{tr('العملية والتفاصيل', 'Action & Details')}</th>
                  <th className="py-3 px-3 font-bold">{tr('البوابة', 'Gate')}</th>
                  <th className="py-3 px-4 font-bold">{tr('التاريخ والوقت', 'Date & Time')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.slice(0, 200).map((entry) => {
                  const catMeta = ACTIVITY_CATEGORY_LABELS[entry.category];
                  return (
                    <tr key={entry.id} className="hover:bg-slate-800/35 transition">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setOperatorFilter(entry.operatorName)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200 font-bold text-[11px] cursor-pointer"
                          title={tr('عرض كل تسجيلات هذا الشخص', 'Filter by this operator')}
                        >
                          <UserIcon className="w-3 h-3 text-sky-300" />
                          <span>{entry.operatorName}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${catMeta.badgeClass}`}
                        >
                          {isEn ? catMeta.en : catMeta.ar}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-100">
                          {isEn ? entry.summaryEn : entry.summaryAr}
                        </div>
                        {(isEn ? entry.detailEn : entry.detailAr) && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {isEn ? entry.detailEn : entry.detailAr}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                        {translateGateName(entry.gate, isEn)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        <span>{entry.timeStr || '--:--'}</span>
                        {entry.dateKey && (
                          <span className="block text-[10px] text-slate-500">{entry.dateKey}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 200 && (
          <div className="px-4 py-2.5 border-t border-slate-800/80 text-[11px] text-slate-400 text-center">
            {tr(
              `يتم عرض أحدث 200 سجل من أصل ${filtered.length} — استخدم البحث أو التصدير CSV لعرض الباقي.`,
              `Showing latest 200 of ${filtered.length} records — use search or CSV export for more.`,
            )}
          </div>
        )}
      </div>
    </div>
  );
}
