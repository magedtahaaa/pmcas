// Arabic (Saudi) consulting-audit content for two synthetic sample clients.
// Read by scripts/seed-consulting-demo.ts. Fake data only.

export type Confidence = "LOW" | "MEDIUM" | "HIGH";
export type Level = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Owner =
  | "MARKETING_MANAGER" | "MEDIA_BUYER" | "TRACKING_SPECIALIST" | "WEB_DEVELOPER" | "CRO_SPECIALIST"
  | "COPYWRITER" | "DESIGNER" | "SALES_TEAM" | "CUSTOMER_SUPPORT" | "CRM_SPECIALIST" | "ECOMMERCE_MANAGER"
  | "OPERATIONS_TEAM";
export type SectionKey =
  | "MEASUREMENT_DATA_AUDIT" | "FUNNEL_LEAKAGE_AUDIT" | "CUSTOMER_MARKET_RESEARCH" | "OFFER_PRICING_MESSAGING"
  | "BRAND_POSITIONING" | "CHANNEL_EXPANSION" | "TEAM_WORKFLOW_ALIGNMENT" | "EXPERIMENTATION_ROADMAP";

export type DemoResponse = {
  /** One of the 24 template criteria ids, e.g. "criteria-tracking-foundation". */
  criteriaId: string;
  score0To5: 0 | 1 | 2 | 3 | 4 | 5;
  confidence: Confidence;
  notes: string;
};

export type DemoEvidence = {
  key: string;
  title: string;
  description: string;
  source: string;
  metricName?: string;
  metricValue?: number;
  /** Links (all optional) by key/criteriaId within the same audit. */
  criteriaId?: string;
  findingKey?: string;
  recommendationKey?: string;
  experimentKey?: string;
};

export type DemoFinding = {
  key: string;
  /** Criterion this finding comes from (must have a response). */
  criteriaId: string;
  sectionKey: SectionKey;
  title: string;
  description: string;
  evidence: string;
  severity: Level;
  confidence: Confidence;
  businessImpact: string;
  relatedMetricName?: string;
  relatedMetricValue?: number;
  status: "DRAFT" | "ACCEPTED" | "EDITED" | "DISMISSED";
};

export type DemoRecommendation = {
  key: string;
  findingKey: string;
  title: string;
  rationale: string;
  expectedImpact: string;
  /** 1–5 */
  effort: number;
  priority: Level;
  suggestedOwner: Owner;
  confidence: Confidence;
  status: "DRAFT" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "DISMISSED";
};

export type DemoExperiment = {
  key: string;
  recommendationKey: string;
  funnelStage: string;
  problemObserved: string;
  evidence: string;
  hypothesis: string;
  proposedChange: string;
  primaryMetric: string;
  secondaryMetric?: string;
  /** 1–5 each; priority score is computed as impact + confidence − effort. */
  impact: number;
  confidenceScore: number;
  effort: number;
  owner: Owner;
  status: "BACKLOG" | "PLANNED" | "RUNNING" | "COMPLETED" | "PAUSED" | "REJECTED";
  result?: string;
  learning?: string;
  nextAction?: string;
  /** ISO date */
  deadline?: string;
};

export type DemoAudit = {
  /** Owner-workspace client id the brand is linked to (Brand.workbenchClientId). */
  workbenchClientId: string;
  auditId: string;
  title: string;
  /** ISO date */
  auditDate: string;
  summary: string;
  scalingReadiness: string;
  responses: DemoResponse[];
  findings: DemoFinding[];
  recommendations: DemoRecommendation[];
  experiments: DemoExperiment[];
  evidence: DemoEvidence[];
};

export const CONSULTING_DEMO_AUDITS: DemoAudit[] = [
  // ---------------------------------------------------------------------------
  // Audit 1 — Rakd sports gear (e-commerce on Salla)
  // ---------------------------------------------------------------------------
  {
    workbenchClientId: "sample-client-velox",
    auditId: "consulting-audit-velox",
    title: "تدقيق التحويلات والأداء — ركض · نوفمبر 2026",
    auditDate: "2026-11-20T09:00:00.000Z",
    summary:
      "ركض للمستلزمات الرياضية عنده طلب حقيقي على أحذية الجري ومستلزمات الشتاء، والإنفاق حوالي 5,700 ريال بالشهر بين Google Ads وMeta. لكن القياس هو أضعف نقطة: المنصات تسجل مشتريات أقل من طلبات Salla المؤكدة بفرق 34% في أسبوع 8–14 نوفمبر، و21 طلب من 94 بدون معرّف حملة، وبيانات Meta اليومية ناقصة يومي 13 و14 نوفمبر. ارتفاع CPA بنسبة 108% لازم يتشخص قبل أي قرار، والتسرب من السلة للدفع وعرض الخصم غير الواضح فرص تحسين سريعة من نفس الزيارات.",
    scalingReadiness:
      "مو جاهز للتوسيع الحين. نثبت الميزانية لين ينزل فرق التتبع مع Salla لأقل من 10% وتكتمل بيانات Meta ويتشخص سبب ارتفاع CPA، وبعدها نبدأ بزيادات تدريجية 15–20% أسبوعياً على الحملات اللي تثبت أداءها في طلبات Salla.",
    responses: [
      // MEASUREMENT_DATA_AUDIT
      {
        criteriaId: "criteria-tracking-foundation",
        score0To5: 1,
        confidence: "HIGH",
        notes:
          "المنصات سجلت 31 شراء مقابل 47 طلب مؤكد في Salla خلال 8–14 نوفمبر (أقل بـ 34%)، وعلى 14 يوم 78 مقابل 94. وفوقها بيانات Meta اليومية ناقصة يومي 13 و14 نوفمبر.",
      },
      {
        criteriaId: "criteria-event-naming",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "حدث الشراء له ثلاثة أسماء: Purchase في Meta و\"شراء - سلة\" في Google Ads وpurchase في GA4. وفيه حملة Meta وحدة على الأقل ما نقدر نتأكد إن هدف التحويل فيها مربوط صح.",
      },
      {
        criteriaId: "criteria-utm-discipline",
        score0To5: 1,
        confidence: "HIGH",
        notes:
          "21 طلب من 94 في تصدير Salla خانة معرّف الحملة فيها فاضية، وروابط إعلانات Meta ما فيها UTM موحد، فجزء من المبيعات ما نقدر ننسبه لأي حملة.",
      },
      // FUNNEL_LEAKAGE_AUDIT
      {
        criteriaId: "criteria-landing-page-cvr",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "التحويل من النقرة للطلب نزل في الأسبوع الثاني وCPA ارتفع من 23.83 إلى 49.68 ريال. ما نقدر للحين نفصل الانخفاض الحقيقي عن أثر نقص بيانات Meta يومي 13–14 نوفمبر.",
      },
      {
        criteriaId: "criteria-cart-checkout-leakage",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "38% بس من السلات توصل لبداية الدفع حسب تقرير السلات المتروكة في Salla، وتكلفة الشحن (25 ريال) ما تبين إلا بعد إدخال العنوان.",
      },
      {
        criteriaId: "criteria-checkout-completion",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "64% من اللي يبدون الدفع يكملون الطلب، وخيارات الدفع (مدى، Apple Pay، تمارا) واضحة. التسرب الأكبر قبل الدفع مو داخله.",
      },
      // CUSTOMER_MARKET_RESEARCH
      {
        criteriaId: "criteria-objection-research",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "أسئلة المقاسات والاسترجاع تتكرر في تعليقات Meta ورسائل WhatsApp، لكن ما فيه سجل منظم للاعتراضات ولا تصنيف لها.",
      },
      {
        criteriaId: "criteria-review-mining",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "متوسط تقييمات المنتجات في Salla 4.4 من 5 والفريق يرجع لها أحياناً، بس ما تُستخدم بشكل منتظم في كتابة الإعلانات.",
      },
      {
        criteriaId: "criteria-competitor-insights",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "الفريق يتابع عروض منافسين اثنين بشكل غير منتظم، وما فيه مقارنة موثقة للأسعار أو سياسات الشحن والاسترجاع.",
      },
      // OFFER_PRICING_MESSAGING
      {
        criteriaId: "criteria-offer-clarity",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "إعلان تخفيضات الشتاء يوعد بخصم حتى 30%، لكن صفحة الهبوط تعرض السعر بعد الخصم بدون السعر الأصلي ولا مدة العرض.",
      },
      {
        criteriaId: "criteria-price-objections",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "التقسيط عبر تمارا وتابي متاح ويخفف اعتراض السعر، لكنه يظهر تحت السعر بخط صغير وما ينذكر في الإعلانات.",
      },
      {
        criteriaId: "criteria-proof-and-trust",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "فيه تقييمات وشارة \"منتج أصلي\"، بس سياسة الاسترجاع ومدة التوصيل ما تظهر قرب زر الإضافة للسلة.",
      },
      // BRAND_POSITIONING
      {
        criteriaId: "criteria-differentiation",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "ركض يركز على أحذية الجري ومستلزمات الجري في الجو الحار، وهذي زاوية واضحة نسبياً، لكن الإعلانات تتكلم عن الخصومات أكثر من التخصص.",
      },
      {
        criteriaId: "criteria-audience-specificity",
        score0To5: 4,
        confidence: "MEDIUM",
        notes:
          "الجمهور محدد: عدّائين هواة ونوادي جري في الرياض وجدة، وهذا واضح في الكلمات المفتاحية ومحتوى الحساب.",
      },
      {
        criteriaId: "criteria-message-consistency",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "رسالة Google Ads تركز على تشكيلة أحذية الجري ورسالة Meta تركز على الخصم، وصفحة الهبوط ما تربط بين الرسالتين.",
      },
      // CHANNEL_EXPANSION
      {
        criteriaId: "criteria-channel-concentration",
        score0To5: 2,
        confidence: "HIGH",
        notes:
          "الإنفاق كله بين Google Ads (58%) وMeta (42%). حساب TikTok Ads موجود بس مفصول، وما فيه إنفاق ولا بيانات نبني عليها.",
      },
      {
        criteriaId: "criteria-winback-campaigns",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "رسالة السلة المتروكة التلقائية من Salla شغالة، لكن ما فيه حملة استرجاع للعملاء اللي ما اشتروا من أكثر من 90 يوم.",
      },
      {
        criteriaId: "criteria-retention-levers",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "فيه كود خصم للطلب الثاني يُرسل مع الفاتورة، لكن ما نعرف نسبة استخدامه ولا معدل الشراء المتكرر.",
      },
      // TEAM_WORKFLOW_ALIGNMENT
      {
        criteriaId: "criteria-experiment-ownership",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "أفكار التحسين تنطرح في اجتماع الأحد، لكن ما لها مسؤول محدد ولا تاريخ تسليم.",
      },
      {
        criteriaId: "criteria-whatsapp-response-sla",
        score0To5: 4,
        confidence: "MEDIUM",
        notes:
          "في عينة 20 محادثة WhatsApp كان متوسط الرد 12 دقيقة وقت الدوام، بس ما فيه تغطية بعد الساعة 11 الليل.",
      },
      {
        criteriaId: "criteria-feedback-loop",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "خدمة العملاء تنقل أسئلة المقاسات لفريق التسويق شفهياً، بدون توثيق يوصل لصفحات المنتجات أو الإعلانات.",
      },
      // EXPERIMENTATION_ROADMAP
      {
        criteriaId: "criteria-backlog-quality",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "فيه قائمة أفكار في Google Sheets فيها 11 فكرة، بعضها مربوط بمشكلة واضحة وأغلبها بدون دليل.",
      },
      {
        criteriaId: "criteria-prioritization-model",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "الأولوية تتحدد حسب رأي المدير أو الموسم، بدون ICE أو أي تقييم للأثر والجهد.",
      },
      {
        criteriaId: "criteria-learning-capture",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "آخر تجربتين (تغيير صور البانر وكود خصم الجمعة البيضاء) ما انكتب لها نتيجة ولا قرار.",
      },
    ],
    findings: [
      {
        key: "purchase-undercount",
        criteriaId: "criteria-tracking-foundation",
        sectionKey: "MEASUREMENT_DATA_AUDIT",
        title: "المشتريات المسجلة في المنصات أقل من طلبات Salla المؤكدة",
        description:
          "Google Ads وMeta يسجلون مشتريات أقل من الطلبات الفعلية في Salla، يعني خوارزميات المنصات تتعلم من إشارات ناقصة وقرارات الميزانية مبنية على أرقام أقل من الواقع.",
        evidence:
          "في أسبوع 8–14 نوفمبر سجلت المنصات 31 شراء مقابل 47 طلب مؤكد في Salla (أقل بـ 34%). على 14 يوم: 78 مقابل 94 طلب، والقيمة 6,765 مقابل 8,085 ريال.",
        severity: "CRITICAL",
        confidence: "HIGH",
        businessImpact:
          "أي قرار زيادة أو تقليل ميزانية الحين ممكن يكون غلط، لأن الحملات اللي تبيع فعلاً ممكن تظهر أضعف من حقيقتها.",
        relatedMetricName: "فرق التحويلات بين المنصة والمتجر (%)",
        relatedMetricValue: 34,
        status: "ACCEPTED",
      },
      {
        key: "missing-campaign-ids",
        criteriaId: "criteria-utm-discipline",
        sectionKey: "MEASUREMENT_DATA_AUDIT",
        title: "طلبات Salla بدون معرّف حملة تمنع ربط المبيعات بالحملات",
        description:
          "جزء من طلبات المتجر يوصل بدون معرّف حملة أو UTM، فما نقدر نعرف وش الحملة اللي جابته ولا نقارن الحملات ببعض بشكل عادل.",
        evidence:
          "21 طلب من 94 في تصدير Salla (حوالي 22%) خانة معرّف الحملة فيها فاضية، وروابط إعلانات Meta بدون UTM موحد.",
        severity: "HIGH",
        confidence: "HIGH",
        businessImpact:
          "حوالي خُمس المبيعات ما لها مصدر معروف، فتقييم الحملات وتوزيع الميزانية بينها ناقص.",
        relatedMetricName: "طلبات Salla بدون معرّف حملة",
        relatedMetricValue: 21,
        status: "DRAFT",
      },
      {
        key: "zero-conversion-campaign",
        criteriaId: "criteria-event-naming",
        sectionKey: "MEASUREMENT_DATA_AUDIT",
        title: "حملة صرفت فوق الحد الأدنى بدون أي تحويل مسجل",
        description:
          "حملة Meta \"تخفيضات الشتاء — جمهور واسع\" صرفت فوق حد المراجعة بدون أي شراء مسجل. ما نقدر نحكم هل الحملة ضعيفة أو هدف التحويل فيها مو مربوط صح، لأن أسماء حدث الشراء مختلفة بين المنصات.",
        evidence:
          "الإنفاق 286 ريال خلال 1–14 نوفمبر (فوق حد المراجعة 200 ريال) مقابل 0 تحويلات مسجلة.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "إذا كان السبب أداء فهذا هدر تقريبي 600 ريال بالشهر، وإذا كان السبب تتبع فحنا نظلم حملة ممكن تبيع فعلاً.",
        relatedMetricName: "إنفاق بدون تحويلات (ريال)",
        relatedMetricValue: 286,
        status: "DRAFT",
      },
      {
        key: "cpa-spike",
        criteriaId: "criteria-landing-page-cvr",
        sectionKey: "FUNNEL_LEAKAGE_AUDIT",
        title: "ارتفاع CPA بنسبة 108% يحتاج تشخيص قبل أي توسيع",
        description:
          "تكلفة الشراء ارتفعت من 23.83 إلى 49.68 ريال بين الأسبوعين. جزء من الارتفاع ممكن يكون من نقص بيانات Meta يومي 13–14 نوفمبر والحملة اللي ما سجلت تحويلات، والباقي ممكن يكون انخفاض حقيقي في التحويل.",
        evidence:
          "الأسبوع الأول: 47 شراء بتكلفة 23.83 ريال للشراء. الأسبوع الثاني: 31 شراء بتكلفة 49.68 ريال. إجمالي الإنفاق 2,660 ريال و2,049 نقرة خلال 14 يوم.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "لو وسعنا الميزانية قبل ما نعرف السبب، ممكن نضاعف تكلفة الطلب على كامل الإنفاق.",
        relatedMetricName: "تغير CPA أسبوعي (%)",
        relatedMetricValue: 108,
        status: "ACCEPTED",
      },
      {
        key: "channel-concentration",
        criteriaId: "criteria-channel-concentration",
        sectionKey: "CHANNEL_EXPANSION",
        title: "الاعتماد على Google Ads وMeta فقط وحساب TikTok مفصول",
        description:
          "كل الإنفاق موزع بين قناتين، وأي ارتفاع في تكلفة المزاد أو خلل في أحد الحسابين يأثر مباشرة على المبيعات. حساب TikTok Ads موجود لكنه مفصول وما فيه بيانات نقدر نبني عليها.",
        evidence:
          "Google Ads 58% من الإنفاق وMeta 42%، وTikTok صفر إنفاق وما هو مربوط بالمتجر.",
        severity: "MEDIUM",
        confidence: "HIGH",
        businessImpact:
          "موسم التخفيضات يرفع المنافسة على نفس القناتين، وما فيه قناة بديلة جاهزة للاختبار لو ارتفعت التكلفة.",
        relatedMetricName: "حصة Google Ads من الإنفاق (%)",
        relatedMetricValue: 58,
        status: "DRAFT",
      },
      {
        key: "shipping-surprise",
        criteriaId: "criteria-cart-checkout-leakage",
        sectionKey: "FUNNEL_LEAKAGE_AUDIT",
        title: "تكلفة الشحن تظهر متأخرة وتسبب تسرب من السلة للدفع",
        description:
          "العميل يضيف للسلة لكن ما يعرف تكلفة الشحن إلا بعد ما يدخل العنوان، وأغلب السلات تتوقف قبل بداية الدفع.",
        evidence:
          "38% بس من السلات توصل لبداية الدفع، وتكلفة الشحن (25 ريال) ما تظهر إلا بعد إدخال العنوان، وحد الشحن المجاني (299 ريال) غير مذكور في السلة.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "تحسين الانتقال من السلة للدفع يرفع الطلبات من نفس الزيارات بدون إنفاق إضافي.",
        relatedMetricName: "نسبة السلات اللي توصل لبداية الدفع (%)",
        relatedMetricValue: 38,
        status: "ACCEPTED",
      },
      {
        key: "offer-unclear",
        criteriaId: "criteria-offer-clarity",
        sectionKey: "OFFER_PRICING_MESSAGING",
        title: "عرض تخفيضات الشتاء مو واضح في صفحة الهبوط",
        description:
          "الإعلان يبيع الخصم، لكن الصفحة اللي يوصل لها العميل ما تثبت الخصم ولا توضح متى ينتهي العرض.",
        evidence:
          "الإعلان يقول \"خصم حتى 30%\"، وصفحة الهبوط تعرض السعر بعد الخصم بدون السعر الأصلي ولا مدة العرض.",
        severity: "MEDIUM",
        confidence: "MEDIUM",
        businessImpact:
          "العميل اللي جاء عشان الخصم ما يشوفه، فيقارن على السعر مع المنافسين أو يطلع من الصفحة.",
        status: "EDITED",
      },
      {
        key: "no-learning-log",
        criteriaId: "criteria-learning-capture",
        sectionKey: "EXPERIMENTATION_ROADMAP",
        title: "التجارب السابقة ما لها نتائج ولا دروس موثقة",
        description:
          "التجارب تتنفذ لكن ما ينكتب لها نتيجة ولا قرار، فالفريق ممكن يكرر نفس الأفكار أو يوقف أفكار نجحت.",
        evidence:
          "آخر تجربتين (صور البانر وكود خصم الجمعة البيضاء) ما لها نتيجة مسجلة في ملف الأفكار.",
        severity: "MEDIUM",
        confidence: "MEDIUM",
        businessImpact:
          "بدون سجل نتائج، كل موسم يبدأ من الصفر ويضيع وقت الفريق على أفكار انجربت قبل.",
        status: "DRAFT",
      },
    ],
    recommendations: [
      {
        key: "rec-fix-purchase-tracking",
        findingKey: "purchase-undercount",
        title: "توحيد تتبع الشراء ومطابقته أسبوعياً مع طلبات Salla",
        rationale:
          "ما نقدر نوسع أو نوقف حملات وحنا نشوف حوالي ثلثين الطلبات بس في المنصات. لازم إشارة شراء موثوقة قبل أي قرار ميزانية.",
        expectedImpact:
          "نزول الفرق بين المنصات وSalla لأقل من 10%، وقرارات ميزانية مبنية على مبيعات حقيقية.",
        effort: 3,
        priority: "CRITICAL",
        suggestedOwner: "TRACKING_SPECIALIST",
        confidence: "HIGH",
        status: "IN_PROGRESS",
      },
      {
        key: "rec-utm-standard",
        findingKey: "missing-campaign-ids",
        title: "فرض UTM ومعرّف حملة موحد على كل روابط الإعلانات",
        rationale:
          "الطلب اللي بدون معرّف حملة ما نقدر ننسبه، وتوحيد الروابط شغل بسيط يسد جزء كبير من فجوة الإسناد.",
        expectedImpact: "نسبة الطلبات المنسوبة لحملة فوق 95% خلال أسبوعين.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "MEDIA_BUYER",
        confidence: "HIGH",
        status: "ACCEPTED",
      },
      {
        key: "rec-review-zero-conv",
        findingKey: "zero-conversion-campaign",
        title: "مراجعة هدف التحويل في الحملة قبل قرار الإيقاف",
        rationale:
          "لازم نتأكد إن الحملة ما تبيع فعلاً، مو بس إن التتبع ما يشوف مبيعاتها، وبعدها نقرر نوقفها أو نعدلها.",
        expectedImpact: "إيقاف الهدر إذا كانت الحملة ضعيفة، أو استرجاع حملة تبيع إذا كان الخلل في التتبع.",
        effort: 1,
        priority: "HIGH",
        suggestedOwner: "MEDIA_BUYER",
        confidence: "MEDIUM",
        status: "DRAFT",
      },
      {
        key: "rec-diagnose-cpa",
        findingKey: "cpa-spike",
        title: "تشخيص ارتفاع CPA وتثبيت الميزانية لين تكتمل البيانات",
        rationale:
          "الارتفاع ممكن يكون حقيقي أو بسبب بيانات ناقصة، والقرار يختلف تماماً حسب السبب.",
        expectedImpact: "قرار توسيع أو تقليل مبني على سبب واضح بدل رد فعل على رقم أسبوع واحد.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "MARKETING_MANAGER",
        confidence: "MEDIUM",
        status: "ACCEPTED",
      },
      {
        key: "rec-tiktok-pilot",
        findingKey: "channel-concentration",
        title: "إعادة ربط TikTok Ads وتجربة ميزانية صغيرة بعد إصلاح التتبع",
        rationale:
          "قناة ثالثة تخفف الاعتماد على Google Ads وMeta، بس ما لها فايدة إذا ما نقدر نقيس مبيعاتها، فتبدأ بعد إصلاح التتبع.",
        expectedImpact: "قناة بديلة مجربة قبل موسم الصيف، ومعرفة أولية بتكلفة الطلب منها.",
        effort: 3,
        priority: "MEDIUM",
        suggestedOwner: "MEDIA_BUYER",
        confidence: "LOW",
        status: "DRAFT",
      },
      {
        key: "rec-shipping-upfront",
        findingKey: "shipping-surprise",
        title: "إظهار تكلفة الشحن وحد الشحن المجاني من صفحة المنتج والسلة",
        rationale:
          "المفاجأة في تكلفة الشحن من أشهر أسباب ترك السلة، والحل ما يحتاج تطوير كبير في Salla.",
        expectedImpact: "ارتفاع نسبة السلات اللي توصل للدفع وزيادة متوسط قيمة الطلب.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "ECOMMERCE_MANAGER",
        confidence: "MEDIUM",
        status: "ACCEPTED",
      },
      {
        key: "rec-offer-on-page",
        findingKey: "offer-unclear",
        title: "توحيد رسالة الخصم بين الإعلان وصفحة الهبوط",
        rationale:
          "العميل لازم يشوف نفس الوعد اللي ضغط عشانه: السعر الأصلي، نسبة الخصم، ومتى ينتهي العرض.",
        expectedImpact: "معدل إضافة للسلة أعلى من زيارات Meta وأسئلة أقل عن الخصم في WhatsApp.",
        effort: 2,
        priority: "MEDIUM",
        suggestedOwner: "COPYWRITER",
        confidence: "MEDIUM",
        status: "DRAFT",
      },
      {
        key: "rec-experiment-log",
        findingKey: "no-learning-log",
        title: "سجل تجارب بسيط فيه نتيجة ودرس وخطوة جاية لكل تجربة",
        rationale:
          "ملف واحد مشترك يكفي في هذي المرحلة، المهم إن كل تجربة تنقفل بنتيجة وقرار ومسؤول.",
        expectedImpact: "تراكم معرفة من موسم لموسم وتقليل تكرار الأفكار.",
        effort: 1,
        priority: "MEDIUM",
        suggestedOwner: "MARKETING_MANAGER",
        confidence: "HIGH",
        status: "DRAFT",
      },
    ],
    experiments: [
      {
        key: "exp-shipping-in-cart",
        recommendationKey: "rec-shipping-upfront",
        funnelStage: "السلة → الدفع (Checkout)",
        problemObserved: "أغلب السلات ما توصل لبداية الدفع، وتكلفة الشحن تظهر متأخرة.",
        evidence: "38% بس من السلات توصل لبداية الدفع، والشحن 25 ريال يظهر بعد إدخال العنوان.",
        hypothesis:
          "إذا عرضنا تكلفة الشحن وحد الشحن المجاني (299 ريال) داخل السلة، بتزيد نسبة السلات اللي توصل للدفع.",
        proposedChange:
          "شريط في السلة يوضح تكلفة الشحن والمبلغ الباقي للشحن المجاني، مع مدة التوصيل المتوقعة لكل مدينة.",
        primaryMetric: "نسبة السلات اللي توصل لبداية الدفع (%)",
        secondaryMetric: "متوسط قيمة الطلب AOV (ريال)",
        impact: 4,
        confidenceScore: 4,
        effort: 2,
        owner: "ECOMMERCE_MANAGER",
        status: "COMPLETED",
        result:
          "خلال 14 يوم (21 نوفمبر – 4 ديسمبر) ارتفعت نسبة السلات اللي توصل للدفع من 38% إلى 45%، ومتوسط قيمة الطلب زاد من 86 إلى 93 ريال حسب طلبات Salla.",
        learning:
          "وضوح تكلفة الشحن بدري يقلل التردد، وحد الشحن المجاني يشجع على إضافة منتج ثاني. العينة صغيرة (حوالي 100 طلب) فالنتيجة اتجاه إيجابي مو حكم نهائي.",
        nextAction:
          "تثبيت الشريط في كل السلات، واختبار حد شحن مجاني 249 ريال مقابل 299 ريال في يناير.",
        deadline: "2026-12-10T12:00:00.000Z",
      },
      {
        key: "exp-server-side-purchase",
        recommendationKey: "rec-fix-purchase-tracking",
        funnelStage: "التتبع والقياس",
        problemObserved: "المنصات تسجل مشتريات أقل من طلبات Salla المؤكدة.",
        evidence: "31 شراء مقابل 47 طلب في أسبوع 8–14 نوفمبر (فرق 34%)، و78 مقابل 94 على 14 يوم.",
        hypothesis:
          "إذا فعّلنا Conversions API في Meta وEnhanced Conversions في Google Ads عبر تكامل Salla ووحدنا اسم حدث الشراء، بينزل الفرق لأقل من 10%.",
        proposedChange:
          "تفعيل الربط من جهة الخادم، توحيد الحدث باسم Purchase في كل المنصات، ومطابقة أسبوعية كل أحد بين المنصات وتصدير Salla.",
        primaryMetric: "فرق التحويلات بين المنصة والمتجر (%)",
        secondaryMetric: "نسبة الطلبات المنسوبة لحملة (%)",
        impact: 5,
        confidenceScore: 4,
        effort: 3,
        owner: "TRACKING_SPECIALIST",
        status: "RUNNING",
        deadline: "2026-12-20T12:00:00.000Z",
      },
      {
        key: "exp-cpa-diagnosis",
        recommendationKey: "rec-diagnose-cpa",
        funnelStage: "صفحة الهبوط",
        problemObserved: "CPA ارتفع 108% بين الأسبوعين بدون سبب واضح.",
        evidence:
          "CPA من 23.83 إلى 49.68 ريال، وبيانات Meta ناقصة يومي 13–14 نوفمبر، وحملة صرفت 286 ريال بدون تحويلات.",
        hypothesis:
          "إذا ثبتنا الميزانية أسبوعين وقسنا CPA على طلبات Salla لكل حملة، بنعرف هل الارتفاع حقيقي أو ناتج عن نقص البيانات.",
        proposedChange:
          "تثبيت الميزانية، استكمال بيانات Meta الناقصة، ومقارنة CPA ومعدل التحويل لكل حملة على طلبات Salla بدل أرقام المنصات.",
        primaryMetric: "CPA حسب طلبات Salla (ريال)",
        secondaryMetric: "معدل التحويل من النقرة للطلب (%)",
        impact: 4,
        confidenceScore: 3,
        effort: 2,
        owner: "MEDIA_BUYER",
        status: "PLANNED",
        deadline: "2026-12-18T12:00:00.000Z",
      },
      {
        key: "exp-offer-hero",
        recommendationKey: "rec-offer-on-page",
        funnelStage: "صفحة الهبوط",
        problemObserved: "وعد الخصم في الإعلان ما يظهر بوضوح في صفحة الهبوط.",
        evidence: "الإعلان يقول \"خصم حتى 30%\" والصفحة بدون السعر الأصلي ولا مدة العرض.",
        hypothesis:
          "إذا عرضنا السعر الأصلي ونسبة الخصم ومدة العرض أعلى الصفحة، بيرتفع معدل الإضافة للسلة من زيارات Meta.",
        proposedChange:
          "قسم علوي فيه السعر قبل وبعد، شارة نسبة الخصم، عداد لنهاية العرض، وجملة عن الاسترجاع المجاني.",
        primaryMetric: "معدل الإضافة للسلة (%)",
        secondaryMetric: "معدل التحويل من زيارات Meta (%)",
        impact: 3,
        confidenceScore: 3,
        effort: 2,
        owner: "COPYWRITER",
        status: "PLANNED",
        deadline: "2027-01-15T12:00:00.000Z",
      },
      {
        key: "exp-tiktok-pilot",
        recommendationKey: "rec-tiktok-pilot",
        funnelStage: "الاستحواذ (قناة جديدة)",
        problemObserved: "كل الإنفاق على قناتين وحساب TikTok مفصول.",
        evidence: "Google Ads 58% وMeta 42% من 2,660 ريال خلال 1–14 نوفمبر، وTikTok صفر.",
        hypothesis:
          "إذا جربنا TikTok بميزانية 1,000 ريال لمدة 3 أسابيع بمحتوى عدّائين حقيقيين، بنوصل لجمهور جديد بتكلفة طلب قريبة من Meta.",
        proposedChange:
          "إعادة ربط حساب TikTok Ads بالمتجر، تفعيل حدث الشراء، وإطلاق حملة وحدة بثلاث فيديوهات قصيرة عن أحذية الجري.",
        primaryMetric: "CPA حسب طلبات Salla (ريال)",
        secondaryMetric: "نسبة العملاء الجدد (%)",
        impact: 3,
        confidenceScore: 2,
        effort: 3,
        owner: "MEDIA_BUYER",
        status: "BACKLOG",
        deadline: "2027-02-28T12:00:00.000Z",
      },
    ],
    evidence: [
      {
        key: "ev-orders-vs-platform",
        title: "مقارنة المشتريات في المنصات مع طلبات Salla",
        description:
          "8–14 نوفمبر: 31 شراء في المنصات مقابل 47 طلب مؤكد. 1–14 نوفمبر: 78 مقابل 94 طلب، والقيمة 6,765 مقابل 8,085 ريال.",
        source: "فحص البيانات: تقارير Google Ads وMeta مقابل تصدير طلبات Salla",
        metricName: "فرق التحويلات بين المنصة والمتجر (%)",
        metricValue: 34,
        criteriaId: "criteria-tracking-foundation",
        findingKey: "purchase-undercount",
        recommendationKey: "rec-fix-purchase-tracking",
        experimentKey: "exp-server-side-purchase",
      },
      {
        key: "ev-meta-missing-days",
        title: "بيانات Meta اليومية ناقصة يومين",
        description: "ما فيه صفوف بيانات يومية من Meta ليومي 13 و14 نوفمبر، فأرقام الأسبوع الثاني ناقصة.",
        source: "فحص تغطية البيانات (1–14 نوفمبر)",
        metricName: "أيام بدون بيانات Meta",
        metricValue: 2,
        criteriaId: "criteria-tracking-foundation",
        findingKey: "cpa-spike",
      },
      {
        key: "ev-blank-campaign-ids",
        title: "طلبات بدون معرّف حملة في تصدير Salla",
        description: "21 طلب من 94 خانة معرّف الحملة فيها فاضية، أغلبها من زيارات Meta.",
        source: "تصدير طلبات Salla (CSV)",
        metricName: "طلبات Salla بدون معرّف حملة",
        metricValue: 21,
        criteriaId: "criteria-utm-discipline",
        findingKey: "missing-campaign-ids",
        recommendationKey: "rec-utm-standard",
      },
      {
        key: "ev-zero-conv-campaign",
        title: "حملة Meta بإنفاق بدون تحويلات",
        description: "حملة \"تخفيضات الشتاء — جمهور واسع\" صرفت 286 ريال خلال 14 يوم بدون أي شراء مسجل.",
        source: "تقرير حملات Meta Ads Manager",
        metricName: "إنفاق بدون تحويلات (ريال)",
        metricValue: 286,
        criteriaId: "criteria-event-naming",
        findingKey: "zero-conversion-campaign",
        recommendationKey: "rec-review-zero-conv",
      },
      {
        key: "ev-cpa-wow",
        title: "تغير CPA بين الأسبوعين",
        description:
          "CPA ارتفع من 23.83 ريال (1–7 نوفمبر) إلى 49.68 ريال (8–14 نوفمبر). إجمالي الإنفاق 2,660 ريال و2,049 نقرة.",
        source: "فحص البيانات: مقارنة أسبوع بأسبوع",
        metricName: "تغير CPA أسبوعي (%)",
        metricValue: 108,
        criteriaId: "criteria-landing-page-cvr",
        findingKey: "cpa-spike",
        recommendationKey: "rec-diagnose-cpa",
        experimentKey: "exp-cpa-diagnosis",
      },
      {
        key: "ev-spend-split",
        title: "توزيع الإنفاق حسب القناة",
        description: "Google Ads 58% وMeta 42% من الإنفاق، وحساب TikTok Ads مفصول بدون إنفاق.",
        source: "تقارير المنصات (1–14 نوفمبر)",
        metricName: "حصة Google Ads من الإنفاق (%)",
        metricValue: 58,
        criteriaId: "criteria-channel-concentration",
        findingKey: "channel-concentration",
        experimentKey: "exp-tiktok-pilot",
      },
      {
        key: "ev-cart-abandon",
        title: "تقرير السلات المتروكة",
        description: "38% من السلات توصل لبداية الدفع، و64% من اللي يبدون الدفع يكملون الطلب.",
        source: "تقرير السلات المتروكة في Salla",
        metricName: "نسبة السلات اللي توصل لبداية الدفع (%)",
        metricValue: 38,
        criteriaId: "criteria-cart-checkout-leakage",
        findingKey: "shipping-surprise",
        recommendationKey: "rec-shipping-upfront",
        experimentKey: "exp-shipping-in-cart",
      },
      {
        key: "ev-offer-review",
        title: "مراجعة الإعلان مقابل صفحة الهبوط",
        description: "إعلان Meta يقول \"خصم حتى 30%\"، والصفحة تعرض سعر واحد بدون السعر الأصلي ولا تاريخ نهاية العرض.",
        source: "مراجعة المستشار لصفحة الهبوط",
        criteriaId: "criteria-offer-clarity",
        findingKey: "offer-unclear",
        experimentKey: "exp-offer-hero",
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Audit 2 — Basma dental clinics (service business, bookings)
  // ---------------------------------------------------------------------------
  {
    workbenchClientId: "sample-client-lumen",
    auditId: "consulting-audit-lumen",
    title: "تدقيق الحجوزات والتسويق — عيادات بسمة · نوفمبر 2026",
    auditDate: "2026-11-21T09:00:00.000Z",
    summary:
      "عيادات بسمة لطب الأسنان عندها سمعة قوية وتقييمات ممتازة، والطلب على التقويم والتبييض موجود من Google Ads (1,015 نقرة و1,470 ريال خلال 7 أيام). لكن البيانات قصيرة جداً، وGoogle Ads يسجل 49 حجز مقابل 28 في GA4 بتعريفات وتواريخ إسناد مختلفة، وما فيه تتبع للحضور الفعلي ولا قياس لوقت الرد على WhatsApp. أغلب الاستنتاجات هنا بدرجة ثقة منخفضة أو متوسطة لين تتجمع بيانات أكثر.",
    scalingReadiness:
      "مو جاهز للتوسيع. نحتاج 4 أسابيع بيانات على الأقل بتعريف حجز موحد، وتتبع للحضور، وقياس لوقت الرد على WhatsApp، قبل ما نقرر نزيد الميزانية أو نضيف قناة ثانية.",
    responses: [
      // MEASUREMENT_DATA_AUDIT
      {
        criteriaId: "criteria-tracking-foundation",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "التتبع شغال من 7 أيام بس، والأسبوع اللي قبله ما سجل أي تحويل، فما عندنا تاريخ كافي للمقارنة أو للحكم على الاتجاه.",
      },
      {
        criteriaId: "criteria-event-naming",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "Google Ads يسجل 49 حجز وGA4 يسجل 28. Google Ads يسند التحويل لتاريخ النقرة وGA4 لتاريخ التحويل، والأرجح إن Google Ads يحسب ضغطة WhatsApp كحجز بينما GA4 يحسب صفحة الشكر بس.",
      },
      {
        criteriaId: "criteria-utm-discipline",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "Auto-tagging مفعّل في Google Ads وروابط الحملات سليمة، لكن محادثات WhatsApp ما تحمل أي مصدر، فالاستقبال ما يعرف الحجز جاء من وين.",
      },
      // FUNNEL_LEAKAGE_AUDIT (service funnel: landing page → booking form → confirmed appointment)
      {
        criteriaId: "criteria-landing-page-cvr",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "في نشاط خدمي نقرأ المعيار كتحويل زوار صفحة الهبوط إلى حجز. 1,015 نقرة خلال 7 أيام مقابل 28–49 حجز حسب المصدر، يعني بين 2.8% و4.8%، وهذا مقبول مبدئياً لكن الفترة قصيرة.",
      },
      {
        criteriaId: "criteria-cart-checkout-leakage",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "نقرأ المعيار كتسرب من بداية تعبئة نموذج الحجز إلى إرساله. النموذج فيه 7 حقول منها رقم الهوية، وما فيه حدث لبداية التعبئة نقيس فيه التسرب بدقة.",
      },
      {
        criteriaId: "criteria-checkout-completion",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "نقرأه كتحول الحجز إلى موعد مؤكد وحضور فعلي. الاستقبال يؤكد المواعيد بالاتصال، لكن ما يتسجل هل المريض حضر أو لا، فما نعرف كم حجز صار زيارة فعلية.",
      },
      // CUSTOMER_MARKET_RESEARCH
      {
        criteriaId: "criteria-objection-research",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "الاستفسارات المتكررة عن السعر والألم ومدة التقويم موجودة في WhatsApp، لكن ما فيه تصنيف ولا عدّ لها.",
      },
      {
        criteriaId: "criteria-review-mining",
        score0To5: 4,
        confidence: "MEDIUM",
        notes:
          "تقييمات Google للفرعين متوسطها 4.7 مع أكثر من 600 تقييم، والفريق يرد عليها ويقتبس منها في الموقع.",
      },
      {
        criteriaId: "criteria-competitor-insights",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "عندهم فكرة عامة عن أسعار التبييض عند 3 عيادات قريبة، بس ما فيه متابعة لعروض التقويم ولا لإعلانات المنافسين.",
      },
      // OFFER_PRICING_MESSAGING
      {
        criteriaId: "criteria-offer-clarity",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "صفحات التبييض والتقويم ما فيها سعر ولا \"يبدأ من\"، والعرض الوحيد \"استشارة مجانية\" بدون توضيح وش تشمل.",
      },
      {
        criteriaId: "criteria-price-objections",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "\"كم السعر؟\" أكثر سؤال في WhatsApp، والرد يختلف حسب الموظف، وخيارات التقسيط للتقويم ما تنذكر إلا إذا سأل المريض.",
      },
      {
        criteriaId: "criteria-proof-and-trust",
        score0To5: 4,
        confidence: "HIGH",
        notes:
          "صور قبل وبعد بموافقة المرضى، وتعريف بالأطباء وتخصصاتهم، وتقييمات Google ظاهرة في صفحة الهبوط.",
      },
      // BRAND_POSITIONING
      {
        criteriaId: "criteria-differentiation",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "العيادة تقدم نفسها كـ\"رعاية عائلية\"، وهذا ما يميزها كثير عن العيادات حولها. الميزة الأقوى (أخصائي تقويم شفاف معتمد) ما تبرز في الإعلانات.",
      },
      {
        criteriaId: "criteria-audience-specificity",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "حملات التقويم تستهدف الرياض كاملة بدون تركيز على الأحياء القريبة من الفرعين أو على فئة عمرية محددة.",
      },
      {
        criteriaId: "criteria-message-consistency",
        score0To5: 4,
        confidence: "MEDIUM",
        notes:
          "الإعلانات وصفحات الهبوط والردود في WhatsApp تستخدم نفس النبرة ونفس الهوية البصرية.",
      },
      // CHANNEL_EXPANSION
      {
        criteriaId: "criteria-channel-concentration",
        score0To5: 1,
        confidence: "HIGH",
        notes:
          "كل الإنفاق (حوالي 6,300 ريال بالشهر) على Google Ads، بين حملة بحث للتقويم وحملة Performance Max للتبييض، وما فيه أي قناة مدفوعة ثانية.",
      },
      {
        criteriaId: "criteria-winback-campaigns",
        score0To5: 2,
        confidence: "LOW",
        notes:
          "ما فيه تذكير منظم للمرضى اللي مر على آخر تنظيف لهم أكثر من 6 شهور، والتذكير يعتمد على اجتهاد الاستقبال.",
      },
      {
        criteriaId: "criteria-retention-levers",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "مرضى التقويم يرجعون شهرياً بطبيعة العلاج، وفيه باقة عائلية للتنظيف، لكنها ما تتسوق لا في الموقع ولا في WhatsApp.",
      },
      // TEAM_WORKFLOW_ALIGNMENT
      {
        criteriaId: "criteria-experiment-ownership",
        score0To5: 3,
        confidence: "MEDIUM",
        notes:
          "مدير التسويق مسؤول عن الحملات ويتابع أسبوعياً مع الوكالة، لكن تغييرات صفحات الهبوط ما لها مسؤول واضح.",
      },
      {
        criteriaId: "criteria-whatsapp-response-sla",
        score0To5: 1,
        confidence: "LOW",
        notes:
          "وقت الرد على WhatsApp ما يُقاس، والحساب يُدار من جوال الاستقبال. في 3 رسائل اختبار جاء الرد بعد 38 دقيقة، وبعد ساعتين وربع، والثالثة في اليوم الثاني.",
      },
      {
        criteriaId: "criteria-feedback-loop",
        score0To5: 2,
        confidence: "MEDIUM",
        notes:
          "الاستقبال ما يسجل مصدر الحجز ولا سبب الإلغاء، فالتسويق ما يعرف أي حملة تجيب مواعيد فعلية.",
      },
      // EXPERIMENTATION_ROADMAP
      {
        criteriaId: "criteria-backlog-quality",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "فيه أفكار مكتوبة (تغيير صور التبييض، عرض رمضان)، لكن بدون مشكلة أو دليل مرتبط بكل فكرة.",
      },
      {
        criteriaId: "criteria-prioritization-model",
        score0To5: 3,
        confidence: "LOW",
        notes:
          "الأولويات تتحدد في الاجتماع الأسبوعي حسب الموسم والميزانية. مقبول لفريق صغير، لكن بدون تقييم للأثر والجهد.",
      },
      {
        criteriaId: "criteria-learning-capture",
        score0To5: 2,
        confidence: "LOW",
        notes: "ما فيه أي توثيق لنتائج التغييرات السابقة على الحملات أو الصفحات.",
      },
    ],
    findings: [
      {
        key: "short-history",
        criteriaId: "criteria-tracking-foundation",
        sectionKey: "MEASUREMENT_DATA_AUDIT",
        title: "تاريخ البيانات قصير (7 أيام) وما يكفي للحكم على الأداء",
        description:
          "التتبع بدأ يسجل حجوزات من أسبوع واحد بس، فما نقدر نقارن أسبوع بأسبوع ولا نعرف هل الأداء الحالي طبيعي أو استثنائي.",
        evidence:
          "7 أيام بيانات صالحة بس، والأسبوع السابق سجل 0 تحويلات، فتقييم الكفاءة أسبوع بأسبوع ما كان ممكن.",
        severity: "HIGH",
        confidence: "HIGH",
        businessImpact:
          "أي قرار ميزانية الحين مبني على أسبوع واحد، وممكن يتأثر بأيام الإجازة أو تغييرات الحملات.",
        relatedMetricName: "أيام البيانات الصالحة",
        relatedMetricValue: 7,
        status: "ACCEPTED",
      },
      {
        key: "conversion-mismatch",
        criteriaId: "criteria-event-naming",
        sectionKey: "MEASUREMENT_DATA_AUDIT",
        title: "تعريف الحجز مختلف بين Google Ads وGA4",
        description:
          "المصدرين يحسبون الحجز بطريقة مختلفة ويسندونه لتواريخ مختلفة، فالأرقام ما تنقارن ببعض للحين ولا نعرف أي رقم نعتمد عليه.",
        evidence:
          "Google Ads: 49 حجز بقيمة 7,630 ريال. GA4: 28 حجز بقيمة 4,340 ريال. Google Ads يسند التحويل لتاريخ النقرة وGA4 لتاريخ التحويل.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "تكلفة الحجز تطلع 30 ريال حسب Google Ads و52.5 ريال حسب GA4، يعني الفرق تقريباً الضعف في أي قرار توسيع.",
        relatedMetricName: "فرق الحجوزات بين Google Ads وGA4 (%)",
        relatedMetricValue: 43,
        status: "DRAFT",
      },
      {
        key: "no-showup-tracking",
        criteriaId: "criteria-checkout-completion",
        sectionKey: "FUNNEL_LEAKAGE_AUDIT",
        title: "ما فيه تتبع للحضور الفعلي بعد الحجز",
        description:
          "التحويل المحسوب هو الحجز، لكن العيادة تكسب من الزيارة الفعلية. بدون حالة حضور ما نعرف كم حجز تحول لمريض.",
        evidence:
          "سجل الاستقبال فيه اسم المريض ووقت الموعد بس، بدون خانة حضر / ما حضر / ألغى.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "ممكن نحسن الحملات على حجوزات جزء كبير منها ما يحضر، والإيراد الحقيقي من كل حملة ما يظهر.",
        status: "DRAFT",
      },
      {
        key: "whatsapp-sla",
        criteriaId: "criteria-whatsapp-response-sla",
        sectionKey: "TEAM_WORKFLOW_ALIGNMENT",
        title: "وقت الرد على WhatsApp غير مقاس ومتذبذب",
        description:
          "جزء كبير من الحجوزات يمر عبر WhatsApp، لكن الرد يعتمد على وقت فراغ الاستقبال وما فيه هدف ولا قياس.",
        evidence:
          "3 رسائل اختبار من المستشار: رد بعد 38 دقيقة، ورد بعد ساعتين وربع، والثالثة ما انرد عليها إلا اليوم الثاني.",
        severity: "HIGH",
        confidence: "LOW",
        businessImpact:
          "المريض اللي يسأل عن تبييض أو تقويم غالباً يراسل أكثر من عيادة، والتأخير يحول الحجز لمنافس.",
        relatedMetricName: "رسائل اختبار ما انرد عليها نفس اليوم",
        relatedMetricValue: 1,
        status: "ACCEPTED",
      },
      {
        key: "single-channel",
        criteriaId: "criteria-channel-concentration",
        sectionKey: "CHANNEL_EXPANSION",
        title: "الاعتماد الكامل على Google Ads",
        description:
          "كل الحجوزات المدفوعة تجي من Google Ads، فأي ارتفاع في تكلفة النقرة أو خلل في الحساب يوقف تدفق المواعيد.",
        evidence:
          "100% من الإنفاق على Google Ads: حملة بحث للتقويم وPerformance Max للتبييض، بحوالي 6,300 ريال بالشهر.",
        severity: "MEDIUM",
        confidence: "HIGH",
        businessImpact:
          "ما فيه بديل جاهز لو ارتفعت تكلفة كلمات التقويم في الرياض، وهذا متوقع في المواسم.",
        relatedMetricName: "حصة Google Ads من الإنفاق (%)",
        relatedMetricValue: 100,
        status: "DRAFT",
      },
      {
        key: "pricing-unclear",
        criteriaId: "criteria-offer-clarity",
        sectionKey: "OFFER_PRICING_MESSAGING",
        title: "أسعار التبييض والتقويم غير واضحة للمريض قبل الحجز",
        description:
          "المريض ما يعرف تقريباً كم بيدفع، فيسأل في WhatsApp بدل ما يحجز، والرد يختلف من موظف لثاني.",
        evidence:
          "صفحات الخدمتين بدون سعر أو \"يبدأ من\"، و17 من عينة 40 محادثة WhatsApp تسأل عن السعر.",
        severity: "HIGH",
        confidence: "MEDIUM",
        businessImpact:
          "غموض السعر يطول رحلة الحجز ويزيد الضغط على الاستقبال، وممكن يطفش المريض قبل ما يحجز.",
        relatedMetricName: "محادثات WhatsApp تسأل عن السعر (من 40)",
        relatedMetricValue: 17,
        status: "EDITED",
      },
      {
        key: "no-source-handoff",
        criteriaId: "criteria-feedback-loop",
        sectionKey: "TEAM_WORKFLOW_ALIGNMENT",
        title: "الاستقبال ما يسجل مصدر الحجز ولا سبب الإلغاء",
        description:
          "ما فيه حلقة راجعة بين الاستقبال والتسويق، فالتسويق يشوف حجوزات المنصات بس وما يعرف وش صار بعدها.",
        evidence:
          "نظام المواعيد ما فيه خانة للمصدر أو سبب الإلغاء، والاستقبال ما يشارك أي تقرير أسبوعي مع التسويق.",
        severity: "MEDIUM",
        confidence: "MEDIUM",
        businessImpact:
          "ما نقدر نحدد الحملة اللي تجيب مرضى فعليين، ولا نعرف أسباب الإلغاء عشان نعالجها في الرسائل.",
        status: "DRAFT",
      },
    ],
    recommendations: [
      {
        key: "rec-extend-history",
        findingKey: "short-history",
        title: "تجميع 4 أسابيع بيانات على الأقل قبل أي قرار توسيع أو إيقاف",
        rationale:
          "أسبوع واحد ما يكفي يفرق بين الأداء الحقيقي والصدفة، خصوصاً مع تعريفات حجز مختلفة.",
        expectedImpact: "قرارات ميزانية مبنية على اتجاه واضح بدل رقم أسبوع واحد.",
        effort: 1,
        priority: "HIGH",
        suggestedOwner: "MARKETING_MANAGER",
        confidence: "HIGH",
        status: "ACCEPTED",
      },
      {
        key: "rec-unify-booking",
        findingKey: "conversion-mismatch",
        title: "توحيد تعريف الحجز بين Google Ads وGA4 وفصل ضغطة WhatsApp كتحويل ثانوي",
        rationale:
          "لازم يكون فيه تعريف واحد للحجز الأساسي (إرسال النموذج) عشان نقارن المصدرين، وضغطة WhatsApp تنقاس لحالها.",
        expectedImpact: "فرق بين المصدرين أقل من 15% وتكلفة حجز نقدر نعتمد عليها.",
        effort: 2,
        priority: "CRITICAL",
        suggestedOwner: "TRACKING_SPECIALIST",
        confidence: "MEDIUM",
        status: "IN_PROGRESS",
      },
      {
        key: "rec-showup-status",
        findingKey: "no-showup-tracking",
        title: "إضافة حالة الحضور في سجل الاستقبال وربطها أسبوعياً بالحملات",
        rationale:
          "الزيارة الفعلية هي اللي تجيب الإيراد، فلازم نعرف نسبة الحضور لكل حملة قبل ما نحسن على الحجز.",
        expectedImpact: "معرفة تكلفة المريض الفعلي لكل حملة وتحديد الحملات اللي حجوزاتها ما تحضر.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "OPERATIONS_TEAM",
        confidence: "MEDIUM",
        status: "DRAFT",
      },
      {
        key: "rec-whatsapp-sla",
        findingKey: "whatsapp-sla",
        title: "تحديد SLA للرد على WhatsApp خلال 15 دقيقة وقت الدوام وقياسه",
        rationale:
          "الرد السريع يحسم الحجز قبل ما يراسل المريض عيادة ثانية، والقياس أول خطوة قبل أي تحسين.",
        expectedImpact: "حجوزات أكثر من نفس المحادثات وضغط أقل على الاستقبال بالردود الجاهزة.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "CUSTOMER_SUPPORT",
        confidence: "MEDIUM",
        status: "ACCEPTED",
      },
      {
        key: "rec-second-channel",
        findingKey: "single-channel",
        title: "اختبار قناة ثانية صغيرة للتبييض بعد ما يستقر قياس الحجز",
        rationale:
          "التبييض خدمة بصرية تناسب القنوات الاجتماعية، والاختبار ما له معنى قبل توحيد تعريف الحجز.",
        expectedImpact: "مصدر حجوزات إضافي يقلل الاعتماد على Google Ads.",
        effort: 3,
        priority: "MEDIUM",
        suggestedOwner: "MEDIA_BUYER",
        confidence: "LOW",
        status: "DRAFT",
      },
      {
        key: "rec-show-prices",
        findingKey: "pricing-unclear",
        title: "عرض سعر التبييض و\"يبدأ من\" للتقويم مع خيارات التقسيط",
        rationale:
          "السعر هو أكثر سؤال يوقف الحجز، وعرضه بوضوح يفلتر الزوار ويقلل الأسئلة المتكررة.",
        expectedImpact: "معدل حجز أعلى من صفحات الخدمات وأسئلة سعر أقل في WhatsApp.",
        effort: 2,
        priority: "HIGH",
        suggestedOwner: "COPYWRITER",
        confidence: "MEDIUM",
        status: "ACCEPTED",
      },
      {
        key: "rec-source-field",
        findingKey: "no-source-handoff",
        title: "إضافة خانة مصدر الحجز وسبب الإلغاء في نظام المواعيد",
        rationale:
          "خانتين بسيطة في النظام تفتح حلقة راجعة بين الاستقبال والتسويق بدون أدوات جديدة.",
        expectedImpact: "تقرير أسبوعي يربط الحملة بالحجز والحضور وأسباب الإلغاء.",
        effort: 1,
        priority: "MEDIUM",
        suggestedOwner: "CRM_SPECIALIST",
        confidence: "MEDIUM",
        status: "DRAFT",
      },
    ],
    experiments: [
      {
        key: "exp-whitening-price",
        recommendationKey: "rec-show-prices",
        funnelStage: "صفحة الهبوط",
        problemObserved: "زوار صفحة التبييض يسألون عن السعر في WhatsApp بدل ما يحجزون.",
        evidence: "17 من 40 محادثة تسأل عن السعر، وصفحة التبييض بدون أي سعر.",
        hypothesis:
          "إذا عرضنا سعر التبييض (950 ريال) ووش يشمل أعلى الصفحة، بيرتفع معدل الحجز من الصفحة وتقل أسئلة السعر.",
        proposedChange:
          "إضافة السعر وما يشمله (جلسة، فحص، متابعة) أعلى صفحة التبييض مع زر حجز مباشر.",
        primaryMetric: "معدل الحجز من زوار صفحة التبييض (%)",
        secondaryMetric: "محادثات WhatsApp تسأل عن السعر (من 40)",
        impact: 4,
        confidenceScore: 3,
        effort: 1,
        owner: "COPYWRITER",
        status: "COMPLETED",
        result:
          "خلال 14 يوم (24 نوفمبر – 7 ديسمبر) ارتفع معدل الحجز من صفحة التبييض من 2.4% إلى 3.1% حسب GA4، وأسئلة السعر في WhatsApp نزلت من 17 إلى 9 في عينة 40 محادثة.",
        learning:
          "عرض السعر ما نفّر الزوار، بالعكس قلل الأسئلة المتكررة. لكن البيانات قصيرة وتعريف الحجز للحين مو موحد، فنعتبرها إشارة إيجابية بدرجة ثقة متوسطة.",
        nextAction:
          "تثبيت السعر في صفحة التبييض، وتجربة \"يبدأ من\" مع خيارات التقسيط في صفحة التقويم.",
        deadline: "2026-12-10T12:00:00.000Z",
      },
      {
        key: "exp-unify-conversion",
        recommendationKey: "rec-unify-booking",
        funnelStage: "التتبع والقياس",
        problemObserved: "Google Ads وGA4 يعطون أرقام حجوزات مختلفة جداً.",
        evidence: "49 حجز في Google Ads مقابل 28 في GA4 خلال 7 أيام، بتواريخ إسناد مختلفة.",
        hypothesis:
          "إذا خلينا إرسال النموذج هو التحويل الأساسي الوحيد في المصدرين، وضغطة WhatsApp تحويل ثانوي، بينزل الفرق لأقل من 15%.",
        proposedChange:
          "استيراد تحويل GA4 لإرسال النموذج في Google Ads كتحويل أساسي، وتحويل ضغطة WhatsApp لثانوي، ومقارنة أسبوعية بنفس نافذة التاريخ.",
        primaryMetric: "فرق الحجوزات بين Google Ads وGA4 (%)",
        secondaryMetric: "تكلفة الحجز (ريال)",
        impact: 5,
        confidenceScore: 4,
        effort: 2,
        owner: "TRACKING_SPECIALIST",
        status: "RUNNING",
        deadline: "2026-12-20T12:00:00.000Z",
      },
      {
        key: "exp-showup-tracking",
        recommendationKey: "rec-showup-status",
        funnelStage: "الموعد المؤكد والحضور",
        problemObserved: "ما نعرف كم حجز يتحول لزيارة فعلية.",
        evidence: "سجل الاستقبال بدون خانة حضور، وما فيه ربط بين الحجز ومصدره.",
        hypothesis:
          "إذا سجل الاستقبال حالة الحضور لكل حجز، بنقدر نحسب تكلفة المريض الفعلي لكل حملة ونكتشف الحملات اللي حجوزاتها ما تحضر.",
        proposedChange:
          "إضافة خانة حضر / ما حضر / ألغى في سجل المواعيد، وتصدير CSV أسبوعي يُطابق مع حجوزات الحملات.",
        primaryMetric: "نسبة الحضور من الحجوزات المؤكدة (%)",
        secondaryMetric: "تكلفة الزيارة الفعلية (ريال)",
        impact: 4,
        confidenceScore: 3,
        effort: 2,
        owner: "OPERATIONS_TEAM",
        status: "PLANNED",
        deadline: "2027-01-10T12:00:00.000Z",
      },
      {
        key: "exp-whatsapp-sla-routing",
        recommendationKey: "rec-whatsapp-sla",
        funnelStage: "WhatsApp (قبل الحجز)",
        problemObserved: "الرد على WhatsApp متأخر ومتذبذب وما يُقاس.",
        evidence: "رسائل الاختبار انرد عليها بعد 38 دقيقة وساعتين وربع واليوم الثاني.",
        hypothesis:
          "إذا نقلنا الحساب لـ WhatsApp Business بردود جاهزة ومسؤول مناوب وقت الدوام، بيكون الرد خلال 15 دقيقة وتزيد الحجوزات من المحادثات.",
        proposedChange:
          "نقل الحساب لـ WhatsApp Business، ردود جاهزة للأسعار والمواعيد، ومسؤول مناوب لكل فترة، وتسجيل وقت أول رد يومياً.",
        primaryMetric: "متوسط وقت أول رد على WhatsApp (دقيقة)",
        secondaryMetric: "نسبة المحادثات اللي تتحول لحجز (%)",
        impact: 4,
        confidenceScore: 3,
        effort: 2,
        owner: "CUSTOMER_SUPPORT",
        status: "PLANNED",
        deadline: "2026-12-31T12:00:00.000Z",
      },
      {
        key: "exp-snapchat-whitening",
        recommendationKey: "rec-second-channel",
        funnelStage: "الاستحواذ (قناة جديدة)",
        problemObserved: "كل الحجوزات المدفوعة تعتمد على Google Ads.",
        evidence: "100% من الإنفاق (1,470 ريال خلال 7 أيام) على Google Ads.",
        hypothesis:
          "إذا جربنا Snapchat بميزانية 1,500 ريال لمدة 3 أسابيع لعرض التبييض، بنجيب حجوزات بتكلفة قريبة من Performance Max ونخفف الاعتماد على Google Ads.",
        proposedChange:
          "حملة Snapchat لعرض التبييض بفيديو قبل وبعد، تستهدف الأحياء القريبة من الفرعين، وتوجه لصفحة التبييض بالسعر الواضح.",
        primaryMetric: "تكلفة الحجز المؤكد (ريال)",
        secondaryMetric: "نسبة الحضور من الحجوزات (%)",
        impact: 3,
        confidenceScore: 2,
        effort: 3,
        owner: "MEDIA_BUYER",
        status: "BACKLOG",
        deadline: "2027-02-28T12:00:00.000Z",
      },
    ],
    evidence: [
      {
        key: "ev-ads-vs-ga4",
        title: "مقارنة الحجوزات بين Google Ads وGA4",
        description:
          "Google Ads: 49 حجز بقيمة 7,630 ريال. GA4: 28 حجز بقيمة 4,340 ريال. Google Ads يسند لتاريخ النقرة وGA4 لتاريخ التحويل، فالمقارنة غير ممكنة للحين.",
        source: "فحص البيانات: Google Ads مقابل GA4 (7 أيام)",
        metricName: "فرق الحجوزات بين Google Ads وGA4 (%)",
        metricValue: 43,
        criteriaId: "criteria-event-naming",
        findingKey: "conversion-mismatch",
        recommendationKey: "rec-unify-booking",
        experimentKey: "exp-unify-conversion",
      },
      {
        key: "ev-data-window",
        title: "نافذة البيانات الصالحة",
        description: "7 أيام بس من البيانات القابلة للاستخدام: 1,470 ريال إنفاق و1,015 نقرة.",
        source: "فحص تغطية البيانات",
        metricName: "أيام البيانات الصالحة",
        metricValue: 7,
        criteriaId: "criteria-tracking-foundation",
        findingKey: "short-history",
        recommendationKey: "rec-extend-history",
      },
      {
        key: "ev-prior-week-zero",
        title: "الأسبوع السابق بدون تحويلات مسجلة",
        description: "الأسبوع اللي قبل نافذة التحليل سجل 0 تحويلات، فمقارنة الكفاءة أسبوع بأسبوع غير ممكنة.",
        source: "فحص البيانات: مقارنة أسبوع بأسبوع",
        metricName: "تحويلات الأسبوع السابق",
        metricValue: 0,
        findingKey: "short-history",
      },
      {
        key: "ev-reception-sheet",
        title: "سجل مواعيد الاستقبال",
        description: "السجل فيه الاسم ووقت الموعد والطبيب بس، بدون حالة الحضور ولا مصدر الحجز ولا سبب الإلغاء.",
        source: "سجل مواعيد الاستقبال (عينة نوفمبر)",
        criteriaId: "criteria-checkout-completion",
        findingKey: "no-showup-tracking",
        recommendationKey: "rec-showup-status",
        experimentKey: "exp-showup-tracking",
      },
      {
        key: "ev-whatsapp-test",
        title: "رسائل اختبار WhatsApp",
        description: "3 رسائل استفسار من المستشار وقت الدوام: رد بعد 38 دقيقة، ورد بعد 135 دقيقة، والثالثة في اليوم الثاني.",
        source: "اختبار المستشار (عميل متخفي)",
        metricName: "رسائل اختبار ما انرد عليها نفس اليوم",
        metricValue: 1,
        criteriaId: "criteria-whatsapp-response-sla",
        findingKey: "whatsapp-sla",
        recommendationKey: "rec-whatsapp-sla",
        experimentKey: "exp-whatsapp-sla-routing",
      },
      {
        key: "ev-spend-split",
        title: "توزيع الإنفاق حسب الحملة",
        description: "كل الإنفاق على Google Ads: حملة بحث للتقويم وحملة Performance Max للتبييض.",
        source: "تقرير حملات Google Ads (7 أيام)",
        metricName: "الإنفاق خلال 7 أيام (ريال)",
        metricValue: 1470,
        criteriaId: "criteria-channel-concentration",
        findingKey: "single-channel",
        experimentKey: "exp-snapchat-whitening",
      },
      {
        key: "ev-price-questions",
        title: "عينة أسئلة السعر في WhatsApp",
        description: "17 من 40 محادثة تسأل عن سعر التبييض أو التقويم قبل أي سؤال ثاني.",
        source: "تصدير محادثات WhatsApp (عينة نوفمبر)",
        metricName: "محادثات WhatsApp تسأل عن السعر (من 40)",
        metricValue: 17,
        criteriaId: "criteria-price-objections",
        findingKey: "pricing-unclear",
        experimentKey: "exp-whitening-price",
      },
    ],
  },
];
