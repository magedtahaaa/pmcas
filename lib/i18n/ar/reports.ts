/**
 * Saudi-Arabic strings for client reports, the audit report page, report previews,
 * the generated report narrative (lib/reports) and the exports page UI.
 * Exported files stay in English; only the screens are translated.
 */
export const reportsAr: Record<string, string> = {
  // Report page header and actions
  "Client-ready audit report": "تقرير التدقيق الجاهز للعميل",
  "{brand} PMCAS Report": "تقرير PMCAS لـ {brand}",
  "Presentation-ready audit output built from the current scored responses, findings, recommendations, and experiments.":
    "مخرجات تدقيق جاهزة للعرض، مبنية على التقييمات الحالية والنتائج والتوصيات والتجارب.",
  "Audit Summary": "ملخص التدقيق",
  "Audit Workspace": "مساحة عمل التدقيق",
  "Export Center": "مركز التصدير",
  "This report is rule-based and uses the current PMCAS audit data without AI-generated claims. Scores are directional and should be read together with confidence and completion.":
    "هذا التقرير مبني على قواعد ثابتة ويعتمد على بيانات التدقيق الحالية في PMCAS بدون أي ادعاءات من الذكاء الاصطناعي. الدرجات اتجاهية، فاقرأها دايم مع درجة الثقة ونسبة الاكتمال.",
  "Executive summary": "الملخص التنفيذي",
  "Report context": "سياق التقرير",
  Readiness: "الجاهزية",
  "Overall score": "الدرجة الكلية",
  "Not scored yet": "ما تم التقييم للحين",
  "Critical/high findings": "النتائج الحرجة/العالية",
  "Risk state": "حالة الخطر",
  "No risk yet": "ما فيه مستوى خطر للحين",

  // Key diagnosis
  "Key diagnosis": "التشخيص الرئيسي",
  "The main risk pattern based on scored sections and finding severity.":
    "نمط الخطر الرئيسي بناءً على الأقسام المقيّمة وخطورة النتائج.",
  "No scored risk areas yet": "ما فيه مناطق خطر مقيّمة للحين",
  "Highest-risk sections will appear after criteria responses are scored.":
    "الأقسام الأعلى خطراً بتظهر هنا بعد ما تُقيَّم المعايير.",
  "What the data suggests": "وش تقول البيانات",
  "Why this matters": "ليش هذا مهم",
  "These areas determine whether the consultant can confidently scale spend, improve conversion flow, and prioritize action without relying on unsupported assumptions.":
    "هذي المناطق تحدد إذا كان المستشار يقدر يرفع الإنفاق بثقة، ويحسّن مسار التحويل، ويرتّب أولويات التنفيذ بدون ما يعتمد على افتراضات ما لها سند.",

  // Critical findings
  "Critical findings": "النتائج الحرجة",
  "Highest-severity findings first, limited to the most important client discussion points.":
    "النتائج الأعلى خطورة أولاً، ومقتصرة على أهم نقاط النقاش مع العميل.",
  "Finding {number} · {section}": "النتيجة {number} · {section}",
  "Business impact": "الأثر على الأعمال",
  "Client discussion priority": "أولوية النقاش مع العميل",
  Section: "القسم",
  "No critical findings recorded yet": "ما فيه نتائج حرجة مسجّلة للحين",
  "Critical and high findings will appear after audit findings are captured.":
    "النتائج الحرجة والعالية بتظهر هنا بعد ما تُسجَّل نتائج التدقيق.",

  // Priority recommendations
  "Priority recommendations": "التوصيات ذات الأولوية",
  "Top priority recommendations derived from existing findings.":
    "أهم التوصيات المستخرجة من النتائج الحالية.",
  "Action item {number}": "بند العمل {number}",
  "Expected impact": "الأثر المتوقع",
  "Related finding": "النتيجة المرتبطة",
  "Delivery context": "سياق التنفيذ",
  "No recommendations created yet": "ما فيه توصيات للحين",
  "Recommendations will appear once findings are translated into action items.":
    "التوصيات بتظهر هنا أول ما تتحول النتائج إلى بنود عمل.",

  // Experiment roadmap
  "Experiment roadmap": "خارطة التجارب",
  "Concise preview of prioritized experiments and operational actions.":
    "نظرة مختصرة على التجارب والإجراءات التشغيلية حسب الأولوية.",
  "Roadmap item": "بند في الخارطة",
  "Funnel stage": "مرحلة مسار التحويل",
  "Primary metric": "المقياس الأساسي",
  "Secondary metric": "المقياس الثانوي",
  "Priority signals": "مؤشرات الأولوية",
  "Priority: {score}": "الأولوية: {score}",
  "Effort: {score}/5": "الجهد: {score}/5",
  Deadline: "الموعد النهائي",
  "No experiments created yet": "ما فيه تجارب للحين",
  "Experiment previews will appear after recommendations are prioritized for testing.":
    "معاينة التجارب بتظهر هنا بعد ما تترتب التوصيات حسب أولوية الاختبار.",

  // Action plan
  "Suggested action plan": "خطة العمل المقترحة",
  "Simple next steps derived from the current findings, recommendations, and experiments.":
    "خطوات جاية بسيطة مستخرجة من النتائج والتوصيات والتجارب الحالية.",
  "Step {number}": "الخطوة {number}",
  "Immediate actions": "إجراءات فورية",
  "Short-term actions": "إجراءات قصيرة المدى",
  "Next measurement step": "خطوة القياس الجاية",
  "Review the critical/high findings and confirm which blockers must be addressed before scaling decisions.":
    "راجع النتائج الحرجة/العالية وحدّد وش العوائق اللي لازم تنحل قبل قرارات التوسّع.",
  "Review the current findings and complete any missing criteria before presenting final conclusions.":
    "راجع النتائج الحالية وكمّل المعايير الناقصة قبل ما تعرض الاستنتاجات النهائية.",
  "Prioritize the top recommendation: {title}.": "ابدأ بالتوصية الأهم: {title}.",
  "Create recommendations from accepted findings before defining the next action sequence.":
    "أنشئ توصيات من النتائج المعتمدة قبل ما تحدد تسلسل الخطوات الجاية.",
  "Track {metric} for the proposed change: {change}.": "تابع {metric} للتغيير المقترح: {change}.",
  "Complete unanswered criteria so section scores and confidence can be interpreted more reliably.":
    "كمّل المعايير اللي ما تم تقييمها عشان تكون قراءة درجات الأقسام ودرجة الثقة أدق.",
  "Select the primary metric for the next approved experiment before implementation.":
    "حدّد المقياس الأساسي للتجربة المعتمدة الجاية قبل التنفيذ.",

  // Generated narrative (lib/reports/client-narrative.ts)
  "The audit is not fully scored yet, so conclusions should be treated as a partial diagnostic":
    "التدقيق ما اكتمل تقييمه للحين، فتعامل مع الاستنتاجات كتشخيص جزئي",
  "The audit currently scores {score} with {confidence} confidence":
    "درجة التدقيق الحالية {score} بدرجة ثقة {confidence}",
  "The main risk areas are {sections}": "مناطق الخطر الرئيسية هي: {sections}",
  "The main risk areas are not available until more criteria are scored":
    "مناطق الخطر الرئيسية ما بتتوفر إلا بعد تقييم معايير أكثر",
  "{scoreText}. The current readiness signal is {readiness}, with {completion}% of criteria completed. {riskText}. The report includes {critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments to guide the next action discussion.":
    "{scoreText}. مؤشر الجاهزية الحالي: {readiness}، ونسبة اكتمال المعايير {completion}%. {riskText}. يتضمن التقرير لتوجيه نقاش الخطوة الجاية: النتائج الحرجة/العالية: {critical}، التوصيات: {recommendations}، التجارب: {experiments}.",
  "The diagnosis is incomplete because no scored risk sections are available yet.":
    "التشخيص ناقص لأنه ما فيه أقسام خطر مقيّمة للحين.",
  "The current audit points to {sections} as the main areas to review before treating the account as ready to scale. This is supported by {critical} critical/high findings and {recommendations} prioritized recommendations.":
    "التدقيق الحالي يشير إلى {sections} كأهم المناطق اللي تحتاج مراجعة قبل ما نعتبر الحساب جاهز للتوسّع. ويدعم هذا: النتائج الحرجة/العالية: {critical}، والتوصيات ذات الأولوية: {recommendations}.",
  "Critical gap: this area can block confident scaling decisions.":
    "فجوة حرجة: هذي المنطقة ممكن توقف قرارات التوسّع الواثقة.",
  "Risk area: this area may create material friction or unreliable interpretation.":
    "منطقة خطر: هذي المنطقة ممكن تسبب احتكاك واضح أو قراءة غير موثوقة.",
  "Needs improvement: this area should be tightened before it is treated as stable.":
    "يحتاج تحسين: لازم تنضبط هذي المنطقة قبل ما نعتبرها مستقرة.",
  "Strong: this area is comparatively stable but still included in the report view.":
    "قوي: هذي المنطقة مستقرة نسبياً لكنها موجودة في التقرير للاطلاع.",
  "More scored responses are needed before risk can be interpreted.":
    "نحتاج تقييمات أكثر قبل ما نقدر نقرأ مستوى الخطر.",

  // Executive summary (lib/reports/audit-report.ts)
  "This audit is not fully scored yet, so the report should be treated as a partial diagnostic view.":
    "هذا التدقيق ما اكتمل تقييمه للحين، فتعامل مع التقرير كتشخيص جزئي.",
  "The current directional audit score is {score} with {confidence} confidence.":
    "الدرجة الاتجاهية الحالية للتدقيق {score} بدرجة ثقة {confidence}.",
  "Criteria completion is {percent}% ({answered} of {total} checks answered).":
    "نسبة اكتمال المعايير {percent}% (تم تقييم {answered} من {total}).",
  "Scaling readiness note: {note}": "ملاحظة جاهزية التوسّع: {note}",
  "Scaling readiness has not been captured yet.": "ما تم تسجيل جاهزية التوسّع للحين.",
  "Highest-risk sections: {sections}.": "الأقسام الأعلى خطراً: {sections}.",
  "No scored high-risk sections are available yet.": "ما فيه أقسام عالية الخطر مقيّمة للحين.",
  "{critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments are currently active for this audit.":
    "العناصر النشطة حالياً في هذا التدقيق: النتائج الحرجة/العالية: {critical}، التوصيات: {recommendations}، التجارب: {experiments}.",
  "{critical} critical/high findings, {recommendations} recommendations, and {experiments} experiments are currently active for this audit ({excluded} dismissed or rejected item(s) excluded).":
    "العناصر النشطة حالياً في هذا التدقيق: النتائج الحرجة/العالية: {critical}، التوصيات: {recommendations}، التجارب: {experiments} (العناصر المستبعدة أو المرفوضة اللي ما انحسبت: {excluded}).",

  // Readiness (lib/reports/readiness.ts)
  "Readiness entered by the consultant.": "الجاهزية مدخلة من المستشار.",
  "Readiness Not Assessed": "الجاهزية غير مقيّمة",
  "No criteria have been scored yet.": "ما تم تقييم أي معيار للحين.",
  "{percent}% of criteria answered": "تم تقييم {percent}% من المعايير",
  "Scaling Blocked": "التوسّع متوقف",
  "Critical gap in the scored criteria ({coverage}).": "فيه فجوة حرجة في المعايير المقيّمة ({coverage}).",
  "Needs Intervention": "يحتاج تدخّل",
  "Risk area in the scored criteria ({coverage}).": "فيه منطقة خطر في المعايير المقيّمة ({coverage}).",
  "Only {coverage}; at least {minimum}% is needed before a positive readiness signal.":
    "{coverage} فقط؛ نحتاج {minimum}% على الأقل قبل أي مؤشر جاهزية إيجابي.",
  "Ready to Scale": "جاهز للتوسّع",
  "Strong score with {coverage} and {confidence} confidence.": "درجة قوية، {coverage}، ودرجة الثقة {confidence}.",
  "only {coverage} (needs {minimum}%)": "{coverage} فقط (المطلوب {minimum}%)",
  "confidence is low": "درجة الثقة منخفضة",
  "Ready With Caution": "جاهز بحذر",
  "Strong score, but {missing}.": "الدرجة قوية، لكن {missing}.",
  "Needs improvement in the scored criteria ({coverage}).": "يحتاج تحسين في المعايير المقيّمة ({coverage}).",
  Unknown: "غير معروفة",

  // Enum labels shown on report screens (formatAuditEnum output)
  "Critical Gap": "فجوة حرجة",
  "Risk Area": "منطقة خطر",
  "Needs Improvement": "يحتاج تحسين",
  "Measurement Data Audit": "تدقيق القياس والبيانات",
  "Funnel Leakage Audit": "تدقيق تسرّب مسار التحويل",
  "Customer Market Research": "أبحاث العملاء والسوق",
  "Offer Pricing Messaging": "العرض والتسعير والرسائل",
  "Brand Positioning": "تموضع العلامة التجارية",
  "Channel Expansion": "التوسّع في القنوات",
  "Team Workflow Alignment": "سير عمل الفريق والتوافق الداخلي",
  "Marketing Manager": "مدير التسويق",
  "Media Buyer": "مشتري الإعلانات",
  "Tracking Specialist": "أخصائي التتبّع",
  "Web Developer": "مطوّر الويب",
  "Cro Specialist": "أخصائي تحسين معدل التحويل (CRO)",
  Copywriter: "كاتب المحتوى الإعلاني",
  Designer: "المصمم",
  "Sales Team": "فريق المبيعات",
  "Customer Support": "خدمة العملاء",
  "Crm Specialist": "أخصائي CRM",
  "Ecommerce Manager": "مدير التجارة الإلكترونية",
  "Operations Team": "فريق العمليات",

  // Report previews (components/reports)
  "Section score breakdown": "تفصيل درجات الأقسام",
  "All 8 PMCAS sections with live score, risk, confidence, and criteria completion.":
    "أقسام PMCAS الثمانية كاملة مع الدرجة الحالية ومستوى الخطر ودرجة الثقة واكتمال المعايير.",
  "No risk": "بدون مستوى خطر",
  Criteria: "المعايير",
  Answered: "تم تقييمها",
  "Critical / high findings": "النتائج الحرجة / العالية",
  "The most important findings by severity. If no critical or high findings exist, medium findings are shown first.":
    "أهم النتائج حسب الخطورة. وإذا ما فيه نتائج حرجة أو عالية، تظهر النتائج المتوسطة أولاً.",
  "Open finding": "فتح النتيجة",
  "No findings recorded yet": "ما فيه نتائج مسجّلة للحين",
  "Findings will appear here after audit criteria and evidence are captured.":
    "النتائج بتظهر هنا بعد ما تُسجَّل معايير التدقيق والأدلة.",
  "Top recommendations": "أهم التوصيات",
  "Highest-priority action items tied to the audit findings.":
    "بنود العمل الأعلى أولوية والمرتبطة بنتائج التدقيق.",
  "Related finding: {title}": "النتيجة المرتبطة: {title}",
  "Owner: {owner}": "المسؤول: {owner}",
  Rationale: "المبررات",
  "Open recommendation": "فتح التوصية",
  "Recommendations will appear after audit findings are translated into action items.":
    "التوصيات بتظهر هنا بعد ما تتحول نتائج التدقيق إلى بنود عمل.",
  "Experiment roadmap preview": "معاينة خارطة التجارب",
  "Highest-priority experiments connected to recommendations and learning next steps.":
    "التجارب الأعلى أولوية والمرتبطة بالتوصيات والخطوات الجاية للتعلّم.",
  "Related recommendation: {title}": "التوصية المرتبطة: {title}",
  "Proposed change": "التغيير المقترح",
  "Result / learning": "نتيجة التجربة / الدروس المستفادة",
  "Open experiment": "فتح التجربة",
  "Experiments will appear after accepted recommendations are prioritized for testing.":
    "التجارب بتظهر هنا بعد ما تترتب التوصيات المعتمدة حسب أولوية الاختبار.",

  // Client reports index
  "Select an audit and open its polished client-ready report output.":
    "اختر تدقيق وافتح تقريره الجاهز للعميل.",
  "Audit reviews": "مراجعات التدقيق",
  "No client reports yet": "ما فيه تقارير عملاء للحين",
  "Client-ready report pages become available after an audit is created.":
    "صفحات التقارير الجاهزة للعميل بتتوفر بعد ما تنشئ تدقيق.",
  "Available client reports": "تقارير العملاء المتاحة",
  "Open a presentation-friendly report for any audit. Specific report pages stay outside the sidebar until selected here.":
    "افتح تقرير مناسب للعرض لأي تدقيق. صفحات التقارير ما تظهر في القائمة الجانبية إلا لما تختارها من هنا.",
  "Open report": "فتح التقرير",
  Summary: "الملخص",

  // Exports page UI (downloaded files stay in English)
  "Download the default professional audit workbook, or use raw CSV datasets for analysis and external processing.":
    "حمّل ملف التدقيق الاحترافي الافتراضي، أو استخدم بيانات CSV الخام للتحليل والمعالجة الخارجية.",
  "Selected audit": "التدقيق المختار",
  "Choose which audit should be used for workbook and CSV downloads.":
    "اختر التدقيق اللي تبي تستخدمه لتحميل ملف Excel وملفات CSV.",
  "Use audit": "استخدام التدقيق",
  Recommended: "موصى به",
  "Default export": "التصدير الافتراضي",
  "Formatted XLSX": "XLSX منسّق",
  "Multiple sheets": "أوراق متعددة",
  "Best for audit review and sharing": "الأنسب لمراجعة التدقيق ومشاركته",
  "{sheet} sheet": "ورقة {sheet}",
  Sections: "الأقسام",
  "The workbook is the primary PMCAS export deliverable: one formatted file with multiple sheets, report metadata blocks, readable sections, filters, frozen table headers, and wrapped long text for internal or client-facing review.":
    "ملف Excel هو المخرج الأساسي للتصدير في PMCAS: ملف واحد منسّق فيه أوراق متعددة، وبيانات وصفية للتقرير، وأقسام سهلة القراءة، وفلاتر، وعناوين جداول مثبّتة، ونصوص طويلة ملتفّة، للمراجعة الداخلية أو مع العميل.",
  "Default workbook formatting": "التنسيق الافتراضي لملف Excel",
  "Workbook and individual XLSX downloads are not added to CSV export history because the current database enum does not include dedicated workbook export types.":
    "تحميلات ملف Excel الكامل وتقارير XLSX المنفردة ما تنضاف لسجل تصدير CSV، لأن قاعدة البيانات الحالية ما فيها أنواع تصدير مخصصة لها.",
  "Download Full Audit Workbook": "تحميل ملف التدقيق الكامل",
  "Individual Formatted Reports": "تقارير منسّقة منفردة",
  "Download a single formatted Excel report for a specific audit area. Best when you only need one part of the audit in a professional readable format.":
    "حمّل تقرير Excel منسّق لجزء معيّن من التدقيق. الأنسب لما تحتاج جزء واحد فقط بصيغة احترافية سهلة القراءة.",
  Includes: "يتضمن",
  Format: "التنسيق",
  "Metadata block, frozen table headers, centered content, borders, readable dates, wrapped long text, and semantic status styling.":
    "بيانات وصفية، وعناوين جداول مثبّتة، ومحتوى في المنتصف، وحدود، وتواريخ واضحة، ونصوص طويلة ملتفّة، وتلوين حسب الحالة.",
  "Download XLSX": "تحميل XLSX",
  "Raw CSV Exports": "تصدير CSV الخام",
  "Use CSV exports when you need raw datasets for analysis, import, or external processing. Each CSV downloads one dataset without workbook formatting.":
    "استخدم تصدير CSV لما تحتاج بيانات خام للتحليل أو الاستيراد أو المعالجة الخارجية. كل ملف CSV فيه مجموعة بيانات وحدة بدون تنسيق.",
  "Last export": "آخر تصدير",
  "{count} rows": "عدد الصفوف: {count}",
  "Not exported yet for this audit.": "ما تم التصدير لهذا التدقيق للحين.",
  "Download CSV": "تحميل CSV",
  "Export history": "سجل التصدير",
  "Recent CSV files generated for the selected audit.": "آخر ملفات CSV اللي انصدّرت للتدقيق المختار.",
  "No CSV exports for this audit yet": "ما فيه تصدير CSV لهذا التدقيق للحين",
  "Download any export above to create a basic export history record.":
    "حمّل أي ملف من الأعلى عشان يبدأ سجل التصدير.",
  "No audits available for export": "ما فيه عمليات تدقيق متاحة للتصدير",
  "Create a brand audit before downloading PMCAS CSV outputs.":
    "أنشئ تدقيق لعلامة تجارية قبل ما تحمّل مخرجات PMCAS بصيغة CSV.",
  "Action Plan": "خطة العمل",

  // Export definitions shown on the exports page (lib/export/definitions.ts)
  "Full Audit Workbook": "ملف التدقيق الكامل",
  "Download the complete audit as one formatted Excel workbook with separate sheets for Summary, Sections, Findings, Recommendations, and Experiments.":
    "حمّل التدقيق كامل في ملف Excel واحد منسّق، فيه أوراق منفصلة للملخص والأقسام والنتائج والتوصيات والتجارب.",
  "Formatted .xlsx workbook": "ملف XLSX منسّق",
  "Five separate sheets": "خمس أوراق منفصلة",
  "Headers, filters, and freeze panes": "عناوين وفلاتر وأجزاء مثبّتة",
  "Google Sheets upload-compatible": "متوافق مع الرفع على Google Sheets",
  "Full Audit Workbook is the default professional export": "ملف التدقيق الكامل هو التصدير الاحترافي الافتراضي",
  "Individual XLSX reports use the same formatting standard": "تقارير XLSX المنفردة تستخدم نفس معيار التنسيق",
  "CSV exports remain raw and unformatted": "ملفات CSV تبقى خام وبدون تنسيق",
  "Professional metadata block on every sheet": "بيانات وصفية احترافية في كل ورقة",
  "Report-style Summary sheet layout": "ورقة ملخص بتنسيق تقرير",
  "Bold header row": "صف عناوين بخط عريض",
  "Header background color": "لون خلفية للعناوين",
  "Readable header text": "نص عناوين واضح",
  "Audit Summary Report": "تقرير ملخص التدقيق",
  "Professional one-sheet summary report with audit context, key metrics, risk areas, and executive summary.":
    "تقرير ملخص احترافي في ورقة وحدة، فيه سياق التدقيق والمقاييس الرئيسية ومناطق الخطر والملخص التنفيذي.",
  "Audit information": "معلومات التدقيق",
  "Key metrics": "المقاييس الرئيسية",
  "Section Scores Report": "تقرير درجات الأقسام",
  "Formatted section score report with risk, confidence, and criteria completion by PMCAS section.":
    "تقرير منسّق لدرجات الأقسام مع مستوى الخطر ودرجة الثقة واكتمال المعايير لكل قسم في PMCAS.",
  "Section scores": "درجات الأقسام",
  "Risk levels": "مستويات الخطر",
  "Criteria completion": "اكتمال المعايير",
  "Findings Report": "تقرير النتائج",
  "Formatted findings report with evidence, severity, confidence, impact, and workflow status.":
    "تقرير منسّق للنتائج مع الأدلة والخطورة ودرجة الثقة والأثر وحالة سير العمل.",
  "Finding context": "سياق النتيجة",
  "Recommendations Report": "تقرير التوصيات",
  "Formatted recommendations report with rationale, expected impact, owner, priority, and status.":
    "تقرير منسّق للتوصيات مع المبررات والأثر المتوقع والمسؤول والأولوية والحالة.",
  "Related findings": "النتائج المرتبطة",
  "Experiments Report": "تقرير التجارب",
  "Formatted experiment backlog report with hypotheses, metrics, scores, status, and learning fields.":
    "تقرير منسّق لقائمة التجارب مع الفرضيات والمقاييس والدرجات والحالة والدروس المستفادة.",
  Hypotheses: "الفرضيات",
  "Proposed changes": "التغييرات المقترحة",
  Metrics: "المقاييس",
  "Priority scores": "درجات الأولوية",
  Learning: "الدروس المستفادة",
  "One-row overview of the selected audit, score, completion, and output counts.":
    "نظرة عامة في صف واحد على التدقيق المختار ودرجته ونسبة اكتماله وأعداد المخرجات.",
  "Audit metadata": "البيانات الوصفية للتدقيق",
  "Overall score and confidence": "الدرجة الكلية ودرجة الثقة",
  "Finding, recommendation, and experiment counts": "أعداد النتائج والتوصيات والتجارب",
  "Section Scores": "درجات الأقسام",
  "One row per PMCAS audit section with score, risk, confidence, and progress.":
    "صف لكل قسم من أقسام تدقيق PMCAS مع الدرجة ومستوى الخطر ودرجة الثقة والتقدّم.",
  "Section key and name": "مفتاح القسم واسمه",
  "Score and risk": "الدرجة ومستوى الخطر",
  "Criteria progress": "تقدّم المعايير",
  "All findings linked to the selected audit with evidence and workflow status.":
    "كل النتائج المرتبطة بالتدقيق المختار مع الأدلة وحالة سير العمل.",
  "Action recommendations tied to audit findings and owner/priority fields.":
    "توصيات تنفيذية مرتبطة بنتائج التدقيق مع المسؤول والأولوية.",
  "Experiment backlog items with hypotheses, metrics, ICE-style scores, and results.":
    "بنود قائمة التجارب مع الفرضيات والمقاييس ودرجات بأسلوب ICE والنتائج.",
  Hypothesis: "الفرضية",
  "Priority score": "درجة الأولوية",
  // Client report versions (approve, preview, publish)
  "Consulting audit report": "تقرير التدقيق الاستشاري",
  Reference: "المرجع",
  Version: "النسخة",
  "Issued on": "تاريخ الإصدار",
  "{level} confidence": "ثقة {level}",
  "{level} priority": "أولوية {level}",
  "Key findings": "أهم النتائج",
  "No findings were confirmed in this audit.": "ما فيه نتائج معتمدة في هذا التدقيق.",
  "No recommendations in this report.": "ما فيه توصيات في هذا التقرير.",
  "No experiments planned yet.": "ما فيه تجارب مخططة لسه.",
  "Scores are directional signals, not a final verdict. Each score is paired with a confidence level that separates documented evidence from informed assumptions.":
    "الدرجات مؤشرات اتجاهية وليست حكماً نهائياً. كل درجة معها مستوى ثقة يفرّق بين الأدلة الموثقة والافتراضات المبنية على الخبرة.",
  "Client delivery": "التسليم للعميل",
  "Approving freezes the report as it is now. The client sees only a published version, in their portal, with your workspace's report branding.":
    "الاعتماد يثبّت التقرير على حالته الحالية. العميل يشوف النسخة المنشورة فقط، في بوابته، وبهوية التقارير الخاصة بمساحة العمل.",
  "{findings} draft finding(s) and {recommendations} draft recommendation(s) will not appear in the client report until you accept them.":
    "{findings} نتيجة و{recommendations} توصية بحالة مسودة ما راح تظهر في تقرير العميل إلا بعد اعتمادها.",
  "This brand is not linked to a client yet, so a version can be approved and previewed but not published to a portal.":
    "هذه العلامة التجارية غير مربوطة بعميل حتى الآن، فتقدر تعتمد نسخة وتعاينها لكن ما تقدر تنشرها في بوابة.",
  "Approve a version for the client": "اعتماد نسخة للعميل",
  "Approving…": "جارٍ الاعتماد…",
  "No version approved yet. The client sees nothing until you approve and publish one.":
    "ما فيه نسخة معتمدة لسه. العميل ما يشوف شي قبل ما تعتمد نسخة وتنشرها.",
  "Version {version}": "النسخة {version}",
  "Approved, not published": "معتمد وغير منشور",
  "Published to client": "منشور للعميل",
  "Not approved yet": "غير معتمد بعد",
  "Approved {date} by {name}": "اعتُمد {date} بواسطة {name}",
  "Published {date}": "نُشر {date}",
  "Preview as the client sees it": "معاينة كما يراها العميل",
  "Withdraw from portal": "سحب من البوابة",
  "Publish to client portal": "نشر في بوابة العميل",
  "Unable to update publication right now.": "تعذّر تحديث حالة النشر حالياً.",
  "Version {version} approved as {reference}. Preview it, then publish it to the client portal.":
    "اعتُمدت النسخة {version} برقم {reference}. عاينها ثم انشرها في بوابة العميل.",
  "Unable to approve the report right now. Try again.": "تعذّر اعتماد التقرير حالياً. حاول مرة ثانية.",
  Withdrawn: "مسحوب",
  "Audit not found.": "التدقيق غير موجود.",
};
