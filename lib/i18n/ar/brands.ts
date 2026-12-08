/**
 * Saudi-Arabic strings for the dashboard, brand list/profile screens, brand forms and
 * brand validation messages. Keys are the exact English source strings passed to t().
 */
export const brandsAr: Record<string, string> = {
  // Dashboard
  "Consulting dashboard": "لوحة المتابعة الاستشارية",
  "A foundation view for brand audits, draft findings, recommendations, and experiments.":
    "نظرة شاملة على تدقيق العلامات التجارية والنتائج المسودة والتوصيات والتجارب.",
  "Total brands. Active status is not modeled yet.":
    "إجمالي العلامات التجارية. حالة النشاط ما تمت إضافتها للحين.",
  "Open audits": "عمليات التدقيق المفتوحة",
  "All audits are treated as draft until audit status exists.":
    "كل عمليات التدقيق تُعتبر مسودة إلى أن تتوفر حالة التدقيق.",
  "Draft findings": "النتائج المسودة",
  "{accepted} accepted, {total} total": "المعتمدة: {accepted}، الإجمالي: {total}",
  "{count} recommendations tracked": "التوصيات المتابَعة: {count}",
  "Section score preview": "معاينة درجات الأقسام",
  "Latest audit: {audit} for {brand}": "آخر تدقيق: {audit} لعلامة {brand}",
  "Latest audit section scores will appear here.": "راح تظهر هنا درجات أقسام آخر تدقيق.",
  "No audit scores yet": "ما فيه درجات تدقيق للحين",
  "Create an audit and answer criteria to build a section score preview.":
    "أنشئ تدقيق وقيّم المعايير عشان تظهر معاينة درجات الأقسام.",
  "{answered}/{total} answered": "تم تقييم {answered} من {total}",
  "Recent audit activity": "نشاط التدقيق الأخير",
  "Newest audits across all brands.": "أحدث عمليات التدقيق لكل العلامات التجارية.",
  "No score": "بدون درجة",
  "{responses} responses - {findings} findings - {recommendations} recommendations":
    "التقييمات: {responses} · النتائج: {findings} · التوصيات: {recommendations}",
  "No recent audit activity": "ما فيه نشاط تدقيق حديث",
  "Create a brand profile and start an audit when client context is ready.":
    "أنشئ ملف علامة تجارية وابدأ التدقيق لما يجهز سياق العميل.",
  "Quick actions": "إجراءات سريعة",
  "Common dashboard shortcuts.": "اختصارات سريعة للوحة المتابعة.",
  "Go to brands": "الانتقال للعلامات التجارية",
  "Open latest audit": "فتح آخر تدقيق",
  "Completed audit status is not available in the MVP schema.":
    "حالة التدقيق المكتمل غير متوفرة في النسخة الأولى.",
  "Latest brand activity": "آخر نشاط للعلامات التجارية",
  "Recently updated brand profiles.": "ملفات العلامات التجارية اللي تحدّثت مؤخراً.",
  "{count} audits": "عمليات التدقيق: {count}",
  "Updated {date}": "آخر تحديث: {date}",
  "{count} metrics captured": "المقاييس المسجّلة: {count}",
  "No brand activity": "ما فيه نشاط للعلامات التجارية",
  "Create a brand profile to start tracking consulting activity.":
    "أنشئ ملف علامة تجارية عشان تبدأ تتابع النشاط الاستشاري.",

  // Short section names used on the dashboard score chart
  Measurement: "القياس",
  Funnel: "مسار التحويل",
  Research: "الأبحاث",
  Offer: "العرض",
  Positioning: "التموضع",
  Growth: "النمو",
  Roadmap: "خارطة الطريق",

  // Brand list
  "Manage client profiles, business context, metrics, imports, and audit history.":
    "أدِر ملفات العملاء وسياق الأعمال والمقاييس والاستيرادات وسجل التدقيق.",
  "New brand": "علامة تجارية جديدة",
  "Create brand": "إنشاء علامة تجارية",
  "No brands yet": "ما فيه علامات تجارية للحين",
  "Add the first client or brand profile to begin the PMCAS workflow.":
    "أضف أول ملف عميل أو علامة تجارية عشان تبدأ سير عمل PMCAS.",
  "Client profiles": "ملفات العملاء",
  "Brands available for audit work: {count}": "عدد العلامات التجارية الجاهزة للتدقيق: {count}",
  "Industry not set": "القطاع غير محدد",
  "Market not set": "السوق غير محدد",
  Metrics: "المقاييس",
  Created: "تاريخ الإنشاء",
  "Main channels": "القنوات الرئيسية",
  "Main goal": "الهدف الرئيسي",
  "Open profile": "فتح الملف",
  "No channels captured.": "ما فيه قنوات مسجّلة.",

  // Loading / error / not found
  "Loading client profiles and business context.": "جاري تحميل ملفات العملاء وسياق الأعمال.",
  "Something blocked the brand workspace from loading.":
    "فيه شي منع مساحة العلامات التجارية من التحميل.",
  "Brands could not load": "تعذّر تحميل العلامات التجارية",
  "Check that the local database is running, then try again.":
    "تأكد إن قاعدة البيانات المحلية شغّالة، وبعدين جرّب مرة ثانية.",
  "Brand profile": "ملف العلامة التجارية",
  "Brand could not load": "تعذّر تحميل العلامة التجارية",
  "Something blocked the selected brand profile from loading.":
    "فيه شي منع ملف العلامة التجارية المحددة من التحميل.",
  "Back to brands": "رجوع للعلامات التجارية",
  "Performance data": "بيانات الأداء",
  "This brand will be linked to the client {name} in client performance.":
    "بتنربط هذي العلامة التجارية بالعميل {name} في أداء العميل.",
  "This client already has a consulting brand. Open it from the client's consulting audit button.":
    "هذا العميل عنده علامة تجارية مربوطة من قبل. افتحها من زر التدقيق الاستشاري للعميل.",
  "Profile unavailable": "الملف غير متاح",
  "Loading brand": "جاري تحميل العلامة التجارية",
  "Loading business context, metrics, and audit history.":
    "جاري تحميل سياق الأعمال والمقاييس وسجل التدقيق.",
  Loading: "جاري التحميل",
  "Brand not found": "العلامة التجارية غير موجودة",
  "The requested brand profile does not exist in the local PMCAS database.":
    "ملف العلامة التجارية المطلوب مو موجود في قاعدة بيانات PMCAS المحلية.",
  "No matching brand": "ما فيه علامة تجارية مطابقة",
  "Return to the brand list and open an existing client profile.":
    "ارجع لقائمة العلامات التجارية وافتح ملف عميل موجود.",
  "View brands": "عرض العلامات التجارية",

  // New brand
  "Capture the first layer of client context before data imports and audits.":
    "سجّل المعلومات الأساسية عن العميل قبل استيراد البيانات وبدء التدقيق.",

  // Brand profile
  "Business context, financial baselines, related metrics, and audit history for this client.":
    "سياق الأعمال، والأرقام المالية الأساسية، والمقاييس المرتبطة، وسجل التدقيق لهذا العميل.",
  "No active audit template is available.": "ما فيه قالب تدقيق مفعّل.",
  "Activate a PMCAS audit template before creating a new audit for this brand.":
    "فعّل قالب تدقيق PMCAS قبل ما تنشئ تدقيق جديد لهذي العلامة التجارية.",
  "Monthly ad spend": "الإنفاق الإعلاني الشهري",
  "Monthly revenue": "الإيراد الشهري",
  "Average order value": "متوسط قيمة الطلب",
  "Brand overview": "نظرة عامة على العلامة التجارية",
  Industry: "القطاع",
  Market: "السوق",
  "Business model": "نموذج العمل",
  Website: "الموقع الإلكتروني",
  "Latest audit": "آخر تدقيق",
  "Audit date": "تاريخ التدقيق",
  "Audit date: {date}": "تاريخ التدقيق: {date}",
  "No audits yet": "ما فيه عمليات تدقيق للحين",
  "Start a new audit when the client context is ready.":
    "ابدأ تدقيق جديد لما يجهز سياق العميل.",
  "Business context": "سياق الأعمال",
  "Channel tags": "وسوم القنوات",
  "Financial metrics": "المقاييس المالية",
  "Ad spend": "الإنفاق الإعلاني",
  Revenue: "الإيراد",
  "Related audits": "عمليات التدقيق المرتبطة",
  Latest: "الأحدث",
  "No risk level": "بدون مستوى خطر",
  "No confidence level": "بدون درجة ثقة",
  "No related audits": "ما فيه عمليات تدقيق مرتبطة",
  "New audits for this brand will appear here after they are created.":
    "عمليات التدقيق الجديدة لهذي العلامة التجارية راح تظهر هنا بعد إنشائها.",
  "Related brand metrics": "مقاييس العلامة التجارية المرتبطة",
  Source: "المصدر",
  Date: "التاريخ",
  "No brand metrics": "ما فيه مقاييس للعلامة التجارية",
  "Manual KPI entries and imported metrics will appear here after capture.":
    "مؤشرات الأداء المدخلة يدوياً والمقاييس المستوردة راح تظهر هنا بعد تسجيلها.",

  // Brand forms
  "Brand context": "سياق العلامة التجارية",
  "Save brand": "حفظ العلامة التجارية",
  "Save brand later": "حفظ العلامة التجارية لاحقاً",
  "Brand name": "اسم العلامة التجارية",
  "Example: Najd Home Essentials": "مثال: نجد للمستلزمات المنزلية",
  "Example: Home and lifestyle e-commerce": "مثال: متجر إلكتروني للمنزل وأسلوب الحياة",
  "Example: Saudi Arabia": "مثال: السعودية",
  "Select business model": "اختر نموذج العمل",
  "Example: Improve conversion efficiency before scaling paid media.":
    "مثال: تحسين كفاءة التحويل قبل التوسع في الإعلانات المدفوعة.",
  "Capture constraints, known funnel issues, team context, and available data sources.":
    "سجّل القيود، ومشاكل مسار التحويل المعروفة، وسياق الفريق، ومصادر البيانات المتوفرة.",
  "Edit brand information": "تعديل بيانات العلامة التجارية",
  "Update the brand profile, business context, channels, and financial baselines.":
    "حدّث ملف العلامة التجارية وسياق الأعمال والقنوات والأرقام المالية الأساسية.",
  "Edit brand": "تعديل العلامة التجارية",
  "Example: Acme Skincare": "مثال: لمسة للعناية بالبشرة",
  "Example: DTC beauty": "مثال: منتجات تجميل تُباع مباشرة للمستهلك",
  "Primary offer": "العرض الأساسي",
  "Example: starter bundle": "مثال: باقة البداية",
  "Primary channel": "القناة الأساسية",
  "Example: Meta Ads": "مثال: Meta Ads",
  "Capture current goals, known constraints, funnel notes, team context, and available data sources.":
    "سجّل الأهداف الحالية، والقيود المعروفة، وملاحظات مسار التحويل، وسياق الفريق، ومصادر البيانات المتوفرة.",

  // Business model options (lib/brands/constants.ts)
  "E-commerce": "تجارة إلكترونية",
  "Lead generation": "توليد العملاء المحتملين",
  Marketplace: "منصة سوق إلكتروني",
  Service: "خدمات",
  Other: "أخرى",

  // Validation and action messages
  "{field} is required.": "{field} مطلوب.",
  "{field} must be a valid number.": "{field} لازم يكون رقم صالح.",
  "{field} cannot be negative.": "{field} ما يصير يكون رقم سالب.",
  "Website must use http or https.": "لازم يبدأ رابط الموقع بـ http أو https.",
  "Enter a valid website URL.": "فضلاً أدخل رابط موقع صحيح.",
  "Please fix the highlighted fields.": "فضلاً صحّح الحقول المحددة.",
  "Brand not found. It may have been removed.": "ما لقينا العلامة التجارية. يمكن انحذفت.",
  "Unable to save the brand right now. Please review the fields and try again.":
    "ما قدرنا نحفظ العلامة التجارية الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
};
