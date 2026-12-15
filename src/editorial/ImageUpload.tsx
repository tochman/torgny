import { type ChangeEvent, useState } from 'react';
import { uploadImage } from '../resources/editorialResource';
import { IMAGE_TYPES, type ImageFileError, prepareImage } from './imageFile';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Field, Message } from './ui';

export interface ImageUploadProps {
  label: string;
  /** The name that problems use for this field. */
  name?: string;
  /** The address of the stored image; empty when there is none. */
  url: string;
  onChange: (url: string) => void;
  errors?: string[];
  testId: string;
}

/** Chooses, prepares and uploads an image, and shows it (FR5.1, FR5.2). */
export function ImageUpload({ label, name, url, onChange, errors, testId }: ImageUploadProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [status, setStatus] = useState<'idle' | 'working' | 'ready'>('idle');
  const [error, setError] = useState<ImageFileError | 'failed' | null>(null);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.target;
    const file = field.files?.[0];
    if (!file) return;
    setStatus('working');
    setError(null);
    const prepared = await prepareImage(file);
    const stored = prepared.ok ? await run(uploadImage(prepared.data)) : prepared;
    // So that the same file can be chosen again after a failure.
    field.value = '';
    if (stored.ok) {
      onChange(stored.data);
      setStatus('ready');
      return;
    }
    setStatus('idle');
    setError(prepared.ok ? 'failed' : prepared.error);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Field
        label={label}
        name={name}
        hint={text('image.fileHint')}
        errors={[...(error ? [text(`image.${error}`)] : []), ...(errors ?? [])]}
      >
        {(control) => (
          <input
            {...control}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            disabled={status === 'working'}
            onChange={(event) => void choose(event)}
            className="w-full border-2 border-ink bg-paper p-1.5 text-base font-medium file:mr-3 file:min-h-9 file:cursor-pointer file:border-0 file:bg-ink file:px-3.5 file:font-sans file:text-base file:font-bold file:text-paper"
            data-testid={testId}
          />
        )}
      </Field>
      {status !== 'idle' && (
        <Message kind="info" testId={`${testId}-status`}>
          {text(status === 'working' ? 'image.working' : 'image.ready')}
        </Message>
      )}
      {url && (
        <div className="flex flex-wrap items-end gap-3">
          <img
            src={url}
            alt=""
            className="max-h-40 max-w-full border-2 border-border bg-surface-muted object-contain"
            data-testid={`${testId}-shown`}
          />
          <Button
            onClick={() => {
              onChange('');
              setStatus('idle');
            }}
            testId={`${testId}-remove`}
          >
            {text('image.remove')}
          </Button>
        </div>
      )}
    </div>
  );
}
