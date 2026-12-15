import { type FormEvent, useState } from 'react';
import { type SignInError, signIn } from '../resources/editorialResource';
import { useTexts } from './texts';
import { Button, Field, Message, inputClass } from './ui';

/** E-mail and password (FR1.2). Every wrong sign-in gives the same message (FR1.3). */
export function SignInForm({ onSignedIn }: { onSignedIn: () => Promise<void> }) {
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
      <p className="m-0 text-meta font-medium text-text-muted">{text('signIn.help')}</p>
    </form>
  );
}
