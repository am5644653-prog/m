export type HousingBuilding =
  | 'ROY'
  | 'High School Building'
  | "IN Front of Roy's Building"
  | 'Walters';

export type HousingUnitType = 'occupied' | 'linked' | 'vacant' | 'office';

export interface HousingUnit {
  id: string;
  building: HousingBuilding;
  aptNo: string;
  extNo: string;
  unitType: HousingUnitType;
  primaryName: string;
  spouseName?: string;
  childrenCount: number;
  childrenNames: string[];
  primaryPhoto?: string;
  spousePhoto?: string;
  linkedToApt?: string;
  note?: string;
  photoNeedsReview?: boolean;
}

export interface ResidentPortraitOption {
  id: string;
  label: string;
  url: string;
}

export const HOUSING_BUILDINGS: HousingBuilding[] = [
  'ROY',
  'High School Building',
  "IN Front of Roy's Building",
  'Walters',
];

export const HOUSING_BUILDING_LABELS: Record<HousingBuilding, { ar: string; en: string }> = {
  ROY: { ar: 'مبنى روي', en: 'ROY' },
  'High School Building': { ar: 'مبنى الثانوي', en: 'High School Building' },
  "IN Front of Roy's Building": { ar: 'أمام مبنى روي', en: "In Front of Roy's Building" },
  Walters: { ar: 'مبنى والترز', en: 'Walters' },
};

const assetUrl = (path: string) =>
  `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

const PHOTO_MAP = {
  heather: assetUrl('assets/aistudio/IMG-20260824-WA0003_-_Security_88176224.jpg'),
  leighAnn: assetUrl('assets/aistudio/IMG-20260824-WA0002_-_Security_ef48afc0.jpg'),
  mitch: assetUrl('assets/aistudio/IMG-20260824-WA0037_-_Security_1145b815.jpg'),
  melissa: assetUrl('assets/aistudio/IMG-20260824-WA0030_-_Security_a059fcee.jpg'),
  michaelLowery: assetUrl('assets/aistudio/IMG-20260824-WA0043_-_Security_ac496398.jpg'),
  louis: assetUrl('assets/aistudio/IMG-20260824-WA0036_-_Security_69a045de.jpg'),
  steven: assetUrl('assets/aistudio/IMG-20260824-WA0040_-_Security_1eaefc76.jpg'),
  dina: assetUrl('assets/aistudio/IMG-20260824-WA0031_-_Security_10358bb7.jpg'),
  kathleen: assetUrl('assets/aistudio/IMG-20260824-WA0039_-_Security_df611696.jpg'),
  lawrence: assetUrl('assets/residents/lawrence.jpg'),
  laurie: assetUrl('assets/aistudio/IMG-20260824-WA0024_-_Security_d8c99d32.jpg'),
  jhun: assetUrl('assets/aistudio/IMG-20260824-WA0045_-_Security_b5f16416.jpg'),
  sirine: assetUrl('assets/residents/sirine.jpg'),
  kerry: assetUrl('assets/aistudio/IMG-20260824-WA0074_-_Sameh_Sherif_a7f6b86f.jpg'),
  lisa: assetUrl('assets/aistudio/IMG-20260824-WA0027_-_Security_9dce22b7.jpg'),
  thomas: assetUrl('assets/residents/thomas.jpg'),
  massimo: assetUrl('assets/aistudio/IMG-20260824-WA0004_-_Security_52fcbc5a.jpg'),
  jun: assetUrl('assets/aistudio/IMG-20250812-WA0011_-_Security_c6a74924.jpg'),
  erik: assetUrl('assets/aistudio/IMG-20260824-WA0069_-_Sameh_Sherif_2c331143.jpg'),
  lucy: assetUrl('assets/aistudio/IMG-20260824-WA0063_-_Sameh_Sherif_8e75c3d4.jpg'),
  daniel: assetUrl('assets/aistudio/IMG-20260824-WA0072_-_Sameh_Sherif_45196791.jpg'),
  jennifer: assetUrl('assets/aistudio/IMG-20260824-WA0006_-_Security_80cfda59.jpg'),
  jan: assetUrl('assets/residents/jan.jpg'),
  maryam: assetUrl('assets/aistudio/1787814887616_-_Security_c19bc671.jpg'),
  aaron: assetUrl('assets/aistudio/IMG-20260824-WA0042_-_Security_127b93a0.jpg'),
  annelize: assetUrl('assets/aistudio/IMG-20260824-WA0005_-_Security_9b7297f9.jpg'),
  ian: assetUrl('assets/aistudio/IMG-20260824-WA0066_-_Sameh_Sherif_db7f1103.jpg'),
} as const;

export const ALL_RESIDENT_PORTRAITS: ResidentPortraitOption[] = [
  { id: 'p1', label: 'صورة 1 (سيدة - بلوزة خضراء)', url: PHOTO_MAP.heather },
  { id: 'p2', label: 'صورة 2 (سيدة - شعر فضي)', url: PHOTO_MAP.leighAnn },
  { id: 'p3', label: 'صورة 3 (رجل - نظارة شفافة)', url: PHOTO_MAP.mitch },
  { id: 'p4', label: 'صورة 4 (سيدة - شقراء)', url: PHOTO_MAP.melissa },
  { id: 'p5', label: 'صورة 5 (رجل - قميص كاروه)', url: PHOTO_MAP.michaelLowery },
  { id: 'p6', label: 'صورة 6 (رجل - قميص أبيض)', url: PHOTO_MAP.louis },
  { id: 'p7', label: 'صورة 7 (رجل - نظارة بنفسجي)', url: PHOTO_MAP.steven },
  { id: 'p8', label: 'Dina Brakat', url: PHOTO_MAP.dina },
  { id: 'p9', label: 'Kathleen', url: PHOTO_MAP.kathleen },
  { id: 'p10', label: 'Lawrence', url: PHOTO_MAP.lawrence },
  { id: 'p11', label: 'Laurie', url: PHOTO_MAP.laurie },
  { id: 'p12', label: 'Jhun (KAS)', url: PHOTO_MAP.jhun },
  { id: 'p13', label: 'Sirine Myriam', url: PHOTO_MAP.sirine },
  { id: 'p14', label: 'Kerry Jacbson (KAS)', url: PHOTO_MAP.kerry },
  { id: 'p15', label: 'Lisa', url: PHOTO_MAP.lisa },
  { id: 'p16', label: 'Thomas', url: PHOTO_MAP.thomas },
  { id: 'p17', label: 'Massimo', url: PHOTO_MAP.massimo },
  { id: 'p18', label: 'Jun', url: PHOTO_MAP.jun },
  { id: 'p19', label: 'Erik', url: PHOTO_MAP.erik },
  { id: 'p20', label: 'Lucy', url: PHOTO_MAP.lucy },
  { id: 'p21', label: 'Daniel', url: PHOTO_MAP.daniel },
  { id: 'p22', label: 'Jennifer', url: PHOTO_MAP.jennifer },
  { id: 'p23', label: 'Jan', url: PHOTO_MAP.jan },
  { id: 'p24', label: 'Maryam', url: PHOTO_MAP.maryam },
  { id: 'p25', label: 'Aaron Michael Kurschner', url: PHOTO_MAP.aaron },
  { id: 'p26', label: 'Annelize Ronelle Kurschner', url: PHOTO_MAP.annelize },
  { id: 'p27', label: 'Ian Michael Waldraff', url: PHOTO_MAP.ian },
];

export const CAMPUS_HOUSING_UNITS: HousingUnit[] = [
  // ================= ROY =================
  {
    id: 'roy-1',
    building: 'ROY',
    aptNo: '1',
    extNo: '121',
    unitType: 'occupied',
    primaryName: 'Dr. Heather',
    spouseName: 'Mitch',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.heather,
    spousePhoto: PHOTO_MAP.mitch,
    photoNeedsReview: true,
  },
  {
    id: 'roy-2',
    building: 'ROY',
    aptNo: '2',
    extNo: '',
    unitType: 'linked',
    primaryName: 'Dr. Heather',
    spouseName: 'Mitch',
    childrenCount: 0,
    childrenNames: [],
    linkedToApt: '1',
    note: 'وحدة إضافية تابعة لشقة 1',
  },
  {
    id: 'roy-3',
    building: 'ROY',
    aptNo: '3',
    extNo: '162',
    unitType: 'vacant',
    primaryName: '',
    childrenCount: 0,
    childrenNames: [],
  },
  {
    id: 'roy-4',
    building: 'ROY',
    aptNo: '4',
    extNo: '117',
    unitType: 'occupied',
    primaryName: 'Leigh Ann',
    spouseName: 'John Douglas Wolfe',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.leighAnn,
    photoNeedsReview: true,
  },
  {
    id: 'roy-5',
    building: 'ROY',
    aptNo: '5',
    extNo: '',
    unitType: 'linked',
    primaryName: 'Leigh Ann',
    childrenCount: 0,
    childrenNames: [],
    linkedToApt: '4',
    note: 'وحدة إضافية تابعة لشقة 4',
  },
  {
    id: 'roy-6',
    building: 'ROY',
    aptNo: '6',
    extNo: '118',
    unitType: 'occupied',
    primaryName: 'Michael Lowery',
    spouseName: 'Melissa Lowery',
    childrenCount: 3,
    childrenNames: ['Abigail', 'Jackson', 'Hunter'],
    primaryPhoto: PHOTO_MAP.michaelLowery,
    spousePhoto: PHOTO_MAP.melissa,
    photoNeedsReview: true,
  },
  {
    id: 'roy-7',
    building: 'ROY',
    aptNo: '7',
    extNo: '',
    unitType: 'linked',
    primaryName: 'Michael Lowery',
    childrenCount: 0,
    childrenNames: [],
    linkedToApt: '6',
    note: 'وحدة إضافية تابعة لشقة 6',
  },
  {
    id: 'roy-8',
    building: 'ROY',
    aptNo: '8',
    extNo: '126',
    unitType: 'occupied',
    primaryName: 'Louis Raymond Paz',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.louis,
    photoNeedsReview: true,
  },
  {
    id: 'roy-9',
    building: 'ROY',
    aptNo: '9',
    extNo: '127',
    unitType: 'occupied',
    primaryName: 'Steven Alexander',
    spouseName: 'Veronika',
    childrenCount: 1,
    childrenNames: ['Taytus'],
    primaryPhoto: PHOTO_MAP.steven,
    photoNeedsReview: true,
  },
  {
    id: 'roy-10',
    building: 'ROY',
    aptNo: '10',
    extNo: '120',
    unitType: 'occupied',
    primaryName: 'Dina Brakat',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.dina,
  },
  {
    id: 'roy-11',
    building: 'ROY',
    aptNo: '11',
    extNo: '128',
    unitType: 'occupied',
    primaryName: 'Kathleen',
    spouseName: 'Lawrence',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.kathleen,
    spousePhoto: PHOTO_MAP.lawrence,
  },
  {
    id: 'roy-12',
    building: 'ROY',
    aptNo: '12',
    extNo: '119',
    unitType: 'occupied',
    primaryName: 'Laurie',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.laurie,
  },
  {
    id: 'roy-13',
    building: 'ROY',
    aptNo: '13',
    extNo: '129',
    unitType: 'occupied',
    primaryName: 'Jhun (KAS)',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.jhun,
  },

  // ================= High School Building =================
  {
    id: 'hs-14',
    building: 'High School Building',
    aptNo: '14',
    extNo: '323',
    unitType: 'occupied',
    primaryName: 'Sirine Myriam',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.sirine,
  },
  {
    id: 'hs-15',
    building: 'High School Building',
    aptNo: '15',
    extNo: '333',
    unitType: 'occupied',
    primaryName: 'Kerry Jacbson (KAS)',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.kerry,
  },
  {
    id: 'hs-16',
    building: 'High School Building',
    aptNo: '16',
    extNo: '175',
    unitType: 'vacant',
    primaryName: '',
    childrenCount: 0,
    childrenNames: [],
  },
  {
    id: 'hs-17',
    building: 'High School Building',
    aptNo: '17',
    extNo: '134',
    unitType: 'vacant',
    primaryName: '',
    childrenCount: 0,
    childrenNames: [],
  },

  // ================= IN Front of Roy's Building =================
  {
    id: 'front-18',
    building: "IN Front of Roy's Building",
    aptNo: '18',
    extNo: '132',
    unitType: 'occupied',
    primaryName: 'Lisa',
    spouseName: 'Thomas',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.lisa,
    spousePhoto: PHOTO_MAP.thomas,
  },
  {
    id: 'front-19',
    building: "IN Front of Roy's Building",
    aptNo: '19',
    extNo: '130',
    unitType: 'office',
    primaryName: "Jennifer's Office",
    childrenCount: 0,
    childrenNames: [],
    note: 'مكتب إداري',
  },
  {
    id: 'front-20',
    building: "IN Front of Roy's Building",
    aptNo: '20',
    extNo: '131',
    unitType: 'occupied',
    primaryName: 'Massimo',
    childrenCount: 0,
    childrenNames: [],
    primaryPhoto: PHOTO_MAP.massimo,
  },
  {
    id: 'front-21',
    building: "IN Front of Roy's Building",
    aptNo: '21',
    extNo: '116',
    unitType: 'vacant',
    primaryName: '',
    childrenCount: 0,
    childrenNames: [],
  },

  // ================= Walters =================
  {
    id: 'walters-22',
    building: 'Walters',
    aptNo: '22-W1',
    extNo: '206',
    unitType: 'occupied',
    primaryName: 'Erik',
    spouseName: 'Jun',
    childrenCount: 2,
    childrenNames: ['Allie', 'Eeika'],
    primaryPhoto: PHOTO_MAP.erik,
    spousePhoto: PHOTO_MAP.jun,
  },
  {
    id: 'walters-23',
    building: 'Walters',
    aptNo: '23-W2',
    extNo: '207',
    unitType: 'occupied',
    primaryName: 'Lucy',
    childrenCount: 1,
    childrenNames: ['Merai'],
    primaryPhoto: PHOTO_MAP.lucy,
  },
  {
    id: 'walters-24',
    building: 'Walters',
    aptNo: '24-W3',
    extNo: '208',
    unitType: 'occupied',
    primaryName: 'Daniel',
    spouseName: 'Maryam',
    childrenCount: 1,
    childrenNames: ['Ellena'],
    primaryPhoto: PHOTO_MAP.daniel,
    spousePhoto: PHOTO_MAP.maryam,
  },
  {
    id: 'walters-25',
    building: 'Walters',
    aptNo: '25-W4',
    extNo: '209',
    unitType: 'occupied',
    primaryName: 'Jennifer',
    spouseName: 'Jan',
    childrenCount: 1,
    childrenNames: ['Michael'],
    primaryPhoto: PHOTO_MAP.jennifer,
    spousePhoto: PHOTO_MAP.jan,
  },
  {
    id: 'walters-26',
    building: 'Walters',
    aptNo: '26-W5',
    extNo: '210',
    unitType: 'occupied',
    primaryName: 'Aaron Michael Kurschner',
    spouseName: 'Annelize Ronelle Kurschner',
    childrenCount: 2,
    childrenNames: ['Briseis', 'Petra'],
    primaryPhoto: PHOTO_MAP.aaron,
    spousePhoto: PHOTO_MAP.annelize,
  },
  {
    id: 'walters-27',
    building: 'Walters',
    aptNo: '27-W6',
    extNo: '211',
    unitType: 'occupied',
    primaryName: 'Danielle Nicole Waldraff',
    spouseName: 'Ian Michael Waldraff',
    childrenCount: 2,
    childrenNames: ['Penelope', 'Logan'],
    spousePhoto: PHOTO_MAP.ian,
  },
];

export const HOUSING_TOTALS = {
  primary: 19,
  spouses: 11,
  children: 13,
  total: 43,
} as const;

const PHOTO_OVERRIDES_STORAGE_KEY = 'schutz_resident_photo_overrides_v1';

export type PhotoOverridesMap = Record<string, string>;

export function loadResidentPhotoOverrides(): PhotoOverridesMap {
  try {
    const raw = window.localStorage.getItem(PHOTO_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') return parsed as PhotoOverridesMap;
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveResidentPhotoOverrides(overrides: PhotoOverridesMap): void {
  try {
    window.localStorage.setItem(PHOTO_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage errors
  }
}
