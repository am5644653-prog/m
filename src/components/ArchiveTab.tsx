import { useMemo, useState } from 'react';
import { Archive, Download, Search } from 'lucide-react';
import type {
  AttendanceRecord,
  GateHandover,
  GatePermit,
  IncidentReport,
  PatrolRound,
} from '../types';
import {
  GATE_CONDITION_LABELS,
  PATROL_RESULT_LABELS,
  PERMIT_CATEGORY_LABELS,
  PERMIT_STATUS_LABELS,
  ROLE_TYPE_LABELS,
  SEVERITY_LABELS,
} from '../types';
import { downloadCsv, formatMonthAr } from '../lib/time';
import { IncidentPhotoGallery } from './IncidentPhotoPicker';
import { IncidentWhatsAppButton } from './IncidentWhatsAppButton';

interface ArchiveTabProps {
  currentMonthKey: string;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  patrols: PatrolRound[];
  handovers: GateHandover[];
  incidents: IncidentReport[];
}

type ArchiveSection = 'attendance' | 'permits' | 'patrols' | 'handovers' | 'incidents';

export function ArchiveTab({
  currentMonthKey,
  attendance,
  permits,
  patrols,
  handovers,
  incidents,
}: ArchiveTabProps) {
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [section, setSection] = useState<ArchiveSection>('attendance');
  const [search, setSearch] = useState('');

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    attendance.forEach((a) => set.add(a.monthKey));
    permits.forEach((p) => set.add(p.monthKey));
    patrols.forEach((p) => set.add(p.monthKey));
    handovers.forEach((h) => set.add(h.monthKey));
    incidents.forEach((i) => set.add(i.monthKey));
    return Array.from(set).sort().reverse();
  }, [currentMonthKey, attendance, permits, patrols, handovers, incidents]);

  const monthData = useMemo(() => {
    const q = search.trim().toLowerCase();
    const att = attendance.filter(
      (a) =>
        a.monthKey === selectedMonth &&
        (!q || a.personName.toLowerCase().includes(q) || a.department.toLowerCase().includes(q)),
    );
    const prm = permits.filter(
      (p) =>
        p.monthKey === selectedMonth &&
        (!q ||
          p.fullName.toLowerCase().includes(q) ||
          p.companyOrRelation.toLowerCase().includes(q) ||
          p.purpose.toLowerCase().includes(q)),
    );
    const ptr = patrols.filter(
      (p) =>
        p.monthKey === selectedMonth &&
        (!q || p.checkpoint.toLowerCase().includes(q) || p.inspectorName.toLowerCase().includes(q)),
    );
    const hnd = handovers.filter(
      (h) =>
        h.monthKey === selectedMonth &&
        (!q ||
          h.gate.toLowerCase().includes(q) ||
          h.handedOverBy.toLowerCase().includes(q) ||
          h.receivedBy.toLowerCase().includes(q) ||
          h.statusDetails.toLowerCase().includes(q)),
    );
    const inc = incidents.filter(
      (i) =>
        i.monthKey === selectedMonth &&
        (!q || i.title.toLowerCase().includes(q) || i.zone.toLowerCase().includes(q)),
    );
    return { att, prm, ptr, hnd, inc };
  }, [attendance, permits, patrols, handovers, incidents, selectedMonth, search]);

  const handleExport = () => {
    if (section === 'attendance') {
      downloadCsv(
        `archive-attendance-${selectedMonth}.csv`,
        ['التاريخ', 'الاسم', 'القسم', 'الفئة', 'الحضور', 'الانصراف', 'تأخير (د)', 'البوابة'],
        monthData.att.map((a) => [
          a.dateKey,
          a.personName,
          a.department,
          ROLE_TYPE_LABELS[a.roleType],
          a.checkInTime,
          a.checkOutTime || '-',
          a.lateMinutes,
          a.gate,
        ]),
      );
    } else if (section === 'permits') {
      downloadCsv(
        `archive-permits-${selectedMonth}.csv`,
        ['التاريخ', 'النوع', 'الاسم', 'الشركة/الصفة', 'الغرض', 'الدخول', 'الخروج', 'الحالة'],
        monthData.prm.map((p) => [
          p.dateKey,
          PERMIT_CATEGORY_LABELS[p.category],
          p.fullName,
          p.companyOrRelation,
          p.purpose,
          p.entryTime,
          p.exitTime || '-',
          PERMIT_STATUS_LABELS[p.status],
        ]),
      );
    } else if (section === 'patrols') {
      downloadCsv(
        `archive-patrols-${selectedMonth}.csv`,
        ['التاريخ', 'الوقت', 'النقطة', 'المنطقة', 'المفتش', 'النتيجة', 'ملاحظات'],
        monthData.ptr.map((p) => [
          p.dateKey,
          p.timeStr,
          p.checkpoint,
          p.zone,
          p.inspectorName,
          PATROL_RESULT_LABELS[p.result],
          p.notes,
        ]),
      );
    } else if (section === 'handovers') {
      downloadCsv(
        `archive-handovers-${selectedMonth}.csv`,
        ['التاريخ', 'الوقت', 'البوابة', 'الوردية', 'الحالة', 'أحوال البوابة', 'المسلِّم', 'المستلِم', 'العهدة'],
        monthData.hnd.map((h) => [
          h.dateKey,
          h.timeStr,
          h.gate,
          h.shift,
          GATE_CONDITION_LABELS[h.gateCondition],
          h.statusDetails,
          h.handedOverBy,
          h.receivedBy,
          h.custodyItems || '',
        ]),
      );
    } else {
      downloadCsv(
        `archive-incidents-${selectedMonth}.csv`,
        ['التاريخ', 'الوقت', 'العنوان', 'الأهمية', 'المنطقة', 'الوصف', 'الإجراء', 'الحالة'],
        monthData.inc.map((i) => [
          i.dateKey,
          i.timeStr,
          i.title,
          SEVERITY_LABELS[i.severity],
          i.zone,
          i.description,
          i.actionTaken,
          i.status === 'open' ? 'مفتوح' : 'تمت المعالجة',
        ]),
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Month Selector */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-teal-400">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">الأرشيف الشهري والتقارير التاريخية</h2>
            <p className="text-xs text-slate-400 mt-0.5">{formatMonthAr(selectedMonth)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3.5 py-2 text-xs font-mono text-white outline-none"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m} — {formatMonthAr(m)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير CSV للشهر</span>
          </button>
        </div>
      </div>

      {/* Monthly KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400">سجلات الحضور</div>
          <div className="text-2xl font-black font-mono tabular-nums text-white mt-1">
            {monthData.att.length}
          </div>
          <div className="text-[11px] text-amber-400 mt-0.5 tabular-nums">
            {monthData.att.filter((a) => a.isLate).length} حالة تأخير
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400">تصاريح الحركة</div>
          <div className="text-2xl font-black font-mono tabular-nums text-sky-400 mt-1">
            {monthData.prm.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {monthData.prm.filter((p) => p.category === 'worker').length} عامل ومقاول
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400">الجولات الأمنية</div>
          <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-1">
            {monthData.ptr.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {monthData.ptr.filter((p) => p.result === 'issue').length} ملاحظة مفتوحة
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <div className="text-xs text-slate-400">البلاغات والملاحظات</div>
          <div className="text-2xl font-black font-mono tabular-nums text-amber-300 mt-1">
            {monthData.inc.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {monthData.inc.filter((i) => i.status === 'resolved').length} تمت معالجتها
          </div>
        </div>
      </div>

      {/* Section tabs + table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { id: 'attendance', label: `الحضور (${monthData.att.length})` },
                { id: 'permits', label: `البوابات (${monthData.prm.length})` },
                { id: 'patrols', label: `التفقدات (${monthData.ptr.length})` },
                { id: 'handovers', label: `التسليم والتسلم (${monthData.hnd.length})` },
                { id: 'incidents', label: `البلاغات (${monthData.inc.length})` },
              ] as Array<{ id: ArchiveSection; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  section === s.id ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث داخل الأرشيف..."
              className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white outline-none w-52"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {section === 'attendance' && (
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-3">الاسم</th>
                  <th className="py-3 px-3">القسم</th>
                  <th className="py-3 px-3">الحضور</th>
                  <th className="py-3 px-3">الانصراف</th>
                  <th className="py-3 px-4">التأخير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthData.att.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      لا توجد سجلات حضور في هذا الشهر.
                    </td>
                  </tr>
                ) : (
                  monthData.att.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">{a.dateKey}</td>
                      <td className="py-3 px-3 font-bold text-slate-100">{a.personName}</td>
                      <td className="py-3 px-3 text-slate-400">{a.department}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-teal-300">{a.checkInTime}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-300">{a.checkOutTime || '—'}</td>
                      <td className="py-3 px-4 tabular-nums">
                        {a.isLate ? (
                          <span className="text-amber-400 font-bold">{a.lateMinutes} د</span>
                        ) : (
                          <span className="text-emerald-400">منضبط</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {section === 'permits' && (
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-3">الاسم / الشركة</th>
                  <th className="py-3 px-3">النوع</th>
                  <th className="py-3 px-3">الغرض</th>
                  <th className="py-3 px-3">التوقيت</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthData.prm.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      لا توجد تصاريح في هذا الشهر.
                    </td>
                  </tr>
                ) : (
                  monthData.prm.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">{p.dateKey}</td>
                      <td className="py-3 px-3 font-bold text-slate-100">
                        {p.fullName}
                        <span className="text-slate-400 font-normal">
                          {p.companyOrRelation ? ` · ${p.companyOrRelation}` : ''}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">{PERMIT_CATEGORY_LABELS[p.category]}</td>
                      <td className="py-3 px-3 text-slate-400">{p.purpose}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-300">
                        {p.entryTime} {p.exitTime ? `← ${p.exitTime}` : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{PERMIT_STATUS_LABELS[p.status]}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {section === 'patrols' && (
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">التاريخ والوقت</th>
                  <th className="py-3 px-3">النقطة</th>
                  <th className="py-3 px-3">المنطقة</th>
                  <th className="py-3 px-3">المفتش</th>
                  <th className="py-3 px-4">النتيجة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthData.ptr.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      لا توجد تفقدات أمنية في هذا الشهر.
                    </td>
                  </tr>
                ) : (
                  monthData.ptr.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                        {p.dateKey} · {p.timeStr}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-100">{p.checkpoint}</td>
                      <td className="py-3 px-3 text-slate-400">{p.zone}</td>
                      <td className="py-3 px-3 text-slate-300">{p.inspectorName}</td>
                      <td className="py-3 px-4 text-emerald-400">{PATROL_RESULT_LABELS[p.result]}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {section === 'handovers' && (
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">التاريخ والوقت</th>
                  <th className="py-3 px-3">البوابة والوردية</th>
                  <th className="py-3 px-3">الحالة</th>
                  <th className="py-3 px-3">أحوال البوابة</th>
                  <th className="py-3 px-4">المسلِّم ← المستلِم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthData.hnd.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      لا توجد سجلات تسليم واستلام في هذا الشهر.
                    </td>
                  </tr>
                ) : (
                  monthData.hnd.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        {h.dateKey} · {h.timeStr}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-100">{h.gate}</div>
                        <div className="text-[11px] text-slate-400">{h.shift}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={
                            h.gateCondition === 'issue'
                              ? 'text-red-400 font-bold'
                              : h.gateCondition === 'warning'
                                ? 'text-amber-300 font-bold'
                                : 'text-emerald-400 font-bold'
                          }
                        >
                          {GATE_CONDITION_LABELS[h.gateCondition]}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300 max-w-xs">{h.statusDetails}</td>
                      <td className="py-3 px-4 text-slate-200 whitespace-nowrap">
                        {h.handedOverBy} ← {h.receivedBy}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {section === 'incidents' && (
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-3">العنوان</th>
                  <th className="py-3 px-3">الأهمية</th>
                  <th className="py-3 px-3">المنطقة</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {monthData.inc.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      لا توجد بلاغات في هذا الشهر.
                    </td>
                  </tr>
                ) : (
                  monthData.inc.map((i) => (
                    <tr key={i.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                        {i.dateKey} · {i.timeStr}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-100">
                        <div>{i.title}</div>
                        <IncidentPhotoGallery photoUrls={i.photoUrls} compact />
                      </td>
                      <td
                        className={`py-3 px-3 font-bold ${
                          i.severity === 'critical'
                            ? 'text-red-400'
                            : i.severity === 'high'
                              ? 'text-amber-300'
                              : i.severity === 'medium'
                                ? 'text-sky-300'
                                : 'text-slate-300'
                        }`}
                      >
                        {SEVERITY_LABELS[i.severity]}
                      </td>
                      <td className="py-3 px-3 text-slate-400">{i.zone}</td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{i.status === 'open' ? 'مفتوح' : 'تمت المعالجة'}</span>
                          <IncidentWhatsAppButton incident={i} compact />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
