import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { Local } from './ui';

export default function ScreenDialog({
  title,
  t,
  close,
  children,
}: {
  title: string;
  t: Local;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPressed = useRef(false);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sa-dialog sa-screen-dialog"
      aria-labelledby={heading}
      data-gamepad-navigation-root
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onPointerDown={(event) => {
        // Changing filters can shorten and recenter a dialog between a touch
        // down and up. Close only an intentional backdrop press; a press
        // that started inside must not turn into dismissal.
        backdropPressed.current = event.currentTarget === event.target;
      }}
      onPointerCancel={() => { backdropPressed.current = false; }}
      onClick={(event) => {
        const backdrop = backdropPressed.current;
        backdropPressed.current = false;
        if (backdrop && event.currentTarget === event.target) close();
      }}
    >
      <div className="sa-screen-dialog-frame">
        <header>
          <h2 id={heading}>{title}</h2>
          <button
            type="button"
            data-gamepad-back
            onClick={close}
            aria-label={t(['閉じる', 'Close', 'とじる'])}
          >
            <X size={19} />
          </button>
        </header>
        <div className="sa-screen-dialog-body">{children}</div>
      </div>
    </dialog>
  );
}
