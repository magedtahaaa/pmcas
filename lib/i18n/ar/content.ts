/**
 * Saudi-Arabic translations for database text: the PMCAS audit template (sections and criteria)
 * and the demo seed content for "Najd Home Essentials". Keys are the exact English strings stored
 * by prisma/seed.mjs; consultant-written text that is not listed here is shown as written.
 */
export const contentAr: Record<string, string> = {
  // Audit template
  "PMCAS MVP Audit Template": "قالب تدقيق PMCAS (النسخة الأولى)",
  "The first practical PMCAS audit framework for structured consulting, evidence, criteria scoring, draft findings, recommendations, and experiments.":
    "أول إطار عملي من PMCAS للتدقيق، يغطي العمل الاستشاري المنظّم، والأدلة، وتقييم المعايير، ومسودات النتائج، والتوصيات، والتجارب.",

  // Section 1: Measurement & Data Audit
  "Measurement & Data Audit": "تدقيق القياس والبيانات",
  "Checks tracking accuracy, naming consistency, UTMs, and revenue visibility.":
    "يتحقق من دقة التتبع، وتوحيد التسميات، وانضباط UTM، ووضوح الإيرادات.",
  "Conversion tracking foundation": "أساسيات تتبع التحويلات",
  "Core conversion events are present and mapped to business outcomes.":
    "أحداث التحويل الأساسية موجودة ومربوطة بنتائج الأعمال.",
  "0 means no reliable tracking; 5 means complete event and revenue coverage.":
    "0 يعني ما فيه تتبع يُعتمد عليه، و5 يعني تغطية كاملة للأحداث والإيرادات.",
  "Event naming consistency": "توحيد تسمية الأحداث",
  "Events use clear, consistent names across ad platforms and analytics tools.":
    "الأحداث لها أسماء واضحة وموحّدة بين المنصات الإعلانية وأدوات التحليل.",
  "Score lower when naming drift makes reporting difficult.":
    "قلّل الدرجة إذا اختلاف التسميات يصعّب إعداد التقارير.",
  "UTM discipline": "الانضباط في UTM",
  "Campaign links use consistent source, medium, campaign, and content values.":
    "روابط الحملات تستخدم قيم source وmedium وcampaign وcontent بشكل موحّد.",
  "Score higher when UTMs are documented and consistently applied.":
    "ارفع الدرجة إذا كانت UTM موثّقة ومطبّقة بشكل ثابت.",

  // Section 2: Funnel Leakage Audit
  "Funnel Leakage Audit": "تدقيق تسرّب مسار التحويل",
  "Reviews conversion flow, drop-off points, and friction between steps.":
    "يراجع تدفق التحويل، ونقاط التسرّب، والعوائق بين الخطوات.",
  "Landing page conversion rate": "معدل التحويل في صفحة الهبوط",
  "Landing pages convert qualified traffic into product or checkout intent.":
    "صفحات الهبوط تحوّل الزيارات المؤهلة إلى اهتمام بالمنتج أو نية للدفع.",
  "Score lower when landing pages attract traffic but weakly progress users.":
    "قلّل الدرجة إذا صفحات الهبوط تجيب زيارات لكن ما تنقل المستخدمين للخطوة الجاية بشكل كافي.",
  "Add-to-cart to checkout leakage": "التسرّب بين الإضافة للسلة والدفع",
  "The brand understands and manages drop-off between cart and checkout.":
    "العلامة التجارية فاهمة التسرّب بين السلة والدفع وتديره.",
  "Score lower when users add items but do not proceed to checkout.":
    "قلّل الدرجة إذا المستخدمين يضيفون منتجات للسلة لكن ما يكمّلون للدفع.",
  "Checkout completion": "إتمام الدفع",
  "Checkout flow supports clear payment, shipping, trust, and support signals.":
    "خطوات الدفع توضّح طرق الدفع والشحن، وفيها إشارات ثقة ودعم واضحة.",
  "Score higher when checkout completion is measured and friction is reduced.":
    "ارفع الدرجة إذا إتمام الدفع يُقاس والعوائق فيه قليلة.",

  // Section 3: Customer & Market Research
  "Customer & Market Research": "أبحاث العملاء والسوق",
  "Captures customer objections, motivation, competitive context, and demand signals.":
    "يرصد اعتراضات العملاء، ودوافعهم، والسياق التنافسي، ومؤشرات الطلب.",
  "Customer objection research": "بحث اعتراضات العملاء",
  "Common customer objections are collected from sales, support, reviews, and ads.":
    "اعتراضات العملاء الشائعة تنجمع من المبيعات والدعم والتقييمات والإعلانات.",
  "Score lower when decisions rely mostly on assumptions.":
    "قلّل الدرجة إذا القرارات مبنية في الغالب على افتراضات.",
  "Review and comment mining": "تحليل التقييمات والتعليقات",
  "The team reviews customer comments to understand language, hesitation, and triggers.":
    "الفريق يراجع تعليقات العملاء عشان يفهم لغتهم وترددهم ووش اللي يحفّزهم.",
  "Score higher when research is recent and translated into actions.":
    "ارفع الدرجة إذا البحث حديث ومتحوّل لإجراءات فعلية.",
  "Competitor insight tracking": "متابعة رؤى المنافسين",
  "Competitor offers, pricing, hooks, and trust signals are reviewed regularly.":
    "عروض المنافسين وأسعارهم وزوايا الجذب وإشارات الثقة عندهم تتم مراجعتها بانتظام.",
  "Score lower when competitor context is anecdotal or outdated.":
    "قلّل الدرجة إذا معلومات المنافسين انطباعية أو قديمة.",

  // Section 4: Offer, Pricing & Messaging Analysis
  "Offer, Pricing & Messaging Analysis": "تحليل العرض والتسعير والرسائل",
  "Evaluates offer clarity, price perception, proof, urgency, and objection handling.":
    "يقيّم وضوح العرض، وتصوّر السعر، والإثباتات، وعنصر الاستعجال، والتعامل مع الاعتراضات.",
  "Offer clarity": "وضوح العرض",
  "The main offer is easy to understand and compelling within seconds.":
    "العرض الرئيسي سهل الفهم ومقنع خلال ثواني.",
  "Score lower when users must infer the bundle, value, or next step.":
    "قلّل الدرجة إذا المستخدم مضطر يخمّن محتوى الباقة أو قيمتها أو الخطوة الجاية.",
  "Price objection handling": "التعامل مع اعتراضات السعر",
  "Messaging addresses price, value, alternatives, and trust before checkout.":
    "الرسائل تعالج السعر والقيمة والبدائل والثقة قبل الدفع.",
  "Score lower when price objections are visible but not handled.":
    "قلّل الدرجة إذا اعتراضات السعر واضحة لكن ما فيه معالجة لها.",
  "Proof and trust signals": "الإثباتات وإشارات الثقة",
  "Product pages include credible reviews, guarantees, delivery, and payment clarity.":
    "صفحات المنتجات فيها تقييمات موثوقة، وضمانات، ووضوح في التوصيل والدفع.",
  "Score higher when proof directly supports the buying decision.":
    "ارفع الدرجة إذا الإثباتات تدعم قرار الشراء بشكل مباشر.",

  // Section 5: Brand Positioning Analysis
  "Brand Positioning Analysis": "تحليل تموضع العلامة التجارية",
  "Checks differentiation, category narrative, audience specificity, and message consistency.":
    "يتحقق من التميّز، وقصة الفئة، ودقة تحديد الجمهور، واتساق الرسائل.",
  Differentiation: "التميّز",
  "The brand has a clear reason to choose it over common alternatives.":
    "العلامة التجارية عندها سبب واضح يخلّي العميل يختارها بدل البدائل المعتادة.",
  "Score lower when the brand relies on generic quality claims.":
    "قلّل الدرجة إذا العلامة تعتمد على ادعاءات جودة عامة.",
  "Audience specificity": "دقة تحديد الجمهور",
  "Messaging clearly identifies who the product is best for.":
    "الرسائل توضّح بالضبط لمين المنتج مناسب أكثر.",
  "Score higher when audience fit is specific and commercially useful.":
    "ارفع الدرجة إذا تحديد الجمهور دقيق ومفيد تجارياً.",
  "Message consistency": "اتساق الرسائل",
  "Ads, landing pages, product pages, and checkout reinforce the same promise.":
    "الإعلانات وصفحات الهبوط وصفحات المنتجات والدفع كلها تأكّد نفس الوعد.",
  "Score lower when paid traffic sees one promise and the site says another.":
    "قلّل الدرجة إذا الزيارات المدفوعة تشوف وعد والموقع يقول شي ثاني.",

  // Section 6: Channel Expansion & Growth Opportunities
  "Channel Expansion & Growth Opportunities": "التوسّع في القنوات وفرص النمو",
  "Reviews acquisition concentration, retention, CRM, and new growth levers.":
    "يراجع تركّز الاستحواذ، والاحتفاظ بالعملاء، وCRM، ورافعات النمو الجديدة.",
  "Channel concentration risk": "خطر التركّز على قناة واحدة",
  "Revenue is not overly dependent on one paid acquisition channel.":
    "الإيرادات ما تعتمد بشكل مبالغ فيه على قناة استحواذ مدفوعة وحدة.",
  "Score lower when spend and revenue rely heavily on one channel.":
    "قلّل الدرجة إذا الإنفاق والإيرادات معتمدة بشكل كبير على قناة وحدة.",
  "Winback campaigns": "حملات استرجاع العملاء",
  "Dormant customers and cart abandoners receive structured winback campaigns.":
    "العملاء الخاملين واللي تركوا السلة توصلهم حملات استرجاع منظّمة.",
  "Score lower when CRM is not used to recover existing demand.":
    "قلّل الدرجة إذا CRM ما يُستخدم لاسترجاع الطلب الموجود.",
  "Retention levers": "رافعات الاحتفاظ بالعملاء",
  "The brand has repeat purchase, replenishment, loyalty, or lifecycle actions.":
    "العلامة عندها إجراءات لتكرار الشراء أو إعادة الطلب أو الولاء أو دورة حياة العميل.",
  "Score higher when retention is measurable and actively improved.":
    "ارفع الدرجة إذا الاحتفاظ بالعملاء يُقاس ويتم تحسينه بشكل مستمر.",

  // Section 7: Team Workflow & Internal Alignment
  "Team Workflow & Internal Alignment": "سير عمل الفريق والتوافق الداخلي",
  "Assesses ownership, response times, handoffs, cadence, and operational bottlenecks.":
    "يقيّم توزيع المسؤوليات، وأوقات الرد، والتسليم بين الفرق، وإيقاع العمل، والاختناقات التشغيلية.",
  "Experiment ownership": "مسؤولية التجارب",
  "Every priority action has an owner and expected decision date.":
    "كل إجراء له أولوية عنده مسؤول وتاريخ متوقع للقرار.",
  "Score lower when tests are discussed but not owned.":
    "قلّل الدرجة إذا التجارب تُناقش لكن ما لها مسؤول.",
  "WhatsApp response SLA": "SLA الرد على WhatsApp",
  "Inbound WhatsApp questions receive timely responses during buying windows.":
    "استفسارات WhatsApp الواردة يُرد عليها في وقتها خلال فترات الشراء.",
  "Score lower when lead or checkout questions wait too long.":
    "قلّل الدرجة إذا أسئلة العملاء المحتملين أو أسئلة الدفع تنتظر وقت طويل.",
  "Feedback loop": "حلقة الملاحظات",
  "Sales, support, media buying, and site teams share blockers and learnings.":
    "فرق المبيعات والدعم وشراء الإعلانات والموقع يتشاركون العوائق والدروس المستفادة.",
  "Score higher when feedback is structured and acted on weekly.":
    "ارفع الدرجة إذا الملاحظات منظّمة ويتم العمل عليها أسبوعياً.",

  // Section 8: Experimentation Roadmap
  "Experimentation Roadmap": "خارطة طريق التجارب",
  "Organizes test backlog, prioritization, metrics, outcomes, and next actions.":
    "ينظّم قائمة التجارب، والأولويات، والمقاييس، والنتائج، والخطوات الجاية.",
  "Backlog quality": "جودة قائمة التجارب",
  "The experiment backlog connects observed problems to hypotheses and metrics.":
    "قائمة التجارب تربط المشاكل الملاحظة بالفرضيات والمقاييس.",
  "Score lower when ideas are not tied to evidence or business impact.":
    "قلّل الدرجة إذا الأفكار مو مربوطة بأدلة أو بأثر على الأعمال.",
  "Prioritization model": "نموذج تحديد الأولويات",
  "Experiments use a simple, editable impact, confidence, and effort model.":
    "التجارب تستخدم نموذج بسيط وقابل للتعديل يعتمد على الأثر ودرجة الثقة والجهد.",
  "Score higher when the team can defend what gets tested first.":
    "ارفع الدرجة إذا الفريق يقدر يبرّر وش اللي ينختبر أول.",
  "Learning capture": "توثيق الدروس المستفادة",
  "Completed experiments capture results, learning, and next action.":
    "التجارب المكتملة توثّق النتائج والدروس المستفادة والخطوة الجاية.",
  "Score lower when tests end without documented learning.":
    "قلّل الدرجة إذا التجارب تخلص بدون دروس موثّقة.",

  // Demo brand: Najd Home Essentials
  "Demo PMCAS Consultant": "مستشار PMCAS التجريبي",
  "Home and lifestyle e-commerce": "تجارة إلكترونية للمنزل ونمط الحياة",
  "Saudi Arabia": "السعودية",
  "Improve conversion efficiency before increasing paid media spend.":
    "تحسين كفاءة التحويل قبل زيادة الإنفاق على الإعلانات المدفوعة.",
  "Saudi e-commerce demo brand with tracking gaps, checkout leakage, price objections, weak offer clarity, missing winback campaigns, and slow WhatsApp response SLA.":
    "علامة تجارية تجريبية في التجارة الإلكترونية السعودية، عندها فجوات في التتبع، وتسرّب في الدفع، واعتراضات على السعر، وضعف في وضوح العرض، وما عندها حملات استرجاع، والرد على WhatsApp بطيء (SLA).",
  percent: "%",
  minutes: "دقيقة",
  "Sample month before audit.": "شهر عيّنة قبل التدقيق.",
  "Shopify export": "تصدير Shopify",
  "WhatsApp Business export": "تصدير WhatsApp Business",

  // Demo data import
  "manual CSV upload": "رفع CSV يدوي",
  "Demo funnel and CRM snapshot for seed data.": "لقطة تجريبية لمسار التحويل وCRM ضمن البيانات الأولية.",
  "Landing page": "صفحة الهبوط",
  "Add to cart": "الإضافة للسلة",
  "Checkout start": "بدء الدفع",
  "CRM flows": "تسلسلات CRM",
  "welcome, order confirmation": "الترحيب، تأكيد الطلب",

  // Demo audit
  "May 2026 PMCAS Conversion Audit": "تدقيق التحويل PMCAS – مايو 2026",
  "Not ready to scale until measurement reliability, checkout leakage, offer clarity, CRM recovery, and WhatsApp SLA are improved.":
    "مو جاهز للتوسّع لين تتحسّن موثوقية القياس، وتسرّب الدفع، ووضوح العرض، والاسترجاع عبر CRM، وSLA الرد على WhatsApp.",
  "Najd Home Essentials has active demand and meaningful paid traffic, but conversion reliability is constrained by tracking gaps, checkout friction, unresolved price objections, missing winback flows, and slow WhatsApp response times.":
    "Najd Home Essentials عندها طلب نشط وزيارات مدفوعة لها وزن، لكن موثوقية التحويل مقيّدة بسبب فجوات التتبع، وعوائق الدفع، واعتراضات السعر اللي ما تعالجت، وغياب تسلسلات الاسترجاع، وبطء الرد على WhatsApp.",
  "Demo export history row for Google Sheets-compatible audit summary output.":
    "سجل تصدير تجريبي لملخص تدقيق متوافق مع Google Sheets.",

  // Demo responses: notes and response data
  "Meta pixel fires purchases inconsistently and GA4 revenue does not match backend order totals.":
    "بكسل Meta يسجّل المشتريات بشكل متذبذب، وإيرادات GA4 ما تطابق إجمالي الطلبات في النظام الخلفي (Backend).",
  "Purchase event under-counting": "نقص في احتساب أحداث الشراء",
  "Event names differ between Meta, GA4, and the Shopify export.":
    "أسماء الأحداث تختلف بين Meta وGA4 وملف تصدير Shopify.",
  "A large share of users add products to cart but do not start checkout.":
    "نسبة كبيرة من المستخدمين يضيفون منتجات للسلة لكن ما يبدؤون الدفع.",
  "Cash-on-delivery and shipping reassurance are not visible until late checkout.":
    "خيار الدفع عند الاستلام وتطمينات الشحن ما تبان إلا في آخر مراحل الدفع.",
  "Price and delivery questions appear repeatedly in comments, but no structured objection log exists.":
    "أسئلة السعر والتوصيل تتكرر في التعليقات، لكن ما فيه سجل منظّم للاعتراضات.",
  price: "السعر",
  "delivery timing": "مدة التوصيل",
  "product material quality": "جودة خامة المنتج",
  "Bundle value is not clear above the fold and discount framing changes between ad and PDP.":
    "قيمة الباقة مو واضحة في أعلى الصفحة، وطريقة عرض الخصم تختلف بين الإعلان وصفحة المنتج (PDP).",
  "bundle value unclear": "قيمة الباقة غير واضحة",
  "Comments show repeated price concerns without financing, bundle value, or comparison support.":
    "التعليقات فيها مخاوف متكررة من السعر، وما فيه تقسيط أو توضيح لقيمة الباقة أو مقارنة تدعم القرار.",
  "The brand has Saudi design cues, but the value proposition still reads close to generic home goods.":
    "العلامة فيها لمسات تصميم سعودية، لكن عرض القيمة للحين قريب من أي منتجات منزلية عامة.",
  "generic quality claims": "ادعاءات جودة عامة",
  "Meta produces most attributed acquisition revenue.": "Meta تجيب أغلب إيرادات الاستحواذ المنسوبة.",
  "No dedicated winback flow exists for dormant buyers or abandoned carts.":
    "ما فيه تسلسل استرجاع مخصص للعملاء الخاملين أو للسلات المتروكة.",
  welcome: "الترحيب",
  "order confirmation": "تأكيد الطلب",
  "WhatsApp pre-purchase questions often wait more than three hours during campaign peaks.":
    "استفسارات ما قبل الشراء على WhatsApp كثير تنتظر أكثر من ثلاث ساعات وقت ذروة الحملات.",
  "The team has ideas but no consistent ICE or impact-confidence-effort scoring.":
    "الفريق عنده أفكار، لكن ما فيه تقييم ثابت بنموذج ICE أو بالأثر والثقة والجهد.",
  "ad hoc weekly discussion": "نقاش أسبوعي بدون منهجية",

  // Demo findings
  "Purchase tracking is not reliable enough for scaling decisions":
    "تتبع المشتريات ما يُعتمد عليه بشكل كافي لقرارات التوسّع",
  "Paid media optimization is using incomplete purchase and revenue signals, making budget allocation less trustworthy.":
    "تحسين الحملات المدفوعة قاعد يعتمد على إشارات شراء وإيرادات ناقصة، وهذا يخلّي توزيع الميزانية أقل موثوقية.",
  "Meta purchase events under-count compared with backend orders, and GA4 revenue does not reconcile cleanly.":
    "أحداث الشراء في Meta أقل من الطلبات الفعلية في النظام الخلفي، وإيرادات GA4 ما تتطابق بشكل واضح.",
  "Scaling decisions may reward campaigns that appear efficient but are missing revenue context.":
    "قرارات التوسّع ممكن تكافئ حملات تبان كفؤة لكن ناقصها سياق الإيرادات.",
  "Purchase event variance": "فرق أحداث الشراء",
  "Cart-to-checkout drop-off is the largest visible funnel leak":
    "التسرّب من السلة للدفع هو أكبر تسرّب واضح في مسار التحويل",
  "Users show product intent by adding to cart, but many do not progress to checkout start or completion.":
    "المستخدمين يبيّنون اهتمامهم بالمنتج بإضافته للسلة، لكن كثير منهم ما يبدأ الدفع أو ما يكمّله.",
  "Add-to-cart rate is 11.8%, checkout-start rate is 3.3%, and checkout completion is 28%.":
    "معدل الإضافة للسلة 11.8%، ومعدل بدء الدفع 3.3%، وإتمام الدفع 28%.",
  "Fixing this leak can improve revenue without requiring more traffic spend.":
    "سد هذا التسرّب يقدر يرفع الإيرادات بدون ما نحتاج نصرف أكثر على الزيارات.",
  "Checkout completion rate": "معدل إتمام الدفع",
  "Price objections are visible but not handled in the offer": "اعتراضات السعر واضحة لكن العرض ما يعالجها",
  "Prospects ask whether the bundle is worth the price, but the product page does not clearly defend value.":
    "العملاء المحتملين يسألون إذا الباقة تستاهل سعرها، لكن صفحة المنتج ما توضّح القيمة بشكل مقنع.",
  "Recent ad comments and WhatsApp logs include repeated questions about price, material quality, and delivery.":
    "تعليقات الإعلانات الأخيرة ومحادثات WhatsApp فيها أسئلة متكررة عن السعر وجودة الخامة والتوصيل.",
  "Unanswered objections can reduce checkout intent and increase support load.":
    "الاعتراضات اللي ما يُرد عليها ممكن تقلّل نية الشراء وتزيد الضغط على الدعم.",
  "Price objection sample count": "عدد اعتراضات السعر في العيّنة",
  "The main bundle offer is not clear enough above the fold": "عرض الباقة الرئيسي مو واضح بشكل كافي في أعلى الصفحة",
  "Ad promise, product page headline, and bundle contents do not reinforce the same purchase reason.":
    "وعد الإعلان وعنوان صفحة المنتج ومحتوى الباقة ما يأكّدون نفس سبب الشراء.",
  "The discount is shown in ads, but the product page leads with generic product copy.":
    "الخصم ظاهر في الإعلانات، لكن صفحة المنتج تبدأ بنص عام عن المنتج.",
  "Weak offer clarity can make paid traffic compare on price instead of value.":
    "ضعف وضوح العرض ممكن يخلّي الزيارات المدفوعة تقارن على السعر بدل القيمة.",
  "Winback campaigns are missing for dormant customers and cart abandoners":
    "ما فيه حملات استرجاع للعملاء الخاملين واللي تركوا السلة",
  "The brand is paying to acquire demand but has limited CRM recovery for users who already showed intent.":
    "العلامة تدفع عشان تستقطب الطلب، لكن الاسترجاع عبر CRM محدود للمستخدمين اللي سبق وأظهروا اهتمام.",
  "Only welcome and order confirmation flows were found in the CRM export.":
    "ما لقينا في تصدير CRM إلا تسلسلات الترحيب وتأكيد الطلب.",
  "Revenue recovery is left on the table, especially during promotion windows.":
    "فيه إيرادات قابلة للاسترجاع قاعدة تضيع، خصوصاً في فترات العروض.",
  "Dormant customer segment": "شريحة العملاء الخاملين",
  "Slow WhatsApp response SLA is creating buying friction": "بطء الرد على WhatsApp (SLA) قاعد يعطّل الشراء",
  "Pre-purchase questions are not answered quickly enough during high-intent campaign windows.":
    "أسئلة ما قبل الشراء ما يُرد عليها بالسرعة الكافية في فترات الحملات اللي تكون فيها نية الشراء عالية.",
  "Median WhatsApp response time from the sample is 187 minutes.":
    "وسيط وقت الرد على WhatsApp في العيّنة 187 دقيقة.",
  "Delayed answers can turn warm buyers into abandoned carts or competitor purchases.":
    "تأخير الرد ممكن يحوّل المشترين المهتمين لسلات متروكة أو يخلّيهم يشترون من المنافسين.",
  "Median WhatsApp response time": "وسيط وقت الرد على WhatsApp",

  // Demo recommendations
  "Create a tracking QA checklist and reconcile purchase events weekly":
    "إعداد قائمة تحقق لجودة التتبع ومطابقة أحداث الشراء أسبوعياً",
  "The consultant needs trustworthy purchase and revenue signals before increasing spend.":
    "المستشار يحتاج إشارات شراء وإيرادات موثوقة قبل ما يزيد الإنفاق.",
  "More reliable budget allocation and clearer campaign-level learning.":
    "توزيع ميزانية أكثر موثوقية ودروس أوضح على مستوى الحملات.",
  "Audit cart and checkout friction around payment, shipping, and trust":
    "تدقيق عوائق السلة والدفع من ناحية طرق الدفع والشحن والثقة",
  "The largest visible leak occurs after cart intent, so checkout reassurance should be tested before buying more traffic.":
    "أكبر تسرّب واضح يصير بعد الإضافة للسلة، عشان كذا لازم نختبر تطمينات الدفع قبل ما نشتري زيارات أكثر.",
  "Higher checkout-start and completion rates from existing traffic.":
    "معدلات أعلى لبدء الدفع وإتمامه من نفس الزيارات الحالية.",
  "Rewrite the hero and bundle module around value, savings, and delivery reassurance":
    "إعادة كتابة الواجهة الرئيسية (Hero) وقسم الباقة حول القيمة والتوفير وتطمينات التوصيل",
  "The page should answer what is included, why it is worth the price, and how fast it arrives.":
    "الصفحة لازم تجاوب: وش داخل في الباقة، وليش تستاهل السعر، وكم ياخذ التوصيل.",
  "Improved landing page conversion and fewer value-related questions.":
    "تحسّن في معدل التحويل في صفحة الهبوط وأسئلة أقل عن القيمة.",
  "Launch segmented cart abandonment and dormant buyer winback flows":
    "إطلاق تسلسلات مقسّمة لاسترجاع السلات المتروكة والعملاء الخاملين",
  "The brand can recover demand from people who already showed intent without depending only on paid acquisition.":
    "العلامة تقدر تسترجع طلب من ناس سبق وأظهروا اهتمام، بدون ما تعتمد بس على الاستحواذ المدفوع.",
  "Incremental CRM revenue and lower blended acquisition pressure.":
    "إيرادات إضافية من CRM وضغط أقل على تكلفة الاستحواذ الإجمالية.",
  "Set a 15-minute WhatsApp SLA during paid traffic peak hours":
    "تحديد SLA للرد على WhatsApp خلال 15 دقيقة في ساعات ذروة الزيارات المدفوعة",
  "Fast answers can remove objections while shoppers are still in the buying moment.":
    "الرد السريع يقدر يزيل الاعتراضات والعميل للحين في لحظة الشراء.",
  "Lower cart abandonment from unanswered support and payment questions.":
    "تقليل ترك السلة بسبب أسئلة الدعم والدفع اللي ما يُرد عليها.",

  // Demo experiments
  Checkout: "الدفع (Checkout)",
  "Product page": "صفحة المنتج",
  Support: "الدعم",
  "Users add products to cart but do not start or complete checkout.":
    "المستخدمين يضيفون منتجات للسلة لكن ما يبدؤون الدفع أو ما يكمّلونه.",
  "Checkout completion is 28% and shipping/payment reassurance appears late.":
    "إتمام الدفع 28%، وتطمينات الشحن والدفع تظهر متأخر.",
  "If payment, shipping, returns, and WhatsApp support are clarified before checkout, more users will complete checkout.":
    "إذا وضّحنا الدفع والشحن والاسترجاع ودعم WhatsApp قبل صفحة الدفع، بيكمّل الدفع عدد أكبر من المستخدمين.",
  "Add a cart-level trust module with delivery ETA, COD clarity, returns, and WhatsApp help.":
    "إضافة قسم ثقة في السلة فيه موعد التوصيل المتوقع، ووضوح الدفع عند الاستلام، وسياسة الاسترجاع، ومساعدة عبر WhatsApp.",
  "Checkout-start rate": "معدل بدء الدفع",
  "The bundle value is unclear above the fold.": "قيمة الباقة مو واضحة في أعلى الصفحة.",
  "Price objections are frequent and the ad promise is not reinforced on the product page.":
    "اعتراضات السعر متكررة، ووعد الإعلان ما يتأكّد في صفحة المنتج.",
  "If the hero explains bundle contents, savings, and delivery reassurance, landing page conversion will improve.":
    "إذا الواجهة الرئيسية (Hero) شرحت محتوى الباقة والتوفير وطمّنت على التوصيل، بيتحسّن معدل التحويل في صفحة الهبوط.",
  "Test a value-led hero with bundle image, savings breakdown, reviews, and delivery promise.":
    "اختبار واجهة رئيسية مبنية على القيمة فيها صورة الباقة، وتفصيل التوفير، والتقييمات، ووعد التوصيل.",
  "Product page conversion rate": "معدل التحويل في صفحة المنتج",
  "Add-to-cart rate": "معدل الإضافة للسلة",
  "Dormant buyers and cart abandoners are not receiving structured winback messages.":
    "العملاء الخاملين واللي تركوا السلة ما توصلهم رسائل استرجاع منظّمة.",
  "CRM export shows welcome and order confirmation flows only.":
    "تصدير CRM يبيّن تسلسلات الترحيب وتأكيد الطلب فقط.",
  "If dormant buyers and abandoners receive segmented winback offers, CRM revenue will increase.":
    "إذا وصلت العملاء الخاملين واللي تركوا السلة عروض استرجاع مقسّمة حسب الشريحة، بتزيد إيرادات CRM.",
  "Launch 3-message WhatsApp/email winback sequence segmented by last purchase and cart value.":
    "إطلاق تسلسل استرجاع من 3 رسائل عبر WhatsApp والإيميل، مقسّم حسب آخر عملية شراء وقيمة السلة.",
  "CRM recovered revenue": "الإيرادات المسترجعة عبر CRM",
  "Repeat purchase rate": "معدل تكرار الشراء",
  "Pre-purchase WhatsApp questions wait too long during paid traffic peaks.":
    "استفسارات ما قبل الشراء على WhatsApp تنتظر وقت طويل في ذروة الزيارات المدفوعة.",
  "Median response time in the sample is 187 minutes.": "وسيط وقت الرد في العيّنة 187 دقيقة.",
  "If peak-hour WhatsApp routing keeps response time under 15 minutes, more warm shoppers will complete orders.":
    "إذا توزيع محادثات WhatsApp وقت الذروة خلّى وقت الرد أقل من 15 دقيقة، بيكمّل طلباتهم عدد أكبر من العملاء المهتمين.",
  "Assign peak-hour coverage, quick replies, and escalation rules for payment and delivery questions.":
    "تحديد مناوبات تغطي ساعات الذروة، مع ردود سريعة وقواعد تصعيد لأسئلة الدفع والتوصيل.",
  "Assisted conversion rate": "معدل التحويل بمساعدة الدعم",

  // Demo evidence items
  "Backend orders exceed tracked Meta purchase events in the sampled period.":
    "الطلبات في النظام الخلفي أكثر من أحداث الشراء المتتبَّعة في Meta خلال فترة العيّنة.",
  "Backend orders vs Meta Events Manager sample": "عيّنة: طلبات النظام الخلفي مقابل Meta Events Manager",
  "Cart-to-checkout funnel snapshot": "لقطة لمسار التحويل من السلة للدفع",
  "Add-to-cart rate is materially higher than checkout-start and checkout completion.":
    "معدل الإضافة للسلة أعلى بشكل واضح من معدل بدء الدفع وإتمامه.",
  "Imported funnel CSV": "ملف CSV مستورد لمسار التحويل",
  "Price objection sample": "عيّنة اعتراضات السعر",
  "Customer comments repeatedly ask why the bundle costs more than alternatives.":
    "تعليقات العملاء تسأل بشكل متكرر ليش الباقة أغلى من البدائل.",
  "Ad comments and WhatsApp transcript sample": "عيّنة من تعليقات الإعلانات ومحادثات WhatsApp",
  "Offer mismatch between ad and product page": "عدم تطابق العرض بين الإعلان وصفحة المنتج",
  "The ad leads with bundle savings, while the product page leads with generic product copy.":
    "الإعلان يبدأ بالتوفير في الباقة، بينما صفحة المنتج تبدأ بنص عام عن المنتج.",
  "Consultant landing page review": "مراجعة المستشار لصفحة الهبوط",
  "CRM flow export": "تصدير تسلسلات CRM",
  "Only welcome and order confirmation flows were found.": "ما لقينا إلا تسلسلات الترحيب وتأكيد الطلب.",
  "WhatsApp response time sample": "عيّنة أوقات الرد على WhatsApp",
  "Median response time is 187 minutes across sampled pre-purchase conversations.":
    "وسيط وقت الرد 187 دقيقة في محادثات ما قبل الشراء اللي في العيّنة.",
  "Median response time": "وسيط وقت الرد",
};
