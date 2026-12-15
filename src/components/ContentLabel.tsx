import type { ReactNode } from 'react';

export type ContentLabelVariant = 'accent' | 'ad' | 'outline' | 'sponsored';

const VARIANTS: Record<ContentLabelVariant, string> = {
  // Black text on signal orange (6.0:1); orange is never text on light surfaces (FR1.3).
  accent: 'bg-accent text-ink px-2.5 py-1.5',
  // ANNONS: outlined white on ink.
  ad: 'border-2 border-paper text-paper px-2 py-0.5 tracking-wide',
  // Neutral outlined tag, e.g. the language badge.
  outline: 'border-2 border-ink text-ink px-2 py-0.5',
  // SPONSRAT: as large and as solid as the format label beside it.
  sponsored: 'bg-ink text-paper px-2.5 py-1.5',
};

export interface ContentLabelProps {
  children: ReactNode;
  variant?: ContentLabelVariant;
  className?: string;
  testId?: string;
}

/** An uppercase content label block (FR1.3): ANALYS, NOTIS, SKRIBENT, ANNONS… */
export function ContentLabel({ children, variant = 'accent', className = '', testId = 'content-label' }: ContentLabelProps) {
  return (
    <span
      className={`inline-block self-start text-sm font-extrabold uppercase tracking-label ${VARIANTS[variant]} ${className}`}
      data-testid={testId}
      data-variant={variant}
    >
      {children}
    </span>
  );
}
