// What stops a publication, for an immediate answer beside each field (FR5.3, FR7.1). The database
// makes the same check, with the same field names, reasons and order, and decides (FR7.2).
import { isLinkAddress } from '../domain/articleBody';
import type { ArticleContent, Problem } from './model';

const isBlank = (text: string) => text.trim() === '';

/** A page on Torgny or https, but not "//host". The same as editorial.is_image_address. */
export function isImageAddress(address: string): boolean {
  return /^(https:\/\/|\/)[^\s/\\"<>][^\s\\"<>]*$/.test(address);
}

/** The same as editorial.body_problems. */
function bodyProblems(body: string): Omit<Problem, 'field'>[] {
  return body.split(/\n\s*\n/).flatMap((part) => {
    const block = part.trim();
    const found: Omit<Problem, 'field'>[] = [];
    const image = /^!\[([^\]]*)\]\(([^\s)]+)\)/.exec(block);
    if (block.startsWith('![') && (!image || !isImageAddress(image[2] ?? ''))) {
      found.push({ reason: 'image_invalid', detail: block.slice(0, 100) });
    } else if (image && isBlank(image[1] ?? '')) {
      found.push({ reason: 'image_alt_missing', detail: image[2] });
    }

    const rest = block.replace(/^!\[[^\]]*\]\([^)]*\)/, '').replace(/\s*\n\s*/g, ' ');
    const misplaced = /!\[[^\]]*\]\([^)]*\)/.exec(rest);
    if (misplaced) found.push({ reason: 'image_misplaced', detail: misplaced[0] });

    const links = rest
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .matchAll(/\[([^[\]]+)\]\(((?:[^()]|\([^()]*\))*)\)/g);
    for (const [, , address = ''] of links) {
      if (!isLinkAddress(address)) {
        found.push({ reason: 'link_invalid', detail: address.slice(0, 100) });
      }
    }
    return found;
  });
}

const PICTURE_FILE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|webp)$/;

/**
 * Contributors' pictures that are not this article's own (pictures BR2.6). The same as
 * editorial.foreign_pictures.
 */
function foreignPictures(addresses: string[], articleId: string): Omit<Problem, 'field'>[] {
  const own = `/bilder/${articleId}/`;
  return [...new Set(addresses)]
    .filter((address) => address.startsWith('/bilder/'))
    .filter((address) => !address.startsWith(own) || !PICTURE_FILE.test(address.slice(own.length)))
    .sort()
    .map((address) => ({ reason: 'image_belongs_elsewhere', detail: address.slice(0, 100) }));
}
const picturesIn = (body: string): string[] =>
  body.split(/\n\s*\n/).flatMap((block) => /^\s*!\[[^\]]*\]\(([^\s)]+)\)/.exec(block)?.[1] ?? []);

/**
 * Everything that stops a publication, all at once. Empty when the article can be published. In one
 * that publishes an analysis, the text and the author are the source's and are not checked (review
 * FR4.3, FR4.5). Whether the analysis is selected is only for the database to say (review FR4.2).
 */
export function publishProblems(
  content: ArticleContent,
  isAnalysis = false,
  /** Left out for one that is not saved, which has no pictures from a contributor. */
  articleId = '',
): Problem[] {
  const problems: Problem[] = [];
  const missing = (field: string, isMissing: boolean) => {
    if (isMissing) problems.push({ field, reason: 'missing' });
  };
  if (!isAnalysis) {
    missing('headline', isBlank(content.headline));
    missing('body', isBlank(content.body));
    problems.push(
      ...[
        ...bodyProblems(content.body),
        ...foreignPictures(picturesIn(content.body), articleId),
      ].map((problem) => ({ field: 'body', ...problem })),
    );
  }
  missing('language', content.language === '');
  missing('contributor_id', !isAnalysis && content.contributorId === '');
  missing('sections', content.sections.length === 0);
  const leadImage = content.leadImageUrl.trim();
  if (leadImage && !isImageAddress(leadImage)) {
    problems.push({
      field: 'lead_image_url',
      reason: 'image_invalid',
      detail: leadImage.slice(0, 100),
    });
  }
  problems.push(
    ...foreignPictures([leadImage], articleId).map((problem) => ({
      field: 'lead_image_url',
      ...problem,
    })),
  );
  missing('lead_image_alt', leadImage !== '' && isBlank(content.leadImageAlt));
  return problems;
}

/**
 * Images without a photo credit: pointed out, but no hindrance (FR5.3). The text of an analysis is
 * shown without its images.
 */
export function imagesWithoutCredit(content: ArticleContent, isAnalysis = false): number {
  const parts = isAnalysis ? [] : content.body.split(/\n\s*\n/);
  const inBody = parts.filter((part) => {
    const block = part.trim();
    return /^!\[[^\]]*\]\([^\s)]+\)/.test(block) && isBlank(block.split('|')[1] ?? '');
  }).length;
  return inBody + (content.leadImageUrl !== '' && isBlank(content.leadImageCredit) ? 1 : 0);
}
