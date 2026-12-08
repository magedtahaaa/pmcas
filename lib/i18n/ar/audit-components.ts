/**
 * Saudi-Arabic strings for components/audit/** and components/charts/**.
 * Keys are the English source strings. Shared terms live in common.ts; data intake content,
 * audit action/validation messages and template/seed text live in their own area files.
 */
export const auditComponentsAr: Record<string, string> = {
  // Audit header and category cards
  "Criteria responses, evidence, findings, recommendations, and dynamic section scores for this audit.":
    "تقييمات المعايير والأدلة والنتائج والتوصيات ودرجات الأقسام المحدّثة لهذا التدقيق.",
  "Back to brand": "رجوع للعلامة التجارية",
  "Data intake": "استلام البيانات",
  "View report": "عرض التقرير",
  "Scaling readiness noted": "جاهزية التوسّع مسجّلة",
  "No scaling readiness": "جاهزية التوسّع غير مسجّلة",
  Responses: "التقييمات",
  "Audit summary": "ملخص التدقيق",

  // Audit progress and section navigation
  "{answered} / {total} criteria": "المعايير: {answered} من {total}",
  "{answered}/{total} answered · {percent}%": "تم تقييم {answered} من {total} · {percent}%",
  "{answered} / {total} answered": "تم تقييم {answered} من {total}",
  "No scored sections yet.": "ما فيه أقسام مقيّمة للحين.",
  "8-section PMCAS framework": "إطار PMCAS بأقسامه الثمانية",
  "Section {number}": "القسم {number}",

  // Section card
  "Section score": "درجة القسم",
  "Section findings": "نتائج القسم",
  "No findings are linked to this section yet.": "ما فيه نتائج مرتبطة بهذا القسم للحين.",
  "Section recommendations": "توصيات القسم",
  "No recommendations are linked to this section yet.":
    "ما فيه توصيات مرتبطة بهذا القسم للحين.",
  "View all in the full preview below · {count} more":
    "تقدر تشوف الباقي في العرض الكامل تحت · عددها {count}",

  // Findings, recommendations and experiments previews
  "Existing audit findings will appear here once they are captured manually.":
    "راح تظهر نتائج التدقيق هنا أول ما تسجّلها يدويًا.",
  "Problems and opportunities currently linked to this audit.":
    "المشاكل والفرص المرتبطة حاليًا بهذا التدقيق.",
  "From: {title}": "من النتيجة: {title}",
  "No recommendations yet": "ما فيه توصيات للحين",
  "Recommendations tied to audit findings will appear here when available.":
    "راح تظهر هنا التوصيات المرتبطة بنتائج التدقيق أول ما تتوفر.",
  "Action items tied to audit findings and ready for consultant review.":
    "إجراءات مرتبطة بنتائج التدقيق وجاهزة لمراجعة المستشار.",
  "Recommendation: {title}": "التوصية: {title}",
  "Experiments will appear after recommendations are prioritized for testing.":
    "راح تظهر التجارب هنا بعد ما ترتّب أولوية التوصيات للاختبار.",
  "Prioritized tests and operational actions linked to this audit.":
    "اختبارات وإجراءات تشغيلية مرتّبة حسب الأولوية ومرتبطة بهذا التدقيق.",

  // Start audit and workspace groups
  "Creating audit...": "جاري إنشاء التدقيق…",
  "Start new audit": "بدء تدقيق جديد",
  "Unsaved changes": "تعديلات غير محفوظة",
  Expanded: "موسّع",
  Collapsed: "مصغّر",

  // Criteria response card
  "Save changed response": "حفظ التقييم المعدّل",
  "Save response": "حفظ التقييم",
  "No response captured yet.": "ما فيه تقييم مسجّل للحين.",
  "Raw score {raw} / 5 · Normalized {normalized} / 100 · {confidence} confidence":
    "الدرجة الخام {raw} من 5 · الدرجة المعيارية {normalized} من 100 · الثقة {confidence}",
  "Not answered": "غير مقيّم",
  "Evidence required": "الأدلة مطلوبة",
  "Evidence optional": "الأدلة اختيارية",
  "Evidence linked": "أدلة مرتبطة",
  "No evidence": "بدون أدلة",
  "Advanced data added": "تمت إضافة بيانات متقدمة",
  Select: "اختر",
  "Current state": "الوضع الحالي",
  "Raw score": "الدرجة الخام",
  Normalized: "الدرجة المعيارية",
  "Capture consultant observations, assumptions, metric context, and caveats.":
    "سجّل ملاحظات المستشار والافتراضات وسياق المقاييس وأي تحفّظات.",
  "Advanced response data": "بيانات التقييم المتقدمة",
  "Optional JSON": "JSON اختياري",
  "Evidence item": "دليل",
  "Open source": "فتح المصدر",
  "No linked evidence yet. Evidence is required for this criterion.":
    "ما فيه أدلة مرتبطة للحين. هذا المعيار يتطلب أدلة.",
  "No linked evidence yet.": "ما فيه أدلة مرتبطة للحين.",
  "Unsaved changes are kept while this card is collapsed.":
    "التعديلات غير المحفوظة ما تضيع حتى لو صغّرت البطاقة.",
  "Scores refresh after saving.": "الدرجات تتحدّث بعد الحفظ.",
  "Response data must be valid JSON before saving.":
    "بيانات التقييم لازم تكون JSON صحيح قبل الحفظ.",
  "major issue": "مشكلة كبيرة",
  "very weak": "ضعيف جدًا",
  weak: "ضعيف",
  acceptable: "مقبول",
  strong: "قوي",
  excellent: "ممتاز",
  score: "درجة",

  // Manual workflow create panels
  "Add finding": "إضافة نتيجة",
  "Manually capture a finding for this audit. Nothing is generated automatically.":
    "سجّل نتيجة لهذا التدقيق يدويًا. ما فيه شي يتولّد تلقائيًا.",
  "Finding title": "عنوان النتيجة",
  "Finding description": "وصف النتيجة",
  "Related metric name": "اسم المقياس المرتبط",
  "Related metric value": "قيمة المقياس المرتبط",
  "Save finding": "حفظ النتيجة",
  "Add recommendation": "إضافة توصية",
  "Manually define an action item tied to an existing finding from this audit.":
    "حدّد يدويًا إجراء مرتبط بنتيجة موجودة في هذا التدقيق.",
  "Create at least one finding before adding recommendations.":
    "أضف نتيجة وحدة على الأقل قبل ما تضيف توصيات.",
  "Recommendation title": "عنوان التوصية",
  "Save recommendation": "حفظ التوصية",
  "Add experiment": "إضافة تجربة",
  "Manually add a test or operational action tied to an existing recommendation.":
    "أضف يدويًا اختبار أو إجراء تشغيلي مرتبط بتوصية موجودة.",
  "Create at least one recommendation before adding experiments.":
    "أضف توصية وحدة على الأقل قبل ما تضيف تجارب.",
  "Save experiment": "حفظ التجربة",
  "Close form": "إغلاق النموذج",
  "Saves a manually entered record only. No workflow items are generated automatically.":
    "يحفظ السجل اللي أدخلته يدويًا فقط. ما يتولّد أي عنصر في سير العمل تلقائيًا.",

  // Data intake checklist
  "Checklist categories": "فئات قائمة التحقق",
  "Business context opens first. Other categories stay collapsed until needed.":
    "سياق الأعمال يفتح أول، وباقي الفئات تظل مصغّرة لين تحتاجها.",
  "Data intake categories": "فئات استلام البيانات",
  Business: "الأعمال",
  Tracking: "التتبّع",
  Mapping: "الربط",
  "{count} items": "عدد البنود: {count}",
  "{count} required": "المطلوب: {count}",
  "{count} critical": "الحرج: {count}",
  "{count} mapped": "المربوط: {count}",
  "{count} gaps": "الفجوات: {count}",
  "PMCAS destinations": "وجهات الإدخال في PMCAS",
  "View source and usage details": "عرض المصدر وتفاصيل الاستخدام",
  "Access needed": "الوصول المطلوب",
  "Current PMCAS note": "ملاحظة PMCAS الحالية",
  "Suggested use": "الاستخدام المقترح",

  // Section score charts
  "No chartable section scores are available yet.":
    "ما فيه درجات أقسام تنعرض في الرسم للحين.",
  "Loading section score preview...": "جاري تحميل معاينة درجات الأقسام…",
  "No audit sections available yet.": "ما فيه أقسام تدقيق متاحة للحين.",
  "Section scores will appear after an audit is created from an active template.":
    "راح تظهر درجات الأقسام بعد إنشاء تدقيق من قالب مفعّل.",
  "Latest audit has no responses yet.": "آخر تدقيق ما فيه تقييمات للحين.",
  "Section scores will appear after criteria are answered.":
    "راح تظهر درجات الأقسام بعد تقييم المعايير.",
  "Sections are scored at 0 / 100.": "كل الأقسام درجتها 0 من 100.",
  "The chart is hidden because every scored section is currently at the baseline.":
    "الرسم مخفي لأن كل الأقسام المقيّمة حاليًا عند خط الأساس.",
};
