"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Upload } from "lucide-react";
import { ToolIcon, toolDescription } from "./ToolCard";
import DropSurface from "./DropSurface";
import SiteHeader from "./SiteHeader";
import { usePreferences } from "./usePreferences";
import ToolWorkspace from "./ToolWorkspace";
import DocumentToolWorkspace from "./DocumentToolWorkspace";
import { kindOf, TOOLS, type ToolDefinition } from "@/lib/tools";
import { fileIssueMessage, inspectFiles, isExternalFileDrag } from "@/lib/file-intake";

type Props = { tool: ToolDefinition };

export default function StandaloneToolPage({ tool }: Props) {
  const preferences = usePreferences();
  const { language, toggleLanguage } = preferences;
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [htmlDraft, setHtmlDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptsPdf = tool.accepts.includes("pdf");
  const acceptsImage = tool.accepts.includes("image");
  const acceptsHtml = tool.accepts.includes("html");
  const acceptsDocx = tool.accepts.includes("docx");
  const inputAccept = useMemo(() => {
    const values: string[] = [];
    if (acceptsPdf) values.push("application/pdf", ".pdf");
    if (acceptsImage) values.push("image/jpeg", "image/png", "image/webp", "image/avif", ".jpg", ".jpeg", ".png", ".webp", ".avif");
    if (acceptsHtml) values.push("text/html", ".html", ".htm");
    if (acceptsDocx) values.push("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx");
    return values.join(",");
  }, [acceptsPdf, acceptsImage, acceptsHtml, acceptsDocx]);

  const openPicker = () => {
    setError("");
    if (inputRef.current) inputRef.current.value = "";
    inputRef.current?.click();
  };

  const acceptFiles = async (incoming: File[]) => {
    setError("");
    const matching = incoming.filter((file) => {
      const kind = kindOf(file);
      return (kind === "pdf" && acceptsPdf) || (kind === "docx" && acceptsDocx) || (kind === "image" && acceptsImage) || (kind === "html" && acceptsHtml);
    });

    if (tool.id === "word-to-pdf" && incoming.some((file) => /\.doc$/i.test(file.name) || file.type === "application/msword")) {
      setError(language === "th"
        ? "ยังไม่รองรับไฟล์ .doc รุ่นเก่า กรุณาบันทึกเป็น .docx แล้วลองอีกครั้ง"
        : "Legacy .doc files are not supported yet. Save the document as .docx and try again.");
      return;
    }

    if (!matching.length) {
      setError(language === "th" ? "ไฟล์ที่เลือกไม่รองรับเครื่องมือนี้" : "Those files are not supported by this tool.");
      return;
    }

    const firstKind = kindOf(matching[0]);
    const sameKind = matching.filter((file) => kindOf(file) === firstKind);
    const candidates = tool.multiple ? sameKind : [sameKind[0]];
    setChecking(true);

    try {
      const inspected = await inspectFiles(candidates);
      const rejected = inspected.find((item) => item.status === "error");
      if (rejected) {
        const reason = fileIssueMessage(rejected.message ?? "unsupported", language);
        setError(`${rejected.file.name}: ${reason}`);
        return;
      }

      const next = inspected.map((item) => item.file);

      if (tool.id === "merge-pdf" && next.length < 2) {
        setError(language === "th" ? "เลือก PDF อย่างน้อย 2 ไฟล์เพื่อรวมไฟล์" : "Select at least two PDFs to merge.");
        return;
      }

      setFiles(next);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (files.length) return;
    const onPaste = (event: ClipboardEvent) => {
      const pasted = [...(event.clipboardData?.files ?? [])].map((file) => {
        if (file.name === "image.png" || file.name === "Untitled" || !file.name) {
          const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
          const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
          return new File([file], `clipboard-${stamp}.${ext}`, { type: file.type });
        }
        return file;
      });
      if (pasted.length) void acceptFiles(pasted);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [files.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (files.length) {
    const Workspace = tool.id === "word-to-pdf" || tool.id === "pdf-to-word" ? DocumentToolWorkspace : ToolWorkspace;
    return (
      <Workspace
        tool={tool}
        files={files}
        language={language}
        onToggleLanguage={toggleLanguage}
        onBack={() => setFiles([])}
        onReset={() => setFiles([])}
      />
    );
  }

  const related = TOOLS.filter((other) =>
    other.id !== tool.id && other.accepts.some((kind) => tool.accepts.includes(kind)),
  ).slice(0, 4);
  const fileHint = acceptsDocx
    ? "DOCX"
    : acceptsHtml ? "HTML · HTM" : acceptsPdf && acceptsImage ? "PDF · JPG · PNG · WEBP · AVIF" : acceptsPdf ? "PDF" : "JPG · PNG · WEBP · AVIF";

  return (
    <main
      className={`app-shell ${dragging ? "global-dragging" : ""}`}
      onDragEnter={(event) => {
        event.preventDefault();
        if (isExternalFileDrag(event)) {
          setDragging(true);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (isExternalFileDrag(event)) {
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (isExternalFileDrag(event) || (event.dataTransfer?.files && event.dataTransfer.files.length > 0)) {
          void acceptFiles([...event.dataTransfer.files]);
        }
      }}
    >
      <SiteHeader {...preferences} />
      <div className="back-link section-shell">
        <Link href="/#tools"><ArrowLeft size={16} aria-hidden="true" />{language === "th" ? "เครื่องมือทั้งหมด" : "All tools"}</Link>
      </div>
      <input ref={inputRef} hidden multiple={Boolean(tool.multiple)} type="file" accept={inputAccept} onChange={(event) => void acceptFiles([...(event.target.files ?? [])])} />

      <DropSurface language={language} onBrowse={openPicker} checking={checking} tool={tool} formats={fileHint} />

      {tool.id === "html-to-pdf" && (
        <section className="html-paste-panel" aria-labelledby="html-paste-title">
          <div>
            <span className="section-kicker">HTML INPUT</span>
            <h2 id="html-paste-title">{language === "th" ? "หรือวางโค้ด HTML" : "Or paste HTML"}</h2>
            <p>{language === "th" ? "สคริปต์และการเชื่อมต่อภายนอกจะถูกปิดก่อนแสดงตัวอย่าง" : "Scripts and external connections are disabled before previewing."}</p>
          </div>
          <textarea
            aria-label={language === "th" ? "โค้ด HTML" : "HTML code"}
            value={htmlDraft}
            onChange={(event) => setHtmlDraft(event.target.value)}
            placeholder="<!doctype html>\n<html>…</html>"
          />
          <button
            className="primary-button"
            disabled={!htmlDraft.trim() || checking}
            onClick={() => void acceptFiles([new File([htmlDraft], "pasted-document.html", { type: "text/html" })])}
          >
            {language === "th" ? "เปิดตัวอย่าง" : "OPEN PREVIEW"} ↗
          </button>
        </section>
      )}

      {!!related.length && (
        <section className="section-shell related-tools">
          <h2>{language === "th" ? "เครื่องมือที่เกี่ยวข้อง" : "Related tools"}</h2>
          <div className="tool-card-grid">
            {related.map((item) => (
              <Link className="tool-card" key={item.id} href={`/tools/${item.id}`}>
                <ToolIcon id={item.id} />
                <span className="tool-info">
                  <strong className="tool-name">{language === "th" ? item.thai : item.label}</strong>
                  <span className="tool-description">{toolDescription(item.id, language)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {error && <div className="error-panel" role="alert"><strong>{language === "th" ? "เลือกไฟล์อีกครั้ง" : "Choose files again"}</strong><span>{error}</span></div>}
      {dragging && <div className="drag-overlay"><Upload size={48} aria-hidden="true" /><strong>{language === "th" ? "วางไฟล์เพื่อเริ่ม" : "Drop to start"}</strong></div>}
    </main>
  );
}
