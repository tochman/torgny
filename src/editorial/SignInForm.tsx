import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { type SignInError, signIn } from '../resources/editorialResource';
import { PASSWORD_PATH } from './paths';
import { useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

export interface SignInFormProps {
  onSignedIn: () => Promise<void>;
  /** It covers a page with something that may not be saved, which must stay open. */
  covering?: boolean;
}

/** E-mail and password (FR1.2). Every wrong sign-in gives the same message (FR1.3). */
export function SignInForm({ onSignedIn, covering = false }: SignInFormProps) {
  const { text } = useTexts();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<SignInError | null>(null);
  const [working, setWorking] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setWorking(true);
    setError(null);
    const result = await signIn(email, password);
    if (result.ok) {
      setPassword('');
      await onSignedIn();
    } else {
      setError(result.error);
    }
    setWorking(false);
  };

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4.5"
      data-testid="sign-in-form"
    >
      {error && (
        <Message kind="error" testId="sign-in-error">
          {text(`signIn.${error}`)}
        </Message>
      )}
      <Field label={text('signIn.email')}>
        {(control) => (
          <input
            {...control}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            data-testid="sign-in-email"
          />
        )}
      </Field>
      <Field label={text('signIn.password')}>
        {(control) => (
          <input
            {...control}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
            data-testid="sign-in-password"
          />
        )}
      </Field>
      <Button
        type="submit"
        look="primary"
        disabled={working}
        testId="sign-in-submit"
        className="self-start"
      >
        {working ? text('signIn.working') : text('signIn.submit')}
      </Button>
      {/* With an empty code, so that a link that was opened in this tab before is forgotten. */}
      <Link
        to={`${PASSWORD_PATH}#kod=`}
        target={covering ? '_blank' : undefined}
        className="self-start text-base font-bold"
        data-testid="forgotten-password"
      >
        {text(covering ? 'signIn.forgottenNewTab' : 'signIn.forgotten')}
      </Link>
    </form>
  );
}
