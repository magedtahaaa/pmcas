import { translate } from '../localize.ts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import React from 'react';

type Tone = 'pass' | 'fail' | 'warning' | 'neutral' | 'info';

interface StatusIndicatorProps {
  tone: Tone;
  label: string;
}

const TONE_MAP: Record<Tone, { text: string; Icon: React.ComponentType<{ className?: string }> }> = {
  pass: { text: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
  fail: { text: 'text-red-700 dark:text-red-400', Icon: XCircle },
  warning: { text: 'text-amber-700 dark:text-amber-400', Icon: AlertTriangle },
  info: { text: 'text-teal-700 dark:text-teal-400', Icon: Clock },
  neutral: { text: 'text-slate-600 dark:text-slate-400', Icon: MinusCircle },
};

export function StatusIndicator({ tone, label }: StatusIndicatorProps) {
  const cfg = TONE_MAP[tone] ?? { text: 'text-slate-600', Icon: HelpCircle };
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cfg.text}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{translate(label)}</span>
    </span>
  );
}
