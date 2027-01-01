// What a contributor writes: the headline, the standfirst, the text and the lead image. Also for a change to a published
// text, where editors can adjust the same (US-0211).
import { BodyField } from './BodyField';
import type { ChangeContent } from './changeModel';
import { ImageUpload, type StoreImage } from './ImageUpload';
import { useTexts } from './texts';
import { Field, inputClass, textareaClass } from './ui';

export interface TextFieldsProps {
  content: ChangeContent;
  onChange: (part: Partial<ChangeContent>) => void;
  /** The text's language, for the browser's spelling check. */
  language?: string;
  errorsOf: (field: string) => string[];
  /** Where a contributor's pictures go. Left out for editors, whose pictures are Torgny's own. */
  store?: StoreImage;
}

export function TextFields({ content, onChange, language, errorsOf, store }: TextFieldsProps) {
  const { text } = useTexts();
  return (
    <>
      <Field
        label={text('edit.headline')}
        name="headline"
        hint={text('edit.headlineLimit')}
        errors={errorsOf('headline')}
      >
        {(control) => (
          <input
            {...control}
            lang={language}
            value={content.headline}
            onChange={(event) => onChange({ headline: event.target.value })}
            className={`${inputClass} h-14 text-2xl font-black`}
            data-testid="edit-headline"
          />
        )}
      </Field>
      <Field
        label={text('edit.standfirst')}
        name="standfirst"
        hint={text('edit.standfirstLimit')}
        errors={errorsOf('standfirst')}
      >
        {(control) => (
          <textarea
            {...control}
            lang={language}
            rows={3}
            value={content.standfirst}
            onChange={(event) => onChange({ standfirst: event.target.value })}
            className={textareaClass}
            data-testid="edit-standfirst"
          />
        )}
      </Field>
      <BodyField
        value={content.body}
        onChange={(body) => onChange({ body })}
        language={language}
        errors={errorsOf('body')}
        store={store}
      />
      <ImageUpload
        label={text('edit.leadImage')}
        store={store}
        name="lead_image_url"
        url={content.leadImageUrl}
        // What is said about a picture goes with it.
        onChange={(leadImageUrl) =>
          onChange(
            leadImageUrl
              ? { leadImageUrl }
              : { leadImageUrl, leadImageAlt: '', leadImageCredit: '' },
          )
        }
        errors={errorsOf('lead_image_url')}
        testId="lead-image"
      />
      {content.leadImageUrl && (
        <>
          <Field
            label={text('edit.leadImageAlt')}
            name="lead_image_alt"
            hint={text('edit.altHint')}
            errors={errorsOf('lead_image_alt')}
          >
            {(control) => (
              <input
                {...control}
                lang={language}
                value={content.leadImageAlt}
                onChange={(event) => onChange({ leadImageAlt: event.target.value })}
                className={inputClass}
                data-testid="edit-lead-image-alt"
              />
            )}
          </Field>
          <Field
            label={text('edit.leadImageCredit')}
            name="lead_image_credit"
            hint={text('edit.creditHint')}
            errors={errorsOf('lead_image_credit')}
          >
            {(control) => (
              <input
                {...control}
                value={content.leadImageCredit}
                onChange={(event) => onChange({ leadImageCredit: event.target.value })}
                className={inputClass}
                data-testid="edit-lead-image-credit"
              />
            )}
          </Field>
        </>
      )}
    </>
  );
}
