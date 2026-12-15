import { useId } from 'react';

export interface SelectFilterProps<T extends string> {
  label: string;
  allLabel: string;
  options: readonly T[];
  optionLabel: (value: T) => string;
  /** The chosen value; left out for "all". */
  value?: T;
  onSelect: (value: T | undefined) => void;
  testId: string;
}

/** A labelled native select that filters a list, with an option for all (FR3.2, FR3.4). */
export function SelectFilter<T extends string>({
  label,
  allLabel,
  options,
  optionLabel,
  value,
  onSelect,
  testId,
}: SelectFilterProps<T>) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold tracking-wide uppercase">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(event) => onSelect(options.find((option) => option === event.target.value))}
        className="h-11 w-full border-2 border-ink bg-paper px-3 text-base font-bold text-ink"
        data-testid={testId}
      >
        <option value="">{allLabel}</option>
        {/* A value from the address that no article has: shown as the choice, but not offered. */}
        {value && !options.includes(value) && (
          <option value={value} disabled hidden>
            {optionLabel(value)}
          </option>
        )}
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabel(option)}
          </option>
        ))}
      </select>
    </div>
  );
}
