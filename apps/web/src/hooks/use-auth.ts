import { useState, useEffect } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  return { theme, setTheme };
}

export function useLang() {
  const [lang, setLangState] = useState<'en' | 'kn'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('nd-lang') as 'en' | 'kn') || 'en';
    }
    return 'en';
  });

  const setLang = (l: 'en' | 'kn') => {
    setLangState(l);
    localStorage.setItem('nd-lang', l);
    document.documentElement.setAttribute('data-lang', l);
  };

  // sync attribute on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-lang', lang);
  }, []);

  return { lang, setLang, isKannada: lang === 'kn' };
}

export function useAuth() {
  const [role, setRole] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('user_role') || null;
    }
    return null;
  });

  const login = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('user_role', newRole);
  };

  const logout = () => {
    setRole(null);
    localStorage.removeItem('user_role');
  };

  return { role, login, logout, isAuthenticated: !!role };
}
