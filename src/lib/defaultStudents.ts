export type StudentGateTag = "main" | "gate2" | "bus" | "resident";

export interface StudentDriverEntry {
  name: string;
  phone: string;
  photoUrl: string;
}

export interface StudentEntry {
  id: string;
  name: string;
  grade: string;
  photoUrl: string;
  gate: string;
  gateTags: StudentGateTag[];
  drivers: StudentDriverEntry[];
  notes: string[];
}

export const STUDENT_GRADES = [
  "Pre-K4",
  "KG",
  "Gr1",
  "Gr2",
  "Gr3",
  "Gr4",
  "Gr5",
  "Gr6",
  "Gr7",
  "Gr8",
  "Gr9",
  "Gr10",
  "Gr11",
  "Gr12",
] as const;

/** Extracts a Google Drive file ID from share or open URLs. */
export function extractDriveFileId(url: string): string {
  if (!url) return "";
  const m1 = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  return "";
}

/** Returns a thumbnail URL suitable for inline display from a Google Drive link or direct HTTPS image URL. */
export function getDriveThumbnailUrl(url: string, size = 320): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return "";
  const id = extractDriveFileId(trimmed);
  if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return "";
}

export const DEFAULT_STUDENTS: StudentEntry[] = 
[
  {
    "id": "stu_001",
    "name": "Mirai susan Hall patch",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1FsgZkcMriHeixITuZZlUZoErICUMYuFz/view?usp=drive_link",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_002",
    "name": "Nazli Dawabaa",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1p81p-9bfrVgyhir8A9H1prOKBB0acfaz/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_003",
    "name": "Younis ElBarawy",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1BG1wiDtn0zBrxcP1nHleEDSd3DFx1Etr/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_004",
    "name": "Seif aboomira",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1oo0zYCnnCGSKcwPfldrceJzseEvOYK2P/view?usp=drive_link",
    "gate": "بوابه 2/باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [
      {
        "name": "احمد السيد عبدالرحمن",
        "phone": "01226925323",
        "photoUrl": "https://drive.google.com/file/d/1JsPg8LvID_Uy6OO2y0TzTVPrjjJIYR_V/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_005",
    "name": "Zayn Darweesh",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1iaQlFUDgMkR_brZiWhBU8LarmnAl3w5s/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_006",
    "name": "Aila Rosati",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1fv-64sKFLxkrlxZbjIGVLkUbMN3G-yOa/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "احمد البدري بخيت",
        "phone": "",
        "photoUrl": "https://drive.google.com/file/d/1hCwc6dpvLSuwqHjK9kBEyueyRzXGNw2x/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_007",
    "name": "Nayla Monib",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/136AG4lrfWCdptLnKNf3VZA51_GU2g_SM/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_008",
    "name": "Ali Mousaad",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1sU5KKBS3-LD5nMFidT3N3ae-QYV7ROQW/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_009",
    "name": "Youssef Hamada",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/1nGz2I2sr-Blwlx9I8IfL3pn2E_-4rKqm/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_010",
    "name": "Ahmed fathallah",
    "grade": "Pre-K4",
    "photoUrl": "https://drive.google.com/file/d/16MBwkknVVVQrqF9cShfBGeLkuKtk2GG0/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "باسم رمضان ابو زيد",
        "phone": "01273459294",
        "photoUrl": "https://drive.google.com/file/d/1KfHxL6AcWYmYhS3goiZeRhQIoT9ToSn5/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_011",
    "name": "Zayd Halbouni",
    "grade": "Pre-K4",
    "photoUrl": "",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_012",
    "name": "Magdy afifi",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/12WqeuSmONXLNNvrRap4hjAB9DkeNLfrZ/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "محمد ابراهيم",
        "phone": "01067775513",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_013",
    "name": "Nour Ahmed",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/1FEGZCp3CHGkZ9pu4yOPtGbA_cURoH1Ui/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_014",
    "name": "Erika Dahl",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/11BOImsCLfpR4bgX-BxlcdWA5_3sXSPT3/view?usp=drive_link",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_015",
    "name": "Yasmine ElnoMany",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/1D9fquWkhzj6LIbgW_lTX5v8f6zVRkPMG/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "حموده احمد حموده",
        "phone": "01274713282",
        "photoUrl": "https://drive.google.com/file/d/1DL4Hn5v5emnK9z3PtcMkMol0xrOlRfDr/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_016",
    "name": "Yassin Hamada",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/1a-sWx1wsTqhtjOAn0DMOvNHJf70hehUn/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_017",
    "name": "Anthony Nathan",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/1glaJWnpDQK6INDD7M7w9l25e7IjHiQrB/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ماهر",
        "phone": "01227373645",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_018",
    "name": "Stephan Nathan",
    "grade": "KG",
    "photoUrl": "https://drive.google.com/file/d/1cFoe-KXh-hAhmTBTEZaB1MzRi9bL8J8m/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ماهر",
        "phone": "01227373645",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_019",
    "name": "Penelope Waldraff",
    "grade": "KG",
    "photoUrl": "",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_020",
    "name": "Sajda Kholy",
    "grade": "KG",
    "photoUrl": "",
    "gate": "بوابه 2/ باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_021",
    "name": "Felwh abdel latif",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1uWmAltSZX4k_XZBBsSuYNy75gkPj5AEx/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_022",
    "name": "Noor Abubaker",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1OkSeH1FaiB_DwqYkPhxhepcAMQ_kJC3r/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_023",
    "name": "Sofia ElBarawy",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1dGg76lO6Hno5eVKToGaP_DpfOxqdhZ79/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_024",
    "name": "Ghali Elsayed",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1pzl2Sz_5HbRG7TRzPyE8lkBtTeENcVN5/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_025",
    "name": "Selim Gaballa",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1EDAHfJ5RptjzvAlbpRB-LHbx1hIkPmvv/view?usp=drive_link",
    "gate": "بوابه 2/ باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_026",
    "name": "Michael Myburgh",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/11Kqwv8pbeATJjdFuJgiuh-QhNXpoi7Lu/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_027",
    "name": "Michael Nathan",
    "grade": "Gr1",
    "photoUrl": "https://drive.google.com/file/d/1VBzV6pjtGNghR3Lqat80qA6RmJpQVLfy/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ايمن",
        "phone": "01270757219",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_028",
    "name": "Leonidas Bahr",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1osDA75TWPX7cfvl2Rqxr9DWB13vNvpfo/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "بحيري بشاره بطرس بشاره",
        "phone": "01222604796",
        "photoUrl": "https://drive.google.com/open?id=1zqmpaGWXJnZ1EHlRZHqs_o3Dp7DWBMkq"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_029",
    "name": "Olimpia Belgrano",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1VBSQaX-jbe3FJM9u6vv4jbzau9KavvOh/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_030",
    "name": "Tamara Eltantawi",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1dJz8Dq8y_wPzWScn-kNY_tBwqM4TX5-o/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_031",
    "name": "Laila Ghanem",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1ZOfPp6GAKHz-kPszIGtteOioLz6VIEti/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_032",
    "name": "Gamaledin Hamada",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1GwsmA5bw_V5-cuLu5QuhtVsesJcsX4uj/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_033",
    "name": "Malak Mandour",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1MZqgMPzRrH40_Aub5cbIk_XhEUMWCdJ3/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_034",
    "name": "Murad ElSaid",
    "grade": "Gr2",
    "photoUrl": "https://drive.google.com/file/d/1IkCv9kw4WWSYmMDGYputgcgrhjpYrOls/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_035",
    "name": "Hana afifi",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1RcdfVUkdZw_19NT13uWqldnBBFvZLrt5/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "محمد ابراهيم",
        "phone": "01067775513",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_036",
    "name": "Thomas Blin",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1ZpXO_zJ6yPaBiz0sXR8nUCaNGZ2YlRZx/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_037",
    "name": "Mazen Elmezyen",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1U9so6wjIwguobdkjRvHigbvyg9eBVt7V/view?usp=drive_link",
    "gate": "بوابه 2/ باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_038",
    "name": "Eunchan jung",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1oaIshtre7Eco3ky8gVJh2zkWMg69Qs6L/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_039",
    "name": "Ryan Gamal",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1WaFCOkUHjnjXuA5ZLH4rFcDjgBXAEFU7/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_040",
    "name": "Lyan Hossain",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/16LIGFo_J1FLhLqPM9JsIat81zoCcJWEJ/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_041",
    "name": "Hunter Lowery",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1bHeARCxr37QicFGrqnQZ1jWeWTnYzH1M/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_042",
    "name": "Pavly sadek",
    "grade": "Gr3",
    "photoUrl": "https://drive.google.com/file/d/1iaOigQ5ctPDmPk3T62MbLrzrs0x9knrE/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ايليا جاد",
        "phone": "01223839393",
        "photoUrl": ""
      },
      {
        "name": "مينا مجدي ميشيل",
        "phone": "01229921645",
        "photoUrl": "https://drive.google.com/file/d/1aAJeMmfAjXqukViQBkYoFqFLuaCB9QAe/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_043",
    "name": "Petra Kurschner",
    "grade": "Gr3",
    "photoUrl": "",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_044",
    "name": "Macca Abdel latif",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1us2B7voq-VBDK-3oh-_MdhPfuG7UwTUs/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_045",
    "name": "Soraya Ahmed",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1Fnl31gA6SHkP3nIa5k6GrZOlWy_hTJVw/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_046",
    "name": "Zenobia Bahr",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1mso9yoQ0GNEQ5KDQ37XGlqPW_0mH5kFX/view?usp=drivesdk",
    "gate": "بوابه 2الحضانه",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "بحيري بشاره بطرس بشاره",
        "phone": "01222604796",
        "photoUrl": "https://drive.google.com/open?id=1zqmpaGWXJnZ1EHlRZHqs_o3Dp7DWBMkq"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_047",
    "name": "Allie Dahl",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1hGnSV9uPVX99BWBsvE2HKN4FYqoVsJ62/view?usp=drivesdk",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_048",
    "name": "Dyala Elhaddad",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1oDYVyBUCEARb4JJ2cBYnSOLRd9IWxwiK/view?usp=drivesdk",
    "gate": "بوابه2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ياسر التوني",
        "phone": "01278550864",
        "photoUrl": "https://drive.google.com/file/d/1SF_DwhOCLj8FO14Bsv0s0833lT1J0HaM/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_049",
    "name": "Laila Elsawaf",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1Ja-yKGG3TSlkcWASrJatnQtfDNLP-ARW/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_050",
    "name": "Daniel Elhaw",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1ge55y_dS8zyjJocMjNXJ9y5VVnFsLlU2/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_051",
    "name": "Emma El faky",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/10-ZyQrk_xd0clYbYIWe7XLwo7jrV6W9K/view?usp=drivesdk",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "أشرف شوقي",
        "phone": "01227980612",
        "photoUrl": "https://drive.google.com/file/d/1vioxplHk7jgBXcf5sgQ9vjny0q1Ysu2v/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_052",
    "name": "Jeremiah Fransis",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/13C_WOtK-MwE80LAxByfmWSSV5vLuSuSo/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "مدحت سمير",
        "phone": "01279294637",
        "photoUrl": "https://drive.google.com/file/d/1fYcZ-bJC-qRdsbnOk66KrwBXFPkcC90T/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_053",
    "name": "Hussein Helmy",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1EtYcMDHcO0Ht2eopr4-OJgm8peo_wt0i/view?usp=drive_link",
    "gate": "الرئيسيه/ FHW",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد شاهين",
        "phone": "01289709456",
        "photoUrl": "https://drive.google.com/file/d/1aqF6floNmWcT8Ibq-FrSb9asGXF9rn50/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_054",
    "name": "Petra Nathan",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1fc2Yvxj_yGZeBnofv_pIsKOkFX-YZ57_/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ميلاد",
        "phone": "",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_055",
    "name": "Nora Zakaria",
    "grade": "Gr4",
    "photoUrl": "https://drive.google.com/file/d/1ZvsjSSo4NUYeHPyjD9i2gvvlahgYC203/view?usp=drive_link",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_056",
    "name": "Nadia Elkerm",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1tBMpnJjwuUHnZ0ALDSMsXGMNQsnoeaaB/view?usp=drivesdk",
    "gate": "باص",
    "gateTags": [
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_057",
    "name": "Mayan Elsayed",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1OnXrl-bThaIJ4z6yhJMWfQ2Fc-hELCSv/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_058",
    "name": "Nayra Eshra",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1RHcj-IyKlR3nCUYcphZnnhaPIgoLb69i/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_059",
    "name": "Tara Farah",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1GoEQkx15vUp31u58Zmh_JZBxrQRKOLs_/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد امام عباس",
        "phone": "01279792059",
        "photoUrl": "https://drive.google.com/file/d/1WRwaUhjQ0iYyXCqPxO5kELMiHoTgWqmz/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_060",
    "name": "Nour aboomira",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1KJ3auvuVy2ZqIbxtnTx1Y0EXcYJsA6Co/view?usp=drivesdk",
    "gate": "بوابه 2/باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [
      {
        "name": "احمد السيد عبدالرحمن",
        "phone": "01226925323",
        "photoUrl": "https://drive.google.com/file/d/1JsPg8LvID_Uy6OO2y0TzTVPrjjJIYR_V/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_061",
    "name": "Tamara Hassan",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1LM3f2inQkqiq3Kp64nAbX-xloKS3RyTu/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "أحمد محمد ربيع",
        "phone": "01227711580",
        "photoUrl": "https://drive.google.com/open?id=1IiAmHEnJDpRV0veXbGhFst8svyFbNwR5"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_062",
    "name": "Adam Hegazi",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1bitc4w-KDW3iP3JatncjSyHGvbcog_D5/view?usp=drivesdk",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "جميل محمد حسين",
        "phone": "01278198573",
        "photoUrl": "https://drive.google.com/file/d/1Od2QYztm763yJ4aykS6ysLkX5omPKaE9/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_063",
    "name": "Tamara Ismail",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1X6aNXOc5FQnky6dY2NkoqFmj_XjslbnY/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_064",
    "name": "Hassan Mohamed",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1Q51hQNUFhwcuHeO8_NqMSmymaDTdDtE8/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_065",
    "name": "Eyad Khedr",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/19fy-bbDQQuWCIQ8MK09CCLxAtjzP_Fvn/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_066",
    "name": "Jack Nathan",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1kXT8vsSes0uNZ-3vybVGd1d8x19kRGRT/view?usp=drivesdk",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ميلاد",
        "phone": "",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_067",
    "name": "Marcus Nathan",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1pKlWbQkuyoZoNGgoV7kHIMOi1rlxCSbf/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ايمن",
        "phone": "01270757219",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_068",
    "name": "Dan Rashid",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1PeVFupoA25fqYms2hnAh_0OE47VcbTNw/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_069",
    "name": "Drayson Baker",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1wbF7o6JTk5s67Rmdf7UgtCeF6QeAVBdE/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_070",
    "name": "Giovanni Sadek",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1ZhVYoD-RP5pTpBgORPXHNzNOeDEOdCyN/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ايليا جاد",
        "phone": "01223839393",
        "photoUrl": ""
      },
      {
        "name": "مينا مجدي ميشيل",
        "phone": "01229921645",
        "photoUrl": "https://drive.google.com/file/d/1aAJeMmfAjXqukViQBkYoFqFLuaCB9QAe/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_071",
    "name": "kinda sakr",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/114hsk9kDX7mp3bC0xEsDZ_CMfdQVvRu6/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "معاويه تيا الاحمر",
        "phone": "01278730535",
        "photoUrl": ""
      },
      {
        "name": "عمرو جمال احمد",
        "phone": "01212744413",
        "photoUrl": "https://drive.google.com/file/d/1rWo1aV4by2n9ELsJ7EGlyN2F1Gd4svQB/view?usp=drive_link"
      },
      {
        "name": "مصطفى محمد مصطفى",
        "phone": "01210040943",
        "photoUrl": "https://drive.google.com/file/d/1yGTZCCJw3SDvAlt7nyRevuxE1NH0flfk/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_072",
    "name": "Ellen Sanjak",
    "grade": "Gr5",
    "photoUrl": "https://drive.google.com/file/d/1OVOOEzfnGRLARi3RjI_-i9Lh9fEAr783/view?usp=drive_link",
    "gate": "باص",
    "gateTags": [
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_073",
    "name": "Mohamed Abdel latif",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1Diu8Zg7_8XSDJ5r7vDnW-UXTB8jaXfMJ/view?usp=drive_link",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_074",
    "name": "Hassan aboomira",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1LTOHG4eslx433tJhcf_bcD6rGnMDpgJV/view?usp=drive_link",
    "gate": "بوابه 2/باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [
      {
        "name": "احمد السيد عبدالرحمن",
        "phone": "01226925323",
        "photoUrl": "https://drive.google.com/file/d/1JsPg8LvID_Uy6OO2y0TzTVPrjjJIYR_V/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_075",
    "name": "Siwa Bahr",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1ABKPwG9ZK7GOKk_NmkRbmA-lO9_fJb4m/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "بحيري بشاره بطرس بشاره",
        "phone": "01222604796",
        "photoUrl": "https://drive.google.com/open?id=1zqmpaGWXJnZ1EHlRZHqs_o3Dp7DWBMkq"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_076",
    "name": "Malachi Baker",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/11Fdo8bv5jxfBtrXXmFmXgDthu-HifSGB/view?usp=drive_link",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_077",
    "name": "Omar ElKerm",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/14hBEWxq4cHVu4nqKm-0sO1bro5SSdgON/view?usp=drive_link",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_078",
    "name": "Adam ElnoMany",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1Y6AQ8Szs_CXC_dFkRBxmwwyfu2mM5uwE/view?usp=drive_link",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "حموده احمد حموده",
        "phone": "01274713282",
        "photoUrl": "https://drive.google.com/file/d/1DL4Hn5v5emnK9z3PtcMkMol0xrOlRfDr/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_079",
    "name": "Nayla Fathallah",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1e8zKLWN99LtXm5-OfnVv4CC00Stc45SZ/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد محمد بكر",
        "phone": "01222323229",
        "photoUrl": "https://drive.google.com/file/d/1Tg0mQhTxfNiibhnp8QGfRg-aUVcIopNN/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_080",
    "name": "Najma Hassan",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1xO3-4IqERcMMbpLY-QhjDU_8P0-PyGyI/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "شريف احمد محمد سلامه",
        "phone": "01001707780",
        "photoUrl": "https://drive.google.com/file/d/1XkMS_DtZY9ddIvmbkwdgwQKd-zQE4HzG/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_081",
    "name": "Amina Helmy",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1nAEs6-XV0ThfzDM9N6RI7vSWIxELjOlu/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد شاهين",
        "phone": "01289709456",
        "photoUrl": "https://drive.google.com/file/d/1aqF6floNmWcT8Ibq-FrSb9asGXF9rn50/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_082",
    "name": "Zeina Hickey",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1m4Hb2VwWlvKnl1txdFArqwX2cOphTsGM/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_083",
    "name": "May Korayem",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1rIEYRZZQPkLI7J6FKVWm9BEc8WUvgn2p/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "خالد احمد عبدالحميد",
        "phone": "01210141690",
        "photoUrl": "https://drive.google.com/open?id=1KDSe_Ipdq-nQFwrr23vRZc3Cdu-l_uwz"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_084",
    "name": "Layla Mazen",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1PcL0HsU_np6YV9uyNOkJwhkf0U82g08X/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ابراهيم سيد أحمد نجم",
        "phone": "01284374304",
        "photoUrl": "https://drive.google.com/open?id=1AHTPyCsQJBMXUVGO9Ny1pkkX0bFiHZbc"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_085",
    "name": "Nihal Nour",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1zDAvKBPW1lDrBGKimJdqCvz3f5sVFl90/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "احمد محمد صديق",
        "phone": "",
        "photoUrl": "https://drive.google.com/file/d/15OIPjWkopbBfvK99M-5sRuWkoSQEJQSg/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_086",
    "name": "Jalila soliman",
    "grade": "Gr6",
    "photoUrl": "https://drive.google.com/file/d/1MzPOtp2tdEJLkSRPJl76bfUBy2OEg1e1/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبدالله امام علي",
        "phone": "01100449093",
        "photoUrl": "https://drive.google.com/file/d/1yB4HCYGF_euNZUggqy-eqbFfO8hRHvzU/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_087",
    "name": "Zain mowafi",
    "grade": "Gr6",
    "photoUrl": "",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبد لله كمال محمد",
        "phone": "01227788029",
        "photoUrl": "https://drive.google.com/file/d/1igOAv78GDZ9gn3dG-S4zYlMDejGrVGW9/view?usp=drivesdk"
      },
      {
        "name": "حسام سامح مصطفي",
        "phone": "01507466610",
        "photoUrl": "https://drive.google.com/file/d/1MoguJz_AUcDqW0pB01rJqM-3qyqzmpYl/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_088",
    "name": "Layla ELwakil",
    "grade": "Gr6",
    "photoUrl": "",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمود",
        "phone": "",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_089",
    "name": "Seif aldin Abdou",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1UE-Y-Vow4tlHHdcHNEHSATa9u9xQkCFO/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "صبحي بيومي",
        "phone": "01142640514",
        "photoUrl": "https://drive.google.com/file/d/1vSVcDzPeq4IQilymkakoFP89H90Kp1Ls/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_090",
    "name": "Aly Elgoneimy",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1nUnn4htGXQi7V3TXeOeItdEmFgE_e-cp/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "خاطر",
        "phone": "01280890494",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_091",
    "name": "Ismail Fernan",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1An2BABpay5-okvAOkFhlNGTDzB-tql6l/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "يحي العدوي",
        "phone": "01201177831",
        "photoUrl": "https://drive.google.com/file/d/1WN8vFyOMmzFKcC7jvWOlSCwi780M9P_4/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_092",
    "name": "Murad Mandour",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1f0meI8JRgP1OFpAVGbW58OEKurjhp0qj/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_093",
    "name": "Zadallah Zaaroug",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1xyedBJYGGqwvjF-WctCCvphuRUF5Vd-j/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "خميس ابراهيم",
        "phone": "01273747480",
        "photoUrl": "https://drive.google.com/file/d/1nQoZKnpmDcOajcnrqmrAZnaOm0JARB7q/view?usp=drive_link"
      }
    ],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_094",
    "name": "Nayla Shalaby",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1yaKfNyZFC7yKC67NCIOevvR9uW4Tv083/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "رمضان محمد نصر",
        "phone": "01222657329",
        "photoUrl": "https://drive.google.com/file/d/15fouie8lTElK5A--l1DmnnZsaMpWUfZj/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_095",
    "name": "Youssef Khedr",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1pHWJZFsbC-m_0rkFv4jcup0oC8GqnK4n/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_096",
    "name": "Abdelrahman Rashid",
    "grade": "Gr7",
    "photoUrl": "https://drive.google.com/file/d/1Y2AHwWqAc6vWgFNavubATxf4dATiVjTP/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_097",
    "name": "Lila mowafi",
    "grade": "Gr7",
    "photoUrl": "",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبد لله كمال محمد",
        "phone": "01227788029",
        "photoUrl": "https://drive.google.com/file/d/1igOAv78GDZ9gn3dG-S4zYlMDejGrVGW9/view?usp=drivesdk"
      },
      {
        "name": "حسام سامح مصطفي",
        "phone": "01507466610",
        "photoUrl": "https://drive.google.com/file/d/1MoguJz_AUcDqW0pB01rJqM-3qyqzmpYl/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_098",
    "name": "Brises Kurschner",
    "grade": "Gr7",
    "photoUrl": "",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_099",
    "name": "Omar adel baki",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1P5pprgB0bDso8htvaNwpkThE6PJe9kf8",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "اسلام الشحات على",
        "phone": "01211445940",
        "photoUrl": "https://drive.google.com/file/d/17RhMhKeGgP3Qt6rfT_newYDd5pTHgAiM/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_100",
    "name": "Nouf abdel latif",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1h8QM86golD4td41rPgcKjciGkk-xSJyD",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_101",
    "name": "Kenxy Daghastani",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/file/d/1Xs_F71eCEjtkG67GXueH6FCJpftdz5ZJ/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ابراهيم محمد رضوان",
        "phone": "01270315350",
        "photoUrl": "https://drive.google.com/file/d/1LCBngb74fKBQaCRd9sJgkj44h4NF2BJn/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_102",
    "name": "Tamara Diwan",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1X2bW37_WkWMRZks6h2ZaV4dFJ9BHe3rq",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد ابراهيم الدسوقي",
        "phone": "01218396886",
        "photoUrl": "https://drive.google.com/open?id=1a3A9GfAhKh_4GpWrHzBpFz8JIqBeAeWJ"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_103",
    "name": "Nour elfeki",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=17F0jhpSEoWfIH-tkblWqRyTl4VfPj88m",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ناصر عبدالقادر احمد",
        "phone": "01228238793",
        "photoUrl": "https://drive.google.com/file/d/1ru-kdQC1_SZKEA7rgRFjrazfRH_onVew/view?usp=drive_link"
      },
      {
        "name": "رامي البرنس",
        "phone": "01097884272",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_104",
    "name": "Lara El helou",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1EKns3I8V-0MPIuNAN28RmdAXpYl2ZJBn",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "حمدي ابراهيم عبدالله ابراهيم",
        "phone": "01281666388",
        "photoUrl": "https://drive.google.com/open?id=1OGLR3oECTb6jpgydjd_2vWldbRYQNL6E"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_105",
    "name": "Lana farah",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1WsjU0Z0qKELIg5q4qSKJ_QQbrI_7Gz8k",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد امام عباس",
        "phone": "01279792059",
        "photoUrl": "https://drive.google.com/file/d/1WRwaUhjQ0iYyXCqPxO5kELMiHoTgWqmz/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_106",
    "name": "Omar fernan",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=17Xj68vY6JUVt_aXi5nyMZChzqeCQko5P",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "يحي العدوي",
        "phone": "01201177831",
        "photoUrl": "https://drive.google.com/file/d/1WN8vFyOMmzFKcC7jvWOlSCwi780M9P_4/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_107",
    "name": "Malik gaballa",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=12Y7LwW4MJXFMMSrX7T51YZ_MqAIZy94v",
    "gate": "بوابه 2/ باص",
    "gateTags": [
      "gate2",
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_108",
    "name": "Zein Ghazal",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1me8ZTUiLzo4mh6ULsjb3XzYubdwiaqz1",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_109",
    "name": "Hassan helmy",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1fPe8C72Rqhj8PGC77HkaGX2gojLHRFEC",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد شاهين",
        "phone": "01289709456",
        "photoUrl": "https://drive.google.com/file/d/1aqF6floNmWcT8Ibq-FrSb9asGXF9rn50/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_110",
    "name": "Vivash karunakaran",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=13uT7rmr6s_Wc4q6AwIVG1efl2GL4Nc-c",
    "gate": "باص",
    "gateTags": [
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_111",
    "name": "Rowan limiero",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1OY0os0hitaQOvPz0rmg7rF5YUgLXkzOR",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_112",
    "name": "Tala moussa",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1n_LZu4Lb5zdhb2GA6RzWUTDWjnIiKaWq",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "",
        "phone": "01283195901",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_113",
    "name": "Maruska Nathan",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1kbAzpBKBtXUW0RbDMgeKaAqKiAY50Tl4",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ايمن",
        "phone": "01270757219",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_114",
    "name": "Menrit Nathan",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1UhwQNMGCndLj5voEIeKnUkuFRlCFvmt9",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ماهر",
        "phone": "01227373645",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_115",
    "name": "Gabriella sadek",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1CnWtlD3KnCxzEPnOgaQLEhkgsP2i5tML",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ايليا جاد",
        "phone": "01223839393",
        "photoUrl": ""
      },
      {
        "name": "مينا مجدي ميشيل",
        "phone": "01229921645",
        "photoUrl": "https://drive.google.com/file/d/1aAJeMmfAjXqukViQBkYoFqFLuaCB9QAe/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_116",
    "name": "Philopateer sadek",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1LN7lrg5usXIWOf013c0yoLmEyxRsdSlu",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ايليا جاد",
        "phone": "01223839393",
        "photoUrl": ""
      },
      {
        "name": "مينا مجدي ميشيل",
        "phone": "01229921645",
        "photoUrl": "https://drive.google.com/file/d/1aAJeMmfAjXqukViQBkYoFqFLuaCB9QAe/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_117",
    "name": "Roukaya sakr",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1NRMvuAtOZbflqFEyFMQKZk75q2kgZEjc",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "اسماعيل جابر اسماعيل",
        "phone": "01224711508",
        "photoUrl": "https://drive.google.com/file/d/1-lVHQXUzIt2pxatmmZAjkoUQEUrelcpr/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_118",
    "name": "Magda soliman",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/file/d/1qKnOrH7UUcIVaekFiMRSrhAo2G0n8UUu/view?usp=drive_link",
    "gate": "البوابه الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبدالله امام علي",
        "phone": "01100449093",
        "photoUrl": "https://drive.google.com/file/d/1yB4HCYGF_euNZUggqy-eqbFfO8hRHvzU/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_119",
    "name": "Pascale tanagho",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=19KJZMHJGMppPL7CVfLLA0RutDBI9hOmw",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "هيثم عبد الغني",
        "phone": "01001040594",
        "photoUrl": "https://drive.google.com/file/d/1JkOq6r9CVIDkg98sJP4yMGT0lEXOasV7/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_120",
    "name": "Ali warda",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1QXZohijp8ibYaZh5b1eyLP5GwZg_-_Bw",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "اشرف خليفه",
        "phone": "01220062413",
        "photoUrl": "https://drive.google.com/file/d/1RxzPMHCiKIrCGxNx6VBOa9YTK31q8Bjg/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_121",
    "name": "Mamdouh warda",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1o04U_QjZX9_GN18aebPB9PAOmxTrRl3Q",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "اشرف خليفه",
        "phone": "01220062413",
        "photoUrl": "https://drive.google.com/file/d/1RxzPMHCiKIrCGxNx6VBOa9YTK31q8Bjg/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_122",
    "name": "Jackson lowery",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1uYBa7Aes9_-6i3jAqd6vnXjDiKbKuf7E",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_123",
    "name": "Yosif almana",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1gC0DOkrooQnTGgo8LiI0vlJco5TryHY-",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_124",
    "name": "Karma Elhaddad",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/open?id=1gPjJ4c04bimYjOrpo5vhnPrv0Z_et3IG",
    "gate": "بوابه2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "ياسر التوني",
        "phone": "01278550864",
        "photoUrl": "https://drive.google.com/file/d/1SF_DwhOCLj8FO14Bsv0s0833lT1J0HaM/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_125",
    "name": "Marawan Ibrahim",
    "grade": "Gr8",
    "photoUrl": "https://drive.google.com/file/d/1eXBJG9DkagPbOwtSOAqjUIVemlxolvwE/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد احمد حسنين",
        "phone": "01284093625",
        "photoUrl": "https://drive.google.com/open?id=1MjL8cZA1rp8FFhx-QRfCMsTCPeiuJhyE"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_126",
    "name": "Youssef Salem",
    "grade": "Gr8",
    "photoUrl": "",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "سعد عبداللطيف",
        "phone": "01224752546",
        "photoUrl": "https://drive.google.com/open?id=1dnYkiYWtwXdPwWQxDcY-8T45V_W7Cmdz"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_127",
    "name": "Jannah Khalifa",
    "grade": "Gr8",
    "photoUrl": "",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": [
      "Will join semester 2"
    ]
  },
  {
    "id": "stu_128",
    "name": "Adam Afifi",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1QWUNQ_xtWqMY6Zh6c_tSgnRTyMSU1s_w/view?usp=drivesdk",
    "gate": "بوابه 2",
    "gateTags": [
      "gate2"
    ],
    "drivers": [
      {
        "name": "محمد ابراهيم",
        "phone": "01067775513",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_129",
    "name": "Adam Elmorshidy",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1tXw1HulAA4wsdkaLL2q3HETUdCrcblPH/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_130",
    "name": "Karma fathallah",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1fY6ZzV7C-xdwlBZzYHsdvqjvpe8Pime4/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد احمد دياب",
        "phone": "01018587153",
        "photoUrl": "https://drive.google.com/file/d/18L1vXJPD6B1A5fvON2fKLFFdmtFvbV4p/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_131",
    "name": "Murad Fathallah",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1W-15ytGf6xm-XzrZfH-rziFsRRylsLps/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "باسم رمضان ابو زيد",
        "phone": "01273459294",
        "photoUrl": "https://drive.google.com/file/d/1KfHxL6AcWYmYhS3goiZeRhQIoT9ToSn5/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_132",
    "name": "Ayden Fernan",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/12jbm-KQG2nEZfVBqKe9bLEegDtvBTvQL/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "احمد محمد بسيوني",
        "phone": "01224265315",
        "photoUrl": "https://drive.google.com/file/d/19ez0LvpL9YZj0SHjSS6GtmPYQoXUeRJB/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_133",
    "name": "Judy Ghazy",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/18hmpWZahBPmka0IWbFknjsnqbVexsR3E/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد جمال",
        "phone": "01270722768",
        "photoUrl": "https://drive.google.com/file/d/1xVYQ5cWonShQkrwnkrQNbtmdk3IDgnPv/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_134",
    "name": "Mohamed Mousaad",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1qz-JasxD-YVbTpaonIA26JfjXjqszhgB/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_135",
    "name": "Adam Sanjak",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1vWZVgc1T67HEF4g5QZXQuZ3_ac6M7of3/view?usp=drivesdk",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_136",
    "name": "Ahmed Sheta",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1WUMAfYbOH2MbCFU8VL3KaSzw3dMErvEf/view?usp=drivesdk",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد أحمد حسين",
        "phone": "01060370115",
        "photoUrl": "https://drive.google.com/file/d/1Tf5q8NRzPJ_AQbM7-l2s30fbQ1rm8taB/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_137",
    "name": "Hamad Zarroug",
    "grade": "Gr9",
    "photoUrl": "https://drive.google.com/file/d/1nh18AkSFAE_G6V1d3TjBGWoh0jqGYGkW/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "خميس ابراهيم",
        "phone": "01273747480",
        "photoUrl": "https://drive.google.com/file/d/1nQoZKnpmDcOajcnrqmrAZnaOm0JARB7q/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_138",
    "name": "Haya Rashad",
    "grade": "Gr9",
    "photoUrl": "",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "أحمد الهواري",
        "phone": "01207790707",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_139",
    "name": "Sohaila Agameya",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1tgXSqb9y7h2kORD0zCBNVV6CZ99IwUC3/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "سالم ابو المعاطي",
        "phone": "01524222777",
        "photoUrl": "https://drive.google.com/file/d/121dcr_LUf5I9fb2fxMMIucSRgbl62IZA/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_140",
    "name": "Titus Alexander",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1ZHFHlyZ5r_fiJ2qFoJ4lbdgceMW-9-Fu/view?usp=drive_link",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_141",
    "name": "Zein Eldin Badwy",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1Do4rAQkVTfgI0dkSis3qm5gmV5dxJWD1/view?usp=drive_link",
    "gate": "الرئيسيه",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد علي",
        "phone": "01094483083",
        "photoUrl": "https://drive.google.com/file/d/1m0vPejEk8aHcWwkJeI12GezO9N5sErp5/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_142",
    "name": "Aly Dogeshy",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1zu1RP-S2wlycKwR-sGP8JgHxRIFfAsHt/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد محمد عبدالسلام",
        "phone": "01221189666",
        "photoUrl": "https://drive.google.com/open?id=1YbxFikhStxC--Dn8vK7EaTgfh_IVvVZT"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_143",
    "name": "Youssef Elfeky",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1CLiEV8IMAlhp4Vo0POsArw6qYKJCjQts/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "أشرف شوقي",
        "phone": "01227980612",
        "photoUrl": "https://drive.google.com/file/d/1vioxplHk7jgBXcf5sgQ9vjny0q1Ysu2v/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_144",
    "name": "Malika El helou",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/10ZZVMr-FmjDqwXRymLqFA8BKNmXjGGcF/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "حمدي ابراهيم عبدالله ابراهيم",
        "phone": "01281666388",
        "photoUrl": "https://drive.google.com/open?id=1OGLR3oECTb6jpgydjd_2vWldbRYQNL6E"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_145",
    "name": "Ali Elmorshidy",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1sLfdINk0c6z6emgXWFw0aEJMmU9Q0m0W/view?usp=drive_link",
    "gate": "",
    "gateTags": [],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_146",
    "name": "Linda Elsayed",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/17ED1K_5jEZerHzWU8u2DQj9hOc15F6BT/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_147",
    "name": "Dima Fathallah",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1xRLv8refKu0v1uE7Enx0VQ_srVShssli/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد محمد بكر",
        "phone": "01222323229",
        "photoUrl": "https://drive.google.com/file/d/1Tg0mQhTxfNiibhnp8QGfRg-aUVcIopNN/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_148",
    "name": "Lili Ghazal",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1SlaWug6iP5O_f1doIowDPYGeONnIfkHl/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_149",
    "name": "Taleen Hamadelnil",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1lmK_8-QIJWMnlGefyyY2iCvYtSWLTGyX/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_150",
    "name": "Younis Hassan",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1Us3hcbMqSHU_e0HZJLb1RGmS5eg2fQ4L/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "أحمد محمد ربيع",
        "phone": "01227711580",
        "photoUrl": "https://drive.google.com/open?id=1IiAmHEnJDpRV0veXbGhFst8svyFbNwR5"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_151",
    "name": "Adam Ismail",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1jlQZlSaWM15JGAidOFwM8ej8UkX5GlA7/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_152",
    "name": "Yousef Khalil",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1y-8DbB8dwKcSiNMtjdtJL3h2pks59Zmr/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "مصطفي محمد فؤاد",
        "phone": "01229023159",
        "photoUrl": "https://drive.google.com/file/d/1v2j6wtrO2aUyUW_9626JuNjdb5tCQSKc/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_153",
    "name": "Abigail Lowery",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1Kqrsm569rivVBCIM9sZYZJq9p23Ajny3/view?usp=drive_link",
    "gate": "Resident",
    "gateTags": [
      "resident"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_154",
    "name": "Mohamed Mahgoub",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1TVS_1mKNG9Fc2EHAM4vq8EuEl6EtYBuS/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "يوسف ممدوح دسوقي",
        "phone": "01156199005",
        "photoUrl": "https://drive.google.com/file/d/1LoFQW-i6MpNwDp5cZmBydZ2oYVshYVty/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_155",
    "name": "Mariam Megalla",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1Id21B5lrY4ymbrn9Rt44ZjSsLbLncLc7/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_156",
    "name": "Aly Noaman",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/12FtlJEdUlHBIaDIzxqEsBIXHeDQAcXBX/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "على نوفل",
        "phone": "01288431310",
        "photoUrl": "https://drive.google.com/file/d/151fNWeQgBDRpYgpmojF7VRJMWZ3tVnzA/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_157",
    "name": "Hossam Nour",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/14lmRMDvRxSy-l7oA3fcj_MNLuJCI9e3h/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "احمد محمد صديق",
        "phone": "",
        "photoUrl": "https://drive.google.com/file/d/15OIPjWkopbBfvK99M-5sRuWkoSQEJQSg/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_158",
    "name": "Dana Ramdan",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1eicel9UrsSDvMCl1zi_AyzA9ZuCjclOi/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عمرو احمد السيد",
        "phone": "01210125650",
        "photoUrl": "https://drive.google.com/file/d/1zrvoTEETRYI6CtOu-uJdKS3i0wnjkiJ4/view?usp=drive_link"
      },
      {
        "name": "محمود علاء الدين",
        "phone": "01210125650",
        "photoUrl": "https://drive.google.com/file/d/1giTO4_hkarnJlsx13Sr1D1Mh8i6PMbyT/view?usp=drive_link"
      }
    ],
    "notes": [
      "عمرو احمد السيد"
    ]
  },
  {
    "id": "stu_159",
    "name": "Omar Sabri",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1nVkX3ECBMXkYEDSEcNfHTS6yPhsL4mtL/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد رزق سعد",
        "phone": "01207864709",
        "photoUrl": "https://drive.google.com/open?id=1N45_SJpnFg0yyMkLb380PonEu9rcVlQY"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_160",
    "name": "Hassan Sakr",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1o_YEQZcgVl1PftjXlGrJ-aI8XzoAHVkS/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "اسماعيل جابر اسماعيل",
        "phone": "01224711508",
        "photoUrl": "https://drive.google.com/file/d/1-lVHQXUzIt2pxatmmZAjkoUQEUrelcpr/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_161",
    "name": "Saeed Salem",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/12P-ODZNTAM0Jfhd3zgQmfvQTYanK5x1G/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمود حسن احمد",
        "phone": "01201100915",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_162",
    "name": "Maya Shalaby",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1b37mijtjPNH4VPlDZKrxqklWR2Ww0Xj5/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "يوسف صلاح",
        "phone": "01275452423",
        "photoUrl": "https://drive.google.com/open?id=1KCto2CY692LIaj6TeNbUFJhUisP0gbdl"
      },
      {
        "name": "رمضان محمد نصر",
        "phone": "01222657329",
        "photoUrl": "https://drive.google.com/file/d/15fouie8lTElK5A--l1DmnnZsaMpWUfZj/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_163",
    "name": "Heidi Soliman",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/13LrW9aUpITs56-Qqi0ZjhB8kFNCCsDf5/view?usp=drive_link",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "حمدي محمد شحاته محمد بسيوني",
        "phone": "01228543650",
        "photoUrl": "https://drive.google.com/open?id=1GOZCPC4Y5veU2I7nF2Yxi--D0m6dm6gQ"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_164",
    "name": "Lotfy Soliman",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1QpYOJFaMU3JOzumVrdDklASC98OgLfti/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "حمدي محمد شحاته محمد بسيوني",
        "phone": "01228543650",
        "photoUrl": "https://drive.google.com/open?id=1GOZCPC4Y5veU2I7nF2Yxi--D0m6dm6gQ"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_165",
    "name": "Farida Zaki",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/18hmpWZahBPmka0IWbFknjsnqbVexsR3E/view?usp=drive_link",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "عبدالشافي رمضان",
        "phone": "01212910637",
        "photoUrl": "https://drive.google.com/file/d/1GOLnPF8qjEHs__4zHKR4MWS-dHo0oDNt/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_166",
    "name": "Nadin Zaki",
    "grade": "Gr10",
    "photoUrl": "https://drive.google.com/file/d/1CxDBI8nrR0GeXxqEUSLWi7pMJcWIjL--/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_167",
    "name": "Zain Abdou",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1mwx2PeoLSic9YehJgscYOWkxEfltkALC/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "صبحي بيومي",
        "phone": "01142640514",
        "photoUrl": "https://drive.google.com/file/d/1vSVcDzPeq4IQilymkakoFP89H90Kp1Ls/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_168",
    "name": "Omar Alghazali",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1NjEirAS1INffNfhHYojpX2zFfV0Ryi5i/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_169",
    "name": "Sohaila Amin",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1T8i5xTwXQcaaCbf-Strap7CpJLYVanyB/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_170",
    "name": "Layan Daghastani",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1MKHoy-P8iYnaUIhFkyYH5U9Npg2zjEjD/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "ابراهيم محمد رضوان",
        "phone": "01270315350",
        "photoUrl": "https://drive.google.com/file/d/1LCBngb74fKBQaCRd9sJgkj44h4NF2BJn/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_171",
    "name": "Abdelrahman Elsmahy",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1X3czARMTbzWPQ3dgQUpwhE0I9vJbMkDK/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_172",
    "name": "yassin Fathalla",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1QdXACVVqJUqiz5UVy8Bf4dXg15ItEkpx/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_173",
    "name": "Rachel Fransis",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1HysjPe2V88zFfmTk-4wsZpeK_9hvhf2u/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "مدحت سمير",
        "phone": "01279294637",
        "photoUrl": "https://drive.google.com/file/d/1fYcZ-bJC-qRdsbnOk66KrwBXFPkcC90T/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_174",
    "name": "Maya Kotry",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/12LDlG1Alv9NkayBLfyTVVbojuC4fmduO/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "مصطفي حسنين عبدالجليل",
        "phone": "01225201948",
        "photoUrl": "https://drive.google.com/file/d/1gj2KFbFu3wmB4j3M1hcLPAWZX2m1unYR/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_175",
    "name": "Andwynne limiero",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/19vp9MYY0Gwlv_ywDzWKafQ2Z9iddwlSt/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_176",
    "name": "Farida Mousaad",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/13BgkGf3KZasT8F1lRtWXOyFxW-f8bm1Y/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_177",
    "name": "Farida Nematallah",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1gzTXNsTUy6vTb-hNulq3nE2lB3ufYHNN/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": []
  },
  {
    "id": "stu_178",
    "name": "Mazen Soliman",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/17BDyBnGImG3Mio9NymuJ28-goHOmkYfJ/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "احمد عبدالرحمن محمد",
        "phone": "01280194743",
        "photoUrl": "https://drive.google.com/open?id=1DyI8FUb-5c6huqVWDYFyw31sBo3QYill"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_179",
    "name": "Rana Rashid Abderhafeez",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1iR6uwNMxHVRX3WwMYw5yfw5vcesCKekg/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_180",
    "name": "Saleem Wahid",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1FQh8QKUs_KN_BqTajQMUdnpJlZQP5A_I/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "نبيل حميده على غباشي",
        "phone": "01064900111",
        "photoUrl": "https://drive.google.com/open?id=1mef7HeBWan6--ZvO4wVQvLaQyqE1FMY9"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_181",
    "name": "Aly zaky",
    "grade": "Gr11",
    "photoUrl": "https://drive.google.com/file/d/1cQ2FpPl6JkINDGi_As3bwfA_5hJIhybV/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "عبدالشافي رمضان",
        "phone": "01212910637",
        "photoUrl": "https://drive.google.com/file/d/1GOLnPF8qjEHs__4zHKR4MWS-dHo0oDNt/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_182",
    "name": "Aly abdel fattah",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1kqi7Tjx53l5sgVYFGGan4lmzPygogz8D/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمود محمد مصطفى",
        "phone": "01286699490",
        "photoUrl": "https://drive.google.com/open?id=1bboBj_d7I5hbDllzM8Bja5HPz0xLmmiF"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_183",
    "name": "Khadija Abouhamda",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1FI8uvgwYa4HRDy6253k9o-OyEvi23d-1/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد موسى عبدالمقصود",
        "phone": "01287930613",
        "photoUrl": "https://drive.google.com/file/d/1vIV1-1aXwwJfGiOwHTNSV_HiP5ewXPAp/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_184",
    "name": "Aya Abusinoon",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1WMgS3X1VsQoz3tIYAQLeEVd0Hr_KB3pD/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [],
    "notes": [
      "kas"
    ]
  },
  {
    "id": "stu_185",
    "name": "Youssef Fathallah",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1tD8BCVOQx3KwA0BekGEybtJ4JAX_2pgb/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد محمد بكر",
        "phone": "01222323229",
        "photoUrl": "https://drive.google.com/file/d/1Tg0mQhTxfNiibhnp8QGfRg-aUVcIopNN/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_186",
    "name": "Adam Fathallah",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1hDiRuKeabyjx0-aKj3tnlfy1YO78mSqB/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "باسم رمضان ابو زيد",
        "phone": "01273459294",
        "photoUrl": "https://drive.google.com/file/d/1KfHxL6AcWYmYhS3goiZeRhQIoT9ToSn5/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_187",
    "name": "Zeina Fathallah",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1utULwPJZwgfWNfbO-5n8Adrod_BRqKHL/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "محمد احمد دياب",
        "phone": "01018587153",
        "photoUrl": "https://drive.google.com/file/d/18L1vXJPD6B1A5fvON2fKLFFdmtFvbV4p/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_188",
    "name": "Nourjannah Hassan",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1DLp6TVQylbmhpW5WaaMJKaGX8B5gY4lO/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "شريف احمد محمد سلامه",
        "phone": "01001707780",
        "photoUrl": "https://drive.google.com/file/d/1XkMS_DtZY9ddIvmbkwdgwQKd-zQE4HzG/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_189",
    "name": "Omar Hassan",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1zQZbvHm52ChxJDqpmpLZKmGikBClHmBZ/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "أحمد محمد ربيع",
        "phone": "01227711580",
        "photoUrl": "https://drive.google.com/open?id=1IiAmHEnJDpRV0veXbGhFst8svyFbNwR5"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_190",
    "name": "Yassin Ibrahim",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1UCnND_qEr3saK34KTKJLTajkvOFlriYN/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبدالله نبيه سيد",
        "phone": "01273614455",
        "photoUrl": "https://drive.google.com/file/d/1BIXkuymJO_xkYBtyPx2pl6EIwUIXEdVN/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_191",
    "name": "Yassin Karunakaran",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1lCj93i2ZQC1P6zTgLThBs3DPK9dVT2VI/view?usp=drivesdk",
    "gate": "الرئيسية/باص",
    "gateTags": [
      "main",
      "bus"
    ],
    "drivers": [
      {
        "name": "احمد",
        "phone": "01222271571",
        "photoUrl": ""
      }
    ],
    "notes": []
  },
  {
    "id": "stu_192",
    "name": "Hussein Khalil",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1hPK55aTK8hJx-pl6YEzaFzSrFA5qYbWk/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "سليمان محمود سليمان",
        "phone": "01278289003",
        "photoUrl": "https://drive.google.com/file/d/1pTP-1pohJRzZUQjcb_Jox9f8OadrWmKU/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_193",
    "name": "Mohamed Korayem",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1EI50sKn-yxJHTDvIwzQG39RsK2WeDgDe/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "خالد احمد عبدالحميد",
        "phone": "01210141690",
        "photoUrl": "https://drive.google.com/open?id=1KDSe_Ipdq-nQFwrr23vRZc3Cdu-l_uwz"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_194",
    "name": "Dahab Mahgoub",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1xz7S3Ck6B8jzJXeS22489Df4x3izvQZ0/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "يوسف ممدوح دسوقي",
        "phone": "01156199005",
        "photoUrl": "https://drive.google.com/file/d/1LoFQW-i6MpNwDp5cZmBydZ2oYVshYVty/view?usp=drivesdk"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_195",
    "name": "Lara Sakr",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1NeHv7_0Xd2G40UAks93Ghfw6dWvDO54v/view?usp=drivesdk",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "معاويه تيا الاحمر",
        "phone": "01278730535",
        "photoUrl": ""
      },
      {
        "name": "عمرو جمال احمد",
        "phone": "01212744413",
        "photoUrl": "https://drive.google.com/file/d/1rWo1aV4by2n9ELsJ7EGlyN2F1Gd4svQB/view?usp=drive_link"
      },
      {
        "name": "مصطفى محمد مصطفى",
        "phone": "01210040943",
        "photoUrl": "https://drive.google.com/file/d/1yGTZCCJw3SDvAlt7nyRevuxE1NH0flfk/view?usp=drive_link"
      }
    ],
    "notes": []
  },
  {
    "id": "stu_196",
    "name": "Lotfy Soliman",
    "grade": "Gr12",
    "photoUrl": "https://drive.google.com/file/d/1L7t47r9XZsXbgMLxYiplsGs9xTSv6X7A/view?usp=drive_link",
    "gate": "الرئيسية",
    "gateTags": [
      "main"
    ],
    "drivers": [
      {
        "name": "عبدالله امام علي",
        "phone": "01100449093",
        "photoUrl": "https://drive.google.com/file/d/1yB4HCYGF_euNZUggqy-eqbFfO8hRHvzU/view?usp=drive_link"
      }
    ],
    "notes": []
  }
];
