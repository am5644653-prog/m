import { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Radio, Save, Settings, ShieldCheck, Trash2, UserPlus, Users, X } from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  VALIDATION,
  type CampusSettings,
  type ControlRoomAccessDoc,
  type ControlRoomAccessMode,
  type ControlRoomAccessRole,
  type MemberDoc,
  type MemberRole,
  type TeamProfile,
} from '../types';
import { COMPANY_SECURITY_LIST, POLICE_SERVICE_LIST } from '../lib/defaultSecurity';

interface AdminTabProps {
  settings: CampusSettings;
  members: MemberDoc[];
  controlRoomAccess: ControlRoomAccessDoc[];
  teamProfiles: TeamProfile[];
  onSaveSettings: (next: Omit<CampusSettings, 'updatedByUid' | 'updatedAt'>) => Promise<void>;
  onUpdateControlRoomPolicy?: (
    patch: Partial<
      Pick<
        CampusSettings,
        | 'controlRoomAccessMode'
        | 'controlRoomCanEditTime'
        | 'controlRoomCanBroadcast'
        | 'controlRoomCanManageSos'
      >
    >,
  ) => Promise<void>;
  onSaveMember: (member: {
    uid: string;
    email: string;
    displayName: string;
    role: MemberRole;
    gate: string;
    shift: string;
    phone: string;
    active: boolean;
  }) => Promise<void>;
  onToggleMemberActive: (member: MemberDoc) => Promise<void>;
  onDeleteMember: (member: MemberDoc) => void;
  onSaveControlRoomAccess: (entry: {
    email: string;
    displayName: string;
    role: ControlRoomAccessRole;
  }) => Promise<void>;
  onToggleControlRoomAccess: (entry: ControlRoomAccessDoc) => Promise<void>;
  onChangeControlRoomRole: (entry: ControlRoomAccessDoc, role: ControlRoomAccessRole) => Promise<void>;
  onDeleteControlRoomAccess: (entry: ControlRoomAccessDoc) => void;
  onAddTeamProfile: (profile: {
    fullName: string;
    username: string;
    roleLabel: string;
    gate: string;
    shift: string;
    phone: string;
  }) => Promise<void>;
  onUpdateTeamProfile: (
    profile: TeamProfile,
    next: {
      fullName: string;
      roleLabel: string;
      gate: string;
      shift: string;
      phone?: string;
    },
  ) => Promise<void>;
  onDeleteTeamProfile: (profile: TeamProfile) => void;
}

export function AdminTab({
  settings,
  members,
  controlRoomAccess,
  teamProfiles,
  onSaveSettings,
  onUpdateControlRoomPolicy,
  onSaveMember,
  onToggleMemberActive,
  onDeleteMember,
  onSaveControlRoomAccess,
  onToggleControlRoomAccess,
  onChangeControlRoomRole,
  onDeleteControlRoomAccess,
  onAddTeamProfile,
  onUpdateTeamProfile,
  onDeleteTeamProfile,
}: AdminTabProps) {
  const [schoolNameAr, setSchoolNameAr] = useState(settings.schoolNameAr);
  const [schoolNameEn, setSchoolNameEn] = useState(settings.schoolNameEn);
  const [lateThreshold, setLateThreshold] = useState(settings.lateThreshold);
  const [overtimeHours, setOvertimeHours] = useState(settings.workerOvertimeHours);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [emergencyPhone, setEmergencyPhone] = useState(settings.emergencyPhone);
  const [gatesText, setGatesText] = useState(settings.gates.join('\n'));
  const [shiftsText, setShiftsText] = useState(settings.shifts.join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSchoolNameAr(settings.schoolNameAr);
    setSchoolNameEn(settings.schoolNameEn);
    setLateThreshold(settings.lateThreshold);
    setOvertimeHours(settings.workerOvertimeHours);
    setWhatsappNumber(settings.whatsappNumber);
    setEmergencyPhone(settings.emergencyPhone);
    setGatesText(settings.gates.join('\n'));
    setShiftsText(settings.shifts.join('\n'));
    setPGate((prev) => (settings.gates.includes(prev) ? prev : settings.gates[0] || 'البوابة الرئيسية'));
    setPShift((prev) => (settings.shifts.includes(prev) ? prev : settings.shifts[0] || 'الوردية الصباحية (07:00 - 15:00)'));
    setMGate((prev) => (settings.gates.includes(prev) ? prev : settings.gates[0] || 'البوابة الرئيسية'));
    setMShift((prev) => (settings.shifts.includes(prev) ? prev : settings.shifts[0] || 'الوردية الصباحية (07:00 - 15:00)'));
  }, [settings]);

  // Control Room Email Allowlist Form (no UID needed)
  const [crEmail, setCrEmail] = useState('');
  const [crName, setCrName] = useState('');
  const [crRole, setCrRole] = useState<ControlRoomAccessRole>('control_room');
  const [savingCr, setSavingCr] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const accessMode: ControlRoomAccessMode = settings.controlRoomAccessMode ?? 'any_google';
  const canEditTimePerm = settings.controlRoomCanEditTime ?? true;
  const canBroadcastPerm = settings.controlRoomCanBroadcast ?? true;
  const canManageSosPerm = settings.controlRoomCanManageSos ?? true;

  const handlePolicyPatch = async (
    patch: Partial<
      Pick<
        CampusSettings,
        | 'controlRoomAccessMode'
        | 'controlRoomCanEditTime'
        | 'controlRoomCanBroadcast'
        | 'controlRoomCanManageSos'
      >
    >,
  ) => {
    if (!onUpdateControlRoomPolicy || savingPolicy) return;
    setSavingPolicy(true);
    try {
      await onUpdateControlRoomPolicy(patch);
    } finally {
      setSavingPolicy(false);
    }
  };

  // Add Authorized Google Member Form
  const [mUid, setMUid] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState<MemberRole>('guard');
  const [mGate, setMGate] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [mShift, setMShift] = useState(settings.shifts[0] || 'الوردية الصباحية (07:00 - 15:00)');
  const [mPhone, setMPhone] = useState('');
  const [savingMember, setSavingMember] = useState(false);

  // Add Operational Team Profile Form
  const [pName, setPName] = useState('');
  const [pUsername, setPUsername] = useState('');
  const [pRoleLabel, setPRoleLabel] = useState('أمن بوابة');
  const [pGate, setPGate] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [pShift, setPShift] = useState(settings.shifts[0] || 'الوردية الصباحية (07:00 - 15:00)');
  const [pPhone, setPPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Inline edit state for team profiles
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editPName, setEditPName] = useState('');
  const [editPRole, setEditPRole] = useState('');
  const [editPGate, setEditPGate] = useState('');
  const [editPShift, setEditPShift] = useState('');
  const [savingEditProfile, setSavingEditProfile] = useState(false);

  const startEditProfile = (tp: TeamProfile) => {
    setEditingProfileId(tp.id);
    setEditPName(tp.fullName);
    setEditPRole(tp.roleLabel);
    setEditPGate(tp.gate);
    setEditPShift(tp.shift);
  };

  const handleSaveEditProfile = async (tp: TeamProfile) => {
    if (editPName.trim().length < 2 || editPRole.trim().length < 2) return;
    setSavingEditProfile(true);
    try {
      await onUpdateTeamProfile(tp, {
        fullName: editPName.trim(),
        roleLabel: editPRole.trim(),
        gate: editPGate,
        shift: editPShift,
      });
      setEditingProfileId(null);
    } catch {
      // Error surfaced via toast & console logging in parent handler
    } finally {
      setSavingEditProfile(false);
    }
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const gates = gatesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, VALIDATION.maxGates);
    const shifts = shiftsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, VALIDATION.maxShifts);

    if (gates.length === 0 || shifts.length === 0) return;
    setSavingSettings(true);
    try {
      await onSaveSettings({
        orgId: settings.orgId,
        schoolNameAr,
        schoolNameEn,
        lateThreshold,
        workerOvertimeHours: overtimeHours,
        whatsappNumber,
        emergencyPhone,
        gates,
        shifts,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mUid.trim() || !mEmail.trim() || !mName.trim()) return;
    setSavingMember(true);
    try {
      await onSaveMember({
        uid: mUid.trim(),
        email: mEmail.trim(),
        displayName: mName.trim(),
        role: mRole,
        gate: mGate,
        shift: mShift,
        phone: mPhone.trim(),
        active: true,
      });
      setMUid('');
      setMEmail('');
      setMName('');
      setMPhone('');
    } catch {
      // Error surfaced via toast & console logging in parent handler
    } finally {
      setSavingMember(false);
    }
  };

  const handleControlRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crEmail.trim() || !crName.trim()) return;
    setSavingCr(true);
    try {
      await onSaveControlRoomAccess({
        email: crEmail.trim(),
        displayName: crName.trim(),
        role: crRole,
      });
      setCrEmail('');
      setCrName('');
      setCrRole('control_room');
    } catch {
      // Error surfaced via toast & console logging in parent handler
    } finally {
      setSavingCr(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pUsername.trim()) return;
    setSavingProfile(true);
    try {
      await onAddTeamProfile({
        fullName: pName,
        username: pUsername,
        roleLabel: pRoleLabel,
        gate: pGate,
        shift: pShift,
        phone: pPhone,
      });
      setPName('');
      setPUsername('');
      setPPhone('');
    } catch {
      // Error surfaced via toast & console logging in parent handler
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Campus Settings */}
      <form onSubmit={handleSettingsSubmit} className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5 text-amber-300">
            <Settings className="w-5 h-5" />
            <div>
              <h2 className="text-base font-extrabold text-white">إعدادات النظام والمدرسة</h2>
              <p className="text-xs text-slate-400">تؤثر مباشرة على التنبيهات والتقارير الرسمية المطبوعة</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المدرسة (عربي)</label>
            <input
              type="text"
              required
              maxLength={120}
              value={schoolNameAr}
              onChange={(e) => setSchoolNameAr(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المدرسة (إنجليزي)</label>
            <input
              type="text"
              required
              maxLength={120}
              value={schoolNameEn}
              onChange={(e) => setSchoolNameEn(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none text-left"
              dir="ltr"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">وقت مرجعي احتياطي</label>
              <input
                type="time"
                required
                value={lateThreshold}
                onChange={(e) => setLateThreshold(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">تنبيه العمال (س)</label>
              <input
                type="number"
                min={1}
                max={24}
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(parseInt(e.target.value, 10) || 4)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">رقم واتساب التقارير (اختياري)</label>
            <input
              type="tel"
              maxLength={24}
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="2010XXXXXXXX"
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none text-left"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">هاتف الطوارئ الداخلي</label>
            <input
              type="tel"
              maxLength={24}
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="اختياري"
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none text-left"
              dir="ltr"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              قائمة البوابات (بوابة في كل سطر — حتى 10)
            </label>
            <textarea
              rows={4}
              value={gatesText}
              onChange={(e) => setGatesText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-sky-300 mb-1">
              قائمة الورديات وأوقات البداية (وردية في كل سطر — حتى 6)
            </label>
            <textarea
              rows={4}
              value={shiftsText}
              onChange={(e) => setShiftsText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              يُحتسب التأخير تلقائياً حسب وقت بداية كل وردية المكتوب داخل اسمها (مثال: الوردية الصباحية (07:00 - 15:00)) بدون موعد عام.
            </p>
          </div>
        </div>
      </form>

      {/* 2. Operational Shift Roster (Team Profiles) */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-2.5 text-teal-300">
          <Users className="w-5 h-5" />
          <div>
            <h2 className="text-base font-extrabold text-white">دليل فريق الورديات ونقاط الحراسة</h2>
            <p className="text-xs text-slate-400">تُستخدم هذه الأسماء في قائمة تبديل الضابط المناوب على أجهزة البوابات</p>
          </div>
        </div>

        {/* Built-in Reference Lists: Company Security & Police Service */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/25 grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-xl border border-amber-500/25 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-amber-300">
                أمن الشركة ({COMPANY_SECURITY_LIST.length} أفراد)
              </h3>
              <span className="text-[10px] text-slate-400">اضغط للاختيار السريع</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMPANY_SECURITY_LIST.map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => {
                    setPName(p.fullName);
                    setPUsername(p.username);
                    setPRoleLabel(p.roleLabel);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400/50 text-[11px] font-bold text-slate-100 cursor-pointer transition"
                >
                  <span className="text-[10px] font-mono text-amber-300">{p.num}</span>
                  <span>{p.fullName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/25 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-indigo-300">
                خدمة الشرطة ({POLICE_SERVICE_LIST.length} أفراد)
              </h3>
              <span className="text-[10px] text-slate-400">اضغط للاختيار السريع</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POLICE_SERVICE_LIST.map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => {
                    setPName(p.fullName);
                    setPUsername(p.username);
                    setPRoleLabel(p.roleLabel);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-500/20 border border-slate-700 hover:border-indigo-400/50 text-[11px] font-bold text-slate-100 cursor-pointer transition"
                >
                  <span className="text-[10px] font-mono text-indigo-300">{p.num}</span>
                  <span>{p.fullName}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="p-4 border-b border-slate-800/80 bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={pName}
            onChange={(e) => setPName(e.target.value)}
            placeholder="الاسم الكامل *"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <input
            type="text"
            required
            minLength={1}
            maxLength={40}
            pattern="[a-zA-Z0-9._-]+"
            title="حروف إنجليزية وأرقام و _ أو - أو . فقط"
            value={pUsername}
            onChange={(e) => setPUsername(e.target.value)}
            placeholder="المعرف (مثال: gate3)"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none text-left"
            dir="ltr"
          />
          <input
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={pRoleLabel}
            onChange={(e) => setPRoleLabel(e.target.value)}
            placeholder="المسمى الوظيفي"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <select
            value={pGate}
            onChange={(e) => setPGate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            {settings.gates.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={pShift}
            onChange={(e) => setPShift(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            {settings.shifts.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={savingProfile}
            className="py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{savingProfile ? 'حفظ...' : 'إضافة للفريق'}</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">الاسم</th>
                <th className="py-3 px-3">المعرف</th>
                <th className="py-3 px-3">المسمى</th>
                <th className="py-3 px-3">البوابة</th>
                <th className="py-3 px-3">الوردية</th>
                <th className="py-3 px-4 text-left">إدارة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {teamProfiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    لا توجد ملفات ورديات مسجلة بعد.
                  </td>
                </tr>
              ) : (
                teamProfiles.map((tp) => {
                  const isEditing = editingProfileId === tp.id;
                  return (
                    <tr key={tp.id} className="hover:bg-slate-800/35">
                      <td className="py-3 px-4 font-bold text-slate-100">
                        {isEditing ? (
                          <input
                            type="text"
                            minLength={2}
                            maxLength={120}
                            value={editPName}
                            onChange={(e) => setEditPName(e.target.value)}
                            className="w-full min-w-[130px] bg-slate-950 border border-amber-400/70 rounded-lg px-2 py-1 text-xs text-white outline-none"
                          />
                        ) : (
                          tp.fullName
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-teal-300">{tp.username}</td>
                      <td className="py-3 px-3 text-slate-300">
                        {isEditing ? (
                          <input
                            type="text"
                            minLength={2}
                            maxLength={80}
                            autoFocus
                            value={editPRole}
                            onChange={(e) => setEditPRole(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveEditProfile(tp);
                              } else if (e.key === 'Escape') {
                                setEditingProfileId(null);
                              }
                            }}
                            placeholder="المسمى الوظيفي"
                            className="w-full min-w-[120px] bg-slate-950 border border-amber-400/70 rounded-lg px-2 py-1 text-xs text-white outline-none"
                          />
                        ) : (
                          tp.roleLabel
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {isEditing ? (
                          <select
                            value={editPGate}
                            onChange={(e) => setEditPGate(e.target.value)}
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white outline-none"
                          >
                            {settings.gates.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        ) : (
                          tp.gate
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {isEditing ? (
                          <select
                            value={editPShift}
                            onChange={(e) => setEditPShift(e.target.value)}
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white outline-none"
                          >
                            {settings.shifts.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        ) : (
                          tp.shift
                        )}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={savingEditProfile}
                              onClick={() => void handleSaveEditProfile(tp)}
                              className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/15 disabled:opacity-50 cursor-pointer"
                              title="حفظ التعديل"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={savingEditProfile}
                              onClick={() => setEditingProfileId(null)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
                              title="إلغاء"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditProfile(tp)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                              title="تعديل المسمى الوظيفي والبيانات"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTeamProfile(tp)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Control Room Email Allowlist (Easy — Email Only, No UID Needed) */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-teal-500/35">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-2.5 text-teal-300">
          <Radio className="w-5 h-5" />
          <div>
            <h2 className="text-base font-extrabold text-white">وضع الدخول وصلاحيات غرفة التحكم</h2>
            <p className="text-xs text-slate-400">
              تحكم فوراً في من يمكنه دخول غرفة التحكم وصلاحيات المشغّلين داخلها — يُحفظ التغيير مباشرة
            </p>
          </div>
        </div>

        {/* Live Access Mode & Operator Permissions */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/35 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-200">وضع الدخول لغرفة التحكم</span>
              {savingPolicy && (
                <span className="text-[11px] font-bold text-teal-300 animate-pulse">جاري الحفظ...</span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={savingPolicy || !onUpdateControlRoomPolicy}
                onClick={() => handlePolicyPatch({ controlRoomAccessMode: 'any_google' })}
                className={`p-3 rounded-xl border text-right transition cursor-pointer disabled:opacity-60 flex items-start gap-2.5 ${
                  accessMode === 'any_google'
                    ? 'border-teal-400 bg-teal-500/15 ring-1 ring-teal-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                    accessMode === 'any_google'
                      ? 'bg-teal-400 border-teal-400 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-white">مفتوح — أي بريد Google موثّق</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">
                    يسمح لأي حساب Google موثّق (غير موقوف) بدخول غرفة التحكم
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={savingPolicy || !onUpdateControlRoomPolicy}
                onClick={() => handlePolicyPatch({ controlRoomAccessMode: 'allowlist_only' })}
                className={`p-3 rounded-xl border text-right transition cursor-pointer disabled:opacity-60 flex items-start gap-2.5 ${
                  accessMode === 'allowlist_only'
                    ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                    accessMode === 'allowlist_only'
                      ? 'bg-amber-400 border-amber-400 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-white">مقيّد — القائمة المضافة أدناه فقط</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">
                    يمنع دخول أي بريد غير مضاف في جدول المصرح لهم أو المدراء
                  </span>
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800/70">
            <span className="block text-xs font-extrabold text-slate-200">
              صلاحيات مشغّلي غرفة التحكم (غير المدراء)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={savingPolicy || !onUpdateControlRoomPolicy}
                onClick={() => handlePolicyPatch({ controlRoomCanEditTime: !canEditTimePerm })}
                className={`p-3 rounded-xl border text-right transition cursor-pointer disabled:opacity-60 flex items-start gap-2.5 ${
                  canEditTimePerm
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                    canEditTimePerm
                      ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-white">تعديل الأوقات يدوياً</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {canEditTimePerm ? 'مسموح حالياً' : 'موقوف حالياً'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={savingPolicy || !onUpdateControlRoomPolicy}
                onClick={() => handlePolicyPatch({ controlRoomCanBroadcast: !canBroadcastPerm })}
                className={`p-3 rounded-xl border text-right transition cursor-pointer disabled:opacity-60 flex items-start gap-2.5 ${
                  canBroadcastPerm
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                    canBroadcastPerm
                      ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-white">نشر التعليمات الفورية للبوابات</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {canBroadcastPerm ? 'مسموح حالياً' : 'موقوف حالياً'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={savingPolicy || !onUpdateControlRoomPolicy}
                onClick={() => handlePolicyPatch({ controlRoomCanManageSos: !canManageSosPerm })}
                className={`p-3 rounded-xl border text-right transition cursor-pointer disabled:opacity-60 flex items-start gap-2.5 ${
                  canManageSosPerm
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                    canManageSosPerm
                      ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-white">استلام وإنهاء إنذارات الطوارئ SOS</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {canManageSosPerm ? 'مسموح حالياً' : 'موقوف حالياً'}
                  </span>
                </span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              حسابات <span className="text-teal-300 font-bold">مدير أمن كامل (Admin)</span> تحتفظ دائماً بكل الصلاحيات بما فيها الإعدادات والحذف وإدارة الحسابات.
            </p>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-slate-800/80 bg-slate-950/20">
          <h3 className="text-xs font-extrabold text-white">القائمة المضافة لغرفة التحكم (بالإيميل فقط)</h3>
          <p className="text-[11px] text-slate-400">
            أضف بريد Google لأي شخص لمنحه دخولاً دائماً عند تفعيل الوضع المقيّد أو ترقيته إلى مدير أمن كامل
          </p>
        </div>

        <form
          onSubmit={handleControlRoomSubmit}
          className="p-4 border-b border-slate-800/80 bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          <input
            type="email"
            required
            maxLength={120}
            value={crEmail}
            onChange={(e) => setCrEmail(e.target.value)}
            placeholder="بريد Google الإلكتروني *"
            className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none text-left"
            dir="ltr"
          />
          <input
            type="text"
            required
            maxLength={120}
            value={crName}
            onChange={(e) => setCrName(e.target.value)}
            placeholder="اسم الشخص *"
            className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <select
            value={crRole}
            onChange={(e) => setCrRole(e.target.value as ControlRoomAccessRole)}
            className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            <option value="control_room">غرفة التحكم فقط (بدون حذف)</option>
            <option value="admin">مدير أمن كامل (Admin)</option>
          </select>
          <button
            type="submit"
            disabled={savingCr}
            className="py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{savingCr ? 'جاري الإضافة...' : 'إضافة لغرفة التحكم'}</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">الاسم والبريد</th>
                <th className="py-3 px-3">الصلاحية</th>
                <th className="py-3 px-3">الحالة</th>
                <th className="py-3 px-4 text-left">إدارة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {BOOTSTRAPPED_ADMIN_EMAILS.map((email) => (
                <tr key={email} className="bg-teal-500/5">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-100">مدير النظام الأساسي</div>
                    <div className="text-[11px] text-teal-300 font-mono text-left inline-block" dir="ltr">
                      {email}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-teal-300 font-bold">مدير أمن كامل</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">مفعل تلقائياً</td>
                  <td className="py-3 px-4 text-left text-[11px] text-slate-500">ثابت</td>
                </tr>
              ))}
              {controlRoomAccess.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-5 text-center text-slate-400">
                    لم تتم إضافة إيميلات إضافية بعد. أضف أي بريد Google أعلاه للسماح له بدخول غرفة التحكم.
                  </td>
                </tr>
              ) : (
                controlRoomAccess.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-100">{entry.displayName}</div>
                      <div className="text-[11px] text-slate-400 font-mono text-left inline-block" dir="ltr">
                        {entry.email}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={entry.role}
                        onChange={(e) =>
                          onChangeControlRoomRole(entry, e.target.value as ControlRoomAccessRole)
                        }
                        className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 outline-none"
                      >
                        <option value="control_room">غرفة التحكم (بدون حذف)</option>
                        <option value="admin">مدير أمن كامل</option>
                      </select>
                    </td>
                    <td className="py-3 px-3">
                      <span className={entry.active ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                        {entry.active ? 'مفعل' : 'موقوف'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleControlRoomAccess(entry)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          {entry.active ? 'إيقاف' : 'تفعيل'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteControlRoomAccess(entry)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          title="إزالة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Authorized Google Accounts (Cloud RBAC by UID) */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-2.5 text-emerald-400">
          <ShieldCheck className="w-5 h-5" />
          <div>
            <h2 className="text-base font-extrabold text-white">حسابات Google المصرح لها بالدخول السحابي</h2>
            <p className="text-xs text-slate-400">
              عند تسجيل دخول أي موظف لأول مرة سيظهر له معرف الحساب (UID) لإضافته هنا وتفعيل وصوله للبوابة
            </p>
          </div>
        </div>

        <form onSubmit={handleMemberSubmit} className="p-4 border-b border-slate-800/80 bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            type="text"
            required
            maxLength={128}
            value={mUid}
            onChange={(e) => setMUid(e.target.value)}
            placeholder="معرف الحساب (UID) *"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none text-left"
            dir="ltr"
          />
          <input
            type="email"
            required
            maxLength={180}
            value={mEmail}
            onChange={(e) => setMEmail(e.target.value)}
            placeholder="البريد الإلكتروني Google *"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none text-left"
            dir="ltr"
          />
          <input
            type="text"
            required
            maxLength={120}
            value={mName}
            onChange={(e) => setMName(e.target.value)}
            placeholder="اسم الموظف *"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          />
          <select
            value={mRole}
            onChange={(e) => setMRole(e.target.value as MemberRole)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            <option value="guard">ضابط بوابة (Guard)</option>
            <option value="supervisor">مشرف وردية (Supervisor)</option>
            <option value="admin">مدير أمن (Admin)</option>
          </select>
          <select
            value={mGate}
            onChange={(e) => setMGate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            {settings.gates.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={mShift}
            onChange={(e) => setMShift(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
          >
            {settings.shifts.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="tel"
            maxLength={32}
            value={mPhone}
            onChange={(e) => setMPhone(e.target.value)}
            placeholder="رقم الهاتف (اختياري)"
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
          />
          <button
            type="submit"
            disabled={savingMember}
            className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{savingMember ? 'تفعيل...' : 'اعتماد الحساب'}</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
              <tr>
                <th className="py-3 px-4">الاسم والبريد</th>
                <th className="py-3 px-3">الصلاحية</th>
                <th className="py-3 px-3">البوابة</th>
                <th className="py-3 px-3">الحالة</th>
                <th className="py-3 px-4 text-left">إدارة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    لا توجد حسابات إضافية مضافة بعد (حساب مدير النظام الأساسي مفعل تلقائياً).
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.uid} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-100">{m.displayName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{m.email}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      {m.role === 'admin' ? 'مدير أمن' : m.role === 'supervisor' ? 'مشرف وردية' : 'ضابط بوابة'}
                    </td>
                    <td className="py-3 px-3 text-slate-400">{m.gate}</td>
                    <td className="py-3 px-3">
                      <span className={m.active ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                        {m.active ? 'مفعل' : 'موقوف'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleMemberActive(m)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          {m.active ? 'إيقاف' : 'تفعيل'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMember(m)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
