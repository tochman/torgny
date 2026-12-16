// Checks what a source's feed says before anything is stored (FR2.3, FR2.4). The format is the one in
// "The feed" in the requirements for US-0710. Fields that Torgny does not know are dropped. A fault
// names the field and never quotes the content, since faults are shown to editors and logged (NFR3).

export const SCHEMA_VERSION = 1;

const ID = /^[A-Za-z0-9][A-Za-z0-9-]{0,199}$/;
const VERSION = /^[0-9a-f]{16}$/;
const WEB_ADDRESS = /^https?:\/\/[^\s/\\"<>][^\s\\"<>]*$/i;

export const isAnalysisId = (value: unknown): value is string =>
  typeof value === 'string' && ID.test(value);
export const isVersion = (value: unknown): value is string =>
  typeof value === 'string' && VERSION.test(value);

export type FeedStatus = 'published' | 'withdrawn';
export type Confidence = 'high' | 'medium' | 'low';

/** One analysis in the index, as far as Torgny needs it to choose what to fetch. */
export interface IndexEntry {
  id: string;
  version: string;
  status: FeedStatus;
  /** Whether there is text in Swedish or English (FR2.3). */
  hasText: boolean;
}

export interface FeedIndex {
  entries: IndexEntry[];
  /** Entries that cannot be used. Without a valid id, `id` is the entry's place: `#3`. */
  faults: { id: string; field: string }[];
}

export interface FeedText {
  title: string;
  summary: string | null;
  pageUrl: string;
  body: string | null;
}

export interface FeedFinding {
  statement: string;
  confidence: Confidence;
  /** As the source gave it, also when malformed. Without a name, `source` is empty (review FR3.1). */
  evidence: { source: string; excerpt: string | null; url: string | null }[];
}

export interface FeedSpecialist {
  role: string;
  summary: string | null;
  confidence: Confidence;
  findings: FeedFinding[];
  openQuestions: string[];
}

/** An analysis's file. What the source did not give is null, and never filled in (FR3.2). */
export interface FeedAnalysis {
  id: string;
  version: string;
  status: FeedStatus;
  type: string;
  publishedOn: string;
  changedOn: string;
  covers: { start: string; end: string } | null;
  languages: { sv: FeedText | null; en: FeedText | null };
  /** As the source gave them, also when malformed. Without an id, `id` is empty (review FR3.1). */
  documents: { id: string; title: string | null; url: string | null }[];
  evidence: { status: 'available'; specialists: FeedSpecialist[] } | { status: 'not-available' };
  changes: { on: string; kind: 'corrected' | 'withdrawn'; reason: string }[];
}

/** The content does not have the agreed format. The message is the name of the field. */
export class FeedFormatError extends Error {
  constructor(field: string) {
    super(field);
    this.name = 'FeedFormatError';
  }
}

type Row = Record<string, unknown>;

/** A field and its name, so that a fault can say where it is. */
interface Field {
  value: unknown;
  name: string;
}

function fail(field: Field): never {
  throw new FeedFormatError(field.name);
}

function row(field: Field): Row {
  if (typeof field.value !== 'object' || field.value === null || Array.isArray(field.value))
    fail(field);
  return field.value as Row;
}

/** Reads the fields of one object by name. */
function fieldsOf(field: Field): (key: string) => Field {
  const values = row(field);
  return (key) => ({
    value: Object.hasOwn(values, key) ? values[key] : undefined,
    name: field.name ? `${field.name}.${key}` : key,
  });
}

function list<T>(field: Field, read: (item: Field) => T): T[] {
  if (!Array.isArray(field.value)) fail(field);
  return (field.value as unknown[]).map((value, index) =>
    read({ value, name: `${field.name}[${index}]` }),
  );
}

function nullable<T>(field: Field, read: (field: Field) => T): T | null {
  return field.value === null || field.value === undefined ? null : read(field);
}

/** Any text. The database can store neither a null character nor half a character. */
function anyText(field: Field): string {
  const { value } = field;
  if (typeof value !== 'string' || value.includes('\0') || /\p{Cs}/u.test(value)) fail(field);
  return value as string;
}

function text(field: Field): string {
  const value = anyText(field);
  return value.trim() === '' ? fail(field) : value;
}

/** Text that may be missing. Blank is missing. */
function optionalText(field: Field): string | null {
  const value = nullable(field, anyText);
  return value === null || value.trim() === '' ? null : value;
}

/**
 * What the source gave in a reference, kept as it is also when it is malformed: one faulty reference
 * must not stop the whole analysis (review FR3.1). Text is kept as it is and anything else as its
 * JSON text. A character that the database cannot store becomes U+FFFD. Blank is missing.
 */
function supplied(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const given = typeof value === 'string' ? value : JSON.stringify(value);
  return given.trim() === '' ? null : given.replace(/\0|\p{Cs}/gu, '\uFFFD');
}

/** The parts of a reference by name. One that is not an object at all is kept as its address. */
function referenceParts({ value }: Field): (key: string) => string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return (key) => (key === 'url' ? supplied(value) : null);
  return (key) => (Object.hasOwn(value, key) ? supplied((value as Row)[key]) : null);
}

function oneOf<T extends string>(field: Field, values: readonly T[]): T {
  return values.find((value) => value === field.value) ?? fail(field);
}

function date(field: Field): string {
  const { value } = field;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fail(field);
  const time = new Date(`${value}T00:00:00Z`);
  // 30 February is moved to March by JavaScript.
  if (Number.isNaN(time.getTime()) || time.toISOString().slice(0, 10) !== value) fail(field);
  return value;
}

function webAddress(field: Field): string {
  const value = anyText(field);
  return WEB_ADDRESS.test(value) ? value : fail(field);
}

function flag(field: Field): boolean {
  return typeof field.value === 'boolean' ? field.value : fail(field);
}

const STATUSES = ['published', 'withdrawn'] as const;
const CONFIDENCES = ['high', 'medium', 'low'] as const;

function identity(of: (key: string) => Field): Pick<IndexEntry, 'id' | 'version' | 'status'> {
  const id = of('id');
  const version = of('version');
  return {
    id: isAnalysisId(id.value) ? id.value : fail(id),
    version: isVersion(version.value) ? version.value : fail(version),
    status: oneOf(of('status'), STATUSES),
  };
}

function checkSchemaVersion(of: (key: string) => Field) {
  const version = of('schemaVersion');
  if (version.value !== SCHEMA_VERSION) fail(version);
}

/**
 * Reads the index entry by entry, so that one that is wrong does not stop the others (FR2.6).
 * Throws when the index itself is wrong.
 */
export function readIndex(value: unknown): FeedIndex {
  const of = fieldsOf({ value, name: '' });
  checkSchemaVersion(of);
  const articles = of('articles');
  const entries = new Map<string, IndexEntry>();
  const faults = new Map<string, string>();

  list(articles, (item) => item).forEach((item, index) => {
    try {
      const entryOf = fieldsOf({ value: item.value, name: '' });
      const body = fieldsOf(entryOf('hasBody'));
      const entry: IndexEntry = {
        ...identity(entryOf),
        hasText: flag(body('sv')) || flag(body('en')),
      };
      const before = entries.get(entry.id);
      // The same id with two versions: nobody can tell which one is right.
      if (before && before.version !== entry.version) throw new FeedFormatError('version');
      entries.set(entry.id, entry);
    } catch (error) {
      if (!(error instanceof FeedFormatError)) throw error;
      const id = (item.value as Row | null)?.['id'];
      faults.set(isAnalysisId(id) ? id : `#${index + 1}`, error.message || 'entry');
    }
  });
  return {
    entries: [...entries.values()].filter((entry) => !faults.has(entry.id)),
    faults: [...faults].map(([id, field]) => ({ id, field })),
  };
}

function languageText(field: Field): FeedText {
  const of = fieldsOf(field);
  return {
    title: text(of('title')),
    summary: optionalText(of('summary')),
    pageUrl: webAddress(of('pageUrl')),
    body: optionalText(of('body')),
  };
}

function finding(field: Field): FeedFinding {
  const of = fieldsOf(field);
  return {
    statement: text(of('statement')),
    confidence: oneOf(of('confidence'), CONFIDENCES),
    evidence: list(of('evidence'), (item) => {
      const part = referenceParts(item);
      return { source: part('source') ?? '', excerpt: part('excerpt'), url: part('url') };
    }),
  };
}

function specialist(field: Field): FeedSpecialist {
  const of = fieldsOf(field);
  return {
    role: text(of('role')),
    summary: optionalText(of('summary')),
    confidence: oneOf(of('confidence'), CONFIDENCES),
    findings: list(of('findings'), finding),
    openQuestions: list(of('openQuestions'), text),
  };
}

/** Reads an analysis's file. Throws a FeedFormatError that names the first field that is wrong. */
export function readAnalysis(value: unknown): FeedAnalysis {
  const of = fieldsOf({ value, name: '' });
  checkSchemaVersion(of);
  const base = identity(of);
  // The label that editors see says that the analysis is made with AI. It must be true (FR5.2).
  if (of('aiGenerated').value !== true) fail(of('aiGenerated'));
  const languages = fieldsOf(of('languages'));
  const evidence = fieldsOf(of('evidence'));
  const status = oneOf(evidence('status'), ['available', 'not-available'] as const);

  return {
    ...base,
    type: text(of('type')),
    publishedOn: date(of('publishedOn')),
    changedOn: date(of('changedOn')),
    covers: nullable(of('covers'), (field) => {
      const period = fieldsOf(field);
      return { start: date(period('start')), end: date(period('end')) };
    }),
    languages: {
      sv: nullable(languages('sv'), languageText),
      en: nullable(languages('en'), languageText),
    },
    documents: list(of('documents'), (field) => {
      const part = referenceParts(field);
      return { id: part('id') ?? '', title: part('title'), url: part('url') };
    }),
    evidence:
      status === 'available'
        ? { status, specialists: list(evidence('specialists'), specialist) }
        : { status },
    changes: list(of('changes'), (field) => {
      const change = fieldsOf(field);
      return {
        on: date(change('on')),
        kind: oneOf(change('kind'), ['corrected', 'withdrawn'] as const),
        reason: text(change('reason')),
      };
    }),
  };
}

/** Whether an analysis can be read in Swedish or English (FR2.3). */
export function hasText({ languages }: FeedAnalysis): boolean {
  return languages.sv?.body != null || languages.en?.body != null;
}
