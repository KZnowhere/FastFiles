import { ArrowLeft, Globe, Plus } from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";
import type { Language } from "./usePreferences";
import NavigationMenu from "./NavigationMenu";
import { ToolIcon } from "./ToolCard";

type Props = {
  tool: ToolDefinition;
  language: Language;
  busy: boolean;
  onBack: () => void;
  onReset: () => void;
  onToggleLanguage: () => void;
};

export default function WorkspaceHeader({ tool, language, busy, onBack, onReset, onToggleLanguage }: Props) {
  const thai = language === "th";
  return (
    <header className="workspace-head">
      <div className="workspace-navigation">
        <div className="mobile-only"><NavigationMenu variant="mobile" language={language} /></div>
        <button className="workspace-return" onClick={onBack} disabled={busy} aria-label={thai ? "เครื่องมือ" : "Tools"}>
          <ArrowLeft size={18} aria-hidden="true" />
          <span>{thai ? "เครื่องมือ" : "Tools"}</span>
        </button>
      </div>
      <div className="workspace-title">
        <ToolIcon id={tool.id} />
        <h1>{thai ? tool.thai : tool.label}</h1>
      </div>
      <div className="workspace-head-actions">
        <button className="workspace-language" onClick={onToggleLanguage} disabled={busy} aria-label={thai ? "Switch to English" : "Switch to Thai"}>
          <Globe size={16} aria-hidden="true" />{thai ? "EN" : "TH"}
        </button>
        <button className="workspace-reset" onClick={onReset} disabled={busy} aria-label={thai ? "ไฟล์ใหม่" : "New files"}>
          <Plus size={17} aria-hidden="true" /><span>{thai ? "ไฟล์ใหม่" : "New files"}</span>
        </button>
      </div>
    </header>
  );
}
