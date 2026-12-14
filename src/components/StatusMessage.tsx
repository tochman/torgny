import type { ReactNode } from 'react';

export interface StatusMessageProps {
  kind: 'loading' | 'error';
  children: ReactNode;
}

/** Accessible loading (`role="status"`) and error (`role="alert"`) messages (NFR7). */
export function StatusMessage({ kind, children }: StatusMessageProps) {
  return (
    <div
      className={`status-message status-message--${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      data-testid={`status-${kind}`}
    >
      {children}
    </div>
  );
}
