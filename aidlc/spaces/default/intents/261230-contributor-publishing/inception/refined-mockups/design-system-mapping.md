# Design system mapping

The mockups use the colours, type and spacing in `src/styles/app.css` and the parts in `src/editorial/`. No new colour, font, spacing or package is needed. The addresses and pages follow `requirements.md` and `stories.md`.

## Parts that exist

| Part | Used for |
|---|---|
| `Frame`, `SessionProvider`, `SignInForm` | Menu, sign-in and who the person is. Extended for contributors |
| `ListPage` | Mina texter, Inkommet and Skribenter |
| `Button`, `Field`, `FieldErrors`, `inputClass`, `textareaClass` | All forms |
| `ProblemList` | What is missing before a text can be submitted or published |
| `Message`, `LoadError`, `Loading` | Messages and waiting |
| `Dialog`, `ConfirmDialog` | Inviting, returning, declining, removing access, deleting |
| `Collapsible` | Detaljer on the editor's page |
| `BodyField`, `ImageUpload`, `ArticlePreview` | Text, pictures and preview, for both |
| `PublishPanel` and its checks | Publishing and setting a time |
| `useUnsavedWarning`, the conflict message | Unsaved text, and a text that was changed elsewhere |
| The public `ContentLabel` | "Skribent" exists already and is used as it is |

## Parts to extend

| Part | Change |
|---|---|
| `StateBadge` | New states below |
| `BodyField`, `ImageUpload` | Can be shown without Wikimedia Commons and AI help |
| Conflict message | One more choice for contributors, to keep the text on the page |
| `ContributorsPage` | Access, filter and inviting |
| `ContributorDialog` | Other words above the form and on the button while the profile is not public |
| `PublishPanel` | A question before a time is cancelled, and "Publicera igen", for contributors' texts |
| `ArticleListPage` | A label that says who has a taken-down text |
| `UnknownPage` | The link back leads a contributor to their own texts |
| `texts.ts` | New texts in both languages. Contributors must not have to load the editors' pages to get theirs |

## New parts

| Part | Why nothing existing fits |
|---|---|
| My texts, Write a text, Read a text | A contributor's page has far fewer fields than the editor's |
| Inkommet and the decision panel | New task |
| Password page, terms page | New task |

`ArticleEditPage` is already large. The decision panel is a part of its own, and Domain Design decides whether the page for a submitted text shares that component or only its fields.

## States and their looks

The difference is always in the words. Colour and border only help.

| State | Look | Classes |
|---|---|---|
| Utkast | White, black border | As today |
| Väntar | Warm grey, black border | As `scheduled` today |
| Returnerad | White, orange border | As `AttentionLabel` today |
| Avböjd | Warm grey, dashed border | As `archived` today |
| Schemalagd, Publicerad | As today | As today |
| Aktiv | Black, white text | As `published` |
| Inbjuden | Warm grey, black border | As `scheduled` |
| Borttagen | Warm grey, dashed border | As `archived` |

The number in the menu is black on orange (`bg-accent text-ink`), like "+ Ny artikel".

## Code Style

From `team-practices.md`: only `src/resources/` talks to Supabase, components are PascalCase files, every text exists in both languages, and the public pages load none of this. The terms page is public, so its text belongs with the public pages, like the privacy policy.
