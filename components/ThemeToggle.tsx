'use client';
import { useEffect, useState } from 'react';

type Mode = 'light' | 'dark';

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('light');

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {
      saved = null;
    }
    const m: Mode =
      saved === 'dark' || saved === 'light'
        ? saved
        : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    setMode(m);
    document.documentElement.classList.toggle('dark', m === 'dark');
  }, []);

  function choose(m: Mode) {
    setMode(m);
    document.documentElement.classList.toggle('dark', m === 'dark');
    try {
      localStorage.setItem('theme', m);
    } catch {
      /* storage unavailable: the choice just won't be remembered */
    }
  }

  const base = 'px-3 py-1 text-xs';
  const on = 'bg-blue-600 text-white';
  return (
    <div className="fixed bottom-3 right-3 z-50 flex overflow-hidden rounded border shadow" role="group" aria-label="Display mode">
      <button className={base + ' ' + (mode === 'light' ? on : 'bg-white text-gray-700')} onClick={() => choose('light')}>
        Light
      </button>
      <button className={base + ' ' + (mode === 'dark' ? on : 'bg-white text-gray-700')} onClick={() => choose('dark')}>
        Dark
      </button>
    </div>
  );
}

