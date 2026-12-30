/* إعدادات الحقول والتعليمات الذكية لكل قسم في لوحة الإدارة */

export const LABELS = {
  name: 'الاسم', title: 'العنوان', desc: 'الوصف', body: 'المحتوى', a: 'الجواب', q: 'السؤال',
  subtitle: 'العنوان الفرعي', price: 'السعر', oldPrice: 'السعر قبل الخصم', unit: 'الوحدة',
  deliveryTime: 'مدة التوصيل', storeName: 'اسم المتجر', storeId: 'المتجر', doorId: 'الباب',
  categoryId: 'القسم الرئيسي', subCategoryId: 'القسم الفرعي', badge: 'الشارة', rating: 'التقييم',
  image: 'الصورة', images: 'صور المنتج', icon: 'الأيقونة', order: 'الترتيب', tint: 'لون خلفية البطاقة',
  logo: 'الشعار', cover: 'صورة الغلاف', phone: 'رقم التواصل', city: 'المدينة', area: 'الحي / الشارع',
  address: 'العنوان التفصيلي', hours: 'ساعات العمل', alias: 'الاسم اللاتيني', tagline: 'الشعار النصي',
  color: 'اللون', cta: 'نص الزر', link: 'الرابط', code: 'الكود', percent: 'نسبة الخصم %',
  priceLabel: 'نص السعر', items: 'عناصر العرض — سطر لكل عنصر', label: 'التسمية', path: 'المسار',
  num: 'الرقم', type: 'النوع', userId: 'المستخدم', featured: 'مميز', stock: 'المخزون',
  barcode: 'الباركود', group: 'المجموعة (عنوان يظهر فوق الفروع)', lat: 'خط العرض (Latitude)', lng: 'خط الطول (Longitude)',
  active: 'ظاهر في الموقع', popular: 'الأكثر مبيعاً', flash: 'تخفيض حصري',
  note: 'ملاحظة تظهر أسفل الاسم', method: 'طريقة الدفع', account: 'رقم الإيداع / المحفظة'
};

export const NUMKEYS = ['order', 'price', 'oldPrice', 'rating', 'percent', 'num', 'stock', 'lat', 'lng', 'deliveryFee', 'minTotal', 'freeDeliveryThreshold'];

export const SELECTS = { doorId: 'doors', categoryId: 'categories', subCategoryId: 'subCategories', storeId: 'stores' };

export const ICON_KEYS = ('home grid store cart receipt user heart percent truck clock search camera pin chev bell plus minus trash x check logout login ' +
  'settings map wallet chat bolt tag star info phone mail box sparkle arrowL arrowR menu filter mall basket restaurant globe plane coffee ' +
  'burger headphones perfume shoe watch dallah saffron chip device shirt spray pill shield return users orders banner doc door bakery').split(' ');

/* وصف صورة: label + نص الإرشاد + أقصى بُعد للضغط + خيارات */
const P = (label, rec, max, extra = {}) => ({ label, rec, max: max || 1000, ...extra });

export const COLLECTIONS = [
  {
    id: 'products', label: 'المنتجات', icon: '📦', gf: 'المتجر',
    editNote: 'تعديل المنتج: الاسم، السعر، القسم (والقسم الفرعي التابع له)، المتجر المالك، الصور، الإخفاء المؤقت.',
    fields: ['name', 'barcode', 'price', 'oldPrice', 'unit', 'stock', 'deliveryTime', 'storeId', 'storeName', 'doorId', 'categoryId', 'subCategoryId', 'badge', 'rating', 'images', 'icon', 'desc', 'popular', 'flash', 'order', 'active'],
    media: { images: P('صور المنتج', '📐 المقاس المقترح: 800×800 بكسل (مربعة) • الصيغ: WebP أو JPG أو PNG • حتى 6 صور، الأولى هي الرئيسية. يُضغط الملف تلقائياً ليصبح ≤ 700KB.', 900, { multi: true, maxCount: 6 }) },
    cols: ['name', 'price', 'oldPrice', 'storeId', 'active']
  },
  {
    id: 'categories', label: 'التصنيفات الرئيسية', icon: '🏷️', gf: 'المتجر',
    editNote: 'الأقسام الرئيسية التي تظهر في «الفئات» وفي الصفحة الرئيسية. كل قسم يتبع باباً وله أقسام فرعية.',
    fields: ['name', 'icon', 'image', 'doorId', 'tint', 'order', 'active'],
    media: { image: P('صورة / أيقونة القسم', '📐 256×256 بكسل • PNG شفافة أو SVG للحصول على خلفية شفافة — تُعرض مربعة في الرئيسية وفي شرائح الفئات.', 512) },
    cols: ['name', 'doorId', 'image', 'order', 'active']
  },
  {
    id: 'subCategories', label: 'الأقسام الفرعية', icon: '🧱', gf: 'المتجر',
    editNote: 'القسم الفرعي يظهر داخل قسمه الرئيسي فقط (اختر «القسم الرئيسي» أولاً).',
    fields: ['name', 'categoryId', 'group', 'icon', 'image', 'order', 'active'],
    media: { image: P('صورة القسم الفرعي', '📐 256×256 بكسل • PNG شفافة أو SVG.', 512) },
    cols: ['name', 'categoryId', 'group', 'order', 'active']
  },
  {
    id: 'doors', label: 'أبواب السوق', icon: '🚪', gf: 'المتجر',
    editNote: 'الأبواب هي الشرائح العلوية في التطبيق (هايبر، مول، مذاق، عالمي، رياح...) ولكل باب لون وأيقونة وصفحة.',
    fields: ['name', 'alias', 'title', 'tagline', 'desc', 'cta', 'icon', 'image', 'color', 'order', 'active'],
    media: { image: P('أيقونة / صورة الباب', '📐 96×96 بكسل • PNG شفاف أو SVG. إن لم ترفع صورة تُستخدم الأيقونة من الحقل التالي.', 256) },
    cols: ['name', 'alias', 'image', 'color', 'order', 'active']
  },
  {
    id: 'stores', label: 'المتاجر والمطاعم', icon: '🏪', gf: 'المتجر',
    editNote: 'المتجر يظهر في «المتاجر القريبة» وفي صفحته الخاصة. أضف الإحداثيات (lat/lng) ليظهر ترتيبه حسب المسافة الحقيقية.',
    fields: ['name', 'desc', 'category', 'icon', 'logo', 'cover', 'phone', 'city', 'address', 'lat', 'lng', 'doorId', 'rating', 'deliveryTime', 'order', 'active'],
    media: {
      logo: P('شعار المتجر', '📐 512×512 بكسل • PNG شفافة أو SVG (الأفضل) — يُعرض دائرياً في البطاقات وفي صفحة المتجر.', 512),
      cover: P('غلاف صفحة المتجر', '📐 1200×400 بكسل (3:1) • JPG أو WebP — خلفية أعلى صفحة المتجر.', 1400)
    },
    cols: ['name', 'city', 'doorId', 'order', 'active']
  },
  {
    id: 'branches', label: 'الفروع', icon: '📍', gf: 'المتجر',
    editNote: 'فروع المتجر تظهر في تبويب «الفروع» بصفحة المتجر. اربط كل فرع بمتجره.',
    fields: ['name', 'storeId', 'city', 'area', 'address', 'phone', 'hours', 'lat', 'lng', 'icon', 'order', 'active'],
    media: {},
    cols: ['name', 'storeId', 'city', 'area', 'order', 'active']
  },
  {
    id: 'banners', label: 'البنرات والسلايدر', icon: '🖼️', gf: 'المحتوى',
    editNote: 'السلايدر المتحرك أعلى الصفحة الرئيسية. كل بانر له عنوان ونص زر ورابط ولون خلفية.',
    fields: ['title', 'subtitle', 'cta', 'link', 'code', 'image', 'color', 'featured', 'order', 'active'],
    media: { image: P('صورة البانر', '📐 1200×480 بكسل (نسبة 2.5:1) • JPG أو WebP — الحجم بعد الضغط حتى 700KB. اجعل النص في الجهة المقابلة للصورة.', 1400) },
    cols: ['title', 'image', 'link', 'order', 'active']
  },
  {
    id: 'offers', label: 'العروض والخصومات', icon: '🎁', gf: 'المتجر',
    editNote: 'بطاقات «عروض التوفير» في الرئيسية وصفحة العروض. السعر القديم يحسب نسبة الخصم تلقائياً.',
    fields: ['title', 'subtitle', 'code', 'badge', 'percent', 'priceLabel', 'items', 'image', 'price', 'oldPrice', 'link', 'order', 'active'],
    media: { image: P('صورة العرض', '📐 600×400 بكسل • JPG أو WebP.', 900) },
    cols: ['title', 'badge', 'percent', 'active']
  },
  {
    id: 'navItems', label: 'شريط التنقل السفلي', icon: '📱', gf: 'الواجهة',
    editNote: 'ترتيب وعناصر الشريط السفلي (الرئيسية، الفئات، السلة، ترند، طلباتي، حسابي). لا تحذف العناصر الأساسية.',
    fields: ['label', 'icon', 'path', 'order', 'active'],
    media: {},
    cols: ['label', 'path', 'icon', 'order', 'active']
  },
  {
    id: 'homeSections', label: 'أقسام الصفحة الرئيسية', icon: '🧩', gf: 'الواجهة',
    editNote: 'تُرتّب هذه العناصر أقسام الرئيسية (البنرات، الأقسام، العروض، التخفيضات، المتاجر القريبة، الأكثر مبيعاً، المتاجر، الأسئلة). استخدم ▲▼ للترتيب أو أزل «ظاهر» للإخفاء.',
    fields: ['title', 'order', 'active'],
    media: {},
    cols: ['_id', 'title', 'order', 'active'],
    lockNew: true
  },
  {
    id: 'features', label: 'المزايا', icon: '⭐', gf: 'الواجهة', fields: ['num', 'title', 'desc', 'icon', 'order', 'active'], media: {}, cols: ['title', 'icon', 'order', 'active']
  },
  {
    id: 'steps', label: 'خطوات الاستخدام', icon: '👣', gf: 'الواجهة', fields: ['num', 'title', 'desc', 'order', 'active'], media: {}, cols: ['num', 'title', 'order', 'active']
  },
  {
    id: 'values', label: 'قيمنا', icon: '💛', gf: 'الواجهة', fields: ['num', 'title', 'desc', 'order', 'active'], media: {}, cols: ['num', 'title', 'order', 'active']
  },
  {
    id: 'faqs', label: 'الأسئلة الشائعة', icon: '❓', gf: 'المحتوى', fields: ['q', 'a', 'order', 'active'], media: {}, cols: ['q', 'order', 'active']
  },
  {
    id: 'pages', label: 'الصفحات النصية', icon: '📄', gf: 'المحتوى',
    editNote: 'الصفحات التي تُفتح من القائمة/التذييل مثل «عن المتجر»، «سياسة الخصوصية»، «الشروط»، «الدعم». اكتب المحتوى سطراً لكل فقرة.',
    fields: ['title', 'body', 'order', 'active'], media: {}, cols: ['title', 'order', 'active']
  },
  {
    id: 'paymentWallets', label: 'المحافظ الإلكترونية', icon: '📲', gf: 'المالية',
    editNote: 'المحافظ اليمنية التي تظهر للعميل في الدفع وفي «تغذية المحفظة». الطريقة: purchases (مشتريات) أو instant (فوري) أو transfer (حوالة).',
    fields: ['name', 'account', 'note', 'color', 'logo', 'method', 'order', 'active'],
    media: { logo: P('شعار المحفظة', '📐 256×256 بكسل • PNG شفاف — اختياري؛ إن لم يوجد تُعرض أول حرف من الاسم بلون المحفظة.', 256) },
    cols: ['name', 'account', 'method', 'order', 'active']
  },
  {
    id: 'notifications', label: 'الإشعارات', icon: '🔔', gf: 'المحتوى',
    fields: ['title', 'body', 'type', 'userId', 'link', 'order', 'active'], media: {}, cols: ['title', 'userId', 'type']
  },
  { id: 'orders', label: 'الطلبات', icon: '🧾', gf: 'الطلبات والعملاء', fields: null, media: {}, cols: [] },
  { id: 'applications', label: 'طلبات الانضمام', icon: '📨', gf: 'الطلبات والعملاء', fields: null, media: {}, cols: [] },
  { id: 'users', label: 'المستخدمون', icon: '👥', gf: 'الطلبات والعملاء', fields: null, media: {}, cols: [] },
  { id: 'walletRequests', label: 'طلبات تغذية المحفظة', icon: '💰', gf: 'المالية', fields: null, media: {}, cols: [] }
];

export const BY_ID = COLLECTIONS.reduce((m, c) => { m[c.id] = c; return m; }, {});

export const STATUS = [
  ['pending', 'قيد المراجعة'], ['confirmed', 'تم التأكيد'], ['preparing', 'قيد التجهيز'],
  ['delivering', 'في الطريق'], ['delivered', 'تم التوصيل'], ['cancelled', 'ملغي']
];

/* تعليمات ذكية لكل حقل */
const HINTS = {
  '*.order': 'الأصغر يظهر أولاً. يمكنك أيضاً استخدام ▲▼ في الجدول.',
  '*.icon': 'اسم أيقونة من القائمة (اتركه فارغاً إن رفعت صورة).',
  'products.price': 'بالأرقام فقط. اتركه فارغاً لعرض «يُحدد لاحقاً».',
  'products.oldPrice': 'السعر قبل الخصم — إن كان أكبر من السعر تُحسب نسبة الخصم تلقائياً.',
  'products.unit': 'مثال: حبة / كيلو جرام / كرتون / لتر / علبة / حزمة.',
  'products.barcode': 'اختياري — يُستخدم في «البحث بالباركود» من زر الكاميرا.',
  'products.deliveryTime': 'مثال: 30-60 دقيقة.',
  'products.storeId': 'المتجر المالك للمنتج — يظهر تلقائياً في صفحة المتجر وفي لوحة التاجر.',
  'products.storeName': 'يُملأ تلقائياً من المتجر إن تركته فارغاً (للعرض في البطاقة).',
  'products.categoryId': 'اختر القسم الرئيسي أولاً ثم يظهر له قائمة الأقسام الفرعية المرتبطة به.',
  'products.subCategoryId': 'القسم الفرعي التابع للقسم الرئيسي المختار.',
  'products.popular': 'يعرض المنتج في «الأكثر مبيعاً» وفي الرئيسية.',
  'products.flash': 'يعرض المنتج في «تخفيضات حصرية».',
  'products.desc': 'وصف تفصيلي يظهر في صفحة المنتج.',
  'categories.doorId': 'الباب الذي يتبعه القسم (هايبر، مول، مذاق...).',
  'categories.tint': 'لون خلفية بطاقة القسم مثل #FFF3EA.',
  'subCategories.categoryId': 'القسم الرئيسي الذي يتبع له هذا القسم الفرعي.',
  'subCategories.group': 'عنوان المجموعة الذي يجمع هذا الفرع مع فروع أخرى (مثل «أجهزة المطبخ الكبيرة») — يظهر كعنوان مرتب في الموقع وفي قائمة اختيار المنتج.',
  'doors.color': 'لون الباب مثل #F37021 — يُستخدم في الواجهة وفي زر الباب.',
  'doors.alias': 'الاسم اللاتيني المختصر مثل mall (يُستخدم في الروابط).',
  'stores.lat': 'خط العرض — انسخه من خرائط جوجل (زر يمين على الموقع ← «نسخ الإحداثيات» أول رقم).',
  'stores.lng': 'خط الطول — الرقم الثاني من إحداثيات خرائط جوجل.',
  'stores.city': 'المدينة — تُستخدم كبديل تقريبي عند رفض إذن الموقع.',
  'stores.deliveryTime': 'مثال: 30-60 دقيقة.',
  'stores.logo': 'شعار المتجر — يظهر في البطاقات وصفحة المتجر.',
  'branches.storeId': 'المتجر الذي يتبع له هذا الفرع.',
  'branches.hours': 'مثال: 8 صباحاً - 11 مساءً.',
  'banners.link': 'الرابط عند الضغط على البانر مثل /offers أو /category/bakery.',
  'banners.cta': 'نص الزر الصغير على البانر مثل «تسوق الآن».',
  'banners.color': 'تدرّج/لون خلفية البانر (اختياري) مثل linear-gradient(120deg,#FF8A2B,#F2671B).',
  'banners.code': 'كود الخصم إن وجد (اختياري) مثل FIRST20.',
  'offers.items': 'اكتب كل عنصر في سطر منفصل — تظهر كقائمة صغيرة داخل البطاقة.',
  'offers.price': 'سعر العرض بعد الخصم.',
  'offers.oldPrice': 'السعر قبل العرض لحساب نسبة الخصم.',
  'offers.link': 'وجهة الضغط على بطاقة العرض مثل /offers أو /product/xxx.',
  'navItems.path': 'مسار الصفحة مثل / و /categories و /cart و /trend و /orders و /account.',
  'navItems.icon': 'اختر أيقونة من القائمة (home, grid, cart, bolt, receipt, user...).',
  'faqs.q': 'السؤال كما يظهر للعميل.',
  'faqs.a': 'الجواب الكامل.',
  'pages.body': 'اكتب فقرة في كل سطر — تظهر كفقرات منفصلة.',
  'paymentWallets.account': 'رقم الإيداع/النقطة التي يحوّل إليها العميل.',
  'paymentWallets.method': 'purchases = مشتريات • instant = فوري (كود شراء) • transfer = حوالة (سند).',
  'paymentWallets.note': 'ملاحظة قصيرة تظهر تحت اسم المحفظة.',
  'notifications.userId': 'معرّف المستخدم، أو "all" لجميع المستخدمين.',
  'notifications.link': 'رابط يفتح عند الضغط على الإشعار مثل /wallet.',
  'settings.payments': 'طرق الدفع تظهر في صفحة إتمام الطلب — مفصولة بفاصلة.',
};
export function hintFor(cid, k) { return HINTS[cid + '.' + k] || HINTS['*.' + k] || ''; }

/* مجموعات القائمة الجانبية */
export const NAV = [
  { g: 'نظرة عامة', items: [{ id: 'audit', label: 'فحص صحة المحتوى', icon: '🩺' }] },
  { g: 'المتجر', ids: ['products', 'categories', 'subCategories', 'doors', 'stores', 'branches', 'banners', 'offers'] },
  { g: 'الواجهة', ids: ['navItems', 'homeSections', 'features', 'steps', 'values'] },
  { g: 'المحتوى', ids: ['pages', 'faqs', 'notifications'] },
  { g: 'الطلبات والعملاء', ids: ['orders', 'applications', 'users'] },
  { g: 'المالية', ids: ['paymentWallets', 'walletRequests'] },
  { g: 'الإعدادات', items: [{ id: 'settings', label: 'إعدادات الموقع', icon: '⚙️' }] }
];
