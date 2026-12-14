import { useT } from '../i18n/language';

export type ComingSoonIcon = 'search' | 'account';
export type ComingSoonTone = 'dark' | 'light';
export type ComingSoonVariant = 'filled' | 'outline' | 'icon';

function Icon({ name }: { name: ComingSoonIcon }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      {name === 'search' ? (
        <>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 21 21" />
        </>
      ) : (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </>
      )}
    </svg>
  );
}

const STYLES: Record<ComingSoonTone, Record<ComingSoonVariant, string>> = {
  dark: {
    filled: 'h-11 px-4.5 bg-disabled-surface text-on-dark-muted text-md font-bold',
    outline: 'h-11 px-3.5 border-2 border-dark-border text-on-dark-muted text-base font-bold',
    icon: 'h-11 w-11 justify-center text-on-dark-muted',
  },
  light: {
    filled: 'h-11 px-4 bg-border-soft text-disabled-text text-base font-bold',
    outline: 'h-11 px-4 border-2 border-disabled-border bg-paper text-disabled-text text-base font-bold',
    icon: 'h-11 w-11 justify-center text-disabled-text',
  },
};

export interface ComingSoonControlProps {
  /** Visible (or, for icons, accessible) name such as "Prenumerera". */
  label: string;
  icon?: ComingSoonIcon;
  /** `own`: shows its own "Kommer snart" caption; `shared`: a group shows one caption. */
  caption?: 'own' | 'shared';
  tone?: ComingSoonTone;
  variant?: ComingSoonVariant;
  testId?: string;
}

/**
 * A control for a flow that does not exist yet (FR4.4): a disabled button that cannot
 * be activated, announced as unavailable with "kommer snart" in its accessible name.
 */
export function ComingSoonControl({
  label,
  icon,
  caption = 'own',
  tone = 'dark',
  variant = icon ? 'icon' : 'outline',
  testId = 'coming-soon',
}: ComingSoonControlProps) {
  const t = useT();
  const accessibleName = `${label}, ${t('comingSoonSuffix')}`;
  const button = (
    <button
      type="button"
      disabled
      aria-label={accessibleName}
      className={`inline-flex cursor-not-allowed items-center whitespace-nowrap font-sans ${STYLES[tone][variant]}`}
      data-testid={testId}
    >
      {icon ? <Icon name={icon} /> : label}
    </button>
  );
  if (caption === 'shared') return button;
  return (
    <span className="inline-flex flex-col items-start gap-1">
      {button}
      <span className={`text-sm font-semibold ${tone === 'dark' ? 'text-on-dark-muted' : 'text-text-muted'}`}>
        {t('comingSoon')}
      </span>
    </span>
  );
}

/** One caption shared by a group of coming-soon controls (desktop header, menu). */
export function ComingSoonCaption({ tone = 'dark' }: { tone?: ComingSoonTone }) {
  const t = useT();
  return (
    <span className={`text-sm font-semibold ${tone === 'dark' ? 'text-on-dark-muted' : 'text-text-muted'}`}>
      {t('comingSoon')}
    </span>
  );
}
