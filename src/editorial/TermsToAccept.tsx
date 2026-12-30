import { useEffect, useRef, useState } from 'react';
import { CONTACT_EMAIL } from '../app/contact';
import { LinkedText } from '../components/TextPage';
import { CONTRIBUTOR_TERMS_VERSION, contributorTerms } from '../domain/contributorTerms';
import { useLanguage } from '../i18n/language';
import { acceptTerms } from '../resources/editorialResource';
import type { Person, TermsToAccept as Terms } from './contributorModel';
import { Dialog } from './Dialog';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Message, PageTitle } from './ui';

export interface TermsToAcceptProps {
  person: Extract<Person, { role: 'contributor' }>;
  /** Goes back to the page that the terms cover. Left out when they are alone, at sign-in. */
  onBack?: () => void;
}

/** The terms, which the person accepts before writing anything (US1.6). Signing out changes nothing. */
export function TermsToAccept({ person, onBack }: TermsToAcceptProps) {
  const { terms, contributorId, language: ownLanguage } = person;
  return (
    terms && <Accepting key={terms.version} {...{ terms, contributorId, ownLanguage, onBack }} />
  );
}

interface AcceptingProps extends Pick<TermsToAcceptProps, 'onBack'> {
  terms: Terms;
  contributorId: string;
  ownLanguage: 'sv' | 'en';
}

function Accepting({ terms, contributorId, ownLanguage, onBack }: AcceptingProps) {
  const { language, setLanguage, formatDate } = useLanguage();
  const { text } = useTexts();
  const { run, recheck, signOut } = useSession();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  /** The page is older than the database: what it shows is not what would be accepted (entry BR1.3). */
  const [isOld, setIsOld] = useState(terms.version !== CONTRIBUTOR_TERMS_VERSION);

  const { first } = terms;
  useEffect(() => {
    // The first time in the language that the person was invited in. It can be changed at the top.
    if (first) setLanguage(ownLanguage);
  }, [first, ownLanguage, setLanguage]);

  const start = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // To be read from the top. A dialog does this by itself.
    start.current?.focus();
  }, []);
  const old = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The button that was used is gone.
    if (isOld) old.current?.focus();
  }, [isOld]);

  const accept = async () => {
    if (working) return;
    setWorking(true);
    setFailed(false);
    const result = await run(acceptTerms(contributorId, terms.version));
    if (result.ok && result.data === 'newer_version') setIsOld(true);
    else {
      // Also without an answer: it may have been saved all the same. If it was, nothing here is left.
      if (result.ok || result.error === 'network') await recheck();
      setFailed(true);
    }
    setWorking(false);
  };

  const Heading = onBack ? 'h3' : 'h2';
  const title = text(first ? 'terms.firstTitle' : 'terms.changedTitle');
  const leave = (
    <Button onClick={signOut} testId="terms-sign-out">
      {text('signOut.button')}
    </Button>
  );

  const content = isOld ? (
    <div
      ref={old}
      tabIndex={-1}
      className="flex flex-col gap-4.5 focus:outline-none"
      data-testid="terms-old"
    >
      <Message kind="error" testId="terms-old-text">
        {onBack && <p className="m-0 mb-3">{text('terms.copyFirst')}</p>}
        <p className="m-0">{text('terms.newer')}</p>
      </Message>
      <p className="m-0 text-md font-medium">
        {text('terms.stillWrong')}{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="wrap-anywhere">
          {CONTACT_EMAIL}
        </a>
      </p>
      <div className="flex flex-wrap gap-3">
        {onBack && (
          <Button onClick={onBack} testId="terms-back">
            {text('terms.back')}
          </Button>
        )}
        <Button look="primary" onClick={() => window.location.reload()} testId="terms-reload">
          {text('terms.reload')}
        </Button>
        {leave}
      </div>
    </div>
  ) : (
    <>
      <p className="m-0 text-md font-medium">
        {text(first ? 'terms.firstText' : 'terms.changedText')}
        {onBack && ` ${text('terms.textKept')}`}
      </p>
      {contributorTerms(language, formatDate).sections.map(({ heading, text: words, points }) => (
        <section key={heading} className="flex flex-col gap-2">
          <Heading className="m-0 text-xl font-black">{heading}</Heading>
          {words && (
            <p className="m-0 text-md font-medium">
              <LinkedText text={words} />
            </p>
          )}
          {points && (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-6 text-md font-medium">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {failed && (
        <Message kind="error" testId="terms-failed">
          {text('password.failed')}
        </Message>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          look="primary"
          aria-disabled={working}
          onClick={() => void accept()}
          testId="terms-accept"
        >
          {text(working ? 'edit.saving' : 'terms.accept')}
        </Button>
        {leave}
      </div>
    </>
  );

  if (onBack) {
    return (
      <Dialog title={title} covering startAtTitle testId="terms-dialog">
        {content}
      </Dialog>
    );
  }
  return (
    <div
      className="mx-auto flex w-full max-w-160 flex-col gap-4.5 py-6"
      data-testid="terms-at-sign-in"
    >
      <div ref={start} tabIndex={-1} className="focus:outline-none">
        <PageTitle>{title}</PageTitle>
      </div>
      {content}
    </div>
  );
}
