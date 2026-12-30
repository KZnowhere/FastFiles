import Link from "next/link";
import { ChevronDown, Globe, Monitor, Moon, ShieldCheck, Sun } from "lucide-react";
import type { Language, Theme } from "./usePreferences";
import NavigationMenu from "./NavigationMenu";
import FastFilesMark from "./FastFilesMark";

type Preferences = {
  language: Language;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleLanguage: () => void;
};

export function PreferenceControls({ language, theme, setTheme, toggleLanguage, descriptiveLabel }: Preferences & { descriptiveLabel?: boolean }) {
  const thai = language === "th";
  const ThemeIcon = { system: Monitor, light: Sun, dark: Moon }[theme];
  const languageTitle = thai ? "Switch to English" : "Switch to Thai";

  return (
    <div className="preference-controls">
      <button type="button" title={languageTitle} aria-label={descriptiveLabel ? languageTitle : undefined} onClick={toggleLanguage}>
        <Globe size={17} aria-hidden="true" />{thai ? "EN" : "TH"}
      </button>
      <label className="theme-control">
        <ThemeIcon size={18} aria-hidden="true" />
        <ChevronDown size={14} aria-hidden="true" />
        <select aria-label="Theme" title={thai ? "ธีม" : "Theme"} value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
          <option value="system">{thai ? "ตามระบบ" : "System"}</option>
          <option value="light">{thai ? "สว่าง" : "Light"}</option>
          <option value="dark">{thai ? "มืด" : "Dark"}</option>
        </select>
      </label>
    </div>
  );
}

export default function SiteHeader({ onHome, ...preferences }: Preferences & { onHome?: () => void }) {
  const { language } = preferences;
  const thai = language === "th";
  const logo = <><FastFilesMark /><span>FastFiles</span></>;
  return (
    <header className="site-header">
      <div className="header-inner section-shell">
        <div className="mobile-only"><NavigationMenu variant="mobile" language={language} /></div>
        {onHome
          ? <button className="brand" onClick={onHome} aria-label="FastFiles home">{logo}</button>
          : <Link className="brand" href="/" aria-label="FastFiles home">{logo}</Link>}
        <nav aria-label={thai ? "เมนูหลัก" : "Main"}>
          <NavigationMenu language={language} />
          <Link href="/#privacy">{thai ? "ความเป็นส่วนตัว" : "Privacy"}</Link>
          <Link href="/#about">{thai ? "เกี่ยวกับ" : "About"}</Link>
        </nav>
        <div className="device-label">
          <ShieldCheck size={17} aria-hidden="true" />
          {thai ? "ทำงานบนเครื่องของคุณ" : "Runs on your device"}
        </div>
        <PreferenceControls {...preferences} />
      </div>
    </header>
  );
}
