import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";
import { toolDescription, ToolIcon } from "./ToolCard";
import type { Language } from "./usePreferences";

type Props = {
  language: Language;
  onBrowse: () => void;
  checking?: boolean;
  tool?: ToolDefinition;
  formats?: string;
};

export default function DropSurface({ language, onBrowse, checking, tool, formats }: Props) {
  const thai = language === "th";
  const [pasteKey, setPasteKey] = useState("Ctrl");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setPasteKey("⌘");
  }, []);
  const browse = thai ? "เลือกไฟล์" : "Browse files";
  const title = tool ? (thai ? tool.thai : tool.label)
    : thai ? <>จัดการไฟล์<span>ง่ายทันใจ</span></> : <>Drop. Edit. <span>Done.</span></>;
  const subtitle = tool ? toolDescription(tool.id, language)
    : thai ? "รวม PDF แก้ไขรูปภาพ และสร้าง QR Code ได้ในเบราว์เซอร์"
      : "Merge PDFs, edit images, and create QR codes in your browser.";

  return (
    <section className={`drop-surface${tool ? " tool-drop" : ""}`} aria-labelledby="drop-title">
      <div aria-hidden="true" className="drop-art">
        <div className="orbit orbit-left" />
        <div className="orbit orbit-right" />
        <div className="file-art art-pdf" />
        <div className="file-art art-doc" />
        <div className="file-art art-image" />
        <div className="file-art art-qr" />
      </div>
      {tool && <ToolIcon id={tool.id} />}
      <h1 id="drop-title">{title}</h1>
      <p>{subtitle}</p>
      <button type="button" className="browse-button" onClick={onBrowse} disabled={checking}
        data-testid={tool ? "standalone-tool-dropzone" : undefined}>
        {checking ? <LoaderCircle className="spinner" size={20} aria-hidden="true" /> : <Upload size={20} aria-hidden="true" />}
        {checking ? (thai ? "กำลังตรวจไฟล์…" : "Checking files…") : browse}
      </button>
      <div className="drop-instructions">
        <span className="drop-hint">{thai ? "หรือลากไฟล์มาวางที่นี่" : "or drop files here"}</span>
        <span className="privacy-hint">
          <ShieldCheck size={15} aria-hidden="true" />
          {thai ? "ไม่ต้องอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์" : "No uploads needed"}
        </span>
        {formats ? <span className="formats">{formats}</span> :
          <span className="paste-key">{thai ? "วางด้วย" : "Paste with"} <kbd>{pasteKey}</kbd><kbd>V</kbd></span>}
      </div>
    </section>
  );
}
