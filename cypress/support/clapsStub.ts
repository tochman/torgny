// A stand-in for the `claps` Supabase Edge Function, for Cypress and the Lighthouse check. The sample site's
// articles do not have real ids, which the function's own code requires, so this is a simple one of its own.

/** What others have given each article. */
const OTHERS = 128;

/** Answers like the function, and remembers the claps for as long as the stand-in is there. */
export function createClapsStub(): (body: unknown) => Record<string, unknown> {
  const given = new Map<string, Map<string, number>>();
  return (body) => {
    const { action, article, code, claps } = body as Record<string, string | number>;
    const own = given.get(String(article)) ?? new Map<string, number>();
    given.set(String(article), own);
    const total = () => [...own.values()].reduce((sum, number) => sum + number, OTHERS);
    switch (action) {
      case 'get':
        return { outcome: 'open', total: total() };
      case 'save':
        own.set(String(code), Math.max(own.get(String(code)) ?? 0, Number(claps)));
        return { outcome: 'saved', claps: own.get(String(code)), total: total() };
      default:
        own.delete(String(code));
        return { outcome: 'taken_back', total: total() };
    }
  };
}
