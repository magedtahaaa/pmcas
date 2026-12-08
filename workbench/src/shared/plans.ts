export const plans = [
  {
    id: 'audit', name: 'مراجعة الأداء', en: 'Performance audit',
    description: 'ابدأ بصورة واضحة عن بياناتك وحملاتك، ووش اللي يحتاج إصلاح أول.',
    features: ['مراجعة بيانات الحملات والتحويلات', 'نتائج موثقة بالأدلة', 'تقرير مراجعة محفوظ', 'مساحة آمنة تتابع فيها طلبك'],
  },
  {
    id: 'follow-up', name: 'مراجعة ومتابعة', en: 'Audit and follow-up',
    description: 'حوّل نتائج المراجعة إلى إجراءات تقدر تتابعها مع فريقك.',
    features: ['كل مخرجات مراجعة الأداء', 'متابعة دورية حسب نطاق العمل', 'إسناد الإجراءات والمواعيد', 'مراجعة التقدم والتقارير المعتمدة'],
  },
  {
    id: 'teams', name: 'الفرق والوكالات', en: 'Teams and agencies',
    description: 'نطاق عمل يناسب عدد عملائك وطريقة إدارة فريقك.',
    features: ['نطاق مراجعة مخصص', 'صلاحيات محددة لكل عميل', 'تنسيق مع فريق المراجعة', 'اتفاق على حجم البيانات والدعم'],
  },
] as const;
export type PlanId = typeof plans[number]['id'];
export interface PortalProfile {
  id: string;
  userId: string;
  clientId: string;
  planId: PlanId;
  status: 'pending' | 'approved' | 'suspended';
  planStatus: 'requested' | 'confirmed';
  createdAt: string;
}
