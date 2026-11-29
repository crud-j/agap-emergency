'use client';

import { useEffect, type JSX } from 'react';
import { Languages } from 'lucide-react';
import { useAccessibilityStore } from '@/lib/accessibility.store';

/**
 * EN / FIL switch for the ops console. Same saved choice as the sign-in page
 * (agap_ops_prefs), so a dispatcher who signed in in Filipino stays in Filipino.
 */
export function LanguageToggle({ label }: { label: string }): JSX.Element {
  const language = useAccessibilityStore((s) => s.language);
  const setLanguage = useAccessibilityStore((s) => s.setLanguage);

  // The store skips hydration on the server; read the saved choice once on the client.
  useEffect(() => {
    void useAccessibilityStore.persist.rehydrate();
  }, []);

  const option = (value: 'en' | 'fil', text: string, name: string) => (
    <button
      type="button"
      onClick={() => setLanguage(value)}
      aria-pressed={language === value}
      lang={value === 'fil' ? 'fil' : 'en'}
      title={name}
      className={`min-h-[26px] min-w-[34px] rounded-full px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 ${
        language === value ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      {text}
    </button>
  );

  return (
    <div
      role="group"
      aria-label={label}
      className="pointer-events-auto flex h-[34px] items-center gap-0.5 rounded-full border border-white/60 bg-white/80 pl-2.5 pr-1 shadow-sm backdrop-blur-md"
    >
      <Languages size={14} className="mr-0.5 shrink-0 text-slate-500" aria-hidden="true" />
      {option('en', 'EN', 'English')}
      {option('fil', 'FIL', 'Filipino')}
    </div>
  );
}
