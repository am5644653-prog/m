import { useMemo, useState } from 'react';
import { BarChart3, Clock, Download, ShieldAlert, TrendingUp, Users } from 'lucide-react';
import type { AttendanceRecord, GatePermit, IncidentReport } from '../types';
import { downloadCsv } from '../lib/time';
import { translateGateName, useLang } from '../lib/i18n';

interface AnalyticsPanelProps {
  todayKey: string;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  incidents: IncidentReport[];
  gates: string[];
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function AnalyticsPanel({
  todayKey,
  attendance,
  permits,
  incidents,
  gates,
}: AnalyticsPanelProps) {
  const { isEn, tr } = useLang();
  const [range, setRange] = useState<'week' | 'month'>('week');

  const monthKey = todayKey.slice(0, 7);
  const weekStart = addDays(todayKey, -6);

  const inRange = (dk: string) =>
    range === 'week' ? dk >= weekStart && dk <= todayKey : dk.startsWith(monthKey);

  const stats = useMemo(() => {
    const att = attendance.filter((a) => inRange(a.dateKey));
    const prm = permits.filter((p) => inRange(p.dateKey));
    const inc = incidents.filter((i) => inRange(i.dateKey));

    // Hourly peak distribution (06:00 to 21:00)
    const hoursMap = new Map<number, number>();
    for (let h = 6; h <= 21; h++) hoursMap.set(h, 0);
    att.forEach((a) => {
      const h = parseInt((a.checkInTime || '').slice(0, 2), 10);
      if (!Number.isNaN(h) && h >= 6 && h <= 21) {
        hoursMap.set(h, (hoursMap.get(h) || 0) + 1);
      }
    });
    prm.forEach((p) => {
      const h = parseInt((p.entryTime || '').slice(0, 2), 10);
      if (!Number.isNaN(h) && h >= 6 && h <= 21) {
        hoursMap.set(h, (hoursMap.get(h) || 0) + 1);
      }
    });
    const hours = Array.from(hoursMap.entries()).map(([hour, count]) => ({
      hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      count,
    }));
    const maxHour = Math.max(1, ...hours.map((h) => h.count));
    const peakHour = hours.reduce((best, cur) => (cur.count > best.count ? cur : best), hours[0]);

    // Most delayed departments
    const deptMap = new Map<string, { lateCount: number; totalLateMin: number }>();
    att.forEach((a) => {
      if (!a.isLate) return;
      const key = a.department || (isEn ? 'Other' : 'أخرى');
      const cur = deptMap.get(key) || { lateCount: 0, totalLateMin: 0 };
      cur.lateCount += 1;
      cur.totalLateMin += a.lateMinutes || 0;
      deptMap.set(key, cur);
    });
    const delayedDepts = Array.from(deptMap.entries())
      .map(([dept, d]) => ({
        dept,
        lateCount: d.lateCount,
        avgMin: d.lateCount > 0 ? Math.round(d.totalLateMin / d.lateCount) : 0,
      }))
      .sort((a, b) => b.lateCount - a.lateCount)
      .slice(0, 5);
    const maxLate = Math.max(1, ...delayedDepts.map((d) => d.lateCount));

    // Gate activity comparison
    const gateNames = Array.from(new Set([...gates, ...att.map((a) => a.gate), ...prm.map((p) => p.gate)].filter(Boolean)));
    const gateRows = gateNames
      .map((gate) => {
        const aCount = att.filter((a) => a.gate === gate).length;
        const pCount = prm.filter((p) => p.gate === gate).length;
        const iCount = inc.filter((i) => i.zone === gate).length;
        return { gate, aCount, pCount, iCount, total: aCount + pCount };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
    const maxGate = Math.max(1, ...gateRows.map((g) => g.total));

    // Frequent visitors
    const visMap = new Map<string, { count: number; company: string }>();
    prm.forEach((p) => {
      const name = (p.fullName || '').trim();
      if (!name) return;
      const cur = visMap.get(name) || { count: 0, company: p.companyOrRelation || '' };
      cur.count += 1;
      visMap.set(name, cur);
    });
    const topVisitors = Array.from(visMap.entries())
      .map(([name, v]) => ({ name, count: v.count, company: v.company }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalAtt: att.length,
      totalLate: att.filter((a) => a.isLate).length,
      totalPermits: prm.length,
      totalIncidents: inc.length,
      hours,
      maxHour,
      peakHour,
      delayedDepts,
      maxLate,
      gateRows,
      maxGate,
      topVisitors,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attendance, permits, incidents, gates, range, todayKey, isEn]);

  const handleExportExcel = () => {
    const label = range === 'week' ? `week_${weekStart}_to_${todayKey}` : `month_${monthKey}`;
    downloadCsv(
      `schutz_analytics_${label}.csv`,
      [
        tr('البند', 'Metric'),
        tr('التفاصيل', 'Detail'),
        tr('العدد', 'Count'),
        tr('ملاحظة', 'Note'),
      ],
      [
        [tr('ملخص الفترة', 'Summary'), tr('حضور الموظفين', 'Attendance'), stats.totalAtt, ''],
        [tr('ملخص الفترة', 'Summary'), tr('حالات التأخير', 'Late Check-ins'), stats.totalLate, ''],
        [tr('ملخص الفترة', 'Summary'), tr('إجمالي الزيارات', 'Total Visits'), stats.totalPermits, ''],
        [tr('ملخص الفترة', 'Summary'), tr('البلاغات المسجلة', 'Incidents'), stats.totalIncidents, ''],
        [tr('ساعة الذروة', 'Peak Hour'), stats.peakHour?.label || '', stats.peakHour?.count || 0, ''],
        ...stats.gateRows.map((g) => [
          tr('نشاط البوابات', 'Gate Activity'),
          g.gate,
          g.total,
          `${tr('حضور', 'Att')}: ${g.aCount} | ${tr('زيارات', 'Visits')}: ${g.pCount} | ${tr('بلاغات', 'Inc')}: ${g.iCount}`,
        ]),
        ...stats.delayedDepts.map((d) => [
          tr('الأقسام الأكثر تأخراً', 'Most Delayed Dept'),
          d.dept,
          d.lateCount,
          `${tr('متوسط التأخير', 'Avg late')}: ${d.avgMin} ${tr('دقيقة', 'min')}`,
        ]),
        ...stats.topVisitors.map((v) => [
          tr('الزوار الأكثر تردداً', 'Top Visitor'),
          v.name,
          v.count,
          v.company,
        ]),
      ],
    );
  };

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-5 border border-slate-700/80 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-white">
              {tr('لوحة الإحصائيات والتحليلات', 'Weekly & Monthly Analytics')}
            </h2>
            <p className="text-[11px] text-slate-400">
              {range === 'week'
                ? tr(`آخر 7 أيام (${weekStart} إلى ${todayKey})`, `Last 7 days (${weekStart} to ${todayKey})`)
                : tr(`إحصائيات شهر ${monthKey}`, `Statistics for ${monthKey}`)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-slate-800">
            <button
              type="button"
              onClick={() => setRange('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                range === 'week' ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr('آخر 7 أيام', '7 Days')}
            </button>
            <button
              type="button"
              onClick={() => setRange('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                range === 'month' ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tr('هذا الشهر', 'This Month')}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tr('تصدير Excel', 'Export Excel')}</span>
          </button>
        </div>
      </div>

      {/* Period Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400">{tr('حضور الموظفين', 'Staff Check-ins')}</div>
          <div className="text-xl font-black font-mono tabular-nums text-teal-300 mt-0.5">{stats.totalAtt}</div>
        </div>
        <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400">{tr('حالات التأخير', 'Late Check-ins')}</div>
          <div className="text-xl font-black font-mono tabular-nums text-amber-300 mt-0.5">{stats.totalLate}</div>
        </div>
        <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400">{tr('إجمالي الزيارات', 'Total Visits')}</div>
          <div className="text-xl font-black font-mono tabular-nums text-sky-300 mt-0.5">{stats.totalPermits}</div>
        </div>
        <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3">
          <div className="text-[11px] text-slate-400">{tr('ذروة الدخول', 'Peak Hour')}</div>
          <div className="text-xl font-black font-mono tabular-nums text-white mt-0.5">
            {stats.peakHour && stats.peakHour.count > 0 ? stats.peakHour.label : '—'}
          </div>
        </div>
      </div>

      {/* Peak Entry Hours Bar Chart */}
      <div className="rounded-2xl bg-slate-950/55 border border-slate-800 p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-extrabold text-slate-200 inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-teal-400" />
            <span>{tr('أوقات الذروة (توزيع الدخول حسب الساعة)', 'Peak Entry Hours')}</span>
          </span>
          {stats.peakHour && stats.peakHour.count > 0 && (
            <span className="text-[11px] text-teal-300 font-bold">
              {tr(`الذروة: ${stats.peakHour.label} (${stats.peakHour.count})`, `Peak: ${stats.peakHour.label} (${stats.peakHour.count})`)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5 items-end h-28 pt-2">
          {stats.hours.map((h) => {
            const pct = h.count === 0 ? 4 : Math.max(12, Math.round((h.count / stats.maxHour) * 100));
            const isPeak = stats.peakHour && h.hour === stats.peakHour.hour && h.count > 0;
            return (
              <div key={h.hour} className="flex flex-col items-center justify-end h-full gap-1 min-w-0">
                <span className="text-[9px] font-mono tabular-nums text-slate-400">
                  {h.count > 0 ? h.count : ''}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      isPeak ? 'bg-amber-400' : h.count > 0 ? 'bg-teal-500/80' : 'bg-slate-800/80'
                    }`}
                    style={{ height: `${pct}%` }}
                    title={`${h.label}: ${h.count}`}
                  />
                </div>
                <span className="text-[9px] font-mono text-slate-500">{String(h.hour).padStart(2, '0')}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3-Column Breakdown: Gates, Delayed Departments, Frequent Visitors */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Gate Activity */}
        <div className="rounded-2xl bg-slate-950/55 border border-slate-800 p-3.5 space-y-2.5">
          <h3 className="text-xs font-extrabold text-slate-200 inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
            <span>{tr('مقارنة نشاط البوابات', 'Gate Activity')}</span>
          </h3>
          {stats.gateRows.length === 0 ? (
            <p className="text-[11px] text-slate-500">{tr('لا توجد بيانات في هذه الفترة', 'No data for this period')}</p>
          ) : (
            <div className="space-y-2">
              {stats.gateRows.map((g) => (
                <div key={g.gate} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-200 font-bold truncate">{translateGateName(g.gate, isEn)}</span>
                    <span className="font-mono tabular-nums text-sky-300 shrink-0">{g.total}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{ width: `${Math.max(4, Math.round((g.total / stats.maxGate) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Delayed Departments */}
        <div className="rounded-2xl bg-slate-950/55 border border-slate-800 p-3.5 space-y-2.5">
          <h3 className="text-xs font-extrabold text-slate-200 inline-flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>{tr('الأقسام الأكثر تأخراً', 'Most Delayed Departments')}</span>
          </h3>
          {stats.delayedDepts.length === 0 ? (
            <p className="text-[11px] text-slate-500">{tr('لا توجد حالات تأخير مسجلة', 'No late check-ins recorded')}</p>
          ) : (
            <div className="space-y-2">
              {stats.delayedDepts.map((d) => (
                <div key={d.dept} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <span className="text-slate-200 font-bold truncate">{d.dept}</span>
                    <span className="font-mono tabular-nums text-amber-300 shrink-0">
                      {d.lateCount} · {d.avgMin}{tr('د', 'm')}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${Math.max(8, Math.round((d.lateCount / stats.maxLate) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Frequent Visitors */}
        <div className="rounded-2xl bg-slate-950/55 border border-slate-800 p-3.5 space-y-2.5">
          <h3 className="text-xs font-extrabold text-slate-200 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>{tr('الزوار الأكثر تردداً', 'Most Frequent Visitors')}</span>
          </h3>
          {stats.topVisitors.length === 0 ? (
            <p className="text-[11px] text-slate-500">{tr('لا توجد زيارات في هذه الفترة', 'No visits in this period')}</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {stats.topVisitors.map((v, idx) => (
                <div key={v.name} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-100 truncate">
                      {idx + 1}. {v.name}
                    </div>
                    {v.company && <div className="text-[10px] text-slate-400 truncate">{v.company}</div>}
                  </div>
                  <span className="font-mono tabular-nums font-black text-emerald-300 shrink-0">
                    {v.count}×
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
