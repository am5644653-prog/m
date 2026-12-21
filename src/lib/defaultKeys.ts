import { ORG_ID, type SecurityKey } from '../types';

export interface DefaultKeyEntry {
  id: string;
  keyCode: string;
  roomName: string;
  building: string;
  section: string;
  totalCopies?: number;
  notes?: string;
}

export const KEY_BOARD_GROUPS = [
  'مبنى الحضانة',
  'مبنى الإعدادي',
  'البوابات',
  'مبنى الفيلا',
  'الملعب والعيادة والمسبح',
  'مبنى الثانوي',
  'شقق الإقامة',
  'مبنى روي والورش',
  'مفاتيح مجمعة وإضافية',
] as const;

export const DEFAULT_SCHOOL_KEYS: DefaultKeyEntry[] = [
  // =========================================================================
  // 1. مبنى الحضانة (Nursery / Elementary Building) — 1..59 + unnumbered roof room
  // =========================================================================
  // البدروم
  { id: 'k_nur_01', keyCode: 'N-01', roomName: 'البدروم', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_02', keyCode: 'N-02', roomName: 'مصفح أول الكوريدور', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_03', keyCode: 'N-03', roomName: 'الموسيقى B1', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_04', keyCode: 'N-04', roomName: 'الدراما B2', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_05', keyCode: 'N-05', roomName: 'Music Annex', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_06', keyCode: 'N-06', roomName: 'غرفة الكهرباء', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_07', keyCode: 'N-07', roomName: 'فصل B3', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_08', keyCode: 'N-08', roomName: 'فصل B4', building: 'مبنى الحضانة', section: 'البدروم' },
  { id: 'k_nur_09', keyCode: 'N-09', roomName: 'باب مدخل داخلي للبدروم', building: 'مبنى الحضانة', section: 'البدروم' },

  // الدور الأول
  { id: 'k_nur_10', keyCode: 'N-10', roomName: 'باب المبنى الرئيسي', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_11', keyCode: 'N-11', roomName: 'فصل 101', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_12', keyCode: 'N-12', roomName: 'فصل 102', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_13', keyCode: 'N-13', roomName: 'مفتاح باب داخل فصل 102', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_14', keyCode: 'N-14', roomName: 'فصل 103', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_15', keyCode: 'N-15', roomName: 'فصل 104', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_16', keyCode: 'N-16', roomName: 'مفتاح باب داخل فصل 104', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_17', keyCode: 'N-17', roomName: 'مكتب 105', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_18', keyCode: 'N-18', roomName: 'فصل 106', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_19', keyCode: 'N-19', roomName: 'Restroom', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_20', keyCode: 'N-20', roomName: 'غرفة العمال 1', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_21', keyCode: 'N-21', roomName: 'حمام الأولاد', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_22', keyCode: 'N-22', roomName: 'حمام البنات', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_23', keyCode: 'N-23', roomName: 'باب المنور 1', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_24', keyCode: 'N-24', roomName: 'حمام مدرسين رجال', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_25', keyCode: 'N-25', roomName: 'حمام مدرسين سيدات', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_26', keyCode: 'N-26', roomName: 'باب المبنى الخلفي من ناحية الجراج', building: 'مبنى الحضانة', section: 'الدور الأول' },
  { id: 'k_nur_27', keyCode: 'N-27', roomName: 'سنترال الحضانة', building: 'مبنى الحضانة', section: 'الدور الأول' },

  // الدور الثاني
  { id: 'k_nur_28', keyCode: 'N-28', roomName: 'باب البلكونة', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_29', keyCode: 'N-29', roomName: 'فصل Kindergarten 201', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_30', keyCode: 'N-30', roomName: 'فصل World Language Lab 202', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_31', keyCode: 'N-31', roomName: 'مكتبة الحضانة 203', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_32', keyCode: 'N-32', roomName: 'فصل Grade 2 - 204', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_33', keyCode: 'N-33', roomName: 'مكتب Learning Support 205', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_34', keyCode: 'N-34', roomName: 'فصل 206-208', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_35', keyCode: 'N-35', roomName: 'غرفة العمال 2', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_36', keyCode: 'N-36', roomName: 'حمام الأولاد', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_37', keyCode: 'N-37', roomName: 'حمام البنات', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_38', keyCode: 'N-38', roomName: 'باب المنور 2', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_39', keyCode: 'N-39', roomName: 'حمام مدرسين رجال', building: 'مبنى الحضانة', section: 'الدور الثاني' },
  { id: 'k_nur_40', keyCode: 'N-40', roomName: 'حمام مدرسين سيدات', building: 'مبنى الحضانة', section: 'الدور الثاني' },

  // الدور الثالث
  { id: 'k_nur_41', keyCode: 'N-41', roomName: 'فصل Grade 5 - 301', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_42', keyCode: 'N-42', roomName: 'مفتاح أبواب داخل فصل 301', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_43', keyCode: 'N-43', roomName: 'فصل Grade 4 - 302', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_44', keyCode: 'N-44', roomName: 'مفتاح أبواب داخل فصل 302', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_45', keyCode: 'N-45', roomName: 'فصل SS 303', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_46', keyCode: 'N-46', roomName: 'فصل Grade 3/4 - 304', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_47', keyCode: 'N-47', roomName: 'مكتب SL 205', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_48', keyCode: 'N-48', roomName: 'فصل Grade 3 - 305-308', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_49', keyCode: 'N-49', roomName: 'غرفة العمال 3', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_50', keyCode: 'N-50', roomName: 'حمام الأولاد', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_51', keyCode: 'N-51', roomName: 'حمام البنات', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_52', keyCode: 'N-52', roomName: 'باب المنور 3', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_53', keyCode: 'N-53', roomName: 'حمام مدرسين رجال', building: 'مبنى الحضانة', section: 'الدور الثالث' },
  { id: 'k_nur_54', keyCode: 'N-54', roomName: 'حمام مدرسين سيدات', building: 'مبنى الحضانة', section: 'الدور الثالث' },

  // الدور الرابع والسطح
  { id: 'k_nur_55', keyCode: 'N-55', roomName: 'باب الكوليدور الرئيسي', building: 'مبنى الحضانة', section: 'الدور الرابع' },
  { id: 'k_nur_56', keyCode: 'N-56', roomName: 'باب المنور 4', building: 'مبنى الحضانة', section: 'الدور الرابع' },
  { id: 'k_nur_57', keyCode: 'N-57', roomName: 'باب الكوليدور الخلفي', building: 'مبنى الحضانة', section: 'الدور الرابع' },
  { id: 'k_nur_58', keyCode: 'N-58', roomName: 'باب سطح الحضانة', building: 'مبنى الحضانة', section: 'السطح' },
  { id: 'k_nur_59', keyCode: 'N-59', roomName: 'باب حمام سطح الحضانة', building: 'مبنى الحضانة', section: 'السطح' },
  { id: 'k_nur_60', keyCode: 'N-60', roomName: 'باب غرفة سطح الحضانة', building: 'مبنى الحضانة', section: 'السطح' },

  // =========================================================================
  // 2. مبنى الإعدادي (Prep / Middle School & Theater) — 1..17
  // =========================================================================
  { id: 'k_prep_01', keyCode: 'P-01', roomName: 'الإعدادي مجمع', building: 'مبنى الإعدادي', section: 'مجمع' },
  { id: 'k_prep_02', keyCode: 'P-02', roomName: 'المسرح مجمع', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_03', keyCode: 'P-03', roomName: 'حمام خلف المسرح الكواليس', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_04', keyCode: 'P-04', roomName: 'باب المسرح الرئيسي 2', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_05', keyCode: 'P-05', roomName: 'باب المسرح الجانبي', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_06', keyCode: 'P-06', roomName: 'باب كواليس المسرح', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_07', keyCode: 'P-07', roomName: 'غرفة التحكم فوق المسرح', building: 'مبنى الإعدادي', section: 'المسرح' },
  { id: 'k_prep_08', keyCode: 'P-08', roomName: 'مخزن القسيس', building: 'مبنى الإعدادي', section: 'المخازن' },
  { id: 'k_prep_09', keyCode: 'P-09', roomName: 'الباب الزجاجي (مخزن الكتب/القسيس)', building: 'مبنى الإعدادي', section: 'المبنى' },
  { id: 'k_prep_10', keyCode: 'P-10', roomName: 'باب الإعدادي الخلفي', building: 'مبنى الإعدادي', section: 'المبنى' },
  { id: 'k_prep_11', keyCode: 'P-11', roomName: 'مخزن الإعدادي فوق غرفة التحكم', building: 'مبنى الإعدادي', section: 'المخازن' },
  { id: 'k_prep_12', keyCode: 'P-12', roomName: 'مخزن رقم 1 حمام الإعدادي الدور الأول', building: 'مبنى الإعدادي', section: 'الدور الأول' },
  { id: 'k_prep_13', keyCode: 'P-13', roomName: 'مخزن حمام الأولاد الدور الأول', building: 'مبنى الإعدادي', section: 'الدور الأول' },
  { id: 'k_prep_14', keyCode: 'P-14', roomName: 'معمل الإعدادي', building: 'مبنى الإعدادي', section: 'المعامل' },
  { id: 'k_prep_15', keyCode: 'P-15', roomName: 'فصل لمياء 1', building: 'مبنى الإعدادي', section: 'الفصول' },
  { id: 'k_prep_16', keyCode: 'P-16', roomName: 'فصل لمياء 2', building: 'مبنى الإعدادي', section: 'الفصول' },
  { id: 'k_prep_17', keyCode: 'P-17', roomName: 'فصل الإعدادي السودان', building: 'مبنى الإعدادي', section: 'الفصول' },

  // =========================================================================
  // 3. البوابات (Gates & Perimeter — Yellow Board) — 1..15
  // =========================================================================
  { id: 'k_gate_01', keyCode: 'G-01', roomName: 'أبواب مصفحة الرئيسية', building: 'البوابات', section: 'البوابات الرئيسية' },
  { id: 'k_gate_02', keyCode: 'G-02', roomName: 'بوابة الحضانة رقم (2)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_03', keyCode: 'G-03', roomName: 'بوابة الحضانة رقم (3)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_04', keyCode: 'G-04', roomName: 'بوابة العمال رقم (4)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_05', keyCode: 'G-05', roomName: 'بوابة المسرح رقم (5)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_06', keyCode: 'G-06', roomName: 'بوابة الأمن خلف الحضانة رقم (6)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_07', keyCode: 'G-07', roomName: 'بوابة الجراج رقم (7)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_08', keyCode: 'G-08', roomName: 'مفاتيح جنازير البوابة الرئيسية', building: 'البوابات', section: 'الجنازير والأقفال' },
  { id: 'k_gate_09', keyCode: 'G-09', roomName: 'باب الكنترول روم', building: 'البوابات', section: 'الأمن' },
  { id: 'k_gate_10', keyCode: 'G-10', roomName: 'باب لوكر الأمن', building: 'البوابات', section: 'الأمن' },
  { id: 'k_gate_11', keyCode: 'G-11', roomName: 'باب محول الكهرباء بجوار الباب المصفح رقم (2)', building: 'البوابات', section: 'الكهرباء' },
  { id: 'k_gate_12', keyCode: 'G-12', roomName: 'مفاتيح جنازير بوابة الحضانة رقم (2)', building: 'البوابات', section: 'الجنازير والأقفال' },
  { id: 'k_gate_13', keyCode: 'G-13', roomName: 'مفاتيح جنازير بوابة الحضانة رقم (3)', building: 'البوابات', section: 'الجنازير والأقفال' },
  { id: 'k_gate_14', keyCode: 'G-14', roomName: 'الباب الحديد بجوار بوابة الأمن رقم (6)', building: 'البوابات', section: 'البوابات' },
  { id: 'k_gate_15', keyCode: 'G-15', roomName: 'الباب الحديد بجوار بوابة الجراج', building: 'البوابات', section: 'البوابات' },

  // =========================================================================
  // 4. مبنى الفيلا (Villa Admin Building — Peach Board) — 1..18
  // =========================================================================
  { id: 'k_vil_01', keyCode: 'V-01', roomName: 'باب البدروم', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_02', keyCode: 'V-02', roomName: 'باب أرشيف يمين', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_03', keyCode: 'V-03', roomName: 'باب أرشيف شمال (1)', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_04', keyCode: 'V-04', roomName: 'باب أرشيف شمال (2)', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_05', keyCode: 'V-05', roomName: 'باب سلم البدروم', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_06', keyCode: 'V-06', roomName: 'باب غرفة مواتير الملعب النجيلة', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_07', keyCode: 'V-07', roomName: 'باب الممر الجانبي للفيلا', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_08', keyCode: 'V-08', roomName: 'باب الممر الخلفي للفيلا', building: 'مبنى الفيلا', section: 'البدروم' },
  { id: 'k_vil_09', keyCode: 'V-09', roomName: 'باب الفيلا الرئيسي', building: 'مبنى الفيلا', section: 'الدور الأرضي' },
  { id: 'k_vil_10', keyCode: 'V-10', roomName: 'مكتب السكرتارية م/ إنجي + إسراء', building: 'مبنى الفيلا', section: 'الدور الأرضي' },
  { id: 'k_vil_11', keyCode: 'V-11', roomName: 'مكتب الحسابات', building: 'مبنى الفيلا', section: 'الدور الأرضي' },
  { id: 'k_vil_12', keyCode: 'V-12', roomName: 'الحمام', building: 'مبنى الفيلا', section: 'الدور الأرضي' },
  { id: 'k_vil_13', keyCode: 'V-13', roomName: 'البوفيه', building: 'مبنى الفيلا', section: 'الدور الأرضي' },
  { id: 'k_vil_14', keyCode: 'V-14', roomName: 'مكتب المدير', building: 'مبنى الفيلا', section: 'الدور الأول' },
  { id: 'k_vil_15', keyCode: 'V-15', roomName: 'حمام مكتب المدير', building: 'مبنى الفيلا', section: 'الدور الأول' },
  { id: 'k_vil_16', keyCode: 'V-16', roomName: 'مكتب م/ كلود', building: 'مبنى الفيلا', section: 'الدور الأول' },
  { id: 'k_vil_17', keyCode: 'V-17', roomName: 'غرفة الاجتماعات', building: 'مبنى الفيلا', section: 'الدور الأول' },
  { id: 'k_vil_18', keyCode: 'V-18', roomName: 'حمام غرفة الاجتماعات', building: 'مبنى الفيلا', section: 'الدور الأول' },

  // =========================================================================
  // 5. الملعب المغطى والجيم والعيادة وحمام السباحة (White Board) — 1..18
  // =========================================================================
  { id: 'k_crt_01', keyCode: 'C-01', roomName: 'الملعب المغطى', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_02', keyCode: 'C-02', roomName: 'مخزن الملعب المغطى', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_03', keyCode: 'C-03', roomName: 'حمامات الملعب المغطى', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_04', keyCode: 'C-04', roomName: 'جوار حمام البنات', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_05', keyCode: 'C-05', roomName: 'باسكت بول', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_06', keyCode: 'C-06', roomName: 'أعلى حمامات الملعب المغطى فصل M201', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_07', keyCode: 'C-07', roomName: 'الثاني أعلى حمامات الملعب المغطى فصل M202', building: 'الملعب والعيادة والمسبح', section: 'الملعب المغطى' },
  { id: 'k_crt_08', keyCode: 'C-08', roomName: 'الجيم', building: 'الملعب والعيادة والمسبح', section: 'الجيم' },
  { id: 'k_crt_09', keyCode: 'C-09', roomName: 'فصل الرسم B101', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_10', keyCode: 'C-10', roomName: 'فصل B102-B103 بجوار العيادة', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_11', keyCode: 'C-11', roomName: 'العيادة B104', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_12', keyCode: 'C-12', roomName: 'مكتب م/ مونيكا B105', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_13', keyCode: 'C-13', roomName: 'مكتب التصوير B106-B107', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_14', keyCode: 'C-14', roomName: 'الدور الأول أعلى العيادة فصل B200', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_15', keyCode: 'C-15', roomName: 'الدور الأول أعلى العيادة فصل B201', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_16', keyCode: 'C-16', roomName: 'باب بجوار مكتب التصوير', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_17', keyCode: 'C-17', roomName: 'باب مكتب بدوي وعماد البتري', building: 'الملعب والعيادة والمسبح', section: 'منطقة العيادة' },
  { id: 'k_crt_18', keyCode: 'C-18', roomName: 'أبواب حمام السباحة', building: 'الملعب والعيادة والمسبح', section: 'حمام السباحة' },

  // =========================================================================
  // 6. مبنى الثانوي (High School Building — Green Board) — 1..35
  // =========================================================================
  { id: 'k_hs_01', keyCode: 'H-01', roomName: 'مكتب أ/ ماسيمو M100-M103', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_02', keyCode: 'H-02', roomName: 'مكتب م/ باتي M101', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_03', keyCode: 'H-03', roomName: 'مكتب م/ استيفاني M102', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_04', keyCode: 'H-04', roomName: 'غرفة الكهرباء M104', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_05', keyCode: 'H-05', roomName: 'ديزاين لاب M105-M106', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_06', keyCode: 'H-06', roomName: 'حمام الأولاد M107', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_07', keyCode: 'H-07', roomName: 'حمام البنات M108', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_08', keyCode: 'H-08', roomName: 'مكتبة الثانوي M109-M110-M113', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_09', keyCode: 'H-09', roomName: 'فصل M111 بجوار المكتبة', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_10', keyCode: 'H-10', roomName: 'مكتب م/ ديفيد M112', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_11', keyCode: 'H-11', roomName: 'حمام أمام العيادة M114', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_12', keyCode: 'H-12', roomName: 'حمام أمام العيادة M115', building: 'مبنى الثانوي', section: 'الدور الأرضي' },
  { id: 'k_hs_13', keyCode: 'H-13', roomName: 'مكتب الألعاب أمام الجيم M116', building: 'مبنى الثانوي', section: 'الدور الأرضي' },

  { id: 'k_hs_14', keyCode: 'H-14', roomName: 'فصل M200', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_15', keyCode: 'H-15', roomName: 'فصل M201', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_16', keyCode: 'H-16', roomName: 'فصل M202', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_17', keyCode: 'H-17', roomName: 'فصل M203-M204', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_18', keyCode: 'H-18', roomName: 'حمام الأولاد M205', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_19', keyCode: 'H-19', roomName: 'مخزن الكمبيوتر M206', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_20', keyCode: 'H-20', roomName: 'فصل M207-M209', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_21', keyCode: 'H-21', roomName: 'حمام البنات M210', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_22', keyCode: 'H-22', roomName: 'فصل M211-M212', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_23', keyCode: 'H-23', roomName: 'فصل M213', building: 'مبنى الثانوي', section: 'الدور الأول' },
  { id: 'k_hs_24', keyCode: 'H-24', roomName: 'فصل M214', building: 'مبنى الثانوي', section: 'الدور الأول' },

  { id: 'k_hs_25', keyCode: 'H-25', roomName: 'باب المعمل M301', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_26', keyCode: 'H-26', roomName: 'باب الممر أمام M301', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_27', keyCode: 'H-27', roomName: 'باب الممر بجوار M303', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_28', keyCode: 'H-28', roomName: 'باب الممر بجوار M309', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_29', keyCode: 'H-29', roomName: 'باب سطح الثانوي M308', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_30', keyCode: 'H-30', roomName: 'باب المعمل M309', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_31', keyCode: 'H-31', roomName: 'الأبواب الألوميتال داخل المعمل', building: 'مبنى الثانوي', section: 'الدور الثاني' },
  { id: 'k_hs_32', keyCode: 'H-32', roomName: 'الأبواب الخشب داخل المعمل', building: 'مبنى الثانوي', section: 'الدور الثاني' },

  { id: 'k_hs_33', keyCode: 'H-33', roomName: 'مفاتيح مخازن سطح الثانوي', building: 'مبنى الثانوي', section: 'السطح' },
  { id: 'k_hs_34', keyCode: 'H-34', roomName: 'مخزن IT بسطح الثانوي', building: 'مبنى الثانوي', section: 'السطح' },
  { id: 'k_hs_35', keyCode: 'H-35', roomName: 'غرفة الحريم', building: 'مبنى الثانوي', section: 'السطح' },

  // =========================================================================
  // 7. شقق الإقامة (Apartments / Housing Keys) — 1..27
  // =========================================================================
  { id: 'k_apt_01', keyCode: 'A-01', roomName: 'شقة 1 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الأول' },
  { id: 'k_apt_02', keyCode: 'A-02', roomName: 'شقة 2 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الأول' },
  { id: 'k_apt_03', keyCode: 'A-03', roomName: 'شقة 3 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الأول' },
  { id: 'k_apt_04', keyCode: 'A-04', roomName: 'شقة 4 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الأول' },
  { id: 'k_apt_05', keyCode: 'A-05', roomName: 'شقة 5 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الأول' },

  { id: 'k_apt_06', keyCode: 'A-06', roomName: 'شقة 6 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثاني' },
  { id: 'k_apt_07', keyCode: 'A-07', roomName: 'شقة 7 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثاني' },
  { id: 'k_apt_08', keyCode: 'A-08', roomName: 'شقة 8 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثاني' },
  { id: 'k_apt_09', keyCode: 'A-09', roomName: 'شقة 9 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثاني' },

  { id: 'k_apt_10', keyCode: 'A-10', roomName: 'شقة 10 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثالث' },
  { id: 'k_apt_11', keyCode: 'A-11', roomName: 'شقة 11 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثالث' },
  { id: 'k_apt_12', keyCode: 'A-12', roomName: 'شقة 12 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثالث' },
  { id: 'k_apt_13', keyCode: 'A-13', roomName: 'شقة 13 (مبنى روي)', building: 'شقق الإقامة', section: 'روي - الدور الثالث' },

  { id: 'k_apt_14', keyCode: 'A-14', roomName: 'شقة 14 (مبنى الثانوي)', building: 'شقق الإقامة', section: 'شقق الثانوي' },
  { id: 'k_apt_15', keyCode: 'A-15', roomName: 'شقة 15 (مبنى الثانوي)', building: 'شقق الإقامة', section: 'شقق الثانوي' },
  { id: 'k_apt_16', keyCode: 'A-16', roomName: 'شقة 16 (مبنى الثانوي)', building: 'شقق الإقامة', section: 'شقق الثانوي' },
  { id: 'k_apt_17', keyCode: 'A-17', roomName: 'شقة 17 (مبنى الثانوي)', building: 'شقق الإقامة', section: 'شقق الثانوي' },

  { id: 'k_apt_18', keyCode: 'A-18', roomName: 'شقة 18 (بجوار مبنى روي)', building: 'شقق الإقامة', section: 'بجوار مبنى روي' },
  { id: 'k_apt_19', keyCode: 'A-19', roomName: 'شقة 19 (بجوار مبنى روي)', building: 'شقق الإقامة', section: 'بجوار مبنى روي' },
  { id: 'k_apt_20', keyCode: 'A-20', roomName: 'شقة 20 (بجوار مبنى روي)', building: 'شقق الإقامة', section: 'بجوار مبنى روي' },

  { id: 'k_apt_21', keyCode: 'A-21', roomName: 'شقة 21 (مبنى الفيلا)', building: 'شقق الإقامة', section: 'مبنى الفيلا' },

  { id: 'k_apt_22', keyCode: 'A-22', roomName: 'شقة W1 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },
  { id: 'k_apt_23', keyCode: 'A-23', roomName: 'شقة W2 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },
  { id: 'k_apt_24', keyCode: 'A-24', roomName: 'شقة W3 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },
  { id: 'k_apt_25', keyCode: 'A-25', roomName: 'شقة W4 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },
  { id: 'k_apt_26', keyCode: 'A-26', roomName: 'شقة W5 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },
  { id: 'k_apt_27', keyCode: 'A-27', roomName: 'شقة W6 (مبنى الحضانة)', building: 'شقق الإقامة', section: 'شقق الحضانة' },

  // =========================================================================
  // 8. مبنى روي — الدور الأرضي والرابع (Roy Offices, Workshops & Roof) — 1..20
  // =========================================================================
  { id: 'k_roy_01', keyCode: 'R-01', roomName: 'مكتب أ/ عبد الوهاب', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_02', keyCode: 'R-02', roomName: 'حمام أمام السويتش', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_03', keyCode: 'R-03', roomName: 'مكتب أ/ هيثم نبيل IT', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_04', keyCode: 'R-04', roomName: 'مكتب أ/ إسلام حافظ IT', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_05', keyCode: 'R-05', roomName: 'مكتب أ/ عبد العزيز', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_06', keyCode: 'R-06', roomName: 'مكتب أ/ نوفل', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_07', keyCode: 'R-07', roomName: 'مكتب مدير المطبخ', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_08', keyCode: 'R-08', roomName: 'المطبخ', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_09', keyCode: 'R-09', roomName: 'مكتب أ/ مينا سامي', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_10', keyCode: 'R-10', roomName: 'مكتب م/ كارين', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_11', keyCode: 'R-11', roomName: 'مكتب المشتريات', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_12', keyCode: 'R-12', roomName: 'المخازن', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_13', keyCode: 'R-13', roomName: 'شباك خلف الورش', building: 'مبنى روي والورش', section: 'الدور الأرضي' },
  { id: 'k_roy_14', keyCode: 'R-14', roomName: 'ورشة الخياطة', building: 'مبنى روي والورش', section: 'الورش' },
  { id: 'k_roy_15', keyCode: 'R-15', roomName: 'ورشة الحدادة', building: 'مبنى روي والورش', section: 'الورش' },

  { id: 'k_roy_16', keyCode: 'R-16', roomName: 'باب السطح', building: 'مبنى روي والورش', section: 'الدور الرابع / السطح' },
  { id: 'k_roy_17', keyCode: 'R-17', roomName: 'المغسلة', building: 'مبنى روي والورش', section: 'الدور الرابع / السطح' },
  { id: 'k_roy_18', keyCode: 'R-18', roomName: 'الدراي كلين', building: 'مبنى روي والورش', section: 'الدور الرابع / السطح' },
  { id: 'k_roy_19', keyCode: 'R-19', roomName: 'المخازن (السطح)', building: 'مبنى روي والورش', section: 'الدور الرابع / السطح' },
  { id: 'k_roy_20', keyCode: 'R-20', roomName: 'أبواب ممر الدور الأول', building: 'مبنى روي والورش', section: 'الدور الرابع / السطح' },

  // =========================================================================
  // 9. مفاتيح مجمعة وتعليقات إضافية (من صور اللوحات والخطافات)
  // =========================================================================
  { id: 'k_ext_01', keyCode: 'M-01', roomName: 'مجمع الحضانة (1)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الحضانة' },
  { id: 'k_ext_02', keyCode: 'M-02', roomName: 'مجمع الحضانة الدور الثاني (2)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الحضانة' },
  { id: 'k_ext_03', keyCode: 'M-03', roomName: 'مجمع الحضانة الدور الثالث (3)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الحضانة' },
  { id: 'k_ext_04', keyCode: 'M-04', roomName: 'مجمع الحضانة الدور الثالث (4)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الحضانة' },
  { id: 'k_ext_05', keyCode: 'M-05', roomName: 'الثانوي الأرضي (مجموعة 1)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الثانوي' },
  { id: 'k_ext_06', keyCode: 'M-06', roomName: 'ورشة النجارة', building: 'مفاتيح مجمعة وإضافية', section: 'الورش والمخازن' },
  { id: 'k_ext_07', keyCode: 'M-07', roomName: 'High School (28)', building: 'مفاتيح مجمعة وإضافية', section: 'ماستر الثانوي' },
  { id: 'k_ext_08', keyCode: 'M-08', roomName: 'مخازن أم علي', building: 'مفاتيح مجمعة وإضافية', section: 'الورش والمخازن' },
];

export function defaultEntryToSecurityKey(entry: DefaultKeyEntry): SecurityKey {
  return {
    id: entry.id,
    orgId: ORG_ID,
    keyCode: entry.keyCode,
    roomName: entry.roomName,
    building: entry.building,
    totalCopies: entry.totalCopies ?? 1,
    status: 'available',
    currentHolder: '',
    holderDepartment: '',
    holderPhone: '',
    checkedOutAt: '',
    lastGate: 'البوابة الرئيسية',
    notes: entry.section,
    updatedByUid: '',
  };
}
