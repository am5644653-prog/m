import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_SETTINGS, ORG_ID } from '../types';

export async function initializeCampusDefaults(uid: string): Promise<void> {
  const batch = writeBatch(db);

  // 1. Default Campus Settings
  batch.set(
    doc(db, 'settings', 'campus'),
    {
      ...DEFAULT_SETTINGS,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    },
    { merge: false },
  );

  // 2. Starter Security Keys (6 core rooms)
  const starterKeys = [
    { id: 'key_main_gate', keyCode: 'K-01', roomName: 'غرفة التحكم والبوابة الرئيسية', building: 'البوابة الرئيسية', totalCopies: 2 },
    { id: 'key_admin_hall', keyCode: 'K-02', roomName: 'مبنى الإدارة والمالية', building: 'المبنى الإداري', totalCopies: 2 },
    { id: 'key_science_lab', keyCode: 'K-03', roomName: 'معامل العلوم والكيمياء', building: 'مبنى المرحلة الثانوية', totalCopies: 2 },
    { id: 'key_server_room', keyCode: 'K-04', roomName: 'غرفة السيرفرات والشبكات (IT)', building: 'المبنى الإداري', totalCopies: 1 },
    { id: 'key_gym_hall', keyCode: 'K-05', roomName: 'الصالة الرياضية والملاعب', building: 'المنطقة الرياضية', totalCopies: 2 },
    { id: 'key_maint_store', keyCode: 'K-06', roomName: 'مخزن الصيانة والمولد الكهربائي', building: 'مبنى الخدمات', totalCopies: 2 },
  ];

  for (const k of starterKeys) {
    batch.set(doc(db, 'keys', k.id), {
      orgId: ORG_ID,
      keyCode: k.keyCode,
      roomName: k.roomName,
      building: k.building,
      totalCopies: k.totalCopies,
      status: 'available',
      currentHolder: '',
      holderDepartment: '',
      holderPhone: '',
      checkedOutAt: '',
      lastGate: 'البوابة الرئيسية',
      notes: '',
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  }

  // 3. Starter Shift Roster Profiles (4 core posts)
  const starterProfiles = [
    {
      id: 'prof_ahmed',
      fullName: 'أحمد حسن',
      username: 'ahmed',
      roleLabel: 'مدير الأمن والعمليات',
      gate: 'البوابة الرئيسية',
      shift: 'الوردية الصباحية (07:00 - 15:00)',
      phone: '',
    },
    {
      id: 'prof_gate1',
      fullName: 'محمود السيد',
      username: 'gate1',
      roleLabel: 'مشرف بوابة المشاة',
      gate: 'بوابة 1 (المشاة)',
      shift: 'الوردية الصباحية (07:00 - 15:00)',
      phone: '',
    },
    {
      id: 'prof_gate2',
      fullName: 'علي إبراهيم',
      username: 'gate2',
      roleLabel: 'أمن بوابة السيارات',
      gate: 'بوابة 2 (السيارات)',
      shift: 'الوردية المسائية (15:00 - 23:00)',
      phone: '',
    },
    {
      id: 'prof_buses',
      fullName: 'طارق فؤاد',
      username: 'buses',
      roleLabel: 'منسق بوابة الباصات',
      gate: 'بوابة الباصات',
      shift: 'الوردية الصباحية (07:00 - 15:00)',
      phone: '',
    },
  ];

  for (const p of starterProfiles) {
    batch.set(doc(db, 'team_profiles', p.id), {
      orgId: ORG_ID,
      fullName: p.fullName,
      username: p.username,
      roleLabel: p.roleLabel,
      gate: p.gate,
      shift: p.shift,
      phone: p.phone,
      active: true,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/campus');
  }
}
