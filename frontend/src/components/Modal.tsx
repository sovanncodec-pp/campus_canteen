import { useEffect, useRef, type ReactNode } from 'react';
import { uiClasses } from '../types';
import { Icon } from './Icon';

export function Modal({
  title,
  dark,
  children,
  close,
}: {
  title: string;
  dark: boolean;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      previous?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="panel-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className={`${dark ? 'campus-dark' : ''} fixed inset-0 m-auto max-h-[86dvh] w-[min(92vw,34rem)] overflow-auto rounded-[28px] border border-[#e8ddca] bg-[#fffcf6] p-5 text-[#241e16] shadow-2xl sm:p-7 dark:border-white/15 dark:bg-[#1f201d] dark:text-[#fff8eb]`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="panel-title" className="font-display text-3xl">
          {title}
        </h2>
        <button aria-label="Close dialog" className={uiClasses.iconButton} onClick={close}>
          <Icon name="x" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
