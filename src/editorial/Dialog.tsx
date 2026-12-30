import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { useTexts } from './texts';
import { Button, Field, inputClass } from './ui';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/** Keeps Tab and Shift+Tab inside the dialog. */
function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = items[0];
  const last = items.at(-1);
  // Also from the title, where a dialog to read starts.
  const isAtStart =
    document.activeElement === first || !items.some((item) => item.matches(':focus'));
  if (event.shiftKey && isAtStart) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
}

export interface DialogProps {
  title: string;
  /** Called by Escape. Left out for a dialog that must be answered. */
  onClose?: () => void;
  /** Covers the whole page, so that nothing behind it can be read (FR1.1, FR1.7). */
  covering?: boolean;
  /** For something to read: focus starts at the title, and not at the first link or button (NFR5). */
  startAtTitle?: boolean;
  testId: string;
  children: ReactNode;
}

/**
 * A modal dialog that is open for as long as it is shown. The page behind cannot be used; focus
 * goes to the first field, or to the title, and back again when the dialog is gone (NFR3).
 */
export function Dialog({
  title,
  onClose,
  covering = false,
  startAtTitle = false,
  testId,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect: whoever closes the dialog can use the page behind it right away.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const before = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.querySelector<HTMLElement>(startAtTitle ? 'h2' : FOCUSABLE)?.focus();
    return () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      if (before instanceof HTMLElement) before.focus();
    };
  }, [startAtTitle]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Tab') trapTab(event);
        if (event.key !== 'Escape') return;
        event.preventDefault();
        // A dialog on top of another one closes alone.
        event.stopPropagation();
        onClose?.();
      }}
      onCancel={(event) => {
        // A file picker that is closed without a choice sends the same event from its field.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose?.();
      }}
      className={
        covering
          ? 'm-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-paper p-4 text-ink'
          : 'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-140 overflow-y-auto border-2 border-ink bg-paper p-5 text-ink md:p-7'
      }
      data-testid={testId}
    >
      <div className={`flex flex-col gap-4.5 ${covering ? 'mx-auto max-w-120 py-10' : ''}`}>
        <h2
          id={titleId}
          tabIndex={startAtTitle ? -1 : undefined}
          className="m-0 text-3xl font-black focus:outline-none"
        >
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

export interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** More to fill in before confirming, such as a reason. */
  children?: ReactNode;
}

/** Asks before something that readers notice, or that takes away text (FR7.6, FR7.8). */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const { text: t } = useTexts();
  return (
    <Dialog title={title} onClose={onCancel} testId="confirm-dialog">
      <p className="m-0 text-md font-medium">{text}</p>
      {children}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onCancel} testId="confirm-cancel">
          {t('tool.cancel')}
        </Button>
        <Button look="primary" onClick={onConfirm} testId="confirm-ok">
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}

/** The optional reason for archiving, restoring or deleting an article (US-0612 FR1.5, FR2.4, FR4.8). */
export function ReasonField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { text } = useTexts();
  return (
    <Field label={text('archive.reason')}>
      {(control) => (
        <input
          {...control}
          value={value}
          maxLength={1000}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
          data-testid="removal-reason"
        />
      )}
    </Field>
  );
}
