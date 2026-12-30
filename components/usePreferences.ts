import { useEffect, useState } from "react";

export type Language = "en" | "th";
export type Theme = "system" | "light" | "dark";

export function readPreference(key: string) {
  try {
    return localStorage.getItem(`fastfiles-${key}`);
  } catch {
    return null;
  }
}

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(`fastfiles-${key}`, value);
  } catch {
    // Storage can be disabled. The current session still works.
  }
}

export function usePreferences() {
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setTheme] = useState<Theme>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedTheme = readPreference("theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    if (readPreference("language") === "th") setLanguage("th");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
    savePreference("theme", theme);
    savePreference("language", language);
  }, [theme, language, ready]);

  const toggleLanguage = () => setLanguage((current) => current === "en" ? "th" : "en");
  return { language, theme, setTheme, toggleLanguage };
}
