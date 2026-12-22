import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnalysisText } from '../components/AnalysisText';
import {
  COVERAGE_AREAS,
  FORMATS,
  LANGUAGES,
  SECTIONS,
  type ContentOrigin,
  type Language,
} from '../domain/article';
import { useT } from '../i18n/language';
import { BodyField } from './BodyField';
import { CommonsSearch } from './CommonsSearch';
import { ContributorDialog } from './ContributorDialog';
import { fieldId, useFieldErrors } from './fieldProblems';
import { ImageUpload } from './ImageUpload';
import type {
  ArticleContent,
  ArticleListItem,
  EditorialArticle,
  EditorialContributor,
  NoHelp,
  Problem,
} from './model';
import { analysisPath } from './paths';
import { useTexts } from './texts';
import {
  Button,
  Field,
  FieldErrors,
  type FieldProps,
  Message,
  inputClass,
  textareaClass,
} from './ui';

/** The labels that an editor can choose between. The others are protected (FR3.5). */
const EDITOR_ORIGINS: ContentOrigin[] = ['editorial', 'contributor'];

interface ChoiceFieldProps<T extends string> extends Omit<FieldProps, 'children'> {
  value: T | '';
  options: readonly { value: T; label: string }[];
  /** The text for "nothing chosen". Left out when something is always chosen. */
  empty?: string;
  onChoose: (value: T | '') => void;
  testId: string;
}

function ChoiceField<T extends string>({
  value,
  options,
  empty,
  onChoose,
  testId,
  ...field
}: ChoiceFieldProps<T>) {
  return (
    <Field {...field}>
      {(control) => (
        <select
          {...control}
          value={value}
          onChange={(event) =>
            onChoose(options.find((option) => option.value === event.target.value)?.value ?? '')
          }
          className={inputClass}
          data-testid={testId}
        >
          {empty !== undefined && <option value="">{empty}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export interface ArticleFieldsProps {
  content: ArticleContent;
  onChange: (part: Partial<ArticleContent>) => void;
  slugLocked: boolean;
  problems: Problem[];
  contributors: EditorialContributor[];
  contributorsFailed: boolean;
  onContributorSaved: (contributor: EditorialContributor) => void;
  /** The articles that can be the other side. */
  articles: ArticleListItem[];
  /** The article publishes this analysis unchanged. Missing for all others. */
  analysis?: EditorialArticle['analysis'];
  /** The job wrote it, and readers are told that it is Torgny's opinion: format and label are locked. */
  isWrittenDraft: boolean;
  /** The language that a linked article must keep (translations FR1.6). Missing for all others. */
  lockedLanguage?: Language;
  /** The saved article, which search words for images are suggested from. Missing before the first save. */
  articleId?: string;
}

/** What an editor can see but not change. A problem with the field leads here. */
function LockedField({ label, name, value }: { label: string; name: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-base font-extrabold">{label}</span>
      <p
        id={fieldId(name)}
        tabIndex={-1}
        className="m-0 text-base"
        data-testid={`edit-${name}-protected`}
      >
        {value}
      </p>
    </div>
  );
}

/** The text of an analysis, to read: it is published as it was received (review FR4.3). */
export function ReceivedText({
  content,
  analysis,
}: {
  content: ArticleContent;
  analysis: NonNullable<EditorialArticle['analysis']>;
}) {
  const { text } = useTexts();
  return (
    <section
      aria-label={text('edit.text')}
      className="flex min-w-0 flex-col gap-5"
      data-testid="received-text"
    >
      <div
        id={fieldId('analysis')}
        tabIndex={-1}
        className="flex flex-col gap-2 bg-surface-muted p-4.5 text-base font-bold"
      >
        <p className="m-0">{text('edit.received', { source: analysis.sourceName })}</p>
        <Link to={analysisPath(analysis.id)} className="self-start" data-testid="to-analysis">
          {text('edit.receivedLink')}
        </Link>
      </div>
      <div lang={content.language || undefined} className="flex min-w-0 flex-col gap-4">
        <h2 className="m-0 text-4xl font-black wrap-anywhere">{content.headline}</h2>
        {content.standfirst && (
          <p className="m-0 text-ingress font-medium break-words">{content.standfirst}</p>
        )}
        <AnalysisText body={content.body} headingLevel={3} />
      </div>
    </section>
  );
}

/** Headline, standfirst and text. */
export function TextFields({ content, onChange, problems, articleId }: ArticleFieldsProps) {
  const { text } = useTexts();
  const errorsOf = useFieldErrors(problems);
  const language = content.language || undefined;
  return (
    <section aria-label={text('edit.text')} className="flex flex-col gap-5">
      <Field label={text('edit.headline')} name="headline" errors={errorsOf('headline')}>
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
      <Field label={text('edit.standfirst')} name="standfirst" errors={errorsOf('standfirst')}>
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
        articleId={articleId}
      />
    </section>
  );
}

/** Everything else about the article (FR3.1). */
export function DetailFields({
  content,
  onChange,
  slugLocked,
  problems,
  contributors,
  contributorsFailed,
  onContributorSaved,
  articles,
  analysis,
  isWrittenDraft,
  lockedLanguage,
  articleId,
}: ArticleFieldsProps) {
  const t = useT();
  const { text } = useTexts();
  const errorsOf = useFieldErrors(problems);
  const [addingContributor, setAddingContributor] = useState(false);
  const [searchingCommons, setSearchingCommons] = useState(false);
  const [altNote, setAltNote] = useState<NoHelp | undefined>();
  const sectionErrors = errorsOf('sections');
  const isProtected = isWrittenDraft || !EDITOR_ORIGINS.includes(content.origin);
  // Language, author and format come with the analysis (review FR4.3, FR4.5).
  const isOwn = analysis === undefined;

  return (
    <section aria-label={text('edit.details')} className="flex flex-col gap-5">
      {isOwn && (
        <>
          <ChoiceField
            label={text('edit.language')}
            name="language"
            hint={lockedLanguage && text('translation.languageLocked')}
            errors={errorsOf('language')}
            value={content.language}
            // Locked: only the way back is left when an earlier version brought another language.
            options={LANGUAGES.filter(
              (value) => !lockedLanguage || value === lockedLanguage || value === content.language,
            ).map((value) => ({ value, label: t(`language.${value}`) }))}
            empty={lockedLanguage && content.language ? undefined : text('edit.chooseLanguage')}
            onChoose={(language) => onChange({ language })}
            testId="edit-language"
          />
          <div className="flex flex-col gap-2.5">
            <ChoiceField
              label={text('edit.contributor')}
              name="contributor_id"
              errors={errorsOf('contributor_id')}
              value={content.contributorId}
              options={contributors.map(({ id, name }) => ({ value: id, label: name }))}
              empty={text('edit.chooseContributor')}
              onChoose={(contributorId) => onChange({ contributorId })}
              testId="edit-contributor"
            />
            {contributorsFailed && (
              <Message kind="error" testId="contributors-failed">
                {text('edit.contributorsFailed')}
              </Message>
            )}
            <Button
              onClick={() => setAddingContributor(true)}
              testId="add-contributor"
              className="self-start"
            >
              {text('edit.newContributor')}
            </Button>
          </div>
        </>
      )}
      <fieldset
        id={fieldId('sections')}
        tabIndex={-1}
        aria-describedby={sectionErrors.length > 0 ? 'sections-error' : undefined}
        className="m-0 flex flex-col gap-1.5 border-0 p-0"
      >
        <legend className="mb-1.5 p-0 text-base font-extrabold">{text('edit.sections')}</legend>
        {SECTIONS.map((section) => (
          <label key={section} className="flex min-h-9 items-center gap-2.5 text-base font-medium">
            <input
              type="checkbox"
              checked={content.sections.includes(section)}
              onChange={(event) =>
                onChange({
                  sections: SECTIONS.filter((name) =>
                    name === section ? event.target.checked : content.sections.includes(name),
                  ),
                })
              }
              className="h-5.5 w-5.5 shrink-0 accent-ink"
              data-testid={`edit-section-${section}`}
            />
            {t(`section.${section}`)}
          </label>
        ))}
        <FieldErrors id="sections-error" errors={sectionErrors} />
        <span className="text-meta font-medium text-text-muted">{text('edit.sectionsHint')}</span>
      </fieldset>
      {isWrittenDraft && (
        <LockedField
          label={text('edit.format')}
          name="format"
          value={text('edit.formatProtected', { format: t(`format.${content.format}`) })}
        />
      )}
      {isOwn && !isWrittenDraft && (
        <ChoiceField
          label={text('edit.format')}
          name="format"
          value={content.format}
          options={FORMATS.map((value) => ({ value, label: t(`format.${value}`) }))}
          // The other side belongs to the format, so another format has none.
          onChoose={(format) =>
            format &&
            onChange({
              format,
              pairedArticleId: format === 'opposing_view' ? content.pairedArticleId : '',
            })
          }
          testId="edit-format"
        />
      )}
      {content.format === 'opposing_view' && (
        <ChoiceField
          label={text('edit.pair')}
          name="paired_article_id"
          hint={text('edit.pairHint')}
          errors={errorsOf('paired_article_id')}
          value={content.pairedArticleId}
          options={articles.map(({ id, headline }) => ({ value: id, label: headline }))}
          empty={text('edit.none')}
          onChoose={(pairedArticleId) => onChange({ pairedArticleId })}
          testId="edit-pair"
        />
      )}
      <ChoiceField
        label={text('edit.coverage')}
        name="coverage_area"
        value={content.coverageArea}
        options={COVERAGE_AREAS.map((value) => ({ value, label: t(`coverage.${value}`) }))}
        empty={text('edit.none')}
        onChoose={(coverageArea) => onChange({ coverageArea })}
        testId="edit-coverage"
      />
      <Field label={text('edit.topic')} name="topic" errors={errorsOf('topic')}>
        {(control) => (
          <input
            {...control}
            value={content.topic}
            onChange={(event) => onChange({ topic: event.target.value })}
            className={inputClass}
            data-testid="edit-topic"
          />
        )}
      </Field>
      {isProtected ? (
        <LockedField
          label={text('edit.origin')}
          name="origin"
          value={text('edit.originProtected', { origin: t(`origin.${content.origin}`) })}
        />
      ) : (
        <ChoiceField
          label={text('edit.origin')}
          name="origin"
          errors={errorsOf('origin')}
          value={content.origin}
          options={EDITOR_ORIGINS.map((value) => ({ value, label: t(`origin.${value}`) }))}
          onChoose={(origin) => origin && onChange({ origin })}
          testId="edit-origin"
        />
      )}
      <Field
        label={text('edit.slug')}
        name="slug"
        hint={text(slugLocked ? 'edit.slugLocked' : 'edit.slugHint')}
        errors={errorsOf('slug')}
      >
        {(control) => (
          <input
            {...control}
            value={content.slug}
            readOnly={slugLocked}
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => onChange({ slug: event.target.value })}
            className={`${inputClass} read-only:border-disabled-border read-only:bg-surface-muted`}
            data-testid="edit-slug"
          />
        )}
      </Field>
      <ImageUpload
        label={text('edit.leadImage')}
        name="lead_image_url"
        url={content.leadImageUrl}
        // Another image, or none, has no page on Commons (commons FR3.2).
        onChange={(leadImageUrl) => onChange({ leadImageUrl, leadImageSourceUrl: '' })}
        errors={errorsOf('lead_image_url')}
        testId="lead-image"
      />
      <Button
        onClick={() => setSearchingCommons(true)}
        testId="lead-image-commons"
        className="self-start"
      >
        {text('commons.open')}
      </Button>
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
                value={content.leadImageAlt}
                onChange={(event) => onChange({ leadImageAlt: event.target.value })}
                className={inputClass}
                data-testid="edit-lead-image-alt"
              />
            )}
          </Field>
          {altNote && (
            <Message kind="info" testId="lead-image-alt-note">
              {`${text(`commons.noHelp.${altNote}`)} ${text('commons.ownAlt')}`}
            </Message>
          )}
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
          {content.leadImageSourceUrl && (
            <div className="flex flex-col gap-1.5">
              <span className="text-base font-extrabold">{text('edit.leadImageSource')}</span>
              <a
                href={content.leadImageSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-base font-medium break-all underline"
                data-testid="edit-lead-image-source"
              >
                {content.leadImageSourceUrl}
              </a>
              <Button
                onClick={() => onChange({ leadImageSourceUrl: '' })}
                testId="edit-lead-image-source-remove"
                className="self-start"
              >
                {text('edit.leadImageSourceRemove')}
              </Button>
            </div>
          )}
        </>
      )}
      {searchingCommons && (
        <CommonsSearch
          articleId={articleId}
          language={content.language}
          onClose={() => setSearchingCommons(false)}
          onPick={({ url, alt, credit, sourceUrl, noHelp }) => {
            setSearchingCommons(false);
            setAltNote(noHelp);
            onChange({
              leadImageUrl: url,
              // The old alt text describes another image.
              leadImageAlt: alt,
              leadImageCredit: credit,
              leadImageSourceUrl: sourceUrl,
            });
          }}
        />
      )}
      {addingContributor && (
        <ContributorDialog
          onClose={() => setAddingContributor(false)}
          onSaved={(contributor) => {
            setAddingContributor(false);
            onContributorSaved(contributor);
          }}
        />
      )}
    </section>
  );
}
