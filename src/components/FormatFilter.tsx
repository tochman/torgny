import type { Format } from '../domain/article';
import { useT } from '../i18n/language';

export type FormatChoice = Format | 'all';

export interface FormatFilterProps {
  formats: readonly Format[];
  selected: FormatChoice;
  onSelect: (choice: FormatChoice) => void;
}

const CHIP =
  'h-11 shrink-0 whitespace-nowrap border-2 border-ink px-4.5 text-base font-bold transition-colors duration-150 decoration-accent decoration-3 underline-offset-4';

/**
 * Format chips for a section page; exactly one is pressed (FR8.2). One scrolling row below
 * desktop width, so the list does not jump when the available formats arrive (NFR6).
 */
export function FormatFilter({ formats, selected, onSelect }: FormatFilterProps) {
  const t = useT();
  const choices: FormatChoice[] = ['all', ...formats];
  return (
    <div role="group" aria-label={t('section.filterGroup')} className="-m-1.5 flex gap-2.5 overflow-x-auto p-1.5 lg:flex-wrap lg:overflow-visible" data-testid="format-filter">
      {choices.map((choice) => {
        const pressed = choice === selected;
        return (
          <button
            key={choice}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(choice)}
            className={`${CHIP} ${pressed ? 'bg-ink text-paper' : 'bg-paper text-ink hover:underline'}`}
            data-testid={`format-chip-${choice}`}
          >
            {choice === 'all' ? t('section.all') : t(`format.${choice}`)}
          </button>
        );
      })}
    </div>
  );
}
