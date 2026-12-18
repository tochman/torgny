import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/language';
import { getAttitudes, saveAttitudes } from '../resources/editorialResource';
import {
  ATTITUDE_STEPS,
  type AttitudeChoices,
  type Attitudes,
  type AttitudesVersion,
  PARTIES,
  PARTY_NAMES,
  type Party,
  STEP_WORDS,
} from './attitudesModel';
import { useFieldErrors } from './fieldProblems';
import type { Conflict, Problem } from './model';
import { useSession } from './sessionContext';
import { type TextKey, useTexts } from './texts';
import {
  Button,
  Field,
  ListPage,
  LoadError,
  Loading,
  Message,
  ProblemList,
  inputClass,
} from './ui';
import { useUnsavedWarning } from './unsaved';
import { useLoaded } from './useLoaded';

const fieldOf = (party: Party) => `attitude_${party}`;

const choicesFrom = (
  stored: Attitudes | undefined,
  chosen: Partial<AttitudeChoices>,
): AttitudeChoices =>
  Object.fromEntries(
    PARTIES.map((party) => [party, chosen[party] ?? stored?.[party] ?? '']),
  ) as AttitudeChoices;

/** The eight attitudes as text: for an editor who may not change them, and for earlier versions. */
function AttitudeList({ attitudes, testId }: { attitudes: Attitudes; testId: string }) {
  const { language } = useLanguage();
  return (
    <dl className="m-0 grid gap-x-8 gap-y-3 sm:grid-cols-2" data-testid={testId}>
      {PARTIES.map((party) => (
        <div key={party} className="flex min-w-0 flex-col" data-testid={`${testId}-${party}`}>
          <dt className="text-base font-extrabold break-words">{PARTY_NAMES[language][party]}</dt>
          <dd className="m-0 text-base font-medium">{STEP_WORDS[language][attitudes[party]]}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Torgny's attitude to each party in the Riksdag (US-0713): everybody in the tool can read it, and an
 * editor with the right to it can change it. Every save is a version that is kept.
 */
export function AttitudesPage() {
  const { language } = useLanguage();
  const { text, moment } = useTexts();
  const { run } = useSession();
  const { data, error, reload, replace } = useLoaded(getAttitudes);
  /** Only what is chosen here. The rest is as it is stored, also when that is replaced. */
  const [chosen, setChosen] = useState<Partial<AttitudeChoices>>({});
  const [working, setWorking] = useState<'saving' | 'loading' | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [failure, setFailure] = useState<TextKey | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The database names a party by its code.
  const named = problems.map((problem) => ({
    ...problem,
    detail: PARTY_NAMES[language][problem.detail as Party] ?? problem.detail,
  }));
  const errorsOf = useFieldErrors(named);

  const [newest, ...earlier]: (AttitudesVersion | undefined)[] = data?.versions ?? [];
  const choices = choicesFrom(newest?.attitudes, chosen);
  const hasUnsaved =
    data?.mayChange === true &&
    PARTIES.some((party) => choices[party] !== (newest?.attitudes[party] ?? ''));
  useUnsavedWarning(hasUnsaved);

  const save = async () => {
    if (newest && !hasUnsaved) return;
    setFailure(null);
    setProblems([]);
    setWorking('saving');
    const sent = choices;
    const result = await run(saveAttitudes(newest?.version ?? null, sent));
    setWorking(null);
    if (!result.ok) {
      setFailure('attitudes.saveFailed');
      return;
    }
    switch (result.data.outcome) {
      case 'saved':
        replace(result.data.overview);
        setConflict(null);
        // What was chosen while it was being saved is kept, and still not saved.
        setChosen((now) =>
          Object.fromEntries(
            PARTIES.filter((party) => now[party] !== undefined && now[party] !== sent[party]).map(
              (party) => [party, now[party]],
            ),
          ),
        );
        break;
      case 'problems':
        setProblems(result.data.problems);
        break;
      case 'conflict':
        setConflict(result.data);
        break;
      case 'not_allowed':
        // The right was taken away after the page was opened.
        setChosen({});
        setConflict(null);
        setFailure('attitudes.notAllowed');
        reload();
        // The button that was used goes away: keep the keyboard's place on the page.
        titleRef.current?.focus();
        break;
    }
  };

  /** Shows what somebody else has saved. Until that has arrived, what is chosen here stays. */
  const loadNewer = async () => {
    if (hasUnsaved && !window.confirm(text('attitudes.conflictConfirm'))) return;
    setFailure(null);
    setWorking('loading');
    const result = await run(getAttitudes());
    setWorking(null);
    if (!result.ok) {
      setFailure('attitudes.failed');
      return;
    }
    replace(result.data);
    setChosen({});
    setProblems([]);
    setConflict(null);
    titleRef.current?.focus();
  };

  const choose = (party: Party, value: string) => {
    const step = ATTITUDE_STEPS.find((name) => name === value) ?? '';
    setChosen((now) => ({ ...now, [party]: step }));
    // What is corrected is no longer pointed out.
    setProblems((now) => now.filter(({ field }) => field !== fieldOf(party)));
  };

  const by = ({ version, savedAt, savedBy }: AttitudesVersion) =>
    text('attitudes.version', { version, time: moment(savedAt), name: savedBy });
  const names = (changers: string[]) => new Intl.ListFormat(language).format(changers);

  let saveState: TextKey = 'edit.saved';
  if (working === 'saving') saveState = 'edit.saving';
  else if (hasUnsaved) saveState = 'edit.unsaved';
  else if (!newest) saveState = 'edit.notSavedYet';

  // The same page layout as the lists; eight parties need no search (US-0613 FR4.1).
  return (
    <div className="max-w-200">
      <ListPage
        title={text('attitudes.title')}
        intro={
          <div className="flex flex-col gap-2 text-md font-medium">
            <p className="m-0">{text('attitudes.text')}</p>
            <p className="m-0" data-testid="attitudes-internal">
              {text('attitudes.internal')}
            </p>
          </div>
        }
      >
        {error && <LoadError title="attitudes.failed" error={error} onRetry={reload} />}
        {!data && !error && <Loading />}
        {data && (
          <>
            <section aria-labelledby="attitudes-now" className="flex flex-col gap-4.5">
              <h2
                id="attitudes-now"
                ref={titleRef}
                tabIndex={-1}
                className="m-0 text-2xl font-black"
                data-testid="attitudes-now"
              >
                {text('attitudes.now')}
              </h2>
              {newest ? (
                <p className="m-0 text-base font-semibold" data-testid="attitudes-last">
                  {by(newest)}
                </p>
              ) : (
                <p className="m-0 text-base font-semibold" data-testid="attitudes-none">
                  {text('attitudes.none')}
                </p>
              )}
              {!data.mayChange && (
                <p className="m-0 text-base font-medium" data-testid="attitudes-changers">
                  {data.changers.length > 0
                    ? text('attitudes.readOnly', { names: names(data.changers) })
                    : text('attitudes.nobody')}
                </p>
              )}
              {data.mayChange && (
                <div className="grid gap-x-8 gap-y-4.5 sm:grid-cols-2">
                  {PARTIES.map((party) => (
                    <Field
                      key={party}
                      label={PARTY_NAMES[language][party]}
                      name={fieldOf(party)}
                      errors={errorsOf(fieldOf(party))}
                    >
                      {(control) => (
                        <select
                          {...control}
                          value={choices[party]}
                          onChange={(event) => choose(party, event.target.value)}
                          className={inputClass}
                          data-testid={`attitude-${party}`}
                        >
                          {!newest && <option value="">{text('attitudes.choose')}</option>}
                          {ATTITUDE_STEPS.map((step) => (
                            <option key={step} value={step}>
                              {STEP_WORDS[language][step]}
                            </option>
                          ))}
                        </select>
                      )}
                    </Field>
                  ))}
                </div>
              )}
              {!data.mayChange && newest && (
                <AttitudeList attitudes={newest.attitudes} testId="attitudes-read" />
              )}
              {failure && (
                <Message kind="error" testId="attitudes-failure">
                  {text(failure)}
                </Message>
              )}
              {conflict && (
                <Message kind="error" testId="attitudes-conflict">
                  <p className="m-0 mb-1.5 text-lg font-black">{text('attitudes.conflictTitle')}</p>
                  <p className="m-0 mb-3">
                    {text('attitudes.conflictText', {
                      name: conflict.changedBy ?? text('conflict.somebody'),
                      time: moment(conflict.changedAt),
                    })}
                  </p>
                  <Button
                    aria-disabled={working !== null}
                    onClick={() => {
                      if (!working) void loadNewer();
                    }}
                    testId="attitudes-load"
                  >
                    {text('conflict.load')}
                  </Button>
                </Message>
              )}
              {data.mayChange && (
                <>
                  <ProblemList problems={named} />
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Not disabled while saving: that would take the keyboard's place on the page. */}
                    <Button
                      look="primary"
                      aria-disabled={working !== null}
                      onClick={() => {
                        if (!working) void save();
                      }}
                      testId="attitudes-save"
                    >
                      {text(working === 'saving' ? 'edit.saving' : 'edit.save')}
                    </Button>
                    <span
                      role="status"
                      className={`px-2.5 py-1 text-base font-extrabold text-ink ${hasUnsaved ? 'bg-accent' : 'bg-surface-muted'}`}
                      data-testid="attitudes-state"
                    >
                      {text(saveState)}
                    </span>
                  </div>
                </>
              )}
            </section>
            <section aria-labelledby="attitudes-earlier" className="flex flex-col gap-3">
              <h2 id="attitudes-earlier" className="m-0 text-2xl font-black">
                {text('attitudes.earlier')}
              </h2>
              {earlier.length === 0 && (
                <p className="m-0 text-base font-medium">{text('attitudes.noEarlier')}</p>
              )}
              {earlier.map(
                (version) =>
                  version && (
                    <details
                      key={version.version}
                      className="border-b-2 border-border pb-3"
                      data-testid="attitudes-version"
                    >
                      <summary
                        className="min-h-11 cursor-pointer py-2.5 text-base font-bold"
                        data-testid={`attitudes-version-${version.version}`}
                      >
                        {by(version)}
                      </summary>
                      <AttitudeList
                        attitudes={version.attitudes}
                        testId={`attitudes-of-${version.version}`}
                      />
                    </details>
                  ),
              )}
            </section>
          </>
        )}
      </ListPage>
    </div>
  );
}
