'use client';

import React, { useRef } from 'react';
import { useBilingual } from './BilingualContext';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const { t } = useBilingual();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(isOpen, panelRef, closeButtonRef);

  if (!isOpen) return null;

  // Mirrors the handlers in NewsAppClient (feed) and NewsDetailModal (reader).
  const groups: Array<{ title: string; items: Array<[keys: string, description: string]> }> = [
    {
      title: t.shortcutsFeed,
      items: [
        ['J / K', t.scMoveFocus],
        ['Enter', t.scOpen],
        ['Space', t.scListenFocused],
        ['B', t.scSaveFocused],
        ['O', t.scOpenOriginal],
        ['[ / ]', t.scPage],
      ],
    },
    {
      title: t.shortcutsReader,
      items: [
        ['J / K  ← / →', t.scNextPrevArticle],
        ['Space', t.scListen],
        ['B', t.scSave],
        ['O', t.scOpenOriginal],
        ['Esc', t.scCloseReader],
      ],
    },
    {
      title: t.shortcutsApp,
      items: [
        ['Ctrl / ⌘ + K', t.scSearch],
        ['P', t.scBriefing],
        ['V', t.scView],
        ['L', t.scLang],
        ['T', t.scTheme],
        ['?', t.scHelp],
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="absolute inset-0 bg-slate-900/50 dark:bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-base font-semibold text-body">
            {t.shortcuts}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
            aria-label={t.close}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.title}>
              <h3 className="mb-1.5 text-xs font-medium text-faint">{group.title}</h3>
              <dl className="divide-y divide-line">
                {group.items.map(([keys, description]) => (
                  <div key={`${group.title}-${keys}`} className="flex items-center justify-between gap-4 py-2 text-sm">
                    {/* Term = the key (shown on the right), definition = what it does. */}
                    <dt className="order-last">
                      <kbd className="whitespace-nowrap rounded border border-line px-1.5 py-0.5 font-mono text-xs text-muted">{keys}</kbd>
                    </dt>
                    <dd className="text-body">{description}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
