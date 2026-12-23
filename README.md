# مصحف ويب — تطبيق القرآن الكريم (قراءة وتلاوة وتفسير)

تطبيق ويب متكامل وسريع باللغة العربية (RTL) لقراءة القرآن الكريم بالرسم العثماني والاستماع إلى تلاواته آية بآية، مبني باستخدام **React** و **TypeScript** و **Tailwind CSS**، ويعمل كتطبيق واجهة ثابتة (Static Client-Side Web App) مع تخزين محلي كامل في المتصفح دون الحاجة لخادم خلفي.

---

## المزايا الرئيسية

- **الاعتماد الحصري على مصحف المدينة المنورة:**
  - يعتمد التطبيق حصريًا على نص وضبط وتقسيم **مصحف المدينة المنورة** (`MADINAH_MUSHAF_EDITION = 'quran-uthmani'` عبر Al-Quran Cloud API v1: 114 سورة، 6,236 آية، 30 جزءًا، 604 صفحات) دون أي تبديل لنسخ أو روايات نصية أخرى.
- **تصفح مريح للعين (RTL):**
  - وضع نهاري **ورقي دافئ** مخصص للقراءة الطويلة، ووضع ليلي هادئ مع تبديل فوري وحفظ تلقائي.
  - عرض الآيات بخط **Scheherazade New** المستضاف محليًا المتوافق مع كامل رموز ضبط مصحف المدينة المنورة في Unicode (مع احتياط محلي **Amiri Quran**) لوضوح تام للحركات والرموز العثمانية الصغيرة في الوضعين النهاري والليلي، مع خط **IBM Plex Sans Arabic** للواجهة، وإمكانية التحكم في حجم خط الآيات (`20px` – `42px`).
  - **تحسينات الاستجابة وتجربة الاستخدام (`UI/UX`):** تفعيل `viewport-fit=cover` ومناطق الأمان (`safe-area-inset-*`) عبر الترويسة والفهرس والمشغل الصوتي و`Mini Pill` والإشعارات والأدراج، استخدام `dvh` على الشاشات القصيرة والأفقية، ضبط عرض قراءة مريح ومتمركز على الشاشات العريضة (`1440px+`) عند طيّ الفهرس، رفع تباين النصوص الذهبية في الوضع النهاري (`--accent-gold-text`) وتوافق ألوان التفصيل الموضوعي مع معيار WCAG AA، تكبير الأهداف اللمسية ومنطقة سحب شريط الصوت، ودعم `focus-visible` وإغلاق درج الفهرس بزر `Escape` وإعادة التركيز عند إغلاق النوافذ والأدراج دون أي مساس بنص الآيات أو خط المصحف.
- **فهرس شامل وانتقال سريع (مع تحسين ظهور الجزء الثلاثون):**
  - التصفح حسب **السور (114 سورة)** مع عرض نوع السورة (مكية/مدنية) وعدد آياتها، أو **الأجزاء (1–30)**، أو **الصفحات (1–604)**.
  - قياس ديناميكي لارتفاع الترويسة (`--header-height`) والمشغل الصوتي الثابت (`--audio-bar-height`) عبر `ResizeObserver` مع مساحة سفلية كافية (`padding-bottom` و`scroll-padding-bottom`) لضمان وضوح **الجزء الثلاثون** ونهاية القوائم أعلى المشغل الصوتي دون حجب على الحاسوب والهاتف.
  - نافذة **الانتقال السريع** للذهاب مباشرة إلى (سورة + رقم آية) أو (رقم صفحة).
  - حفظ تلقائي لآخر موضع قراءة مع بطاقة **"متابعة القراءة من حيث توقفت"** في أعلى الصفحة.
- **مشغل صوتي متقدم للحفظ والمراجعة:**
  - شريط صوتي ثابت أسفل الشاشة يستمر بالعمل أثناء التنقل بين السور والصفحات.
  - **قائمة موسعة من القراء (44 تلاوة آية بآية):** تضم كبار الشيوخ المتقنين برواية **حفص عن عاصم** (مرتل، مجود، ومعلم) المتطابقة تمامًا مع ترقيم آيات مصحف المدينة (6,236 آية) دون أي إزاحة، مع نافذة اختيار متقدمة تدعم البحث الفوري بالاسم، والتصفية حسب نوع التلاوة، وإبراز القراء البارزين ثم الترتيب الأبجدي، والتحقق من صلاحية روابط جميع القراء عبر `scripts/validateReciters.mjs` (بما فيها `002286.mp3`) وتقسيم المصحف عبر `scripts/validateMadinah.mjs`.
  - **التشغيل في الخلفية وإبقاء الشاشة مضاءة والاستئناف الذكي:**
    - ربط المشغل بـ **Media Session API** لعرض بيانات السورة والآية والقارئ على شاشة القفل وإشعارات النظام مع دعم أزرار التحكم الخارجية (`play`, `pause`, `nexttrack`, `previoustrack`, `seekto`).
    - خيار مستقل لإبقاء الشاشة مضاءة (**Screen Wake Lock API**: إيقاف / أثناء التلاوة فقط / أثناء القراءة والتلاوة) مع إشعار توضيحي عند عدم الدعم أو وضع توفير الطاقة.
    - آلية استئناف ذكية عند تعثر الشبكة (`stalled` / `error` / `offline` ← `online`) بمعدل إعادة محاولة محدود وتبديل تلقائي للمسار الصوتي الاحتياطي، مع حفظ التفضيلات في `localStorage` والنسخة الاحتياطية `JSON`.
  - تمييز الآية النشطة مع تمرير تلقائي، انتقال تلقائي للآية التالية والسورة التالية، والتحكم بسرعة التشغيل (`0.75x`, `1x`, `1.25x`, `1.5x`).
  - **وضع التكرار للحفظ:** تكرار الآية الحالية (مرة، 3 مرات، 5 مرات، أو تكرار مستمر) أو تحديد نطاق آيات (من آية X إلى آية Y) لتكراره.
- **بحث ذكي، تفسير، ومفضلة:**
  - محرك بحث نصي في كامل المصحف يدعم البحث **بالتشكيل أو بدون تشكيل** عبر تطبيع النص العربي (Arabic Normalization)، مع تجميع النتائج حسب السورة والآية.
  - درج **التفسير والترجمة** لعرض التفسير الميسر وتفسير الجلالين مع خيار إظهار الترجمة الإنجليزية (Sahih International).
  - **لوحة المفضلة** لحفظ الآيات والعودة إليها أو إدارتها، مدعومة بتخزين مؤقت سريع في `IndexedDB` وحفظ التفضيلات في `localStorage`.
  - **أسباب النزول للآية:** ملف محلي منسق (`src/data/asbabAlNuzul.json`) يضم 200 سجل موثق، وتظهر شارة **«سبب النزول»** فقط للآيات التي لها سبب نزول مع نافذة عرض واضحة.
  - **معاني كلمات الآيات:** ملف منظم (`public/data/wordMeanings.json` — 3,659 آية و5,972 زوجًا من الكلمة ومعناها) يُعرض في قائمة واضحة (`الكلمة ← معناها`) للآيات المتوفرة فقط دون تكديس في الهامش.
  - **التفصيل الموضوعي لتسهيل الحفظ (سور البقرة وآل عمران والنساء والمائدة والأنعام والأعراف والأنفال والتوبة ويونس وهود ويوسف والرعد وإبراهيم والحجر والنحل والإسراء والكهف ومريم وطه والأنبياء والحج والمؤمنون والنور والفرقان والشعراء):** استخراج 103 مقاطع موضوعية تغطي كامل آيات سورة البقرة (1–286)، و51 مقطعًا موضوعيًا تغطي كامل آيات سورة آل عمران (1–200)، و66 مقطعًا موضوعيًا تغطي كامل آيات سورة النساء (1–176)، و43 مقطعًا موضوعيًا تغطي كامل آيات سورة المائدة (1–120)، و45 مقطعًا موضوعيًا تغطي كامل آيات سورة الأنعام (1–165)، و54 مقطعًا موضوعيًا تغطي كامل آيات سورة الأعراف (1–206)، و18 مقطعًا موضوعيًا تغطي كامل آيات سورة الأنفال (1–75)، و39 مقطعًا موضوعيًا تغطي كامل آيات سورة التوبة (1–129)، و28 مقطعًا موضوعيًا تغطي كامل آيات سورة يونس (1–109)، و28 مقطعًا موضوعيًا تغطي كامل آيات سورة هود (1–123)، و24 مقطعًا موضوعيًا تغطي كامل آيات سورة يوسف (1–111)، و12 مقطعًا موضوعيًا تغطي كامل آيات سورة الرعد (1–43)، و12 مقطعًا موضوعيًا تغطي كامل آيات سورة إبراهيم (1–52)، و12 مقطعًا موضوعيًا تغطي كامل آيات سورة الحجر (1–99)، و29 مقطعًا موضوعيًا تغطي كامل آيات سورة النحل (1–128)، و24 مقطعًا موضوعيًا تغطي كامل آيات سورة الإسراء (1–111)، و22 مقطعًا موضوعيًا تغطي كامل آيات سورة الكهف (1–110)، و12 مقطعًا موضوعيًا تغطي كامل آيات سورة مريم (1–98)، و20 مقطعًا موضوعيًا تغطي كامل آيات سورة طه (1–135)، و24 مقطعًا موضوعيًا تغطي كامل آيات سورة الأنبياء (1–112)، و20 مقطعًا موضوعيًا تغطي كامل آيات سورة الحج (1–78)، و13 مقطعًا موضوعيًا تغطي كامل آيات سورة المؤمنون (1–118)، و17 مقطعًا موضوعيًا تغطي كامل آيات سورة النور (1–64)، و12 مقطعًا موضوعيًا تغطي كامل آيات سورة الفرقان (1–77)، و14 مقطعًا موضوعيًا تغطي كامل آيات سورة الشعراء (1–227) من مصحف التفصيل الموضوعي المصور مع مفتاح تشغيل/إيقاف (`localStorage` والنسخة الاحتياطية)، تلوين موحد للآيات المشتركة، دليل الألوان والمواضيع، وشرح الرابط الموضوعي في الهامش، مع تنويه واضح لاستكمال بقية السور بدءًا من سورة النمل (27) في دفعات لاحقة.
  - **زر مشاركة التطبيق:** زر في الترويسة لمشاركة اسم التطبيق ووصفه المختصر ورابطه المنشور عبر `navigator.share` أو النسخ المباشر مع إشعار تأكيد.
  - **مشاركة الآية والحديث والذكر (نص منسق وبطاقة صورة):** إمكانية نسخ نص منسق مضبوط المرجع أو توليد بطاقة صورة (`PNG`) عبر `HTMLCanvasElement` بالمظهر النهاري أو الليلي مع قياس الأسطر تلقائيًا لمنع قص النصوص الطويلة (مع خيار إرفاق التفسير الميسر عند مشاركة الآية).
  - **تصدير واستيراد النسخة الاحتياطية (`JSON`):** نافذة لإدارة البيانات المحلية وتصدير المفضلة وآخر قراءة والقارئ والإعدادات في ملف `.json` مؤرخ، واستعادتها بأمان بعد التحقق الصارم من بنية الملف وتأكيد المستخدم.
- **قسم الأربعون النووية مع معاني الكلمات:**
  - يضم **42 حديثًا** بالترقيم الكلاسيكي المتداول من ملف بيانات محلي مضبوط بالشكل (`src/data/nawawi40.json`) لسرعة التحميل الفورية دون الحاجة لاتصال خارجي.
  - يعرض لكل حديث: النص الكامل مشكولًا، **الراوي**، **المصدر/الدرجة الحديثية**، وقائمة منظمة لـ **معاني الكلمات** أسفل كل حديث (`الكلمة ← معناها`).
  - فهرس جانبي متجاوب للأحاديث الـ 42، وأزرار تنقل بين الحديث السابق والتالي، ومحرك بحث فوري في نصوص الأحاديث ومعاني الكلمات يدعم البحث بالتشكيل أو بدونه.
  - معزول معماريًا عن المشغل الصوتي للقرآن الكريم وعن نظام المفضلة وتتبع الحفظ للحفاظ على تجربة قراءة نقية ومباشرة.
- **قسم الأذكار المأثورة:**
  - يعتمد على ملف بيانات محلي مضبوط بالشكل (`src/data/adhkar.json`) يغطي **12 فئة مأثورة** (أذكار الصباح، المساء، النوم، الاستيقاظ، عقب الصلوات المكتوبة، المسجد، الخروج والدخول من المنزل، الطعام والشراب، السفر، الكرب والهم، والسنن اليومية كاللباس والوضوء وكفارة المجلس).
  - يعرض لكل ذكر: النص المشكول كاملًا، **عدد التكرار المأثور** بوضوح، و**المصدر أو الفضل المختصر** إن وُجد، مع بحث سريع مطبّع في الأذكار والفئات.
  - مستقل تمامًا عن المشغل الصوتي للقرآن وعن المفضلة وتتبع الحفظ.
- **قسم مواقيت الصلاة واتجاه القبلة:**
  - جلب المواقيت (الفجر، الشروق، الظهر، العصر، المغرب، العشاء) عبر [AlAdhan API](https://aladhan.com/prayer-times-api) سواء عبر تحديد الموقع التلقائي بالجلسة (`navigator.geolocation`) أو الإدخال اليدوي (المدينة والدولة بالعربية أو الإنجليزية عبر Geocoding، أو الإحداثيات المباشرة `lat/lon`).
  - **خصوصية الموقع:** لا يُخزّن الموقع الجغرافي أو الإحداثيات في `localStorage` أو في النسخة الاحتياطية مطلقًا (يبقى في ذاكرة الجلسة الحالية فقط)، بينما تُحفظ تفضيلات **طريقة الحساب** و**مذهب صلاة العصر (الجمهور / الحنفي)** محليًا.
  - **العدّ التنازلي للصلاة القادمة في الترويسة (`Header`) على جميع الصفحات:** عرض مدمج باسم الصلاة القادمة والوقت المتبقي (`HH:MM:SS` أو `MM:SS`) فور تحديد الموقع بالجلسة (أو تذكير **«حدد موقعك لعرض الصلاة القادمة»** مع زر انتقال سريع)، مع نافذة/قائمة مختصرة لمواقيت اليوم عند النقر، وتنبيه لطيف داخل الصفحة (`PrayerArrivalToast`) عند دخول وقت الصلاة **دون مقاطعة تلاوة القرآن الصوتية**.
  - حساب **اتجاه القبلة** بالصيغة الكروية (Great-Circle Initial Bearing) نحو الكعبة المشرفة (`21.4225° N, 39.8262° E`) مع بوصلة تفاعلية (`DeviceOrientationEvent` وطلب الإذن على iOS) ورسائل توضيحية لحالة المستشعر.

---

## وصف واجهة الاستخدام

1. **وضع القراءة الواسع والأشرطة القابلة للطيّ (Collapsible Reading Workspace):**
   - **قائمة فهرس المصحف الجانبية القابلة للطيّ:** مفتوحة افتراضيًا على الحاسوب مع زر طيّ/فتح ثابت وتمدد سلس لمنطقة عرض الآيات على كامل عرض الشاشة، وإغلاق تلقائي فور اختيار سورة أو جزء أو صفحة لتركيز القراءة، مع الحفاظ على التمرير السليم لقائمة الأجزاء حتى الجزء الثلاثين.
   - **الشريط العلوي القابل للطيّ:** زر طيّ لإخفاء الترويسة وتوفير أقصى مساحة رأسية للقراءة، مع زر عائم شبه شفاف لإعادتها بنقرة واحدة، وبقاء إشعار دخول وقت الصلاة (`PrayerArrivalToast`) مستقلًا أعلى صفحة القراءة حتى عند طيّ الشريط العلوي.
   - **المشغل الصوتي القابل للطيّ والكبسولة المصغرة (`Mini Pill`):** زر تصغير يحوّل الشريط السفلي إلى كبسولة عائمة أنيقة تعرض الآية أو القارئ مع زري (تشغيل/إيقاف مؤقت + توسيع)، مع استمرار التلاوة والتمرير الآلي للآية الحالية وتقليص المساحة السفلية الديناميكية دون حجب آخر آية.
   - **حفظ تفضيلات العرض:** حفظ حالة فتح/طيّ الأشرطة الثلاثة في `localStorage` ودعمها ضمن النسخة الاحتياطية `JSON` بتوافق عكسي كامل.
2. **الشريط العلوي (Header):** يضم التبديل بين الأقسام الأربعة، وشريط العدّ التنازلي المدمج للصلاة القادمة مع القائمة المختصرة لمواقيت اليوم، بالإضافة لأزرار الفهرس، الانتقال السريع، البحث الذكي، المفضلة، النسخة الاحتياطية، التحكم في حجم الخط، وتبديل الوضع النهاري/الليلي.
3. **الفهرس الجانبي (Sidebar Index):** يتضمن ثلاثة تبويبات (السور / الأجزاء / الصفحات) مع تصفية فورية لأسماء السور وأرقامها.
4. **مساحة القراءة (Reader Canvas):** تعرض بطاقة "متابعة القراءة من حيث توقفت"، ترويسة السورة والبسملة، وبطاقات الآيات المزخرفة مع أزرار (استماع، تفسير، مفضلة، تثبيت موضع التوقف، ونسخ).
5. **المشغل الصوتي الثابت (Sticky Audio Player):** يثبت أسفل الشاشة مع شريط تقدم تفاعلي، أزرار التنقل بين الآيات، اختيار القارئ، سرعة التشغيل، ونافذة إعدادات التكرار.

---

## التقنيات المستخدمة

- **React 19** + **Vite 7**
- **TypeScript** (`strict: true`)
- **Tailwind CSS v4**
- **Lucide React** (الأيقونات)
- **IndexedDB** + **localStorage** (التخزين المؤقت وإدارة الحالة المحلية)
- **GitHub Actions** (CI: `lint`, `type-check`, `build`)

---

## مصادر البيانات والصوتيات (APIs & CDNs)

- **النصوص القرآنية والتفسير والبيانات الوصفية:** [Al-Quran Cloud API v1](https://api.alquran.cloud/v1)
  - النصوص العثمانية والإملائية: `quran-uthmani` و `quran-simple-clean`
  - التفسير والترجمة: `ar.muyassar`، `ar.jalalayn`، و `en.sahih`
- **أسباب النزول ومعاني الكلمات والتفصيل الموضوعي:**
  - أسباب النزول الموثقة في `src/data/asbabAlNuzul.json` (200 سجل من *صحيح أسباب النزول دراسة حديثية*) مع `scripts/validateAsbab.mjs`.
  - معاني كلمات الآيات في `public/data/wordMeanings.json` (3,659 آية، 5,972 زوجًا) مع `scripts/validateWordMeanings.mjs`.
  - التفصيل الموضوعي لسورة البقرة (103 مقاطع تغطي 1–286 كاملةً)، وسورة آل عمران (51 مقطعًا تغطي 1–200 كاملةً)، وسورة النساء (66 مقطعًا تغطي 1–176 كاملةً)، وسورة المائدة (43 مقطعًا تغطي 1–120 كاملةً)، وسورة الأنعام (45 مقطعًا تغطي 1–165 كاملةً)، وسورة الأعراف (54 مقطعًا تغطي 1–206 كاملةً)، وسورة الأنفال (18 مقطعًا تغطي 1–75 كاملةً)، وسورة التوبة (39 مقطعًا تغطي 1–129 كاملةً)، وسورة يونس (28 مقطعًا تغطي 1–109 كاملةً)، وسورة هود (28 مقطعًا تغطي 1–123 كاملةً)، وسورة يوسف (24 مقطعًا تغطي 1–111 كاملةً)، وسورة الرعد (12 مقطعًا تغطي 1–43 كاملةً)، وسورة إبراهيم (12 مقطعًا تغطي 1–52 كاملةً)، وسورة الحجر (12 مقطعًا تغطي 1–99 كاملةً)، وسورة النحل (29 مقطعًا تغطي 1–128 كاملةً)، وسورة الإسراء (24 مقطعًا تغطي 1–111 كاملةً)، وسورة الكهف (22 مقطعًا تغطي 1–110 كاملةً)، وسورة مريم (12 مقطعًا تغطي 1–98 كاملةً)، وسورة طه (20 مقطعًا تغطي 1–135 كاملةً)، وسورة الأنبياء (24 مقطعًا تغطي 1–112 كاملةً)، وسورة الحج (20 مقطعًا تغطي 1–78 كاملةً)، وسورة المؤمنون (13 مقطعًا تغطي 1–118 كاملةً)، وسورة النور (17 مقطعًا تغطي 1–64 كاملةً)، وسورة الفرقان (12 مقطعًا تغطي 1–77 كاملةً)، وسورة الشعراء (14 مقطعًا تغطي 1–227 كاملةً) في `src/data/thematicDetails.json` مع `scripts/validateThematic.mjs`.
- **بيانات الأربعين النووية:** ملف محلي مضبوط في `src/data/nawawi40.json` (42 حديثًا مع الراوي والمصدر/الدرجة ومعاني الكلمات) مع سكربت التحقق `scripts/validateNawawi.mjs`.
- **بيانات الأذكار:** ملف محلي مضبوط في `src/data/adhkar.json` (12 فئة مأثورة و56 ذكرًا مشكولًا مع عدد التكرار والمصدر/الفضل) مع سكربت التحقق `scripts/validateAdhkar.mjs`.
- **مواقيت الصلاة واتجاه القبلة:** [AlAdhan API](https://api.aladhan.com/v1) لمواقيت الصلاة، و[Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) لحل إحداثيات المدن تلقائيًا لحساب القبلة في الذاكرة فقط.
- **دليل القراء:** ملف [src/data/reciters.json](src/data/reciters.json) يضم 44 تلاوة معتمدة آية بآية برواية حفص عن عاصم المتطابقة مع مصحف المدينة المنورة، مع سكربت التحقق الهيكلي وفحص الروابط الحية `scripts/validateReciters.mjs` (`--check-urls`) وسكربت `scripts/validateMadinah.mjs`.
- **التلاوات الصوتية (آية بآية):**
  - المصدر الرئيسي: [EveryAyah](https://everyayah.com/)
  - المصدر الاحتياطي: [Islamic Network CDN](https://cdn.islamic.network/)

---

## التثبيت والتشغيل المحلي

```bash
# 1. استنساخ المستودع
git clone https://github.com/<USERNAME>/quran-reader.git
cd quran-reader

# 2. تثبيت الاعتماديات
npm install

# 3. تشغيل خادم التطوير المحلي
npm run dev

# 4. التحقق من البيانات والقراء، فحص الأنواع، وجودة الكود
npm run validate:madinah
npm run validate:asbab
npm run validate:words
npm run validate:thematic
npm run validate:nawawi
npm run validate:adhkar
npm run validate:reciters
npm run validate:backup
npm run validate:media
npm run validate:qibla
npm run type-check
npm run lint

# 5. بناء نسخة الإنتاج الثابتة (تُخرج في مجلد dist/ مع المسار الفرعي /quran-reader/)
npm run build
```

### النشر على GitHub Pages

تم ضبط المشروع في `vite.config.ts` على `base: '/quran-reader/'` مع إضافة مسار النشر التلقائي [deploy-pages.yml](.github/workflows/deploy-pages.yml):
1. من إعدادات المستودع على GitHub انتقل إلى **Settings → Pages**.
2. تحت **Build and deployment → Source** اختر **GitHub Actions** (بدلًا من Deploy from a branch).
3. عند الدفع إلى فرع `main`، يُبنى التطبيق تلقائيًا ويُنشر محتوى `dist/` مباشرةً على `https://<USERNAME>.github.io/quran-reader/`.

---

## English Summary

**Quran Reader** is a fast, static, RTL-first Arabic web application for reading the Holy Quran exclusively in the **Madinah Mushaf (King Fahd Complex Uthmani script, Hafs 'an 'Asim, `quran-uthmani`: 114 Surahs, 6,236 Ayahs, 30 Juzs, 604 Pages)**, listening to Madinah-aligned verse-by-verse recitations across 44 Hafs reciters without verse-number drift, browsing Tafsir, reading **Al-Nawawi's 40 Hadiths with Word Meanings**, and reading **Daily Adhkar**. Built with **React, TypeScript (strict), Vite, and Tailwind CSS**, it features warm paper light mode & dark mode, Surah/Juz/Page navigation with dynamic sticky-player scroll clearance (ensuring Juz 30 stays unobstructed on both desktop and mobile), quick jump, auto-saved reading progress, a **collapsible reading workspace** (collapsible Surah/Juz/Page sidebar with auto-close on selection & full-width reader expansion, collapsible Header with translucent restore button & independent `PrayerArrivalToast`, and collapsible Audio Player with floating **Mini Pill** and dynamic bottom clearance — all persisted in `localStorage` & backward-compatible JSON backups), a persistent audio player with playback speed control, single-ayah and range repeat modes for memorization, Arabic-normalized full-text search (with or without diacritics), Al-Muyassar / Al-Jalalayn Tafsir with optional Sahih International English translation, conditional **Asbab Al-Nuzul** modal (`src/data/asbabAlNuzul.json`, 200 records), conditional **Ayah Word Meanings** (`public/data/wordMeanings.json`, 3,659 ayahs / 5,972 pairs), toggleable **Thematic Details for Al-Baqarah through Ash-Shu'araa (Surahs 2–26)** (`src/data/thematicDetails.json`, 103 sections covering Al-Baqarah 1–286, 51 sections covering Aal-Imran 1–200, 66 sections covering An-Nisa 1–176, 43 sections covering Al-Maidah 1–120, 45 sections covering Al-An'am 1–165, 54 sections covering Al-A'raf 1–206, 18 sections covering Al-Anfal 1–75, 39 sections covering At-Tawbah 1–129, 28 sections covering Yunus 1–109, 28 sections covering Hud 1–123, 24 sections covering Yusuf 1–111, 12 sections covering Ar-Ra'd 1–43, 12 sections covering Ibrahim 1–52, 12 sections covering Al-Hijr 1–99, 29 sections covering An-Nahl 1–128, 24 sections covering Al-Isra 1–111, 22 sections covering Al-Kahf 1–110, 12 sections covering Maryam 1–98, 20 sections covering Taa-Haa 1–135, 24 sections covering Al-Anbiyaa 1–112, 20 sections covering Al-Hajj 1–78, 13 sections covering Al-Muminoon 1–118, 17 sections covering An-Noor 1–64, 12 sections covering Al-Furqaan 1–77, and 14 sections covering Ash-Shu'araa 1–227 with unified colors and margin links, 25 of 114 surahs completed), one-click **Share App** button in the Header (`navigator.share` + clipboard fallback), bookmarks, client-side caching via `IndexedDB` and `localStorage`, formatted text & dynamic-height `Canvas` PNG card sharing (Quran, Nawawi 40, Adhkar), JSON backup export/import with schema validation, resilient background playback via `Media Session API` & `Screen Wake Lock API` with smart network retry, a privacy-first **Prayer Times & Qibla Compass** section powered by AlAdhan API (session-only location, global compact Header next-prayer countdown with quick daily-timings popover and non-interrupting arrival toast across all pages, persisted Fiqh method & Asr school, Great-Circle Qibla bearing & `DeviceOrientationEvent` compass), a local-JSON (`src/data/nawawi40.json`) **Al-Nawawi 40 Hadiths** section, and a local-JSON (`src/data/adhkar.json`) **Adhkar** section covering 12 traditional categories with repeat counts, concise sources/virtues, and normalized search.
