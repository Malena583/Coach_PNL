import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { lockScroll } from './scrollLock.js';

function Modal({
  title,
  onClose,
  closeDisabled = false,
  backdropCloseDisabled = false,
  children,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement;
    const releaseScroll = lockScroll(document.body);
    closeButtonRef.current?.focus();

    return () => {
      releaseScroll();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!closeDisabled) onClose();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = Array.from(
      dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getAttribute('aria-hidden') !== 'true');
    if (!focusable.length) {
      event.preventDefault();
      dialogRef.current.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const focusIsOutside = !dialogRef.current.contains(document.activeElement);

    if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || focusIsOutside)
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-navy/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !backdropCloseDisabled
        ) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        className="flex max-h-[calc(100dvh-2rem)] min-h-0 w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white p-5 shadow-xl sm:p-7"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex="-1"
        onKeyDown={handleKeyDown}
      >
        <header className="mb-5 flex shrink-0 items-start justify-between gap-4">
          <h2
            className="font-serif text-2xl font-semibold text-navy"
            id={titleId}
          >
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            className="shrink-0 rounded-md p-2 text-navy hover:bg-soft disabled:opacity-40"
            type="button"
            aria-label="Cerrar formulario"
            disabled={closeDisabled}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </section>
    </div>
  );
}

export default Modal;
