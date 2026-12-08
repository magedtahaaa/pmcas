// Arabic sentences for the activity log and finding history. The server stores these lines in English
// (stable for exports and support); fragment translation would mix both languages and can alter values
// such as file names, so known lines are matched whole and their values are kept exactly as stored.
import { displayReference } from './references.ts';
import { translate, translationLocale } from './localize.ts';

type Describe = (match: RegExpMatchArray) => string;

const ACTIVITY_LINES: Array<[RegExp, Describe]> = [
  [/^Client registration submitted for administrative review\.$/, () => 'أرسل العميل طلب تسجيل، وهو بانتظار مراجعة الإدارة.'],
  [/^Portal account status set to (\w+)\.$/, (m) => `تغيّرت حالة حساب العميل في البوابة إلى: ${translate(m[1])}.`],
  [/^Report (\S+) published to client portal\.$/, (m) => `نُشر التقرير ${m[1]} في بوابة العميل.`],
  [/^Report (\S+) withdrawn from client portal\.$/, (m) => `سُحب التقرير ${m[1]} من بوابة العميل.`],
  [/^Created report snapshot (\S+) bound to run (\S+)\.$/, (m) => `أُنشئ التقرير المحفوظ ${m[1]} من الفحص ${m[2]}.`],
  [/^Updated finding (\S+) \((AUD-0\d)\) status=(\w+) v(\d+)\.$/,
    (m) => `تحدّثت النتيجة ${m[1]} (${m[2]}): الحالة ${translate(m[3])} · الإصدار ${m[4]}.`],
  [/^Completed audit run (\S+) \((\S+)\)\. Fails: (\d+)\.$/, (m) => `اكتمل الفحص ${m[1]} للفترة ${m[2]} · عدد الإخفاقات: ${m[3]}.`],
  [/^Committed (.+) \((\d+) rows, (\S+)\) as (\S+)\.$/, (m) => `حُفظ الملف ${m[1]} (${m[2]} صف، ${m[3]}) بالإصدار ${m[4]}.`],
  [/^Created client "(.+)" \((\w+), (.+)\)\.$/, (m) => `تم إنشاء العميل "${m[1]}" (${m[2]}، ${m[3]}).`],
];

const FINDING_NOTES: Array<[RegExp, Describe]> = [
  [/^Opened automatically from audit run (\S+)\.$/, (m) => `انفتحت تلقائيًا من الفحص ${m[1]}.`],
];

function describe(text: string, lines: Array<[RegExp, Describe]>, fallback: (value: string) => string) {
  const value = displayReference(text);
  if (translationLocale() !== 'ar') return value;
  for (const [pattern, render] of lines) {
    const match = value.match(pattern);
    if (match) return render(match);
  }
  return fallback(value);
}

/** One activity-log detail line, in the interface language. */
export function describeActivity(details: string) {
  return describe(details, ACTIVITY_LINES, (value) => translate(value));
}

/** A finding-history note: system notes are translated, notes people typed stay as typed. */
export function describeFindingNote(note: string) {
  return describe(note, FINDING_NOTES, (value) => value);
}
