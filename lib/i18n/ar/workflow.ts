/**
 * Saudi-Arabic strings for the findings, recommendations and experiments workflow screens,
 * their edit forms, badges, and the validation/action messages shown on them.
 * Keys are the exact English source strings. Shared terms live in common.ts.
 */
export const workflowAr: Record<string, string> = {
  // Audit sections (filter options and section-name fallbacks)
  "Measurement & Data Audit": "تدقيق القياس والبيانات",
  "Funnel Leakage Audit": "تدقيق تسرّب مسار التحويل",
  "Customer & Market Research": "أبحاث العملاء والسوق",
  "Offer, Pricing & Messaging Analysis": "تحليل العرض والتسعير والرسائل",
  "Brand Positioning Analysis": "تحليل تموضع العلامة التجارية",
  "Channel Expansion & Growth Opportunities": "التوسع في القنوات وفرص النمو",
  "Team Workflow & Internal Alignment": "سير عمل الفريق والتوافق الداخلي",
  "Experimentation Roadmap": "خارطة طريق التجارب",

  // Owners
  "Marketing Manager": "مدير التسويق",
  "Media Buyer": "ميديا باير",
  "Tracking Specialist": "أخصائي التتبع",
  "Web Developer": "مطوّر الويب",
  "CRO Specialist": "أخصائي تحسين التحويل (CRO)",
  Copywriter: "كاتب المحتوى الإعلاني",
  Designer: "المصمم",
  "Sales Team": "فريق المبيعات",
  "Customer Support": "خدمة العملاء",
  "CRM Specialist": "أخصائي CRM",
  "Ecommerce Manager": "مدير التجارة الإلكترونية",
  "Operations Team": "فريق العمليات",

  // Experiment statuses
  Backlog: "قائمة الانتظار",
  Planned: "مخطط لها",
  Running: "قيد التشغيل",
  Paused: "متوقفة مؤقتاً",
  Rejected: "مرفوضة",

  // Experiment 1–5 score options
  "1 - Very low": "1 - منخفض جداً",
  "2 - Low": "2 - منخفض",
  "3 - Medium": "3 - متوسط",
  "4 - High": "4 - عالي",
  "5 - Very high": "5 - عالي جداً",

  // Prioritization
  "Priority score": "درجة الأولوية",
  "Impact + Confidence − Effort": "الأثر + درجة الثقة − الجهد",
  "Calculated as {formula}.": "تنحسب كذا: {formula}.",

  // Field labels
  Title: "العنوان",
  Description: "الوصف",
  "Evidence summary": "ملخص الأدلة",
  "Business impact": "الأثر على الأعمال",
  "Finding business impact": "أثر النتيجة على الأعمال",
  Rationale: "المبررات",
  "Expected impact": "الأثر المتوقع",
  "Funnel stage": "مرحلة مسار التحويل",
  Hypothesis: "الفرضية",
  "Problem observed": "المشكلة الملاحظة",
  "Proposed change": "التغيير المقترح",
  "Primary metric": "المقياس الأساسي",
  "Secondary metric": "المقياس الثانوي",
  Result: "نتيجة التجربة",
  Learning: "الدروس المستفادة",
  "Next action": "الخطوة الجاية",
  "Result / learning": "نتيجة التجربة / الدروس المستفادة",
  "Result and learning": "نتيجة التجربة والدروس المستفادة",
  Deadline: "الموعد النهائي",
  "Related metric": "المقياس المرتبط",
  Metric: "المقياس",
  Section: "القسم",
  "Audit date": "تاريخ التدقيق",
  "Audit section": "قسم التدقيق",
  Created: "تاريخ الإنشاء",
  Updated: "آخر تحديث",
  "Linked criterion response": "تقييم المعيار المرتبط",
  "Not linked": "غير مرتبط",
  Total: "الإجمالي",
  "Total findings": "إجمالي النتائج",

  // Filters
  Filters: "الفلاتر",
  Apply: "تطبيق",
  Clear: "مسح",
  "Clear filters": "مسح الفلاتر",
  "All statuses": "كل الحالات",
  "All severities": "كل مستويات الخطورة",
  "All confidence levels": "كل درجات الثقة",
  "All priorities": "كل الأولويات",
  "All owners": "كل المسؤولين",
  "All brands": "كل العلامات التجارية",
  "All sections": "كل الأقسام",
  "All impact levels": "كل مستويات الأثر",
  "All effort levels": "كل مستويات الجهد",
  "All primary metrics": "كل المقاييس الأساسية",

  // List pages
  "Review, filter, and update findings across brands and audits while keeping consultant judgment in control.":
    "راجع النتائج وفلترها وحدّثها في كل العلامات التجارية وعمليات التدقيق، والقرار الأخير يبقى للمستشار.",
  "Manage consultant-approved action items tied to findings, audits, brands, and future experiments.":
    "أدِر الإجراءات اللي اعتمدها المستشار والمرتبطة بالنتائج وعمليات التدقيق والعلامات التجارية والتجارب الجاية.",
  "Manage prioritized tests and operational actions tied to recommendations, audits, brands, and measurable learning.":
    "أدِر الاختبارات المرتّبة حسب الأولوية والإجراءات التشغيلية المرتبطة بالتوصيات وعمليات التدقيق والعلامات التجارية والدروس القابلة للقياس.",
  "Findings workflow": "سير عمل النتائج",
  "Recommendations workflow": "سير عمل التوصيات",
  "Experiments workflow": "سير عمل التجارب",
  "No findings match this view": "ما فيه نتائج تطابق هالعرض",
  "No findings are available for the current filters. Use Clear in the filters card to reset the list.":
    "ما فيه نتائج تطابق الفلاتر الحالية. اضغط «مسح» في بطاقة الفلاتر عشان ترجع القائمة كاملة.",
  "No recommendations match this view": "ما فيه توصيات تطابق هالعرض",
  "No recommendations are available for the current filters. Use Clear in the filters card to reset the list.":
    "ما فيه توصيات تطابق الفلاتر الحالية. اضغط «مسح» في بطاقة الفلاتر عشان ترجع القائمة كاملة.",
  "No experiments match this view": "ما فيه تجارب تطابق هالعرض",
  "No experiments are available for the current filters. Use Clear in the filters card to reset the list.":
    "ما فيه تجارب تطابق الفلاتر الحالية. اضغط «مسح» في بطاقة الفلاتر عشان ترجع القائمة كاملة.",
  "No result or learning captured yet.": "ما انسجلت نتيجة أو دروس مستفادة للحين.",

  // Detail pages
  "Finding detail": "تفاصيل النتيجة",
  "Recommendation detail": "تفاصيل التوصية",
  "Experiment detail": "تفاصيل التجربة",
  "Review evidence, related context, linked recommendations, and edit consultant-controlled finding fields.":
    "راجع الأدلة والسياق والتوصيات المرتبطة، وعدّل حقول النتيجة اللي يتحكم فيها المستشار.",
  "Review recommended action context, linked finding evidence, experiments, and editable workflow fields.":
    "راجع سياق الإجراء الموصى به وأدلة النتيجة المرتبطة والتجارب، وعدّل حقول سير العمل.",
  "Review experiment context, scoring, related recommendation and finding, results, learnings, and editable workflow fields.":
    "راجع سياق التجربة وتقييمها، والتوصية والنتيجة المرتبطة، ونتائج التجربة والدروس المستفادة، وعدّل حقول سير العمل.",
  "Back to findings": "رجوع للنتائج",
  "Back to recommendations": "رجوع للتوصيات",
  "Back to experiments": "رجوع للتجارب",
  "Open brand": "فتح العلامة التجارية",
  "Open related audit": "فتح التدقيق المرتبط",
  "Open related finding": "فتح النتيجة المرتبطة",
  "Open finding": "فتح النتيجة",
  "Open recommendation": "فتح التوصية",
  "Finding context": "سياق النتيجة",
  "Recommendation context": "سياق التوصية",
  "Experiment context": "سياق التجربة",
  "Related context": "السياق المرتبط",
  "Related finding": "النتيجة المرتبطة",
  "Related recommendation": "التوصية المرتبطة",
  "Linked evidence": "الأدلة المرتبطة",
  "Linked finding": "النتيجة المرتبطة",
  "Linked recommendations": "التوصيات المرتبطة",
  "Linked experiments": "التجارب المرتبطة",
  "No linked evidence items are attached yet. The finding evidence summary is still available above.":
    "ما فيه أدلة مرتبطة للحين. ملخص أدلة النتيجة موجود فوق.",
  "No linked evidence items are attached to this recommendation yet.":
    "ما فيه أدلة مرتبطة بهالتوصية للحين.",
  "No linked evidence items are attached to this experiment yet.":
    "ما فيه أدلة مرتبطة بهالتجربة للحين.",
  "No recommendations are linked to this finding yet.": "ما فيه توصيات مرتبطة بهالنتيجة للحين.",
  "No experiments are linked to this recommendation yet.": "ما فيه تجارب مرتبطة بهالتوصية للحين.",
  "This experiment is not linked to a recommendation.": "هالتجربة مو مرتبطة بأي توصية.",
  "No linked finding context is available for this experiment.": "ما فيه نتيجة مرتبطة بهالتجربة.",
  "No result captured yet.": "ما انسجلت نتيجة للحين.",
  "No learning captured yet.": "ما انسجلت دروس مستفادة للحين.",
  "No next action captured yet.": "ما انسجلت خطوة جاية للحين.",

  // Not found
  "Finding not found": "ما لقينا النتيجة",
  "This finding may have been removed or the link may be incorrect.":
    "يمكن النتيجة انحذفت أو الرابط غلط.",
  "Recommendation not found": "ما لقينا التوصية",
  "This recommendation may have been removed or the link may be incorrect.":
    "يمكن التوصية انحذفت أو الرابط غلط.",
  "Experiment not found": "ما لقينا التجربة",
  "This experiment could not be found. It may have been removed or the link may be incorrect.":
    "ما قدرنا نلقى هالتجربة. يمكن انحذفت أو الرابط غلط.",

  // Edit forms
  "Edit finding": "تعديل النتيجة",
  "Edit recommendation": "تعديل التوصية",
  "Edit experiment": "تعديل التجربة",
  Reset: "إعادة تعيين",
  "Changes update the finding record only. Recommendations and experiments are unchanged.":
    "التعديلات تحدّث سجل النتيجة بس، والتوصيات والتجارب تبقى مثل ما هي.",
  "Changes update the recommendation record only. Experiments are unchanged.":
    "التعديلات تحدّث سجل التوصية بس، والتجارب تبقى مثل ما هي.",
  "Changes update the experiment record only. Findings and recommendations are unchanged.":
    "التعديلات تحدّث سجل التجربة بس، والنتائج والتوصيات تبقى مثل ما هي.",

  // Validation messages (lib/findings, lib/recommendations, lib/experiments)
  "Please fix the highlighted fields.": "فضلاً صحّح الحقول المحددة.",
  "Finding title is required.": "عنوان النتيجة مطلوب.",
  "Description is required.": "الوصف مطلوب.",
  "Evidence summary is required.": "ملخص الأدلة مطلوب.",
  "Business impact is required.": "الأثر على الأعمال مطلوب.",
  "Select a supported severity.": "اختر مستوى خطورة من القائمة.",
  "Select a supported confidence level.": "اختر درجة ثقة من القائمة.",
  "Select a supported finding status.": "اختر حالة النتيجة من القائمة.",
  "Recommendation title is required.": "عنوان التوصية مطلوب.",
  "Rationale is required.": "المبررات مطلوبة.",
  "Expected impact is required.": "الأثر المتوقع مطلوب.",
  "Effort must be a whole number from 1 to 5.": "الجهد لازم يكون رقم صحيح من 1 إلى 5.",
  "Select a supported priority.": "اختر أولوية من القائمة.",
  "Select a supported owner.": "اختر مسؤول من القائمة.",
  "Select a supported recommendation status.": "اختر حالة التوصية من القائمة.",
  "Funnel stage is required.": "مرحلة مسار التحويل مطلوبة.",
  "Problem observed is required.": "المشكلة الملاحظة مطلوبة.",
  "Evidence is required.": "الأدلة مطلوبة.",
  "Hypothesis is required.": "الفرضية مطلوبة.",
  "Proposed change is required.": "التغيير المقترح مطلوب.",
  "Primary metric is required.": "المقياس الأساسي مطلوب.",
  "Impact must be a whole number from 1 to 5.": "الأثر لازم يكون رقم صحيح من 1 إلى 5.",
  "Confidence must be a whole number from 1 to 5.": "درجة الثقة لازم تكون رقم صحيح من 1 إلى 5.",
  "Select a supported experiment status.": "اختر حالة التجربة من القائمة.",
  "Enter a valid deadline date.": "أدخل تاريخ صحيح للموعد النهائي.",

  // Server action messages (app/*/actions.ts)
  "Finding not found. It may have been removed.": "ما لقينا النتيجة. يمكن انحذفت.",
  "Unable to save this finding right now. Please review the fields and try again.":
    "ما قدرنا نحفظ النتيجة الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
  "Finding updated successfully.": "تم تحديث النتيجة بنجاح.",
  "Recommendation not found. It may have been removed.": "ما لقينا التوصية. يمكن انحذفت.",
  "Unable to save this recommendation right now. Please review the fields and try again.":
    "ما قدرنا نحفظ التوصية الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
  "Recommendation updated successfully.": "تم تحديث التوصية بنجاح.",
  "Experiment not found. It may have been removed.": "ما لقينا التجربة. يمكن انحذفت.",
  "Unable to save this experiment right now. Please review the fields and try again.":
    "ما قدرنا نحفظ التجربة الحين. فضلاً راجع الحقول وجرّب مرة ثانية.",
  "Experiment updated successfully.": "تم تحديث التجربة بنجاح.",

  // Table placeholders
  "Findings table": "جدول النتائج",
  "No findings yet": "ما فيه نتائج للحين",
  "Draft findings will appear here after audit criteria and evidence capture are implemented.":
    "راح تظهر هنا مسودات النتائج بعد ما نجهّز معايير التدقيق وتسجيل الأدلة.",
  "Experiment backlog": "قائمة التجارب المنتظرة",
  "No experiments yet": "ما فيه تجارب للحين",
  "Accepted recommendations can later be converted into prioritized experiments.":
    "التوصيات المعتمدة تقدر تحوّلها بعدين لتجارب مرتّبة حسب الأولوية.",

  // Notices
  "Recommendations should remain consultant-editable and tied to findings.":
    "التوصيات لازم تبقى قابلة للتعديل من المستشار ومرتبطة بالنتائج.",
};
