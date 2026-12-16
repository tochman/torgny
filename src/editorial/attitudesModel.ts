// Torgny's attitude to each party, as the editor tool shows and changes it (US-0713), and the checks of
// what the database answers. The parties, the scale and its words stand in one place, which the writer of
// drafts reads too. What the attitudes are is only in the database.
import {
  ATTITUDE_STEPS,
  type Attitudes,
  type AttitudeStep,
  PARTIES,
  type Party,
} from '../../supabase/functions/_shared/partyAttitudes.ts';
import {
  type Conflict,
  InvalidAnswerError,
  type Problem,
  asRow,
  check,
  isBoolean,
  isNumber,
  isString,
  isStrings,
  readOutcome,
} from './model';

export {
  ATTITUDE_STEPS,
  type AttitudeStep,
  type Attitudes,
  PARTIES,
  PARTY_NAMES,
  type Party,
  STEP_WORDS,
} from '../../supabase/functions/_shared/partyAttitudes.ts';

/** One save, with all eight attitudes (FR2.6). It is never changed. */
export interface AttitudesVersion {
  version: number;
  attitudes: Attitudes;
  savedAt: string;
  savedBy: string;
}

export interface AttitudesOverview {
  /** Whether the signed-in editor may change the attitudes (FR2.1). */
  mayChange: boolean;
  /** The names of those who may. */
  changers: string[];
  /** The newest first. It is the one that applies. Empty before the first save. */
  versions: AttitudesVersion[];
}

/** What is chosen on the page. Empty: nothing yet, which the database answers with a problem (FR2.4). */
export type AttitudeChoices = Record<Party, AttitudeStep | ''>;

export type AttitudesOutcome =
  | { outcome: 'saved'; overview: AttitudesOverview }
  | { outcome: 'problems'; problems: Problem[] }
  | Conflict
  | { outcome: 'not_allowed' };

const isStep = (value: unknown): value is AttitudeStep =>
  (ATTITUDE_STEPS as readonly unknown[]).includes(value);

function toAttitudes(value: unknown): Attitudes {
  const row = asRow(value, 'attitudes');
  return Object.fromEntries(
    PARTIES.map((party) => [party, check(row, party, isStep)]),
  ) as Attitudes;
}

export function toAttitudesOverview(value: unknown): AttitudesOverview {
  const row = asRow(value, 'attitudes');
  if (!Array.isArray(row.versions)) throw new InvalidAnswerError('versions');
  return {
    mayChange: check(row, 'may_change', isBoolean),
    changers: check(row, 'changers', isStrings),
    versions: row.versions.map((item) => {
      const version = asRow(item, 'versions');
      return {
        version: check(version, 'version', isNumber),
        attitudes: toAttitudes(version.attitudes),
        savedAt: check(version, 'saved_at', isString),
        savedBy: check(version, 'saved_by', isString),
      };
    }),
  };
}

export function toAttitudesOutcome(value: unknown): AttitudesOutcome {
  return readOutcome(
    value,
    (row) =>
      row.outcome === 'saved'
        ? { outcome: 'saved' as const, overview: toAttitudesOverview(row) }
        : undefined,
    ['not_allowed'] as const,
  );
}
