import type { Problem } from './model';
import { useTexts } from './texts';

/** The id of the control for a field with this name, so that a list of problems can lead to it. */
export const fieldId = (name: string) => `field-${name}`;

/** The problems of one field, in words. */
export function useFieldErrors(problems: Problem[]): (field: string) => string[] {
  const { problem } = useTexts();
  return (field) => problems.filter((item) => item.field === field).map(problem);
}
