/// <reference types="cypress" />

// A stand-in for what the editor tool uses in Supabase: sign-in, the editorial_* functions and
// image upload. It remembers what is saved within one test, so the tool behaves as it does with
// the database. It does not check who may do what or what can be published: the database tests do.
import { SITE } from '../fixtures/site.ts';

type Row = Record<string, unknown>;

export const EDITOR = {
  email: 'anna@example.org',
  password: 'ett långt lösenord',
  name: 'Anna Ek',
};

export interface EditorialStub {
  /** Every call of a function, with its arguments. */
  calls: { name: string; args: Row }[];
  /** The stored images, as the browser sent them. */
  uploads: string[];
  /** Makes every later request answer as if the session had ended. */
  endSession: () => void;
  /** Makes it look as if somebody else has saved the article. */
  saveAsSomebodyElse: (id: string) => void;
}

const NOW = '2026-12-15T12:00:00+00:00';

const FIRST_ARTICLE: Row = {
  id: 'a0000000-0000-4000-8000-000000000001',
  revision: 1,
  state: 'published',
  has_changes: false,
  published_at: '2026-12-01T07:00:00+00:00',
  slug: 'europas-energipolitik',
  slug_locked: true,
  language: 'sv',
  headline: 'Europas energipolitik kräver nya prioriteringar',
  standfirst: 'Klimatmål och konkurrenskraft måste gå hand i hand.',
  body: 'Första stycket.\n\n## En mellanrubrik\n\nAndra stycket.',
  format: 'analysis',
  sections: ['analys', 'eu'],
  coverage_area: 'europa',
  topic: 'Energi',
  contributor_id: SITE.contributors[0]?.id,
  origin: 'contributor',
  paired_article_id: null,
  lead_image_url: '/images/sample/turbines.webp',
  lead_image_alt: 'Vindkraftverk',
  lead_image_credit: null,
  created_at: NOW,
  created_by: null,
  saved_at: NOW,
  saved_by: EDITOR.name,
  released_at: NOW,
  released_by: EDITOR.name,
};

const base64 = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');

/** A token that only looks like one; nothing here checks it. */
const TOKEN = `${base64({ alg: 'none' })}.${base64({ sub: 'u-1', role: 'authenticated', exp: 4102444800 })}.x`;

Cypress.Commands.add('stubEditorial', () => {
  let signedOut = false;
  const articles = new Map<string, Row>([[FIRST_ARTICLE.id as string, { ...FIRST_ARTICLE }]]);
  const contributors: Row[] = SITE.contributors.map((row) => ({ ...row, updated_at: NOW }));
  const stub: EditorialStub = {
    calls: [],
    uploads: [],
    endSession: () => {
      signedOut = true;
    },
    saveAsSomebodyElse: (id) => {
      const row = articles.get(id);
      if (row)
        articles.set(id, { ...row, revision: Number(row.revision) + 1, saved_by: 'Erik Lund' });
    },
  };

  const change = (args: Row, part: (row: Row) => Row) => {
    const row = articles.get(args.p_id as string);
    if (!row) return { outcome: 'not_found' };
    if (row.revision !== args.p_revision) {
      return { outcome: 'conflict', changed_at: NOW, changed_by: row.saved_by };
    }
    const next: Row = { ...row, ...part(row), revision: Number(row.revision) + 1 };
    articles.set(row.id as string, next);
    return { outcome: 'done', article: next };
  };

  const functions: Record<string, (args: Row) => unknown> = {
    editorial_me: () => EDITOR.name,
    editorial_list: () =>
      [...articles.values()].reverse().map((row) => ({
        ...row,
        contributor_name: contributors.find(({ id }) => id === row.contributor_id)?.name ?? null,
        changed_at: row.saved_at,
      })),
    editorial_get: (args) => articles.get(args.p_id as string) ?? null,
    editorial_contributors: () => contributors,
    editorial_save: (args) => {
      const id = args.p_id as string;
      const content = { ...(args.p_article as Row) };
      delete content.slug_proposed;
      if (!articles.has(id)) {
        articles.set(id, {
          ...FIRST_ARTICLE,
          id,
          revision: args.p_revision,
          state: 'draft',
          published_at: null,
          slug_locked: false,
          released_at: null,
          released_by: null,
          created_by: EDITOR.name,
        });
      }
      const answer = change(args, (row) => ({ ...content, has_changes: row.state !== 'draft' }));
      return answer.outcome === 'done' ? { ...answer, outcome: 'saved' } : answer;
    },
    editorial_publish: (args) =>
      change(args, (row) => {
        const part: Row = { released_at: NOW, released_by: EDITOR.name };
        if (args.p_action !== 'reschedule') part.has_changes = false;
        if (args.p_action === 'publish') {
          return { ...part, state: 'published', published_at: NOW, slug_locked: true };
        }
        if (args.p_action === 'update') return { ...part, state: row.state };
        return { ...part, state: 'scheduled', published_at: args.p_publish_at };
      }),
    editorial_unpublish: (args) =>
      change(args, () => ({ state: 'draft', published_at: null, has_changes: false })),
    editorial_save_contributor: (args) => {
      const contributor = { ...(args.p_contributor as Row), id: args.p_id, updated_at: NOW };
      contributors.push(contributor);
      return { outcome: 'saved', contributor };
    },
  };

  cy.intercept('POST', '**/auth/v1/token*', (req) => {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as Row;
    if (body.email !== EDITOR.email || body.password !== EDITOR.password) {
      req.reply({
        statusCode: 400,
        body: { code: 'invalid_credentials', msg: 'Invalid login credentials' },
      });
      return;
    }
    signedOut = false;
    req.reply({
      access_token: TOKEN,
      refresh_token: 'refresh',
      token_type: 'bearer',
      expires_in: 3600,
      user: {
        id: 'u-1',
        aud: 'authenticated',
        email: EDITOR.email,
        app_metadata: {},
        user_metadata: {},
        created_at: NOW,
      },
    });
  }).as('signIn');
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204, body: '' });

  cy.intercept('POST', '**/rest/v1/rpc/*', (req) => {
    const name = new URL(req.url).pathname.split('/').pop() ?? '';
    const args = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body) as Row;
    stub.calls.push({ name, args });
    if (signedOut) {
      req.reply({ statusCode: 401, body: { code: 'PGRST303', message: 'JWT expired' } });
      return;
    }
    const answer = functions[name];
    if (answer)
      req.reply({
        statusCode: 200,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(answer(args)),
      });
    else
      req.reply({
        statusCode: 404,
        body: { code: 'PGRST202', message: `No stand-in for ${name}` },
      });
  }).as('editorial');

  cy.intercept('POST', '**/storage/v1/object/images/*', (req) => {
    const body = req.body as string | ArrayBuffer;
    stub.uploads.push(typeof body === 'string' ? body : new TextDecoder('latin1').decode(body));
    req.reply({ Key: 'images/x', Id: 'x' });
  }).as('upload');
  cy.intercept('GET', '**/storage/v1/object/public/images/*', {
    fixture: '../../public/images/sample/turbines.webp,null',
    headers: { 'content-type': 'image/webp', 'access-control-allow-origin': '*' },
  });

  return cy.wrap(stub, { log: false });
});

/** Signs in with the form that is on the page. */
Cypress.Commands.add('signInAsEditor', () => {
  cy.get('[data-testid="sign-in-email"]').type(EDITOR.email);
  cy.get('[data-testid="sign-in-password"]').type(EDITOR.password, { log: false });
  cy.get('[data-testid="sign-in-submit"]').click();
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Stands in for Supabase's sign-in, editorial functions and file storage. */
      stubEditorial(): Chainable<EditorialStub>;
      signInAsEditor(): Chainable<void>;
    }
  }
}
