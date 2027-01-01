import { type ChangeEvent, useState } from 'react';
import { type Result, err } from '../domain/article';
import { uploadImage } from '../resources/editorialResource';
import { IMAGE_TYPES, type ImageFileError, prepareImage } from './imageFile';
import { ToolPicture } from './PrivatePictures';
import { useSession } from './sessionContext';
import { useTexts } from './texts';
import { Button, Field, Message } from './ui';

/** Why a prepared picture was not stored. Each has its words in texts.ts. */
export type StoreError = 'failed' | 'text_full' | 'day_full' | 'state_changed' | 'not_saved';
/** Stores a prepared picture and gives its address. */
export type StoreImage = (picture: Blob) => Promise<Result<string, StoreError>>;

export interface ImageUploadProps {
  label: string;
  /** Where the picture is stored. Left out for Torgny's own pictures, which everybody can open. */
  store?: StoreImage;
  /** The name that problems use for this field. */
  name?: string;
  /** The address of the stored image; empty when there is none. */
  url: string;
  onChange: (url: string) => void;
  errors?: string[];
  testId: string;
}

/** Chooses, prepares and uploads an image, and shows it (FR5.1, FR5.2). */
export function ImageUpload({
  label,
  store,
  name,
  url,
  onChange,
  errors,
  testId,
}: ImageUploadProps) {
  const { text } = useTexts();
  const { run } = useSession();
  const [status, setStatus] = useState<'idle' | 'working' | 'ready'>('idle');
  const [error, setError] = useState<ImageFileError | StoreError | null>(null);

  const storeOwn: StoreImage = async (picture) => {
    const result = await run(uploadImage(picture));
    return result.ok ? result : err('failed');
  };

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.target;
    const file = field.files?.[0];
    if (!file) return;
    setStatus('working');
    setError(null);
    const prepared = await prepareImage(file);
    const stored = prepared.ok ? await (store ?? storeOwn)(prepared.data) : prepared;
    // So that the same file can be chosen again after a failure.
    field.value = '';
    if (stored.ok) {
      onChange(stored.data);
      setStatus('ready');
      return;
    }
    setStatus('idle');
    setError(stored.error);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <Field
        label={label}
        name={name}
        // The limits are for contributors' own pictures (US-0214 FR4.3).
        hint={store ? `${text('image.fileHint')} ${text('image.limits')}` : text('image.fileHint')}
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
          <ToolPicture
            src={url}
            alt=""
            className="max-h-40 min-h-10 max-w-full min-w-10 border-2 border-border bg-surface-muted object-contain"
            testId={`${testId}-shown`}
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
