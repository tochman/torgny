import type { ReactNode } from 'react';

export interface StatusMessageProps {
  kind: 'loading' | 'error';
  children: ReactNode;
}

/** Accessible loading (`role="status"`) and error (`role="alert"`) messages. Text comes from the dictionaries. */
export function StatusMessage({ kind, children }: StatusMessageProps) {
  return (
    <div
      className={`text-base font-medium ${kind === 'error' ? 'bg-surface-muted p-6' : ''}`}
      role={kind === 'error' ? 'alert' : 'status'}
      data-testid={`status-${kind}`}
    >
      {children}
    </div>
  );
}
