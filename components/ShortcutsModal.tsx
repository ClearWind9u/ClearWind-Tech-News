'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useBilingual } from './BilingualContext';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { Mascot } from './brand/Mascot';
import { backdrop, iconButton } from './reader/styles';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Text on the key cap → `KeyboardEvent.key` in lower case, where the two differ. */
const EVENT_KEYS: Record<string, string> = { Space: ' ', '←': 'arrowleft', '→': 'arrowright', Esc: 'escape', Ctrl: 'control', '⌘': 'meta' };
const eventKeyOf = (cap: string) => EVENT_KEYS[cap] ?? cap.toLowerCase();

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const { t } = useBilingual();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  useDialogFocus(isOpen, panelRef, closeButtonRef);

  // Lights up the matching key caps while a key is held, so the list can be tried out.
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: KeyboardEvent) => setPressedKey(e.key.toLowerCase());
    const onUp = () => setPressedKey(null);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onUp);
      setPressedKey(null);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Mirrors the handlers in NewsAppClient (feed) and NewsDetailModal (reader).
  const groups: Array<{ title: string; items: Array<[keys: string[], description: string]> }> = [
    {
      title: t.shortcutsFeed,
      items: [
        [['J', 'K'], t.scMoveFocus],
        [['Enter'], t.scOpen],
        [['Space'], t.scListenFocused],
        [['B'], t.scSaveFocused],
        [['O'], t.scOpenOriginal],
        [['[', ']'], t.scPage],
      ],
    },
    {
      title: t.shortcutsReader,
      items: [
        [['J', 'K', '←', '→'], t.scNextPrevArticle],
        [['Space'], t.scListen],
        [['B'], t.scSave],
        [['O'], t.scOpenOriginal],
        [['Esc'], t.scCloseReader],
      ],
    },
    {
      title: t.shortcutsApp,
      items: [
        [['Ctrl', '⌘', 'K'], t.scSearch],
        [['P'], t.scBriefing],
        [['V'], t.scView],
        [['L'], t.scLang],
        [['T'], t.scTheme],
        [['?'], t.scHelp],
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
      <div className={backdrop} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="panel-in relative z-10 max-h-[90vh] w-full max-w-5xl overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center gap-4 border-b border-line bg-surface py-3 pl-5 pr-3 sm:pl-6">
          <Mascot mood={pressedKey ? 'happy' : 'idle'} size={44} className="shrink-0" />
          <div className="mr-auto">
            <h2 id="shortcuts-title" className="font-display text-xl font-bold text-body">
              {t.shortcuts}
            </h2>
            <p className="hidden text-sm text-muted sm:block">{t.readerTryKey}</p>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} className={iconButton} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-x-10 gap-y-6 p-5 sm:p-6 lg:grid-cols-3">
          {groups.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 font-semibold text-body">{group.title}</h3>
              <dl className="divide-y divide-line">
                {group.items.map(([keys, description]) => (
                  <div key={`${group.title}-${keys.join()}`} className="flex min-h-[48px] items-center justify-between gap-4 py-2 text-sm">
                    {/* Term = the key (shown on the right), definition = what it does. */}
                    <dt className="order-last flex shrink-0 gap-1">
                      {keys.map((cap) => {
                        const isPressed = pressedKey === eventKeyOf(cap);
                        return (
                          <kbd
                            key={cap}
                            className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-xs border border-b-[3px] px-1.5 font-mono text-xs font-semibold transition-transform duration-100 ${
                              isPressed ? 'translate-y-0.5 border-emerald-700 bg-emerald-700 text-white' : 'border-line-strong bg-canvas text-body'
                            }`}
                          >
                            {cap}
                          </kbd>
                        );
                      })}
                    </dt>
                    <dd className="text-muted">{description}</dd>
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
