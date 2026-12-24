/**
 * Safe, reversible client-side Arabic -> English DOM translator.
 * Only modifies visible text nodes and placeholder/title/aria-label attributes
 * when English mode is enabled. Never alters React state, <option value>,
 * form .value, Firestore payloads, or Arabic proper names.
 */

const ARABIC_RE = /[\u0600-\u06FF]/;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'SVG']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const AR_TO_EN: Record<string, string> = {
  // Common single words & actions
  'الكل': 'All',
  'نعم': 'Yes',
  'لا': 'No',
  'حفظ': 'Save',
  'حذف': 'Delete',
  'تعديل': 'Edit',
  'إضافة': 'Add',
  'إلغاء': 'Cancel',
  'إغلاق': 'Close',
  'فتح': 'Open',
  'مسح': 'Clear',
  'بحث': 'Search',
  'تحديث': 'Refresh',
  'تحديث البيانات': 'Refresh',
  'تصدير': 'Export',
  'تصدير CSV': 'Export CSV',
  'استيراد': 'Import',
  'طباعة': 'Print',
  'مشاركة': 'Share',
  'نسخ': 'Copy',
  'نسخ النص': 'Copy Text',
  'نسخ الجدول': 'Copy Table',
  'رجوع': 'Back',
  'التالي': 'Next',
  'السابق': 'Previous',
  'تفعيل': 'Activate',
  'إيقاف': 'Pause',
  'موقوف': 'Paused',
  'نشط': 'Active',
  'غير نشط': 'Inactive',
  'منتهي': 'Ended',
  'مستمر': 'Ongoing',
  'مكتمل': 'Completed',
  'ملغي': 'Cancelled',
  'ملغاة': 'Cancelled',
  'معدّل': 'Edited',
  'اختياري': 'Optional',
  'مطلوب': 'Required',
  'إجراء': 'Action',
  'إجراءات': 'Actions',
  'التفاصيل': 'Details',
  'الحالة': 'Status',
  'النوع': 'Type',
  'الفئة': 'Category',
  'الاسم': 'Name',
  'الاسم *': 'Name *',
  'الاسم الكامل': 'Full Name',
  'الاسم الكامل *': 'Full Name *',
  'الاسم الثلاثي': 'Full Name',
  'التاريخ': 'Date',
  'الوقت': 'Time',
  'التوقيت': 'Timing',
  'التوقيت:': 'Timing:',
  'التاريخ:': 'Date:',
  'اليوم': 'Today',
  'اليوم:': 'Today:',
  'المدة': 'Duration',
  'المدة المنقضية': 'Elapsed',
  'الهاتف': 'Phone',
  'رقم الهاتف': 'Phone Number',
  'الهاتف (اختياري)': 'Phone (optional)',
  'البريد الإلكتروني': 'Email',
  'ملاحظات': 'Notes',
  'ملاحظات إضافية': 'Additional Notes',
  'ملاحظات:': 'Notes:',
  'العدد': 'Count',
  'الكمية': 'Quantity',
  'الرقم': 'No.',
  'الرمز': 'Code',
  'الكود': 'Code',
  'المعرف': 'ID',
  'القسم': 'Department',
  'الجهة': 'Entity',
  'الجهة *': 'Entity *',
  'الوحدة': 'Unit',
  'المبنى': 'Building',
  'الغرفة': 'Room',
  'المكان': 'Location',
  'المنطقة': 'Zone',
  'العنوان': 'Title',
  'الغرض': 'Purpose',
  'الصفة': 'Role',
  'المسمى': 'Title',
  'المسمى الوظيفي': 'Job Title',
  'اللون': 'Color',
  'الموديل': 'Model',
  'عام': 'General',
  'أخرى': 'Other',
  'عام / أخرى': 'General / Other',
  'صورة': 'Photo',
  'صور': 'Photos',
  'ملف': 'File',
  'ملفات': 'Files',
  'مسجل بواسطة': 'Recorded By',
  'حفظ بواسطة': 'Saved By',
  'مسؤول الإعداد': 'Configured By',
  'اسم الملف': 'File Name',
  'تاريخ الرفع': 'Upload Date',
  'إدارة': 'Manage',
  'بنجاح': 'Successfully',
  'خطأ': 'Error',
  'تنبيه': 'Alert',
  'تحذير': 'Warning',
  'جاري التحميل...': 'Loading...',
  'جاري الحفظ...': 'Saving...',
  'جاري الرفع...': 'Uploading...',
  'جاري الاستيراد...': 'Importing...',
  'حفظ التعديلات': 'Save Changes',
  'حفظ التعديل': 'Save Changes',
  'حفظ الإعدادات': 'Save Settings',
  'حفظ الوقت': 'Save Time',
  'حفظ التوقيت': 'Save Timing',
  'حفظ السبب': 'Save Reason',
  'حذف السجل': 'Delete Record',
  'حذف الصورة': 'Remove Photo',
  'إزالة الصورة': 'Remove Photo',
  'تغيير الصورة': 'Change Photo',
  'إضافة صور': 'Add Photos',
  'تصوير': 'Capture',
  'تصوير بالكاميرا': 'Take Photo',
  'مسح البحث': 'Clear Search',
  'إلغاء الفلاتر': 'Clear Filters',
  'تصفية بالتاريخ': 'Filter by Date',
  'كل الأيام': 'All Days',
  'كل الحالات': 'All Statuses',
  'كل البوابات': 'All Gates',
  'المعروض:': 'Showing:',
  'إجمالي القائمة': 'Total Listed',
  'استعادة الأصل': 'Restore Default',
  'اختيار سريع:': 'Quick Select:',
  'اضغط': 'Click',
  'من – إلى': 'From – To',

  // Days of week
  'الأحد': 'Sunday',
  'الإثنين': 'Monday',
  'الاثنين': 'Monday',
  'الثلاثاء': 'Tuesday',
  'الأربعاء': 'Wednesday',
  'الخميس': 'Thursday',
  'الجمعة': 'Friday',
  'السبت': 'Saturday',
  'صباحاً': 'AM',
  'مساءً': 'PM',
  'ظهر': 'Back',
  'وش': 'Front',

  // School & Gates
  'مدرسة شودس الأمريكية - الإسكندرية': 'Schutz American School - Alexandria',
  'البوابة': 'Gate',
  'البوابات': 'Gates',
  'البوابة *': 'Gate *',
  'البوابة:': 'Gate:',
  'الرئيسية': 'Main',
  'البوابة الرئيسية': 'Main Gate',
  'بوابة الحضانة 2': 'Nursery Gate 2',
  'بوابة العمال': 'Workers Gate',
  'بوابة الجراج': 'Garage Gate',
  'غرفة التحكم': 'Control Room',
  'بوابة 1 (المشاة)': 'Gate 1 (Pedestrians)',
  'بوابة 2 (السيارات)': 'Gate 2 (Vehicles)',
  'بوابة 2': 'Gate 2',
  'بوابه 2': 'Gate 2',
  'بوابة الباصات': 'Bus Gate',
  'بوابة الخروج': 'Exit Gate',
  'البوابة والوردية': 'Gate & Shift',
  'الوردية': 'Shift',
  'الوردية *': 'Shift *',
  'الوردية الصباحية': 'Morning Shift',
  'الوردية المسائية': 'Evening Shift',
  'الوردية الليلية': 'Night Shift',
  'الوردية الصباحية (07:00 - 15:00)': 'Morning Shift (07:00 - 15:00)',
  'الوردية المسائية (15:00 - 23:00)': 'Evening Shift (15:00 - 23:00)',
  'الوردية الليلية (23:00 - 07:00)': 'Night Shift (23:00 - 07:00)',
  'النقطة / البوابة': 'Post / Gate',
  'نقطة الخدمة': 'Service Post',
  'السور والمحيط الخارجي': 'Perimeter & Fence',
  'المباني والفصول': 'Buildings & Classrooms',
  'داخل المدرسة': 'Inside Campus',
  'خارج الحرم': 'Outside Campus',
  'المدرسة': 'School',

  // Buildings & Floors (Keys / Housing)
  'مبنى الحضانة': 'Nursery Building',
  'مبنى الابتدائي': 'Elementary Building',
  'مبنى الإعدادي': 'Middle School Building',
  'مبنى الثانوي': 'High School Building',
  'مبنى روي والورش': 'Roy Building & Workshops',
  'مبنى الفيلا': 'Villa Building',
  'شقق الإقامة': 'Housing Apartments',
  'شقق الحضانة': 'Nursery Apartments',
  'شقق الثانوي': 'High School Apartments',
  'الملعب والعيادة والمسبح': 'Field, Clinic & Pool',
  'الملعب المغطى': 'Covered Court',
  'منطقة العيادة': 'Clinic Area',
  'مفاتيح مجمعة وإضافية': 'Master & Extra Keys',
  'ماستر الحضانة': 'Nursery Master Key',
  'المسرح': 'Theater',
  'السطح': 'Roof',
  'البدروم': 'Basement',
  'الدور الأرضي': 'Ground Floor',
  'الدور الأول': '1st Floor',
  'الدور الثاني': '2nd Floor',
  'الدور الثالث': '3rd Floor',
  'الدور الرابع / السطح': '4th Floor / Roof',
  'روي - الدور الأول': 'Roy - 1st Floor',
  'روي - الدور الثاني': 'Roy - 2nd Floor',
  'روي - الدور الثالث': 'Roy - 3rd Floor',
  'حمام الأولاد': 'Boys Restroom',
  'حمام البنات': 'Girls Restroom',
  'شاغرة': 'Vacant',
  'مسكونة': 'Occupied',

  // Navigation & Tabs
  'لوحة القيادة': 'Dashboard',
  'تسجيل الموظفين': 'Staff Check-in',
  'الموظفين': 'Staff',
  'الطلاب': 'Students',
  'الطلاب (متأخرين / خروج مبكر)': 'Students (Late / Early Exit)',
  'الأمن والشرطة': 'Security & Police',
  'الزوار والعمال': 'Visitors & Workers',
  'تسجيل الزائرين': 'Visitors',
  'الزوار': 'Visitors',
  'العمال': 'Workers',
  'عمال': 'Workers',
  'زوار': 'Visitors',
  'السيارات': 'Vehicles',
  'حركة السيارات': 'Vehicle Movement',
  'المقيمين': 'Residents',
  'أحوال البوابة': 'Gate Status',
  'الأحوال والمفاتيح': 'Status & Keys',
  'المفاتيح': 'Keys',
  'البلاغات والتفقدات': 'Incidents & Patrols',
  'البلاغات': 'Incidents',
  'المحاضر والطباعة': 'Reports & Print',
  'المحاضر': 'Reports',
  'الأرشيف': 'Archive',
  'الأرشيف الشهري': 'Monthly Archive',
  'الإعدادات': 'Settings',
  'الإعدادات والفريق': 'Settings & Team',

  // Attendance Tab
  'حضور': 'Check In',
  'انصراف': 'Check Out',
  'الحضور': 'Check-in',
  'الانصراف': 'Check-out',
  'حضور اليوم': "Today's Attendance",
  'إجمالي الحضور': 'Total Attendance',
  'تسجيل حضور': 'Check In',
  'تسجيل دخول': 'Check In',
  'تسجيل خروج': 'Check Out',
  'دخول': 'In',
  'خروج': 'Out',
  'دخول:': 'In:',
  'خروج:': 'Out:',
  'انصرف': 'Checked Out',
  'انصرف:': 'Checked Out:',
  'بالداخل': 'Inside',
  'بالداخل:': 'Inside:',
  'بالخارج': 'Outside',
  'بالخارج الآن': 'Currently Out',
  'لم يحضر': 'Absent',
  'لم يحضر بعد': 'Not Checked In',
  'لم يسجل حضور': 'Not Checked In',
  'لم يدخل بعد': 'Not Entered Yet',
  'في الموعد': 'On Time',
  '· في الموعد': '· On Time',
  'منضبط': 'On Time',
  'تأخير': 'Late',
  'التأخير': 'Late',
  'حالات التأخير': 'Late Arrivals',
  'بداية التأخير': 'Late Threshold',
  'وقت الحضور *': 'Check-in Time *',
  'وقت الانصراف': 'Check-out Time',
  'وقت الدخول': 'Entry Time',
  'وقت الدخول *': 'Entry Time *',
  'وقت الخروج': 'Exit Time',
  'وقت الخروج *': 'Exit Time *',
  'وقت العودة': 'Return Time',
  'عودة': 'Return',
  'العودة': 'Return',
  'سبب الانصراف': 'Early Exit Reason',
  'إضافة سبب الحضور المبكر': 'Add Early Arrival Reason',
  'سبب الحضور المبكر': 'Early Arrival Reason',
  '+ أوفر تايم': '+ Overtime',
  'حذف الأوفر تايم': 'Remove Overtime',
  'حفظ الأوفر تايم': 'Save Overtime',
  'حذف السبب': 'Delete Reason',
  'كشف الحضور': 'Attendance Sheet',
  'سجلات الحضور': 'Attendance Records',
  'سجل الحضور': 'Attendance Log',
  'كشف الحضور والانصراف والتأخيرات اليومي': 'Daily Attendance & Late Arrivals Sheet',
  'موظفون ومعلمون': 'Staff & Teachers',
  'عمال وصيانة وسائقون': 'Workers, Maintenance & Drivers',
  'معلم / هيئة تدريس': 'Teacher / Faculty',
  'موظف إداري': 'Admin Staff',
  'إدارة عليا': 'Senior Management',
  'عامل / صيانة ونظافة': 'Worker / Maintenance',
  'سائق / حركة': 'Driver / Fleet',
  'موظف / مدرس': 'Staff / Teacher',
  'الهيئة الإدارية': 'Administration',
  'القسم / الإدارة': 'Department',
  'القسم / الجهة': 'Department / Company',
  'القسم / المرحلة': 'Department / Stage',
  'اسم الموظف *': 'Employee Name *',
  'تسجيل اسم جديد': 'Register New Name',
  'حذف من القائمة': 'Remove from List',
  'حذف سجل حضور': 'Delete Attendance Record',
  'إدارة القائمة الثابتة واستيراد الأسماء': 'Manage Roster & Import Names',
  'لصق واستيراد قائمة أسماء دفعة واحدة': 'Paste & Bulk Import Names',
  'حفظ هذا الاسم ضمن القائمة الثابتة تلقائياً': 'Auto-save this name to the permanent roster',
  'قائمة الموظفين والمعلمين الثابتة غير مستوردة بعد': 'Permanent staff & teachers roster not imported yet',
  'قائمة العمال الثابتة غير مستوردة بعد': 'Permanent workers roster not imported yet',
  'لا توجد أسماء عمال في القائمة الثابتة بعد.': 'No workers in the permanent roster yet.',
  'لا توجد سجلات حضور لهذا التاريخ.': 'No attendance records for this date.',
  'لا توجد سجلات حضور في هذا الشهر.': 'No attendance records for this month.',
  'موظفون حاضرون الآن (إضافة كمأمورية):': 'Staff currently checked in (assign to mission):',

  // Students Tab
  '+ طالب': '+ Student',
  'الطالب': 'Student',
  'اسم الطالب *': 'Student Name *',
  'الصف': 'Grade',
  'الصف الدراسي': 'Grade Level',
  'المرحلة أو الصف': 'Stage or Grade',
  'رياض الأطفال': 'Early Childhood / KG',
  'الابتدائي': 'Elementary',
  'الإعدادي': 'Middle School',
  'الثانوي': 'High School',
  'الثانوي (14–17)': 'High School (14–17)',
  'أطفال': 'Children / KG',
  'السجل اليومي': 'Daily Log',
  'حركات اليوم': "Today's Movements",
  'حذف الطالب': 'Delete Student',
  'إضافة سائق': 'Add Driver',
  'حذف السائق': 'Delete Driver',
  'اسم السائق': 'Driver Name',
  'السائقون:': 'Drivers:',
  'ولي الأمر': 'Parent / Guardian',
  'ولي أمر': 'Parent',
  'ولي أمر / ضيف': 'Parent / Guest',
  'تعديل البيانات أو السائق أو الصورة': 'Edit details, driver, or photo',
  'ابحث باسم الطالب أو السائق أو رقم الهاتف...': 'Search by student name, driver, or phone...',
  'رابط صورة الطالب (Google Drive أو https://)': 'Student photo URL (Google Drive or https://)',
  'رابط صورة السائق (Google Drive أو https://)': 'Driver photo URL (Google Drive or https://)',
  'حذف سجل اليوم': "Delete Today's Log",

  // Permits / Visitors / Workers
  'زائر': 'Visitor',
  'عامل / مقاول': 'Worker / Contractor',
  'عمال ومقاولون': 'Workers & Contractors',
  'تصريح خروج': 'Exit Permit',
  'تصريح خروج وعودة': 'Exit & Return Permit',
  'تصاريح خروج': 'Exit Permits',
  '+ تصريح خروج': '+ Exit Permit',
  'تصاريح الحركة': 'Movement Permits',
  'حركة البوابات': 'Gate Movement',
  'تسجيل سريع': 'Quick Log',
  'تسجيل الزيارة': 'Log Visit',
  'حفظ الدخول': 'Save Entry',
  'حفظ التصريح': 'Save Permit',
  'إلغاء التصريح': 'Cancel Permit',
  'حذف التصريح': 'Delete Permit',
  'حذف تصريح حركة': 'Delete Movement Permit',
  'تسجيل خروج الآن': 'Check Out Now',
  'بطاقة الزائر': 'Visitor Badge',
  'النوع والبطاقة': 'Type & Badge',
  'الغرض والمستضيف': 'Purpose & Host',
  'الشركة / الصفة': 'Company / Role',
  'القسم أو الشركة': 'Dept or Company',
  'الاسم / الشركة': 'Name / Company',
  'الاسم / الجهة': 'Name / Entity',
  'الصفة / الدور *': 'Role / Position *',
  'ساعات متوقعة': 'Expected Hours',
  'تنبيه العمال (س)': 'Worker Overtime Alert (h)',
  'صور البطاقات': 'ID Card Photos',
  'بدون صور بطاقة': 'No ID Photos',
  'تصوير البطاقة (وش وظهر) — تُحفظ في Google Drive': 'Capture ID Card (Front & Back) — saved to Google Drive',
  'اكتب اسم الزائر أو العامل للبحث عن صورة البطاقة...': 'Type visitor or worker name to search for ID photo...',
  'ابحث بالاسم داخل الزيارات وGoogle Drive لمعرفة هل تم تصوير البطاقة': 'Search visits & Google Drive for existing ID photos',
  'يتحقق من سجل الزيارات ويبحث داخل مجلد Google Drive الخاص بصور البطاقات': 'Checks visit log and searches Google Drive ID photo folder',
  'الصق رابط مجلد Google Drive الخاص بصور البطاقات هنا...': 'Paste Google Drive ID photos folder URL here...',
  'اضغط «بحث في Drive» للتحقق من وجود صور بطاقات مرفوعة في Google Drive.': 'Click "Search Drive" to check for uploaded ID photos.',
  'لا توجد زيارات مسجلة بهذا الاسم داخل النظام حتى الآن.': 'No visits logged under this name yet.',
  'لا توجد تصاريح مطابقة للفلتر المحدد.': 'No permits match the selected filter.',
  'لا توجد تصاريح أو حركة بوابات لهذا التاريخ.': 'No permits or gate movements for this date.',
  'سجل حركة البوابات والعمال والزوار والمركبات': 'Gate Movement, Workers, Visitors & Vehicles Log',
  'إدارة الزيارات ودخول العمال وتصاريح الخروج وتصوير البطاقة (وش وظهر) — حركة السيارات في تبويب «حركة السيارات»': 'Manage visits, workers, exit permits & ID photos — vehicles are in the "Vehicles" tab',
  'بحث في Drive': 'Search Drive',
  'فتح في Drive': 'Open in Drive',
  'فتح مجلد Drive': 'Open Drive Folder',
  'فتح المجلد': 'Open Folder',
  'ملفات Drive': 'Drive Files',
  'لا توجد صور مطابقة للاسم داخل Google Drive.': 'No matching photos found in Google Drive.',
  'تعذر البحث داخل Google Drive حالياً.': 'Unable to search Google Drive right now.',
  'جاري تحميل ملفات Google Drive...': 'Loading Google Drive files...',
  'افتح الصورة مباشرة على Google Drive بحسابك لعرضها بدقة كاملة.': 'Open directly on Google Drive to view full resolution.',
  'قد يتطلب عرض الصورة مباشرةً فتحها في Google Drive بحسابك.': 'Viewing this image directly may require opening it in Google Drive.',
  'غادر': 'Exited',
  'المدة / الحالة': 'Duration / Status',

  // Vehicles & Fleet
  'السيارة': 'Vehicle',
  'مركبة / سيارة': 'Vehicle',
  'سيارة مسجلة': 'Registered Vehicle',
  'سيارات المدرسة': 'School Fleet',
  'سيارات المدرسة:': 'School Fleet:',
  'رقم السيارة': 'Vehicle No.',
  'رقم اللوحة': 'Plate Number',
  'لون السيارة': 'Vehicle Color',
  'المالك / السائق': 'Owner / Driver',
  'المأمورية': 'Mission',
  'المأمورية:': 'Mission:',
  'كل المأموريات': 'All Missions',
  'مشاوير اليوم:': "Today's Trips:",
  'مكان الانتظار': 'Parking Location',
  'مكان الانتظار:': 'Parking:',
  'نفس المرافقين': 'Same Companions',
  'اختصار مرافقين:': 'Quick Companions:',
  'عودة: بمفرده': 'Returned: Alone',
  'باص': 'Bus',
  'باص مدرسي': 'School Bus',
  'الباص المدرسي': 'School Bus',
  'سائق مدرسة': 'School Driver',
  'متابعة الحالة المباشرة ومكان الانتظار وآخر سائق لكل سيارة': 'Live status, parking spot & last driver for each vehicle',
  'اضغط «خروج» على أي سيارة أو سائق لبدء تسجيل الحركة مباشرة': 'Click "Out" on any vehicle or driver to log a trip directly',
  'اضغط «خروج» بجانب السائق لتسجيل حركته مع تعبئة اسمه ورقم سيارته المعتادة تلقائياً': 'Click "Out" next to a driver to auto-fill their usual vehicle',
  'ابحث برقم السيارة (1321، 1847...) أو اسم السائق أو المأمورية...': 'Search by vehicle no. (1321, 1847...), driver, or mission...',
  'بحث بالسائق، السيارة، المأمورية، الانتظار...': 'Search driver, vehicle, mission, parking...',
  'لا توجد سيارات أو سائقون مطابقون للتصفية الحالية.': 'No vehicles or drivers match the current filter.',
  'لا توجد سيارات مسجلة مطابقة للبحث أو التصفية الحالية.': 'No registered vehicles match the search or filter.',
  'لا توجد حركات سيارات مطابقة للتصفية الحالية.': 'No vehicle movements match the current filter.',
  'لا توجد حركات مسجلة لهذه السيارة بعد': 'No movements logged for this vehicle yet',
  'تسجيل سيارة مصرح لها / ملصق دائم': 'Register Authorized Vehicle / Permanent Sticker',
  'السيارات المحفوظة هنا تظهر تلقائياً في البحث عند تسجيل دخول سيارة بالبوابة': 'Saved vehicles auto-appear in search at the gate',
  'تصريح وقوف دائم / سيارة إضافية / تعليمات خاصة...': 'Permanent parking permit / extra vehicle / special instructions...',
  'نفس ترتيب الكشف اليومي: السائق، رقم السيارة، وقت الخروج، وقت الدخول، المرافقون، العودة/الملاحظات': 'Daily log order: Driver, Vehicle No., Out Time, In Time, Companions, Return/Notes',

  // Residents & Housing
  'مقيم': 'Resident',
  'مقيم رئيسي': 'Primary Resident',
  'إجمالي المقيمين': 'Total Residents',
  'زوج / زوجة': 'Spouse',
  'شقة': 'Apt',
  'الملصق': 'Sticker',
  'رقم الملصق': 'Sticker No.',
  'اسم المقيم': 'Resident Name',
  'سفر': 'Travel',
  'سفر مقيم': 'Resident Travel',
  'سفر المقيم': 'Resident Travel',
  'كل السفر': 'All Travel',
  'كل الخروج': 'All Exits',
  'جهة السفر': 'Destination',
  'مسافرون حالياً': 'Currently Traveling',
  'تسجيل عودة': 'Log Return',
  'عاد للحرم': 'Returned to Campus',
  'عادت للحرم': 'Returned to Campus',
  'عادوا للحرم': 'Returned',
  'تفاصيل الخروج': 'Exit Details',
  'المبنى / اللوحة': 'Building / Plate',
  'تاريخ البدء *': 'Start Date *',
  'وقت البداية *': 'Start Time *',
  'وقت الانتهاء': 'End Time',
  'وقت الانتهاء *': 'End Time *',
  'تاريخ الانتهاء': 'End Date',
  'ابحث بالاسم، رقم الشقة (22-W1)، التحويلة (121)، اسم الطفل، أو المبنى...': 'Search by name, apartment (22-W1), extension (121), child, or building...',
  'ابحث بالاسم، رقم اللوحة، الهاتف، الملصق...': 'Search by name, plate, phone, sticker...',
  'ابحث بالاسم، الشقة، جهة السفر، أو الملاحظات...': 'Search by name, apartment, destination, or notes...',
  'اكتب أي جزء من اسم المقيم ليظهر لك فوراً مع صورته ورقم الشقة والتحويلة': 'Type any part of a resident name to find their photo, apartment & ext.',
  'اضغط على أي شقة لعرض الصور كاملة أو تسجيل سيارة لها': 'Click any apartment to view photos or register a vehicle',
  'لا توجد وحدات مطابقة لنتيجة البحث.': 'No units match the search.',

  // Security & Police Service
  'أمن الشركة': 'Company Security',
  'أمن الشركة:': 'Company Security:',
  'خدمة الشرطة': 'Police Service',
  'خدمة الشرطة:': 'Police Service:',
  'بدء خدمة': 'Start Shift',
  'تسجيل بدء خدمة': 'Start Duty Shift',
  'إنهاء الخدمة': 'End Shift',
  'إنهاء': 'End',
  'انتهاء': 'End',
  'في الخدمة الآن': 'On Duty Now',
  'حفظ وقت الخدمة': 'Save Duty Time',
  'وقت البدء': 'Start Time',
  'حذف سجل خدمة': 'Delete Shift Record',
  'تأكيد الانتهاء': 'Confirm End',
  'متابعة أفراد أمن الشركة (7) وخدمة الشرطة (7) وتسجيل وحفظ أوقات الخدمة': 'Track Company Security (7) & Police Service (7) shifts and duty hours',
  'أمن الشركة وخدمة الشرطة — حفظ فوري في السجل': 'Company Security & Police Service — instant save',
  'لا توجد أوقات خدمة محفوظة مطابقة للتصفية الحالية.': 'No saved duty logs match the current filter.',
  'ملاحظات (جهاز لاسلكي / سلاح / تسليم)': 'Notes (radio / equipment / handover)',

  // Gate Handover, Custodies & Keys
  'العهدة': 'Custody',
  'العهدة المسلمة': 'Items Handed Over',
  'في العهدة': 'In Custody',
  'تم التسلم': 'Delivered',
  'تم التسلم إلى': 'Delivered To',
  'لم تُسلّم بعد': 'Pending Handover',
  'تأكيد التسلم': 'Confirm Receipt',
  'تأكيد التسليم': 'Confirm Handover',
  'استلم:': 'Received by:',
  'سلّم:': 'Handed by:',
  'المسلِّم *': 'Handed Over By *',
  'المستلِم *': 'Received By *',
  'اسم المسلِّم *': 'Handed Over By *',
  'اسم المستلِم *': 'Received By *',
  'المستلم الحالي': 'Current Holder',
  'المستلم': 'Holder',
  'المستلم:': 'Holder:',
  'اسم المستلم': 'Recipient Name',
  'اسم المستلم *': 'Recipient Name *',
  'استُلمت من': 'Received From',
  'استلام': 'Receive',
  'تسليم': 'Hand Over',
  'وقت الاستلام *': 'Received Time *',
  'وقت التسلم': 'Handover Time',
  'ملاحظات التسلم': 'Receipt Notes',
  'ملاحظات التسليم': 'Handover Notes',
  'النوع والعهدة': 'Type & Item',
  'الاستلام والمدة': 'Received & Duration',
  'البداية والمدة': 'Start & Duration',
  'موقع التسليم': 'Handover Location',
  'حالة البوابة': 'Gate Condition',
  'سليمة وهادئة': 'Normal & Calm',
  'تحتاج متابعة': 'Needs Follow-up',
  'آمن / سليم': 'Safe / Normal',
  'عطل / مشكلة': 'Issue / Fault',
  'مبلغ مالي': 'Cash / Money',
  'أمانة / طرد': 'Package / Deposit',
  'مستندات / أوراق': 'Documents / Papers',
  'مفاتيح / أدوات': 'Keys / Tools',
  'حذف العهدة': 'Delete Custody',
  'حذف سجل عهدة': 'Delete Custody Record',
  'أحوال طول المدة': 'Extended Hold Notes',
  'أحوال طول مدة استلام البوابة (عُهد / مبالغ مالية / أمانات)': 'Gate Custody Log (Cash / Packages / Deposits)',
  'سجل التسليم والتسلم وأحوال البوابات': 'Shift Handover & Gate Status Log',
  'تسجيل أحوال البوابة وتسليم واستلام الوردية': 'Record Gate Status & Shift Handover',
  'تسليم واستلام اليوم': "Today's Handovers",
  'حذف سجل تسليم واستلام': 'Delete Handover Record',
  'يوثق حالة البوابة وطول المدة والملاحظات والعهدة بين المسلِّم والمستلِم': 'Documents gate condition, duration, notes & custody between officers',
  'لا توجد عُهد أو مبالغ مالية مسجلة أثناء استلام البوابة حتى الآن.': 'No custody items or cash logged yet.',
  'لا توجد سجلات تسليم واستلام مطابقة حتى الآن.': 'No handover records match yet.',
  'لا توجد سجلات تسليم واستلام في هذا الشهر.': 'No handover records for this month.',
  'أحوال طول المدة / ملاحظة متابعة (اختياري)': 'Follow-up / duration note (optional)',
  'أحوال طول المدة / ملاحظة عند الانتهاء (اختياري)': 'Completion / duration note (optional)',
  'إضافة سريعة لأحوال البوابة (اضغط للإدراج):': 'Quick gate status notes (click to insert):',
  'مثال: البوابة سليمة ومغلقة، الإضاءة والكاميرات تعمل، لا توجد ملاحظات خلال الوردية...': 'e.g., Gate secure and locked, lights and cameras working, no issues...',
  'مثال: استمر الهدوء، أو أعمال صيانة متوقعة لمدة ساعتين...': 'e.g., Remained calm, or scheduled maintenance for 2 hours...',
  'مثال: استمرت الحالة بهدوء وتم الإغلاق بنجاح...': 'e.g., Situation remained calm and closed successfully...',
  'تم الاستلام كاملاً بدون ملاحظات...': 'Received in full with no issues...',
  'سجّل أي مبلغ مالي أو أمانة أو شيء استلمته أثناء نوبتجيتك، وبعد تسليمه اضغط «تم التسلم»': 'Log any cash, parcel, or item received during shift; click "Delivered" after handover',
  'العهدة المسلمة (اختياري: جهاز لاسلكي، مفاتيح، كشاف، سجل الزوار...)': 'Custody items (optional: radio, keys, flashlight, visitor log...)',
  'ملاحظات إضافية (اختياري: مظروف مغلق، لمن تُسلَّم...)': 'Additional notes (optional: sealed envelope, recipient...)',

  // Keys
  'مفتاح': 'Key',
  'إضافة مفتاح': 'Add Key',
  'حذف مفتاح': 'Delete Key',
  'اسم المفتاح': 'Key Name',
  'صرف': 'Check Out',
  'وقت الصرف': 'Check-out Time',
  'متاح بالغرفة': 'Available',
  'مصروف (عهدة)': 'Checked Out',
  'قيد الصيانة': 'Maintenance',
  'الغرفة / المبنى': 'Room / Building',
  'كشف عهدة المفاتيح والتفقدات الأمنية': 'Key Custody & Security Patrols Report',
  'المفاتيح المصروفة (عهدة مفتوحة وقت الطباعة)': 'Keys Checked Out (at print time)',
  'جميع المفاتيح مودعة بالكامل داخل غرفة الأمن.': 'All keys are secured in the security office.',
  'لا توجد حركات مفاتيح مسجلة حتى الآن.': 'No key movements logged yet.',
  'لا توجد مفاتيح مطابقة للبحث أو اللوحة المختارة.': 'No keys match the search or board.',
  'ابحث باسم الغرفة، الكود (N-11، G-04، H-14)، الشقة، أو المستلم...': 'Search room, code (N-11, G-04, H-14), apt, or holder...',
  'إضافة مفتاح جديد (مثال: غرفة الأرشيف الجديدة / بوابة الطوارئ)': 'Add new key (e.g., Archive Room / Emergency Gate)',

  // Patrols & Incidents
  'بلاغ': 'Incident',
  'بلاغات مفتوحة': 'Open Incidents',
  'تسجيل البلاغ': 'Log Incident',
  'رفع البلاغ': 'Submit Incident',
  'تم رفع بلاغ': 'Incident Reported',
  'عنوان البلاغ *': 'Incident Title *',
  'تفاصيل البلاغ *': 'Incident Details *',
  'الأهمية': 'Severity',
  'درجة الأهمية': 'Severity',
  'درجة الأهمية *': 'Severity *',
  'منخفضة': 'Low',
  'متوسطة': 'Medium',
  'عاجلة': 'High',
  'قصوى': 'Critical',
  'تمت المعالجة': 'Resolved',
  'ملاحظة أمنية': 'Security Note',
  'الجولات الأمنية': 'Security Patrols',
  'إجمالي الجولات': 'Total Patrols',
  'النقطة': 'Checkpoint',
  'نقطة التفقد *': 'Checkpoint *',
  'النقطة والمنطقة': 'Checkpoint & Zone',
  'المفتش': 'Inspector',
  'النتيجة': 'Result',
  'نتيجة الفحص': 'Inspection Result',
  'وقت الجولة *': 'Patrol Time *',
  'توثيق الجولة': 'Log Patrol',
  'حذف الجولة': 'Delete Patrol',
  'حذف جولة تفقد': 'Delete Patrol Round',
  'بلاغات الجولات والملاحظات الأمنية': 'Patrol Incidents & Security Notes',
  'تحويل ملاحظة الجولة إلى بلاغ رسمي': 'Escalate patrol note to official incident',
  'تحويل إلى بلاغ رسمي في سجل البلاغات': 'Convert to official incident report',
  'لا توجد جولات تفقد مسجلة لهذا التاريخ.': 'No patrols logged for this date.',
  'لا توجد تفقدات أمنية في هذا الشهر.': 'No patrols logged for this month.',
  'لا توجد حوادث أو ملاحظات غير اعتيادية خلال الوردية.': 'No incidents or unusual notes during the shift.',
  'سيُحفظ تلقائياً في سجل البلاغات والحوادث ويظهر في لوحة القيادة': 'Auto-saved to incidents log and displayed on the dashboard',
  'تم رفع البلاغ وحفظه في سجل البلاغات والحوادث': 'Incident submitted and saved to the incidents log',
  'يمكنك رفع بلاغ مباشرة من أي جولة باستخدام زر «بلاغ» أو تسجيل بلاغ جديد بالأسفل': 'Click "Incident" on any patrol or log a new one below',
  'اشرح تفاصيل الواقعة أو الخطر المرصود أثناء الجولة...': 'Describe the incident or hazard observed...',
  'ملاحظات الإضاءة، الأبواب، الطفايات، الكاميرات...': 'Notes on lighting, doors, extinguishers, cameras...',
  'مثال: السور الشمالي / غرفة الكهرباء': 'e.g., North fence / Electrical room',
  'مثال: باب السور الخلفي غير مغلق / عطل كاميرا...': 'e.g., Back gate unlocked / camera offline...',
  'مثال: تم إبلاغ غرفة التحكم والصيانة...': 'e.g., Control room and maintenance notified...',
  'مثال: تم إبلاغ المشرف وغرفة التحكم فوراً...': 'e.g., Supervisor and control room notified immediately...',

  // Official Reports & Print
  'محضر جديد': 'New Report',
  'حفظ المحضر': 'Save Report',
  'حذف المحضر': 'Delete Report',
  'حذف محضر محفوظ': 'Delete Saved Report',
  'رقم المحضر': 'Report No.',
  'رقم الإذن': 'Permit No.',
  'محضر خروج': 'Exit Report',
  'محضر استلام': 'Receipt Report',
  'محضر استلام مخازن': 'Warehouse Receipt Report',
  'إذن انصراف شخصي': 'Personal Exit Permit',
  'محضر خروج أصناف ومعدات': 'Items & Equipment Exit Report',
  'محضر استلام أصناف ومعدات': 'Items & Equipment Receipt Report',
  'خروج أصناف': 'Items Exit',
  'استلام أصناف': 'Items Receipt',
  'استلام مخازن': 'Warehouse Receipt',
  'انصراف شخصي': 'Personal Exit',
  'كود الصنف': 'Item Code',
  'اسم الصنف': 'Item Name',
  'النوع / المواصفات': 'Type / Specs',
  'ملاحظات وحالة الصنف': 'Notes & Condition',
  'إضافة صف': 'Add Row',
  'حذف الصف': 'Remove Row',
  'الأصناف': 'Items',
  'اسم المورد': 'Supplier Name',
  'القسم المستفيد': 'Receiving Dept.',
  'بناءً على طلب': 'Requested By',
  'الغرض من الخروج': 'Reason for Exit',
  'تفاصيل الانصراف': 'Departure Details',
  'تفاصيل العملية': 'Operation Details',
  'العملية': 'Operation',
  'وقت الإصدار': 'Issue Time',
  'تاريخ التقرير': 'Report Date',
  'طباعة رسمية A4': 'Official A4 Print',
  'فتح / طباعة': 'Open / Print',
  'التقرير الشامل': 'Full Report',
  'التقرير اليومي الشامل للعمليات والأمن': 'Daily Comprehensive Operations & Security Report',
  'الاسم والتوقيع': 'Name & Signature',
  'الختم والتوقيع': 'Stamp & Signature',
  'اعتماد إدارة الأمن / مدير المدرسة:': 'Security Director / Head of School Approval:',
  'لا توجد محاضر محفوظة في هذا القسم بعد. املأ النموذج بالأعلى واضغط «حفظ المحضر».': 'No saved reports in this section yet. Fill the form above and click "Save Report".',
  'املأ الحقول للطباعة الجاهزة، أو اضغط «تفريغ للطباعة الورقية» لطباعة النموذج فارغاً للكتابة باليد.': 'Fill fields to print, or click "Clear for Blank Print" to print for handwriting.',

  // Archive & Admin & Google Sheets / WhatsApp
  'الأرشيف الشهري والتقارير التاريخية': 'Monthly Archive & Historical Reports',
  'تصدير CSV للشهر': 'Export Monthly CSV',
  'إدارة الأمن': 'Security Management',
  'مدير الأمن': 'Security Director',
  'مدير أمن (Admin)': 'Security Admin',
  'مشرف وردية': 'Shift Supervisor',
  'ضابط بوابة': 'Gate Officer',
  'ضابط أمن': 'Security Officer',
  'الصلاحية': 'Role',
  'إضافة للفريق': 'Add to Team',
  'اعتماد الحساب': 'Approve Account',
  'حذف حساب معتمد': 'Delete Approved Account',
  'الاسم والبريد': 'Name & Email',
  'حسابات Google المصرح لها بالدخول السحابي': 'Authorized Google Accounts',
  'لا توجد حسابات إضافية مضافة بعد (حساب مدير النظام الأساسي مفعل تلقائياً).': 'No extra accounts added yet (primary admin is active automatically).',
  'تُستخدم هذه الأسماء في قائمة تبديل الضابط المناوب على أجهزة البوابات': 'These names appear in the operator switcher on gate devices',
  'قائمة البوابات (بوابة في كل سطر — حتى 10)': 'Gates list (one per line — up to 10)',
  'قائمة الورديات (وردية في كل سطر — حتى 6)': 'Shifts list (one per line — up to 6)',
  'تؤثر مباشرة على التنبيهات والتقارير الرسمية المطبوعة': 'Directly affects alerts and printed official reports',
  'تُحفظ التعديلات مباشرة في قاعدة البيانات وتظهر على جميع الأجهزة': 'Changes sync immediately to all devices',
  'الربط والمزامنة مع Google Sheets': 'Google Sheets Sync',
  'مزامنة جميع السجلات مع Google Sheets': 'Sync All Records to Google Sheets',
  'اضغط «مزامنة جميع السجلات الآن» للربط بحساب Google وتفعيل الحفظ التلقائي.': 'Click "Sync All Records Now" to link Google and enable auto-sync.',
  'حفظ الرابط': 'Save Link',
  'ربط رابط Google Sheet موجود مسبقاً (اختياري لمشاركة نفس الملف بين البوابات)': 'Link existing Google Sheet URL (optional to share across gates)',
  'الأوراق المنفصلة داخل ملف Google Sheets (15 ورقة مستقلة):': 'Separate tabs inside Google Sheets (15 sheets):',
  'فتح واتساب': 'Open WhatsApp',
  'فتح في واتساب': 'Open in WhatsApp',
  'إرسال واتساب': 'Send WhatsApp',
  'حفظ المتابعة': 'Save Follow-up',

  // Empty & Search states
  'لا توجد سجلات مطابقة للبحث الحالي.': 'No records match the current search.',
  'لا توجد نتائج مطابقة للبحث أو الفلتر المحدد.': 'No results match the search or filter.',
  'لا توجد نتائج مطابقة للبحث أو التصفية المختارة.': 'No results match the search or filter.',
  'ابحث بالاسم...': 'Search by name...',
  'بحث في السجل...': 'Search log...',
  'إدخال أو تعديل الوقت يدوياً متاح للمشرف وغرفة التحكم فقط': 'Manual time editing is for supervisors and Control Room only',
  'تعديل الوقت متاح للمشرف وغرفة التحكم فقط': 'Time editing is for supervisors and Control Room only',
  'اتركه فارغاً لاستخدام التوقيت الحالي تلقائياً': 'Leave blank to use current time automatically',
  'اتركه فارغاً لاستخدام التوقيت الحالي تلقائياً (متاح للمشرف وغرفة التحكم فقط)': 'Leave blank for current time (supervisors & Control Room only)',
  'وقت يدوي:': 'Manual time:',
  'وقت الجولة اليدوي (اتركه فارغاً لاستخدام التوقيت الحالي)': 'Manual patrol time (leave blank for current time)',
  'وقت التسليم اليدوي (للمشرف وغرفة التحكم فقط — اتركه فارغاً للتوقيت الحالي)': 'Manual handover time (supervisors/Control Room only)',
  'تعديل الوقت يدوياً (المشرف وغرفة التحكم)': 'Edit time manually (Supervisor / Control Room)',
  'تعديل التوقيت يدوياً (المشرف وغرفة التحكم)': 'Edit timing manually (Supervisor / Control Room)',
  'تعديل الوقت وأحوال البوابة (المشرف وغرفة التحكم)': 'Edit time & gate status (Supervisor / Control Room)',
  'تعديل الوقت أو التفاصيل (المشرف وغرفة التحكم)': 'Edit time or details (Supervisor / Control Room)',
  'وقت التسلم (المشرف وغرفة التحكم)': 'Receipt time (Supervisor / Control Room)',
  'وقت الانتهاء (للمشرف وغرفة التحكم)': 'End time (Supervisor / Control Room)',
  'وقت الاستلام اليدوي (للمشرف وغرفة التحكم فقط)': 'Manual receipt time (Supervisor / Control Room)',
  'تعديل وقت الجولة (المشرف وغرفة التحكم)': 'Edit patrol time (Supervisor / Control Room)',
  'مثال: تصحيح توقيت الدخول بمعرفة المشرف...': 'e.g., Check-in time corrected by supervisor...',
  'مثال: فني كهرباء، عامل نظافة، سائق باص، معلم رياضيات': 'e.g., Electrician, cleaner, bus driver, math teacher',
  'مثال: المشتريات، HR، بنك / مالية...': 'e.g., Procurement, HR, bank / finance...',
  'مثال: القاهرة / مطار الإسكندرية / السفر للخارج': 'e.g., Cairo / Alexandria Airport / Travel abroad',
  'مثال: داخل المدرسة، بوابة العمال، بوابة 2...': 'e.g., Inside campus, Workers Gate, Gate 2...',
  'مثال: صيانة طارئة، تجهيز فعالية، نظافة إضافية بعد انتهاء اليوم الدراسي...': 'e.g., Emergency repair, event setup, extra cleaning...',
  'ابدأ بكتابة الاسم (مثال: Heather, Dina, Erik, Lowery...)': 'Start typing a name (e.g., Heather, Dina, Erik, Lowery...)',
  'سبب الخروج أو ملاحظات البوابة...': 'Exit reason or gate notes...',
  'اكتب اسم المستلم أو اختر من القائمة...': 'Type recipient name or pick from list...',
  'مثال: رشا+الطلبة، بمفرده، عاد بها...': 'e.g., Rasha+students, alone, returned...',
  'اكتب أي مستجدات أو متابعة خلال الفترة الحالية...': 'Write any updates or follow-ups...',
  'اكتب أي ملاحظات إضافية أو اتركها فارغة للكتابة باليد...': 'Add notes or leave blank for handwriting...',
  'حروف إنجليزية وأرقام و _ أو - أو . فقط': 'English letters, digits, _, -, or . only',
};

const DYNAMIC_RULES: Array<[RegExp, (...m: string[]) => string]> = [
  [/^الكل\s*\(([^)]+)\)$/, (_, n) => `All (${n})`],
  [/^حضور مبكر\s+(.+?)\s*د$/, (_, m) => `Early ${m}m`],
  [/^تأخير\s+(.+?)\s*د$/, (_, m) => `Late ${m}m`],
  [/^(\d+(?:\.\d+)?)\s*س\s*(\d+)\s*د$/, (_, h, m) => `${h}h ${m}m`],
  [/^(\d+(?:\.\d+)?)\s*س$/, (_, h) => `${h}h`],
  [/^(\d+)\s*د$/, (_, m) => `${m}m`],
  [/^فصل\s+(.+)$/, (_, n) => `Room ${n}`],
  [/^شقة\s+(.+)$/, (_, n) => `Apt ${n}`],
  [/^بوابة\s+(\d+)$/, (_, n) => `Gate ${n}`],
  [/^السبب:\s*(.+)$/, (_, r) => `Reason: ${translateString(r)}`],
  [/^دخول\s+(\d{1,2}:\d{2})$/, (_, t) => `In ${t}`],
  [/^خروج\s+(\d{1,2}:\d{2})$/, (_, t) => `Out ${t}`],
  [/^من\s+(\d{1,2}:\d{2})\s*إلى\s*(\d{1,2}:\d{2})$/, (_, a, b) => `${a} – ${b}`],
  [/^أمن الشركة\s*\((\d+)\)$/, (_, n) => `Company Security (${n})`],
  [/^خدمة الشرطة\s*\((\d+)\)$/, (_, n) => `Police Service (${n})`],
  [/^تمت إضافة\s+(.+?)\s*بنجاح$/, (_, x) => `Added ${x} successfully`],
  [/^تم حذف\s+(.+?)\s*بنجاح$/, (_, x) => `Deleted ${x} successfully`],
  [/^تم تسجيل زيارة\s+(.+)$/, (_, x) => `Visit logged for ${x}`],
  [/^تم تسجيل دخول\s+(.+)$/, (_, x) => `Checked in ${x}`],
  [/^تم تسجيل خروج\s+(.+)$/, (_, x) => `Checked out ${x}`],
  [/^تم تسجيل\s+(.+)$/, (_, x) => `Recorded ${x}`],
  [/^هل تريد حذف\s*[«"](.+?)[»"]\s*نهائياً؟$/, (_, x) => `Permanently delete "${x}"?`],
  [/^هل تريد حذف\s+(.+?)\s*نهائياً؟$/, (_, x) => `Permanently delete ${x}?`],
  [/^هل تريد حذف\s+(.+?)\s*؟$/, (_, x) => `Delete ${x}?`],
  [/^تعذر حذف السجل$/, () => 'Failed to delete record'],
  [/^تم حذف السجل$/, () => 'Record deleted'],
  [/^تعديل\s+(.+)$/, (_, x) => `Edit ${translateString(x)}`],
  [/^حذف\s+(.+)$/, (_, x) => `Delete ${translateString(x)}`],
  [/^إضافة\s+(.+)$/, (_, x) => `Add ${translateString(x)}`],
  [/^(\d+)\s*مفتاح$/, (_, n) => `${n} key(s)`],
  [/^(\d+)\s*طالب$/, (_, n) => `${n} student(s)`],
  [/^(\d+)\s*موظف$/, (_, n) => `${n} staff`],
  [/^(\d+)\s*عامل$/, (_, n) => `${n} worker(s)`],
  [/^(\d+)\s*زائر$/, (_, n) => `${n} visitor(s)`],
  [/^(\d+)\s*سيارة$/, (_, n) => `${n} vehicle(s)`],
  [/^(\d+)\s*بلاغ$/, (_, n) => `${n} incident(s)`],
  [/^(\d+)\s*جولة$/, (_, n) => `${n} patrol(s)`],
  [/^(\d+)\s*سجل$/, (_, n) => `${n} record(s)`],
  [/^مثال:\s*(.+)$/, (_, ex) => `e.g., ${ex}`],
  [/^(.+):\s*$/, (_, head) => `${translateString(head)}:`],
];

// Partial inline word/phrase replacements used ONLY inside compound strings containing separators
const INLINE_FIXUPS: Array<[RegExp, string]> = [
  [/\bرياض الأطفال\b/g, 'KG'],
  [/\bالابتدائي\b/g, 'Elementary'],
  [/\bالإعدادي\b/g, 'Middle'],
  [/\bالثانوي\b/g, 'High School'],
  [/\bبالداخل\b/g, 'Inside'],
  [/\bبالخارج\b/g, 'Outside'],
  [/\bمكتمل\b/g, 'Completed'],
  [/\bمستمر\b/g, 'Ongoing'],
  [/\bمنتهي\b/g, 'Ended'],
  [/\bمتأخر\b/g, 'Late'],
  [/\bحاضر\b/g, 'Present'],
  [/\bانصرف\b/g, 'Out'],
  [/\bدخول\b/g, 'In'],
  [/\bخروج\b/g, 'Out'],
  [/\bعودة\b/g, 'Return'],
  [/\bالبوابة الرئيسية\b/g, 'Main Gate'],
  [/\bبوابة الحضانة 2\b/g, 'Nursery Gate 2'],
  [/\bبوابة العمال\b/g, 'Workers Gate'],
  [/\bبوابة الجراج\b/g, 'Garage Gate'],
  [/\bغرفة التحكم\b/g, 'Control Room'],
  [/\bأمن الشركة\b/g, 'Company Security'],
  [/\bخدمة الشرطة\b/g, 'Police Service'],
  [/\bفي الخدمة\b/g, 'On Duty'],
  [/\bتم التسلم\b/g, 'Delivered'],
  [/\bفي العهدة\b/g, 'In Custody'],
  [/\bسليمة وهادئة\b/g, 'Normal'],
  [/\bمفاتيح\b/g, 'Keys'],
  [/\bبلاغات\b/g, 'Incidents'],
  [/\bزوار\b/g, 'Visitors'],
  [/\bعمال\b/g, 'Workers'],
  [/\bموظفين\b/g, 'Staff'],
  [/\bسيارات\b/g, 'Vehicles'],
  [/\bطلاب\b/g, 'Students'],
  [/\bمقيمين\b/g, 'Residents'],
  [/\bالأرشيف\b/g, 'Archive'],
  [/\bالإعدادات\b/g, 'Settings'],
  [/\bالمحاضر\b/g, 'Reports'],
  [/\bالطباعة\b/g, 'Print'],
];

export function translateString(raw: string): string {
  if (!raw || !ARABIC_RE.test(raw)) return raw;
  const lead = raw.match(/^\s*/)?.[0] ?? '';
  const trail = raw.match(/\s*$/)?.[0] ?? '';
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  const exact = AR_TO_EN[trimmed];
  if (exact) return `${lead}${exact}${trail}`;

  for (const [re, fn] of DYNAMIC_RULES) {
    const match = trimmed.match(re);
    if (match) {
      const replaced = fn(...match);
      if (replaced !== trimmed) return `${lead}${replaced}${trail}`;
    }
  }

  // Compound string separated by ·, —, –, or /
  if (/[·—–]/.test(trimmed)) {
    const parts = trimmed.split(/(\s*[·—–]\s*)/);
    let changed = false;
    const out = parts.map((part, idx) => {
      if (idx % 2 === 1) return part;
      const t = translateString(part);
      if (t !== part) changed = true;
      return t;
    });
    if (changed) return `${lead}${out.join('')}${trail}`;
  }

  // Exact match ignoring trailing colon/punctuation
  const noColon = trimmed.replace(/[:：]+$/, '').trim();
  if (noColon !== trimmed && AR_TO_EN[noColon]) {
    return `${lead}${AR_TO_EN[noColon]}:${trail}`;
  }

  // Light inline fixups only when at least one known UI label matches
  let fixed = trimmed;
  for (const [re, rep] of INLINE_FIXUPS) {
    fixed = fixed.replace(re, rep);
  }
  if (fixed !== trimmed) return `${lead}${fixed}${trail}`;

  return raw;
}

// WeakMaps store original Arabic values and last written English values so toggling back restores verbatim
const textOriginals = new WeakMap<Text, string>();
const textApplied = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();
const attrApplied = new WeakMap<Element, Record<string, string>>();

let observer: MutationObserver | null = null;
let isApplying = false;

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute('data-no-translate')) return true;
    cur = cur.parentElement;
  }
  return false;
}

function translateTextNode(node: Text) {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;
  const current = node.nodeValue ?? '';
  if (!current || current === textApplied.get(node)) return;

  if (!ARABIC_RE.test(current)) {
    // React replaced it with non-Arabic text; clear saved original so restore won't overwrite
    textOriginals.delete(node);
    textApplied.delete(node);
    return;
  }

  const next = translateString(current);
  if (next !== current) {
    textOriginals.set(node, current);
    textApplied.set(node, next);
    node.nodeValue = next;
  }
}

function translateElementAttrs(el: Element) {
  if (SKIP_TAGS.has(el.tagName) && el.tagName !== 'TEXTAREA') return;
  if (el.hasAttribute('data-no-translate')) return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val) continue;
    const prevApplied = attrApplied.get(el)?.[attr];
    if (val === prevApplied) continue;
    if (!ARABIC_RE.test(val)) continue;
    const next = translateString(val);
    if (next !== val) {
      const origRec = attrOriginals.get(el) || {};
      origRec[attr] = val;
      attrOriginals.set(el, origRec);
      const appRec = attrApplied.get(el) || {};
      appRec[attr] = next;
      attrApplied.set(el, appRec);
      el.setAttribute(attr, next);
    }
  }
}

function translateSubtree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;

  if (root.nodeType === Node.ELEMENT_NODE) {
    translateElementAttrs(root as Element);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      translateTextNode(node as Text);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      translateElementAttrs(node as Element);
    }
    node = walker.nextNode();
  }
}

export function startDomTranslation() {
  if (typeof document === 'undefined' || !document.body) return;
  if (observer) {
    isApplying = true;
    try {
      translateSubtree(document.body);
    } finally {
      isApplying = false;
    }
    return;
  }

  isApplying = true;
  try {
    translateSubtree(document.body);
  } finally {
    isApplying = false;
  }

  observer = new MutationObserver((mutations) => {
    if (isApplying) return;
    isApplying = true;
    try {
      for (const m of mutations) {
        if (m.type === 'characterData') {
          translateTextNode(m.target as Text);
        } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
          translateElementAttrs(m.target as Element);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => translateSubtree(n));
        }
      }
    } finally {
      isApplying = false;
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...TRANSLATABLE_ATTRS],
  });
}

export function stopAndRestoreDomTranslation() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (typeof document === 'undefined' || !document.body) return;

  isApplying = true;
  try {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    );
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const textNode = node as Text;
        const orig = textOriginals.get(textNode);
        const applied = textApplied.get(textNode);
        if (orig && textNode.nodeValue === applied) {
          textNode.nodeValue = orig;
        }
        textOriginals.delete(textNode);
        textApplied.delete(textNode);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        const origAttrs = attrOriginals.get(el);
        const appAttrs = attrApplied.get(el);
        if (origAttrs && appAttrs) {
          for (const attr of TRANSLATABLE_ATTRS) {
            if (origAttrs[attr] && el.getAttribute(attr) === appAttrs[attr]) {
              el.setAttribute(attr, origAttrs[attr]);
            }
          }
          attrOriginals.delete(el);
          attrApplied.delete(el);
        }
      }
      node = walker.nextNode();
    }
  } finally {
    isApplying = false;
  }
}
