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
      className={`${dark ? 'campus-dark' : ''} fixed inset-0 m-auto max-h-[86dvh] w-[min(92vw,34rem)] overflow-auto rounded-[30px] border border-white/75 bg-[#fffdf8]/78 p-5 text-[#241e16] shadow-[0_28px_80px_rgba(32,22,8,0.28),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-2xl backdrop-saturate-150 sm:p-7 dark:border-white/15 dark:bg-[#1b1c18]/78 dark:text-[#fff8eb] dark:shadow-[0_28px_80px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)]`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="panel-title" className="font-display text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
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
