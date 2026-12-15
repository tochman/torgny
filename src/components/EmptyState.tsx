import { Link } from 'react-router-dom';

export type EmptyStateAction = { label: string; onClick: () => void } | { label: string; to: string };

export interface EmptyStateProps {
  kicker?: string;
  title: string;
  text: string;
  /** Left out when the way on is already on the page, such as the search field. */
  action?: EmptyStateAction;
}

const ACTION_CLASS =
  'inline-flex h-11 items-center self-start bg-ink px-4.5 text-base font-bold text-paper no-underline hover:underline decoration-accent decoration-3 underline-offset-4';

/** Explains an empty list and offers a way on, never a blank list (FR8.4). */
export function EmptyState({ kicker, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col gap-3 bg-surface-muted p-8" data-testid="empty-state">
      {kicker && <span className="text-sm font-extrabold uppercase tracking-wide text-status-note">{kicker}</span>}
      <h2 className="m-0 text-3xl font-black">{title}</h2>
      <p className="m-0 text-md font-medium">{text}</p>
      {action && 'to' in action && (
        <Link to={action.to} className={ACTION_CLASS} data-testid="empty-state-action">
          {action.label}
        </Link>
      )}
      {action && 'onClick' in action && (
        <button type="button" onClick={action.onClick} className={ACTION_CLASS} data-testid="empty-state-action">
          {action.label}
        </button>
      )}
    </div>
  );
}
