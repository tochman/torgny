/** How a link in the tool's menu looks, underlined on its own page. */
export const menuLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center text-base font-bold text-paper decoration-accent decoration-3 underline-offset-8 hover:underline ${isActive ? 'underline' : 'no-underline'}`;
/** The button in the bar that starts something new. */
export const newButtonClass =
  'inline-flex min-h-11 items-center bg-accent px-4 text-base font-extrabold text-ink no-underline decoration-ink decoration-3 underline-offset-4 hover:underline';
