/**
 * Saudi-Arabic strings for the audit list, audit workspace, data intake, audit summary,
 * audit review screens and the audit server actions. Keys are the English source strings.
 * Shared terms (statuses, Findings, Recommendations, etc.) live in common.ts.
 */
export const auditsAr: Record<string, string> = {
  // Audits list
  "Browse every PMCAS audit across brands and open the diagnostic workspace.":
    "تصفّح كل عمليات التدقيق في PMCAS لجميع العلامات التجارية وافتح مساحة العمل التشخيصية.",
  "Start from brand": "ابدأ من العلامة التجارية",
  "No audits yet": "ما فيه عمليات تدقيق للحين",
  "Open a brand profile and start a PMCAS audit when the client context is ready.":
    "افتح ملف العلامة التجارية وابدأ تدقيق PMCAS لما تجهز معلومات العميل.",
  "Go to brands": "روح للعلامات التجارية",
  "Audit workspaces": "مساحات عمل التدقيق",
  "Audits available across all brands: {count}":
    "عدد عمليات التدقيق المتاحة لكل العلامات التجارية: {count}",
  "Open workspace": "افتح مساحة العمل",
  "View summary": "عرض الملخص",
  "Client report": "تقرير العميل",

  // Audit reviews
  "Select an audit and open its internal consultant summary view.":
    "اختر تدقيق وافتح ملخصه الداخلي الخاص بالمستشار.",
  "All audits": "كل عمليات التدقيق",
  "No audit reviews yet": "ما فيه مراجعات تدقيق للحين",
  "Audit summaries become available after an audit is created.":
    "ملخصات التدقيق تظهر بعد ما تنشئ تدقيق.",
  "Available audit summaries": "ملخصات التدقيق المتاحة",
  "Open the internal report view for any audit without adding record-specific sidebar links.":
    "افتح عرض التقرير الداخلي لأي تدقيق بدون ما تضيف روابط خاصة بكل سجل في القائمة الجانبية.",
  "Open summary": "افتح الملخص",

  // Audit workspace states
  "Audit workspace": "مساحة عمل التدقيق",
  "Audit could not load": "ما قدرنا نحمّل التدقيق",
  "Something blocked the selected audit workspace from loading.":
    "فيه شي منع مساحة عمل التدقيق المختار من التحميل.",
  "Back to brands": "رجوع للعلامات التجارية",
  "Workspace unavailable": "مساحة العمل غير متوفرة",
  "Check that the local database is running, then try again.":
    "تأكد إن قاعدة البيانات المحلية شغّالة، وبعدين جرّب مرة ثانية.",
  "Loading audit": "جاري تحميل التدقيق",
  "Loading criteria, responses, findings, and recommendations.":
    "جاري تحميل المعايير والتقييمات والنتائج والتوصيات.",
  "Audit progress": "تقدّم التدقيق",
  "Loading section": "جاري تحميل القسم",
  "Audit not found": "ما لقينا التدقيق",
  "The requested audit does not exist in the local PMCAS database.":
    "التدقيق المطلوب مو موجود في قاعدة بيانات PMCAS المحلية.",
  "No matching audit": "ما فيه تدقيق مطابق",
  "Return to a brand profile and open an existing audit from the audit preview.":
    "ارجع لملف العلامة التجارية وافتح تدقيق موجود من معاينة التدقيق.",
  "View brands": "عرض العلامات التجارية",

  // Audit workspace page
  "Audit Sections": "أقسام التدقيق",
  "Review the 8 PMCAS framework sections, update criteria responses, and track live score changes.":
    "راجع أقسام إطار PMCAS الثمانية، وحدّث تقييمات المعايير، وتابع تغيّر الدرجات أول بأول.",
  "Sections: {count}": "عدد الأقسام: {count}",
  "{percent}% complete": "نسبة الإكمال: {percent}%",
  "Highest risk: {section}": "الأعلى خطورة: {section}",
  "No scored risk yet": "ما فيه خطر مُقيّم للحين",
  "Review audit findings linked to this workspace.": "راجع نتائج التدقيق المرتبطة بمساحة العمل هذي.",
  "Total: {count}": "الإجمالي: {count}",
  "Critical/high: {count}": "حرجة/عالية: {count}",
  "Add first finding": "أضف أول نتيجة",
  "Review recommendations tied to findings and consultant action.":
    "راجع التوصيات المرتبطة بالنتائج وإجراءات المستشار.",
  "Critical/high priority: {count}": "أولوية حرجة/عالية: {count}",
  "Add first recommendation": "أضف أول توصية",
  "Review experiments and operational tests connected to audit recommendations.":
    "راجع التجارب والاختبارات التشغيلية المرتبطة بتوصيات التدقيق.",
  "Planned/running: {count}": "مخطط لها/شغّالة: {count}",
  "Add first experiment": "أضف أول تجربة",

  // Data intake page
  "Data Intake Checklist": "قائمة تحقق استلام البيانات",
  "Internal consultant checklist for collecting and mapping client data before entering audit responses and creating manual workflow outputs for {audit}. This v1.1 checklist is static and does not save item statuses.":
    "قائمة تحقق داخلية للمستشار عشان تجمع بيانات العميل وتربطها قبل إدخال تقييمات التدقيق وإنشاء مخرجات سير العمل يدويًا لـ {audit}. هذي القائمة (الإصدار v1.1) ثابتة وما تحفظ حالة البنود.",
  "Audit Workspace": "مساحة عمل التدقيق",
  "Audit Summary": "ملخص التدقيق",
  "Client Report": "تقرير العميل",
  "Audit date": "تاريخ التدقيق",
  Template: "القالب",
  "Total data items": "إجمالي بنود البيانات",
  "Starter checklist coverage.": "تغطية قائمة التحقق المبدئية.",
  "Required items": "البنود المطلوبة",
  "Recommended baseline inputs.": "المدخلات الأساسية الموصى فيها.",
  "Critical items": "البنود الحرجة",
  "High-dependency audit inputs.": "مدخلات يعتمد عليها التدقيق بشكل كبير.",
  "Mapped items": "البنود المربوطة",
  "Clear PMCAS workflow destination.": "لها مكان واضح في سير عمل PMCAS.",
  "Mapping gaps": "فجوات الربط",
  "Items needing a future PMCAS destination.": "بنود تحتاج مكان لها في PMCAS مستقبلًا.",
  "Readiness state": "حالة الجاهزية",
  "Informational only; no saved intake status in v1.1.":
    "للمعلومية فقط؛ ما فيه حفظ لحالة الاستلام في الإصدار v1.1.",
  "Mapping QA summary": "ملخص مراجعة الربط",
  "Static validation of where intake inputs fit in the current PMCAS workflow. No item status is stored yet.":
    "تحقق ثابت من مكان كل مُدخل في سير عمل PMCAS الحالي. للحين ما يتم حفظ حالة أي بند.",
  "Total items": "إجمالي البنود",
  "Audit criteria": "معايير التدقيق",
  "Workflow outputs": "مخرجات سير العمل",
  "Delivery notes": "ملاحظات التسليم",
  "Mapped to criteria": "مربوطة بالمعايير",
  "Items that support scored criteria.": "بنود تدعم المعايير المُقيّمة.",
  "Mapped to workflow": "مربوطة بسير العمل",
  "Items feeding findings, recommendations, or experiments.": "بنود تغذّي النتائج أو التوصيات أو التجارب.",
  "Mapped to delivery": "مربوطة بالتسليم",
  "Items supporting report, export, or delivery notes.": "بنود تدعم التقرير أو التصدير أو ملاحظات التسليم.",
  "How this checklist fits PMCAS": "وين تجي هذي القائمة في PMCAS",
  "Use this as the collection map before scoring the audit. It explains what to ask for, where it comes from, and where it should be entered inside PMCAS.":
    "استخدمها كخريطة لجمع البيانات قبل تقييم التدقيق. توضّح لك وش تطلب، ومن وين يجي، ووين تدخله داخل PMCAS.",
  "Data Intake": "استلام البيانات",
  "Manual Findings": "النتائج اليدوية",
  "Manual Recommendations": "التوصيات اليدوية",
  "Manual Experiments": "التجارب اليدوية",

  // Audit summary page
  "{audit} Report": "تقرير {audit}",
  "Consultant-readable audit summary for score health, risk areas, findings, recommendations, experiments, and next actions.":
    "ملخص تدقيق واضح للمستشار يغطي سلامة الدرجات، ومناطق الخطر، والنتائج، والتوصيات، والتجارب، والخطوات الجاية.",
  "Export Center": "مركز التصدير",
  "Client-ready report": "تقرير جاهز للعميل",
  "Executive summary": "الملخص التنفيذي",
  "Rule-based summary generated from current audit scores and workflow data.":
    "ملخص مبني على قواعد ثابتة من درجات التدقيق الحالية وبيانات سير العمل.",
  "This audit is {percent}% complete. Treat score and risk interpretation as directional until remaining criteria are answered.":
    "التدقيق مكتمل بنسبة {percent}%. اعتبر قراءة الدرجة والخطر استرشادية لين تنتهي من تقييم باقي المعايير.",
  "Captured audit summary": "ملخص التدقيق المسجّل",
  "Overall score": "الدرجة الكلية",
  "Not scored yet": "ما تم التقييم للحين",
  "Weighted average of scored PMCAS sections.": "متوسط موزون لأقسام PMCAS المُقيّمة.",
  Completion: "نسبة الإكمال",
  "{answered} of {total} criteria answered.": "تم تقييم {answered} من {total} معيار.",
  "Overall confidence": "درجة الثقة الإجمالية",
  "No confidence": "ما فيه درجة ثقة",
  "Confidence reflects the evidence strength behind scored responses.":
    "درجة الثقة توضّح قوة الأدلة اللي ورا التقييمات.",
  "Scaling readiness": "جاهزية التوسّع",
  Captured: "مسجّلة",
  "Not captured": "غير مسجّلة",
  "Add a scaling readiness note in the audit workspace.":
    "أضف ملاحظة عن جاهزية التوسّع في مساحة عمل التدقيق.",
  "Critical/high findings: {count}": "النتائج الحرجة/العالية: {count}",
  "Action items tied to audit findings.": "إجراءات مرتبطة بنتائج التدقيق.",
  "Prioritized tests and operational actions.": "اختبارات وإجراءات تشغيلية مرتّبة حسب الأولوية.",
  "Risk level": "مستوى الخطر",
  "No risk yet": "ما فيه مستوى خطر للحين",
  "Derived from the current overall audit score.": "محسوب من الدرجة الكلية الحالية للتدقيق.",
  "Highest-risk sections": "الأقسام الأعلى خطورة",
  "Sections sorted by PMCAS risk level using the same score summary as the workspace and exports.":
    "الأقسام مرتّبة حسب مستوى الخطر في PMCAS بنفس ملخص الدرجات المستخدم في مساحة العمل والتصدير.",
  "Answered: {count}": "تم تقييمها: {count}",
  "No highest-risk sections yet": "ما فيه أقسام عالية الخطورة للحين",
  "Risk areas will appear after criteria responses are scored.":
    "مناطق الخطر بتظهر بعد ما تتقيّم المعايير.",
  "Suggested next action": "الخطوة الجاية المقترحة",
  "Review critical findings, prioritize the top recommendations, confirm which experiments should move forward, then download the Full Audit Workbook for review or sharing.":
    "راجع النتائج الحرجة، ورتّب أولوية أهم التوصيات، وأكّد أي التجارب بتمشي فيها، وبعدين حمّل ملف التدقيق الكامل (Workbook) للمراجعة أو المشاركة.",
  "Review critical findings": "راجع النتائج الحرجة",
  "Prioritize recommendations": "رتّب أولوية التوصيات",
  "Prepare workbook output": "جهّز ملف المخرجات",
  "Download workbook": "حمّل ملف التدقيق",
  "Back to workspace": "رجوع لمساحة العمل",
  "This area is likely blocking reliable scaling decisions and should be reviewed first.":
    "غالبًا هذا الجانب يعطّل قرارات التوسّع الموثوقة، ولازم تراجعه أول شي.",
  "This area may be creating material friction or unreliable performance interpretation.":
    "ممكن هذا الجانب يسبب عوائق مؤثرة أو قراءة غير موثوقة للأداء.",
  "This area has gaps that should be addressed before it is treated as stable.":
    "هذا الجانب فيه فجوات لازم تنحل قبل ما نعتبره مستقر.",
  "This area appears comparatively stable, but it remains part of the risk ordering.":
    "هذا الجانب يبان مستقر نسبيًا، بس يظل ضمن ترتيب الخطر.",
  "This section needs more scored responses before risk can be interpreted.":
    "هذا القسم يحتاج تقييمات أكثر قبل ما نقدر نقرأ مستوى الخطر.",

  // Server action messages
  "Audit response could not be found.": "ما لقينا تقييم التدقيق.",
  "Unable to save this response right now. Please review the fields and try again.":
    "ما قدرنا نحفظ التقييم الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
  "Brand not found. It may have been removed.": "ما لقينا العلامة التجارية. ممكن تكون انحذفت.",
  "An active audit template is required before creating a new audit.":
    "لازم يكون فيه قالب تدقيق مفعّل قبل ما تنشئ تدقيق جديد.",
  "The selected audit record could not be found.": "ما لقينا سجل التدقيق المختار.",
  "Unable to create this workflow item right now. Please review the fields and try again.":
    "ما قدرنا ننشئ هذا البند الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
  "Unable to create a new audit right now. Please try again.":
    "ما قدرنا ننشئ تدقيق جديد الحين. فضلاً جرّب مرة ثانية.",
  "Audit not found. It may have been removed.": "ما لقينا التدقيق. ممكن يكون انحذف.",
  "This criterion does not belong to the selected audit template.":
    "هذا المعيار مو تابع لقالب التدقيق المختار.",
  "Response saved.": "تم حفظ التقييم.",
  "Select a section from this audit template.": "اختر قسم من قالب هذا التدقيق.",
  "This section does not belong to the selected audit.": "هذا القسم مو تابع للتدقيق المختار.",
  "Finding created successfully.": "تم إنشاء النتيجة بنجاح.",
  "Select a finding from this audit.": "اختر نتيجة من هذا التدقيق.",
  "This finding does not belong to the selected audit.": "هذي النتيجة مو تابعة للتدقيق المختار.",
  "Recommendation created successfully.": "تم إنشاء التوصية بنجاح.",
  "Select a recommendation from this audit.": "اختر توصية من هذا التدقيق.",
  "This recommendation does not belong to the selected audit.":
    "هذي التوصية مو تابعة للتدقيق المختار.",
  "Experiment created successfully.": "تم إنشاء التجربة بنجاح.",

  // Validation messages (lib/audits/validation.ts, lib/audits/manual-workflow-validation.ts)
  "Score must be a whole number from 0 to 5.": "الدرجة لازم تكون رقم صحيح من 0 إلى 5.",
  "Confidence must be Low, Medium, or High.": "درجة الثقة لازم تكون منخفضة أو متوسطة أو عالية.",
  "Response data must be valid JSON.": "بيانات التقييم لازم تكون JSON صحيح.",
  "Please fix the highlighted fields.": "فضلاً صحّح الحقول المحددة.",
  "Select a supported audit section.": "اختر قسم تدقيق مدعوم.",
  "Finding title is required.": "عنوان النتيجة مطلوب.",
  "Description is required.": "الوصف مطلوب.",
  "Evidence summary is required.": "ملخص الأدلة مطلوب.",
  "Business impact is required.": "الأثر على الأعمال مطلوب.",
  "Select a supported severity.": "اختر مستوى خطورة مدعوم.",
  "Select a supported confidence level.": "اختر درجة ثقة مدعومة.",
  "Select a supported finding status.": "اختر حالة نتيجة مدعومة.",
  "Metric value must be a valid number.": "قيمة المقياس لازم تكون رقم صحيح.",
  "Select the related finding.": "اختر النتيجة المرتبطة.",
  "Recommendation title is required.": "عنوان التوصية مطلوب.",
  "Rationale is required.": "المبررات مطلوبة.",
  "Expected impact is required.": "الأثر المتوقع مطلوب.",
  "Effort must be a whole number from 1 to 5.": "الجهد لازم يكون رقم صحيح من 1 إلى 5.",
  "Select a supported priority.": "اختر أولوية مدعومة.",
  "Select a supported owner.": "اختر مسؤول مدعوم.",
  "Select a supported recommendation status.": "اختر حالة توصية مدعومة.",
  "Select the related recommendation.": "اختر التوصية المرتبطة.",
  "Funnel stage is required.": "مرحلة مسار التحويل مطلوبة.",
  "Problem observed is required.": "المشكلة الملاحظة مطلوبة.",
  "Evidence is required.": "الأدلة مطلوبة.",
  "Hypothesis is required.": "الفرضية مطلوبة.",
  "Proposed change is required.": "التغيير المقترح مطلوب.",
  "Primary metric is required.": "المقياس الأساسي مطلوب.",
  "Impact must be a whole number from 1 to 5.": "الأثر لازم يكون رقم صحيح من 1 إلى 5.",
  "Confidence must be a whole number from 1 to 5.": "درجة الثقة لازم تكون رقم صحيح من 1 إلى 5.",
  "Select a supported experiment status.": "اختر حالة تجربة مدعومة.",
  "Enter a valid deadline date.": "أدخل تاريخ موعد نهائي صحيح.",

  // Data intake checklist (lib/audits/data-intake.ts): labels and enums
  "Starter checklist ready": "قائمة التحقق المبدئية جاهزة",
  Required: "مطلوب",
  Optional: "اختياري",
  "Starter item": "بند مبدئي",
  "Starter Item": "بند مبدئي",
  Mapped: "مربوط",
  "Mapping Gap": "فجوة ربط",
  "Delivery check": "تحقق التسليم",
  "Brand Profile": "ملف العلامة التجارية",
  "Audit Criteria Response": "تقييم معايير التدقيق",
  "Finding Evidence": "أدلة النتيجة",
  "Recommendation Input": "مُدخل للتوصية",
  "Experiment Input": "مُدخل للتجربة",
  "Audit Summary Context": "سياق ملخص التدقيق",
  "Client Report Context": "سياق تقرير العميل",
  "Export Reference": "مرجع التصدير",
  "Delivery Notes": "ملاحظات التسليم",
  "All sections": "كل الأقسام",
  Delivery: "التسليم",

  // Data intake checklist: groups
  "Business Context": "سياق الأعمال",
  "Baseline commercial and positioning context needed before interpreting audit data.":
    "السياق التجاري والتموضع الأساسي اللي نحتاجه قبل قراءة بيانات التدقيق.",
  "Paid Media": "الإعلانات المدفوعة",
  "Platform performance context needed to connect acquisition quality with funnel outcomes.":
    "سياق أداء المنصات اللي نحتاجه عشان نربط جودة الاستحواذ بنتائج مسار التحويل.",
  "Website & Funnel": "الموقع ومسار التحويل",
  "Conversion journey review inputs for landing pages, product pages, cart, and checkout.":
    "مدخلات مراجعة رحلة التحويل لصفحات الهبوط وصفحات المنتجات والسلة والدفع (Checkout).",
  "Tracking & Measurement": "التتبع والقياس",
  "Measurement reliability inputs that determine how much confidence to place in performance signals.":
    "مدخلات موثوقية القياس اللي تحدد مدى ثقتنا في مؤشرات الأداء.",
  "Customer Support & Objections": "خدمة العملاء والاعتراضات",
  "Qualitative voice-of-customer inputs that explain hesitation, confusion, and buying objections.":
    "مدخلات نوعية من صوت العميل توضّح التردد واللخبطة واعتراضات الشراء.",
  "PMCAS Entry Mapping": "ربط الإدخال في PMCAS",
  "Internal steps for turning collected data into structured PMCAS audit records.":
    "خطوات داخلية لتحويل البيانات المجمّعة إلى سجلات تدقيق منظمة في PMCAS.",
  "Final consultant delivery checks before using exports or presenting the report.":
    "آخر تحققات المستشار قبل استخدام ملفات التصدير أو عرض التقرير.",

  // Data intake checklist: Business Context items
  "Brand website URL": "رابط موقع العلامة التجارية",
  "Primary website or storefront URL used for paid traffic and conversion review.":
    "رابط الموقع أو المتجر الأساسي المستخدم للزيارات المدفوعة ومراجعة التحويل.",
  "Client website, storefront, or brand profile": "موقع العميل أو متجره أو ملف العلامة التجارية",
  "Public website access": "وصول للموقع العام",
  "Anchor the audit to the live customer journey and product context.":
    "اربط التدقيق برحلة العميل الفعلية وسياق المنتج.",
  "Product/category overview": "نظرة عامة على المنتجات والفئات",
  "Core product categories, hero products, and category economics.":
    "فئات المنتجات الأساسية، والمنتجات الأبرز، واقتصاديات كل فئة.",
  "Client briefing, catalog, ecommerce backend, website":
    "إحاطة العميل، الكتالوج، لوحة المتجر الإلكتروني، الموقع",
  "Client-provided context": "سياق من العميل",
  "Brand Profile and Audit Criteria evidence": "ملف العلامة التجارية وأدلة معايير التدقيق",
  "Support offer, pricing, merchandising, and conversion diagnosis.":
    "يدعم تشخيص العرض والتسعير وعرض المنتجات والتحويل.",
  "Target market": "السوق المستهدف",
  "Primary geography, audience segments, buyer profile, and language considerations.":
    "المنطقة الأساسية، وشرائح الجمهور، وملف المشتري، واعتبارات اللغة.",
  "Client briefing, ad account targeting, CRM notes": "إحاطة العميل، استهداف الحساب الإعلاني، ملاحظات CRM",
  "Validate whether messaging and channels match the intended buyer.":
    "تأكد إن الرسائل والقنوات تناسب المشتري المستهدف.",
  "Current offers": "العروض الحالية",
  "Active discounts, bundles, payment plans, shipping offers, and guarantee terms.":
    "الخصومات الحالية، والباقات، وخطط الدفع، وعروض الشحن، وشروط الضمان.",
  "Website, campaign landing pages, client briefing": "الموقع، صفحات الهبوط للحملات، إحاطة العميل",
  "Public website and current offer notes": "الموقع العام وملاحظات العروض الحالية",
  "Audit Criteria evidence and Findings": "أدلة معايير التدقيق والنتائج",
  "Identify offer strength, friction, and missing conversion hooks.":
    "حدد قوة العرض، ونقاط الاحتكاك، ومحفزات التحويل الناقصة.",
  "AOV / price range": "AOV / نطاق الأسعار",
  "Average order value and typical purchase price range for audit interpretation.":
    "متوسط قيمة الطلب ونطاق سعر الشراء المعتاد عشان نقرأ التدقيق صح.",
  "Shopify/backend reports, finance snapshot, brand metrics":
    "تقارير Shopify أو لوحة المتجر، لقطة مالية، مقاييس العلامة التجارية",
  "Read-only metric snapshot": "لقطة مقاييس للقراءة فقط",
  "Brand Metrics and Audit Criteria evidence": "مقاييس العلامة التجارية وأدلة معايير التدقيق",
  "Contextualize CPA, ROAS, conversion rate, and offer recommendations.":
    "يعطي سياق لـ CPA وROAS ومعدل التحويل وتوصيات العرض.",
  "Main competitors": "المنافسين الرئيسيين",
  "Direct competitors, aspirational competitors, and category alternatives.":
    "المنافسين المباشرين، والمنافسين اللي نطمح نوصل لمستواهم، والبدائل في نفس الفئة.",
  "Client briefing, market research, search results": "إحاطة العميل، أبحاث السوق، نتائج البحث",
  "Public research and client notes": "بحث عام وملاحظات العميل",
  "Audit Criteria evidence and Recommendations": "أدلة معايير التدقيق والتوصيات",
  "Compare positioning, offer clarity, trust signals, and creative direction.":
    "قارن التموضع، ووضوح العرض، وعلامات الثقة، والتوجه الإبداعي.",

  // Data intake checklist: Paid Media items
  "Meta Ads performance export or screenshots": "تصدير أداء إعلانات Meta أو لقطات شاشة",
  "Campaign, ad set, and ad performance for the audit period.":
    "أداء الحملات والمجموعات الإعلانية والإعلانات خلال فترة التدقيق.",
  "Meta Ads Manager": "Meta Ads Manager",
  "Read-only export or screenshots": "تصدير للقراءة فقط أو لقطات شاشة",
  "Assess channel dependency, spend concentration, creative fatigue, and conversion quality.":
    "قيّم الاعتماد على القناة، وتركّز الإنفاق، وتشبّع الإعلانات، وجودة التحويل.",
  "Google Ads performance export or screenshots": "تصدير أداء Google Ads أو لقطات شاشة",
  "Search, Shopping, Performance Max, or YouTube performance where applicable.":
    "أداء Search أو Shopping أو Performance Max أو YouTube إذا كان ينطبق.",
  "Google Ads": "Google Ads",
  "Compare intent capture, paid search coverage, and channel diversification.":
    "قارن التقاط النية الشرائية، وتغطية البحث المدفوع، وتنويع القنوات.",
  "TikTok/Snapchat performance if applicable": "أداء TikTok/Snapchat إذا ينطبق",
  "Performance snapshots for secondary or emerging acquisition channels.":
    "لقطات أداء لقنوات الاستحواذ الثانوية أو الجديدة.",
  "TikTok Ads, Snapchat Ads, other paid platforms": "TikTok Ads، Snapchat Ads، ومنصات مدفوعة ثانية",
  "Identify expansion opportunities or underperforming test channels.":
    "حدد فرص التوسّع أو قنوات الاختبار اللي أداؤها ضعيف.",
  "Best/worst campaigns": "أفضل/أسوأ الحملات",
  "Named campaigns with strongest and weakest performance over the audit period.":
    "الحملات بالاسم اللي كان أداؤها الأقوى والأضعف خلال فترة التدقيق.",
  "Ad platform exports, client media notes": "تصدير من المنصات الإعلانية، ملاحظات العميل عن الإعلانات",
  "Campaign-level performance snapshot": "لقطة أداء على مستوى الحملة",
  "Connect campaign intent and audience quality to funnel behavior.":
    "اربط هدف الحملة وجودة الجمهور بسلوك مسار التحويل.",
  "Best/worst creatives": "أفضل/أسوأ الإعلانات الإبداعية",
  "Creative examples with strongest and weakest hook, CTR, CVR, or CPA performance.":
    "أمثلة إبداعية بأقوى وأضعف أداء في الافتتاحية أو CTR أو CVR أو CPA.",
  "Ad platform creative view, media buyer notes": "عرض الإعلانات في المنصة، ملاحظات مشتري الإعلانات",
  "Creative screenshots or links": "لقطات شاشة أو روابط للإعلانات",
  "Audit Criteria evidence, Findings, and Experiments": "أدلة معايير التدقيق، والنتائج، والتجارب",
  "Support messaging findings and experiment ideas for new creative tests.":
    "يدعم نتائج الرسائل وأفكار التجارب لاختبارات إبداعية جديدة.",
  "Spend, revenue, purchases, ROAS, CPP/CPA, CTR, CPC, CPM, frequency":
    "الإنفاق، الإيراد، المشتريات، ROAS، CPP/CPA، CTR، CPC، CPM، التكرار",
  "Core paid media KPI snapshot for each active acquisition channel.":
    "لقطة مؤشرات الأداء الأساسية للإعلانات المدفوعة لكل قناة استحواذ نشطة.",
  "Ad platform exports and backend revenue comparison": "تصدير المنصات الإعلانية ومقارنته بإيراد لوحة المتجر",
  "Metric export or client-provided KPI table": "تصدير المقاييس أو جدول مؤشرات من العميل",
  "Brand Metrics, Audit Criteria evidence, Findings, and Recommendations":
    "مقاييس العلامة التجارية، وأدلة معايير التدقيق، والنتائج، والتوصيات",
  "Check measurement reliability, funnel economics, and scaling constraints.":
    "تحقق من موثوقية القياس، واقتصاديات مسار التحويل، وقيود التوسّع.",

  // Data intake checklist: Website & Funnel items
  "Landing page review": "مراجعة صفحة الهبوط",
  "Primary paid traffic landing pages and above-the-fold messaging.":
    "صفحات الهبوط الأساسية للزيارات المدفوعة والرسالة اللي تظهر أول ما تفتح الصفحة.",
  "Website and campaign links": "الموقع وروابط الحملات",
  "Audit Criteria evidence, Findings, and Recommendations": "أدلة معايير التدقيق، والنتائج، والتوصيات",
  "Identify message match gaps, weak proof, unclear CTA, or speed/friction issues.":
    "حدد عدم تطابق الرسالة، أو ضعف الإثبات، أو عدم وضوح زر الإجراء، أو مشاكل السرعة والاحتكاك.",
  "Product page review": "مراجعة صفحة المنتج",
  "Key product detail pages, product media, pricing, benefits, and trust content.":
    "صفحات تفاصيل المنتجات الأساسية، وصور المنتج، والتسعير، والمزايا، ومحتوى الثقة.",
  "Website/storefront": "الموقع/المتجر",
  "Audit Criteria evidence, Findings, Recommendations, and Experiments":
    "أدلة معايير التدقيق، والنتائج، والتوصيات، والتجارب",
  "Find conversion blockers and prioritize product page tests.":
    "اكتشف معوقات التحويل ورتّب أولوية اختبارات صفحة المنتج.",
  "Cart flow review": "مراجعة مسار السلة",
  "Cart drawer/page flow, shipping thresholds, upsells, and friction points.":
    "مسار السلة (الدرج أو الصفحة)، وحدود الشحن المجاني، والبيع الإضافي، ونقاط الاحتكاك.",
  "Public website access or test order path": "وصول للموقع العام أو مسار طلب تجريبي",
  "Assess cart abandonment drivers and missing reassurance.":
    "قيّم أسباب ترك السلة وعناصر الطمأنة الناقصة.",
  "Checkout flow review": "مراجعة مسار الدفع (Checkout)",
  "Checkout steps, required fields, payment methods, errors, and completion friction.":
    "خطوات الدفع، والحقول المطلوبة، وطرق الدفع، والأخطاء، والاحتكاك في إتمام الطلب.",
  "Website checkout": "صفحة الدفع في الموقع",
  "Test order path or screen share": "مسار طلب تجريبي أو مشاركة شاشة",
  "Identify checkout friction that may suppress purchase completion.":
    "حدد الاحتكاك في الدفع اللي ممكن يقلل إتمام الشراء.",
  "Payment methods": "طرق الدفع",
  "Available payment options, installment support, cash on delivery, and local methods.":
    "خيارات الدفع المتاحة، ودعم التقسيط، والدفع عند الاستلام، والطرق المحلية.",
  "Checkout, client briefing, payment provider settings": "صفحة الدفع، إحاطة العميل، إعدادات مزوّد الدفع",
  "Public checkout or client confirmation": "صفحة الدفع العامة أو تأكيد من العميل",
  "Evaluate payment trust and affordability constraints.": "قيّم الثقة في الدفع وقيود القدرة على الشراء.",
  "Delivery/return policy": "سياسة التوصيل/الإرجاع",
  "Shipping times, return windows, exchange policy, warranty, and guarantee clarity.":
    "مدة الشحن، وفترة الإرجاع، وسياسة الاستبدال، والضمان، ووضوح الضمانات.",
  "Website policy pages and customer support notes": "صفحات السياسات في الموقع وملاحظات خدمة العملاء",
  "Connect objections and conversion concerns to trust/reassurance gaps.":
    "اربط الاعتراضات ومخاوف التحويل بفجوات الثقة والطمأنة.",
  "Reviews and trust signals": "التقييمات وعلامات الثقة",
  "Reviews, UGC, certifications, guarantees, social proof, and credibility cues.":
    "التقييمات، ومحتوى العملاء (UGC)، والشهادات، والضمانات، والإثبات الاجتماعي، وعلامات المصداقية.",
  "Website, review apps, social channels": "الموقع، تطبيقات التقييمات، قنوات التواصل الاجتماعي",
  "Public review and website access": "وصول للتقييمات العامة والموقع",
  "Assess proof strength and identify trust-building tests.":
    "قيّم قوة الإثبات وحدد اختبارات تبني الثقة.",

  // Data intake checklist: Tracking & Measurement items
  "Meta Pixel status": "حالة Meta Pixel",
  "Pixel installation, event health, domain setup, and event match quality where available.":
    "تركيب البكسل، وسلامة الأحداث، وإعداد النطاق، وجودة مطابقة الأحداث إذا كانت متوفرة.",
  "Meta Events Manager": "Meta Events Manager",
  "Read-only screenshots or screen share": "لقطات شاشة للقراءة فقط أو مشاركة شاشة",
  "Validate whether Meta reporting can support reliable optimization decisions.":
    "تأكد إن تقارير Meta تقدر تدعم قرارات تحسين موثوقة.",
  "CAPI status": "حالة CAPI",
  "Conversions API setup, deduplication, event coverage, and match quality.":
    "إعداد Conversions API، وإزالة التكرار، وتغطية الأحداث، وجودة المطابقة.",
  "Meta Events Manager, GTM server-side, ecommerce app": "Meta Events Manager، GTM من جهة الخادم، تطبيق المتجر",
  "Read-only screenshots or implementation notes": "لقطات شاشة للقراءة فقط أو ملاحظات التنفيذ",
  "Identify tracking gaps that block reliable scaling decisions.":
    "حدد فجوات التتبع اللي تعطّل قرارات التوسّع الموثوقة.",
  "GA4 status": "حالة GA4",
  "GA4 installation, ecommerce events, purchase tracking, and traffic attribution basics.":
    "تركيب GA4، وأحداث التجارة الإلكترونية، وتتبع المشتريات، وأساسيات نسب الزيارات.",
  "GA4 property": "خاصية GA4",
  "Cross-check platform performance against independent analytics.":
    "طابق أداء المنصات مع أداة تحليلات مستقلة.",
  "GTM setup": "إعداد GTM",
  "GTM container setup, triggers, tags, ecommerce data layer, and version history.":
    "إعداد حاوية GTM، والمشغّلات، والوسوم، وطبقة بيانات التجارة الإلكترونية، وسجل الإصدارات.",
  "Google Tag Manager": "Google Tag Manager",
  "Read-only container access or screenshots": "وصول للحاوية للقراءة فقط أو لقطات شاشة",
  "Understand implementation quality and diagnose missing or duplicate events.":
    "افهم جودة التنفيذ وشخّص الأحداث الناقصة أو المكررة.",
  "Purchase event reliability": "موثوقية حدث الشراء",
  "Purchase event volume compared across Meta, GA4, and backend/orders.":
    "مقارنة عدد أحداث الشراء بين Meta وGA4 ولوحة المتجر/الطلبات.",
  "Meta, GA4, ecommerce backend": "Meta، GA4، لوحة المتجر الإلكتروني",
  "Performance snapshots for matching dates": "لقطات أداء لنفس التواريخ",
  "Determine whether purchase signals are complete enough for optimization.":
    "حدد إذا إشارات الشراء مكتملة بما يكفي للتحسين.",
  "Platform revenue vs backend revenue comparison": "مقارنة إيراد المنصات مع إيراد لوحة المتجر",
  "Revenue totals by platform versus the source-of-truth backend for the same period.":
    "إجمالي الإيراد حسب كل منصة مقابل لوحة المتجر المعتمدة لنفس الفترة.",
  "Ad platforms, GA4, Shopify/backend/ERP": "المنصات الإعلانية، GA4، Shopify أو لوحة المتجر أو ERP",
  "Metric export or screenshot comparison": "تصدير المقاييس أو مقارنة لقطات الشاشة",
  "Expose attribution gaps, tracking discrepancies, and reporting confidence limits.":
    "اكشف فجوات النسب، واختلافات التتبع، وحدود الثقة في التقارير.",
  "Duplicate/missing event issues": "مشاكل الأحداث المكررة/الناقصة",
  "Known duplicate events, missing purchases, or checkout tracking inconsistencies.":
    "الأحداث المكررة المعروفة، أو المشتريات الناقصة، أو عدم اتساق تتبع الدفع.",
  "Events Manager diagnostics, GA4 debug, developer notes": "تشخيصات Events Manager، تصحيح GA4، ملاحظات المطوّر",
  "Diagnostics screenshots or implementation notes": "لقطات شاشة للتشخيصات أو ملاحظات التنفيذ",
  "Document measurement risk and decide whether tracking remediation is a priority.":
    "وثّق مخاطر القياس وقرّر إذا إصلاح التتبع أولوية.",

  // Data intake checklist: Customer Support & Objections items
  "Common WhatsApp/DM objections": "الاعتراضات المتكررة في WhatsApp والرسائل الخاصة",
  "Repeated sales questions, objections, or confusion from chat and direct messages.":
    "أسئلة البيع المتكررة، أو الاعتراضات، أو اللخبطة اللي تجي في المحادثات والرسائل الخاصة.",
  "WhatsApp, Instagram DMs, sales chat, CRM": "WhatsApp، رسائل Instagram الخاصة، محادثات المبيعات، CRM",
  "Anonymized examples or support summary": "أمثلة بدون بيانات شخصية أو ملخص من خدمة العملاء",
  "Turn real objections into messaging, FAQ, and creative test opportunities.":
    "حوّل الاعتراضات الحقيقية إلى فرص للرسائل والأسئلة الشائعة واختبارات إبداعية.",
  "Response time": "وقت الرد",
  "Typical first response time and follow-up process for customer inquiries.":
    "وقت أول رد المعتاد وطريقة المتابعة لاستفسارات العملاء.",
  "Support dashboard, WhatsApp Business, CRM, team notes": "لوحة خدمة العملاء، WhatsApp Business، CRM، ملاحظات الفريق",
  "Support performance summary": "ملخص أداء خدمة العملاء",
  "Audit Criteria evidence": "أدلة معايير التدقيق",
  "Assess whether sales/support operations are slowing conversion.":
    "قيّم إذا عمليات المبيعات أو خدمة العملاء تبطّئ التحويل.",
  "Repeated questions": "الأسئلة المتكررة",
  "Questions that repeatedly appear before purchase decisions.": "أسئلة تتكرر قبل قرار الشراء.",
  "Support transcripts, sales notes, comments": "محادثات خدمة العملاء، ملاحظات المبيعات، التعليقات",
  "Anonymized examples or summary": "أمثلة بدون بيانات شخصية أو ملخص",
  "Identify missing page content, unclear offers, and objection-handling gaps.":
    "حدد المحتوى الناقص في الصفحات، والعروض غير الواضحة، والفجوات في التعامل مع الاعتراضات.",
  "Delivery/payment concerns": "مخاوف التوصيل/الدفع",
  "Questions or objections about delivery timing, payment options, COD, trust, or fees.":
    "أسئلة أو اعتراضات عن وقت التوصيل، أو خيارات الدفع، أو الدفع عند الاستلام، أو الثقة، أو الرسوم.",
  "Support chats, checkout feedback, sales notes": "محادثات خدمة العملاء، ملاحظات على الدفع، ملاحظات المبيعات",
  "Support checkout, offer, and reassurance recommendations.": "يدعم توصيات الدفع والعرض والطمأنة.",
  "Refund/return reasons": "أسباب الاسترداد/الإرجاع",
  "Main reasons customers request refunds, returns, exchanges, or cancellations.":
    "الأسباب الرئيسية اللي تخلي العملاء يطلبون استرداد أو إرجاع أو استبدال أو إلغاء.",
  "Support logs, ecommerce backend, operations notes": "سجلات خدمة العملاء، لوحة المتجر، ملاحظات العمليات",
  "Aggregated reason summary": "ملخص مجمّع للأسباب",
  "Identify expectation gaps and product detail improvements.":
    "حدد الفجوات في توقعات العملاء والتحسينات المطلوبة في تفاصيل المنتج.",

  // Data intake checklist: PMCAS Entry Mapping items
  "Brand Profile data entered": "تم إدخال بيانات ملف العلامة التجارية",
  "Business context, market, website, goals, channels, and core financial metrics are captured.":
    "تم تسجيل سياق الأعمال، والسوق، والموقع، والأهداف، والقنوات، والمقاييس المالية الأساسية.",
  "Brand profile form": "نموذج ملف العلامة التجارية",
  "PMCAS internal workspace": "مساحة عمل PMCAS الداخلية",
  "Create the baseline context used throughout the audit.": "أنشئ السياق الأساسي اللي يُستخدم طول التدقيق.",
  "Audit Criteria evidence entered": "تم إدخال أدلة معايير التدقيق",
  "Evidence and notes are added to criteria responses before scoring conclusions are relied on.":
    "تنضاف الأدلة والملاحظات لتقييمات المعايير قبل ما نعتمد على استنتاجات الدرجات.",
  "Ensure scores remain explainable and tied to collected inputs.":
    "تأكد إن الدرجات تظل قابلة للتفسير ومرتبطة بالمدخلات المجمّعة.",
  "Findings created from confirmed issues": "إنشاء النتائج من المشاكل المؤكدة",
  "Manual findings are added only after issues are confirmed with evidence or consultant judgment.":
    "النتائج اليدوية تنضاف بس بعد ما تتأكد المشاكل بأدلة أو بتقدير المستشار.",
  "Audit Workspace findings group": "مجموعة النتائج في مساحة عمل التدقيق",
  "Convert audit observations into clear problems or opportunities.":
    "حوّل ملاحظات التدقيق إلى مشاكل أو فرص واضحة.",
  "Recommendations created from findings": "إنشاء التوصيات من النتائج",
  "Recommendations are linked to findings and describe practical next actions.":
    "التوصيات مرتبطة بالنتائج وتوضّح الخطوات العملية الجاية.",
  "Audit Workspace recommendations group": "مجموعة التوصيات في مساحة عمل التدقيق",
  "Turn confirmed issues into consultant-controlled action items.":
    "حوّل المشاكل المؤكدة إلى إجراءات يتحكم فيها المستشار.",
  "Experiments created from recommendations": "إنشاء التجارب من التوصيات",
  "Experiments are linked to recommendations when a test or operational action should be prioritized.":
    "التجارب ترتبط بالتوصيات لما يكون فيه اختبار أو إجراء تشغيلي لازم يتقدّم في الأولوية.",
  "Audit Workspace experiments group": "مجموعة التجارب في مساحة عمل التدقيق",
  "Build a practical testing roadmap from approved recommendations.":
    "ابنِ خطة اختبارات عملية من التوصيات المعتمدة.",
  "Report reviewed before delivery": "مراجعة التقرير قبل التسليم",
  "Audit Summary and Client Report are checked before exporting or presenting to the client.":
    "يتم التحقق من ملخص التدقيق وتقرير العميل قبل التصدير أو العرض على العميل.",
  "Audit Summary and Client Report": "ملخص التدقيق وتقرير العميل",
  "Confirm that report output matches current audit data and consultant judgment.":
    "تأكد إن مخرجات التقرير تطابق بيانات التدقيق الحالية وتقدير المستشار.",

  // Data intake checklist: Delivery Notes items
  "Client report reviewed": "تمت مراجعة تقرير العميل",
  "Client-ready report is reviewed for clarity, unsupported claims, and delivery readiness.":
    "تتم مراجعة التقرير الجاهز للعميل من ناحية الوضوح، والادعاءات اللي ما عليها دليل، وجاهزية التسليم.",
  "Prepare the report narrative before client discussion.": "جهّز سرد التقرير قبل النقاش مع العميل.",
  "Full Audit Workbook exported": "تم تصدير ملف التدقيق الكامل (Workbook)",
  "Formatted workbook is downloaded as the default professional output.":
    "يتم تحميل الملف المنسّق كمخرج احترافي افتراضي.",
  "PMCAS export center": "مركز التصدير في PMCAS",
  "Provide structured supporting data for review or handoff.": "وفّر بيانات داعمة منظمة للمراجعة أو التسليم.",
  "Key talking points prepared": "تجهيز نقاط النقاش الرئيسية",
  "Main risks, priorities, and next actions are prepared for the consultant delivery conversation.":
    "تجهيز المخاطر الرئيسية والأولويات والخطوات الجاية لنقاش التسليم مع المستشار.",
  "Audit Summary, Client Report, consultant notes": "ملخص التدقيق، تقرير العميل، ملاحظات المستشار",
  "Client Report and Recommendations": "تقرير العميل والتوصيات",
  "Make the client conversation focused and action-oriented.": "خلّ النقاش مع العميل مركّز وموجّه للتنفيذ.",
  "Client feedback captured after delivery": "تسجيل ملاحظات العميل بعد التسليم",
  "Client reactions, constraints, approvals, and next-step decisions are captured after presentation.":
    "تسجيل ردود فعل العميل، والقيود، والموافقات، وقرارات الخطوات الجاية بعد العرض.",
  "Delivery notes, meeting notes, consultant follow-up": "ملاحظات التسليم، محاضر الاجتماعات، متابعة المستشار",
  "Consultant notes": "ملاحظات المستشار",
  "Recommendations and Experiments": "التوصيات والتجارب",
  "Keep future prioritization aligned with client constraints and feedback.":
    "خلّ ترتيب الأولويات مستقبلًا متوافق مع قيود العميل وملاحظاته.",
};
