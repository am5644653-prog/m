export type SecurityUnit = 'company_security' | 'police_service';

export interface SecurityMemberEntry {
  num: number;
  fullName: string;
  username: string;
  unit: SecurityUnit;
  unitLabel: string;
  roleLabel: string;
}

export const COMPANY_SECURITY_LIST: SecurityMemberEntry[] = [
  { num: 1, fullName: 'عبدالكريم جابر', username: 'sec_abdelkarim', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 2, fullName: 'بهاءالدين ابراهيم', username: 'sec_bahaa', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 3, fullName: 'ياسر حلمي', username: 'sec_yasser', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 4, fullName: 'مصطفي محمد', username: 'sec_mostafa', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 5, fullName: 'محمد عبدالجواد', username: 'sec_abdelgawad', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 6, fullName: 'أحمد محمد حمزاوي', username: 'sec_hamzawy', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
  { num: 7, fullName: 'أيسر عطانه', username: 'sec_aysar', unit: 'company_security', unitLabel: 'أمن الشركة', roleLabel: 'أمن الشركة' },
];

export const POLICE_SERVICE_LIST: SecurityMemberEntry[] = [
  { num: 1, fullName: 'حبشي محمود', username: 'pol_habashy', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 2, fullName: 'محمد حمدي', username: 'pol_hamdy', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 3, fullName: 'احمد سعيد', username: 'pol_said', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 4, fullName: 'السيد عبدالعليم', username: 'pol_abdelalim', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 5, fullName: 'عمر أشرف', username: 'pol_omar', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 6, fullName: 'خالد عجمى', username: 'pol_khaled', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
  { num: 7, fullName: 'اكرم شعبان محمد', username: 'pol_akram', unit: 'police_service', unitLabel: 'خدمة الشرطة', roleLabel: 'خدمة الشرطة' },
];

export const ALL_SECURITY_PERSONNEL: SecurityMemberEntry[] = [
  ...COMPANY_SECURITY_LIST,
  ...POLICE_SERVICE_LIST,
];
