'use client';

import React from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { crossfade } from '@/lib/view_transition';
import { useBilingual } from './BilingualContext';
import { iconButton } from './home/styles';

export const LanguageButton: React.FC = () => {
  const { lang, setLang, t } = useBilingual();
  const other = lang === 'vi' ? 'en' : 'vi';
  return (
    <button
      type="button"
      onClick={() => setLang(other)}
      className={`${iconButton} text-sm font-semibold`}
      aria-label={`${other.toUpperCase()}, ${t.homeSwitchLang}`}
      title={t.homeSwitchLang}
    >
      {other.toUpperCase()}
    </button>
  );
};

export const ThemeButton: React.FC = () => {
  const { t, isDark, toggleTheme } = useBilingual();
  const Icon = isDark ? Sun : Moon;
  return (
    <button type="button" onClick={() => crossfade(() => flushSync(toggleTheme))} className={iconButton} aria-label={t.themeToggle} title={t.themeToggle}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
};
