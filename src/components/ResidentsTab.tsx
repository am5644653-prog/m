import { useMemo, useState } from 'react';
import { Home, Plane } from 'lucide-react';
import type { ResidentLog, ResidentMovementType, ResidentType } from '../types';
import { HousingDirectoryView } from './HousingDirectoryView';
import {
  ResidentMovementView,
  type ResidentMovementFormPayload,
} from './ResidentMovementView';

export interface ResidentFormPayload {
  fullName: string;
  residentType: ResidentType;
  unitOrDept: string;
  phone: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleColor: string;
  stickerNumber: string;
  notes: string;
}

interface ResidentsTabProps {
  todayKey: string;
  nowTimeStr: string;
  isAdmin: boolean;
  canEdit: boolean;
  residentLogs: ResidentLog[];
  onAddResidentLog: (payload: ResidentMovementFormPayload) => Promise<void>;
  onMarkResidentReturned: (log: ResidentLog) => Promise<void>;
  onDeleteResidentLog: (log: ResidentLog) => void;
  onJumpToVehicleRegistry: (prefill: { fullName: string; unitOrDept: string }) => void;
}

type ResidentsSubTab = 'housing' | 'movement';

export function ResidentsTab({
  todayKey,
  nowTimeStr,
  isAdmin,
  canEdit,
  residentLogs,
  onAddResidentLog,
  onMarkResidentReturned,
  onDeleteResidentLog,
  onJumpToVehicleRegistry,
}: ResidentsTabProps) {
  const [subTab, setSubTab] = useState<ResidentsSubTab>('housing');
  const [movementPrefill, setMovementPrefill] = useState<{
    residentName: string;
    buildingApt: string;
    movementType: ResidentMovementType;
  } | null>(null);

  const activeOutCount = useMemo(
    () => residentLogs.filter((l) => l.status === 'out').length,
    [residentLogs],
  );

  return (
    <div className="space-y-5">
      {/* Clean 2-tab switcher strictly focused on Residents */}
      <div className="glass-panel rounded-2xl p-1.5 border border-slate-800 inline-flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setSubTab('housing')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'housing'
              ? 'bg-teal-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>دليل المقيمين (43)</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('movement')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'movement'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Plane className="w-4 h-4" />
          <span>خروج وسفر المقيمين</span>
          {activeOutCount > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                subTab === 'movement'
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {activeOutCount}
            </span>
          )}
        </button>
      </div>

      {subTab === 'housing' ? (
        <HousingDirectoryView
          canEdit={canEdit}
          activeLogs={residentLogs.filter((l) => l.status === 'out')}
          onQuickMovement={(prefill) => {
            setMovementPrefill(prefill);
            setSubTab('movement');
          }}
          onRegisterVehicle={(prefill) => onJumpToVehicleRegistry(prefill)}
        />
      ) : (
        <ResidentMovementView
          todayKey={todayKey}
          nowTimeStr={nowTimeStr}
          isAdmin={isAdmin}
          canEditTime={canEdit}
          logs={residentLogs}
          initialPrefill={movementPrefill}
          onClearPrefill={() => setMovementPrefill(null)}
          onAddLog={onAddResidentLog}
          onMarkReturned={onMarkResidentReturned}
          onDeleteLog={onDeleteResidentLog}
        />
      )}
    </div>
  );
}
