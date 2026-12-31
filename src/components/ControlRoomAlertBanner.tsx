import {
  AlertTriangle,
  CheckCircle2,
  ClockAlert,
  KeyRound,
  Radio,
  Siren,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppTab, GatePermit, SecurityKey, SosAlert } from '../types';
import { SOS_CATEGORY_LABELS } from '../types';
import { computeDurationHours, formatDurationAr } from '../lib/time';
import { translateGateName, useLang } from '../lib/i18n';

interface ControlRoomAlertBannerProps {
  todayKey: string;
  nowTimeStr: string;
  workerOvertimeHours: number;
  sosAlerts: SosAlert[];
  permits: GatePermit[];
  keys: SecurityKey[];
  soundEnabled: boolean;
  canManageSos: boolean;
  onToggleSound: () => void;
  onAcknowledgeSos: (alert: SosAlert) => Promise<void>;
  onResolveSos: (alert: SosAlert) => Promise<void>;
  onNavigate: (tab: AppTab) => void;
}

export function ControlRoomAlertBanner({
  todayKey,
  nowTimeStr,
  workerOvertimeHours,
  sosAlerts,
  permits,
  keys,
  soundEnabled,
  canManageSos,
  onToggleSound,
  onAcknowledgeSos,
  onResolveSos,
  onNavigate,
}: ControlRoomAlertBannerProps) {
  const { isEn, tr } = useLang();

  const activeSos = sosAlerts.filter((a) => a.status === 'active' || a.status === 'acknowledged');

  const overstayPermits = permits.filter((p) => {
    if (p.status !== 'inside') return false;
    const hrs = computeDurationHours(p.dateKey, p.entryTime, { dateKey: todayKey, timeStr: nowTimeStr });
    const threshold = p.expectedHours > 0 ? Math.min(p.expectedHours, workerOvertimeHours) : workerOvertimeHours;
    return hrs >= threshold;
  });

  const overdueKeys = keys.filter((k) => {
    if (k.status !== 'checked_out') return false;
    if (!k.checkedOutAt) return false;
    // checkedOutAt may be "YYYY-MM-DD HH:MM" or "HH:MM"
    const matchFull = k.checkedOutAt.match(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/);
    if (matchFull) {
      return computeDurationHours(matchFull[1], matchFull[2], { dateKey: todayKey, timeStr: nowTimeStr }) >= 8;
    }
    const matchTime = k.checkedOutAt.match(/(\d{2}:\d{2})/);
    if (matchTime) {
      return computeDurationHours(todayKey, matchTime[1], { dateKey: todayKey, timeStr: nowTimeStr }) >= 8;
    }
    return false;
  });

  const hasAnyBanner = activeSos.length > 0 || overstayPermits.length > 0 || overdueKeys.length > 0;
  if (!hasAnyBanner && !canManageSos) return null;

  return (
    <div className="no-print max-w-7xl w-full mx-auto px-3 sm:px-4 pt-3 space-y-2">
      {/* Live SOS Emergency Alerts */}
      {activeSos.map((alert) => {
        const isUrgent = alert.status === 'active';
        return (
          <div
            key={alert.id}
            className={`rounded-2xl p-3.5 sm:p-4 border flex flex-wrap items-center justify-between gap-3 ${
              isUrgent
                ? 'pulse-danger bg-red-950/85 border-red-400 shadow-lg shadow-red-950/60'
                : 'bg-amber-950/65 border-amber-400/70'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isUrgent ? 'bg-red-500 text-white' : 'bg-amber-500 text-slate-950'
                }`}
              >
                <Siren className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-black text-white">
                    {isUrgent ? tr('إنذار طوارئ SOS نشط!', 'ACTIVE SOS EMERGENCY!') : tr('جاري التعامل مع إنذار SOS', 'SOS In Progress')}
                  </span>
                  <span className="text-xs font-extrabold text-amber-200">
                    {isEn ? SOS_CATEGORY_LABELS[alert.category].en : SOS_CATEGORY_LABELS[alert.category].ar}
                  </span>
                </div>
                <p className="text-xs text-slate-100 mt-0.5 leading-relaxed">
                  {translateGateName(alert.gate, isEn)} · {alert.guardName} · {alert.timeStr}
                  {alert.note ? ` · ${alert.note}` : ''}
                </p>
                {alert.acknowledgedBy && (
                  <p className="text-[11px] text-amber-200 mt-0.5">
                    {tr('تم الاستلام بواسطة:', 'Acknowledged by:')} {alert.acknowledgedBy}
                  </p>
                )}
              </div>
            </div>

            {canManageSos && (
              <div className="flex items-center gap-2 shrink-0">
                {alert.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => onAcknowledgeSos(alert)}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{tr('جاري الاستجابة', 'Acknowledge')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onResolveSos(alert)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{tr('إنهاء الحالة', 'Mark Resolved')}</span>
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* Compact Auto-Overdue & Sound Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {overstayPermits.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('permits_gates')}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClockAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isEn
                  ? `${overstayPermits.length} overstay visit(s)`
                  : `تأخير خروج: ${overstayPermits.length} زيارة`}
              </span>
              <span className="text-[10px] text-amber-300/80 hidden sm:inline">
                ({overstayPermits[0].fullName}{' '}
                {formatDurationAr(
                  computeDurationHours(overstayPermits[0].dateKey, overstayPermits[0].entryTime, {
                    dateKey: todayKey,
                    timeStr: nowTimeStr,
                  }),
                )}
                )
              </span>
            </button>
          )}
          {overdueKeys.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('handover')}
              className="px-3 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/35 text-orange-200 font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-orange-400" />
              <span>
                {isEn
                  ? `${overdueKeys.length} overdue key(s) >8h`
                  : `مفاتيح متأخرة (+8س): ${overdueKeys.length}`}
              </span>
            </button>
          )}
          {activeSos.length === 0 && overstayPermits.length === 0 && overdueKeys.length === 0 && (
            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-teal-400/70" />
              <span>{tr('لا توجد إنذارات طوارئ أو تأخيرات حالياً', 'No active SOS or overdue alerts')}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
            soundEnabled
              ? 'bg-teal-500/15 border-teal-500/35 text-teal-200 hover:bg-teal-500/25'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
          title={tr('تشغيل أو كتم صوت التنبيهات في غرفة التحكم', 'Toggle Control Room alert sounds')}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundEnabled ? tr('الصوت مفعل', 'Sound On') : tr('الصوت مكتوم', 'Sound Muted')}</span>
        </button>
      </div>
    </div>
  );
}
