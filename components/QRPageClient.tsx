"use client";

import { useRouter } from "next/navigation";
import QRGenerator from "./QRGenerator";
import { usePreferences } from "./usePreferences";

export default function QRPageClient() {
  const router = useRouter();
  const { language, theme, setTheme, toggleLanguage } = usePreferences();

  return (
    <QRGenerator
      language={language}
      theme={theme}
      onThemeChange={setTheme}
      onToggleLanguage={toggleLanguage}
      onBack={() => router.push("/")}
    />
  );
}
