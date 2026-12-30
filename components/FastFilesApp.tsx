"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Upload } from "lucide-react";
import ToolWorkspace from "./ToolWorkspace";
import DocumentToolWorkspace from "./DocumentToolWorkspace";
import FileQueue from "./FileQueue";
import QRGenerator from "./QRGenerator";
import FastFilesMark from "./FastFilesMark";
import SiteHeader from "./SiteHeader";
import DropSurface from "./DropSurface";
import ToolCard, { type CatalogTool } from "./ToolCard";
import ToolCatalog from "./ToolCatalog";
import { usePreferences } from "./usePreferences";
import { groupKind, toolsFor, type ToolDefinition } from "@/lib/tools";
import { APP_VERSION } from "@/lib/app-info";
import { inspectFiles, isExternalFileDrag, isLargeWorkload, summarizeQueue, usableFiles, type FileQueueItem } from "@/lib/file-intake";

const copy = {
  en: {
    ask: "What would you like to do?",
    clear: "Clear",
    mixed: "Mixed PDF and image selections do not share a safe action yet. Remove a type or add matching files.",
    noReady: "Remove unavailable files before choosing a tool.",
    workload: "Large workload",
    workloadBody: "This operation may use significant memory on this device. FastFiles does not claim a fixed maximum file size because browser limits vary by device.",
    continue: "Continue anyway",
  },
  th: {
    ask: "เลือกเครื่องมือสำหรับไฟล์นี้",
    clear: "ล้าง",
    mixed: "ไฟล์ PDF และรูปภาพที่เลือกพร้อมกันยังไม่มีเครื่องมือร่วมที่ปลอดภัย กรุณาลบหนึ่งประเภทหรือเพิ่มไฟล์ชนิดเดียวกัน",
    noReady: "กรุณาลบไฟล์ที่ใช้ไม่ได้ก่อนเลือกเครื่องมือ",
    workload: "งานขนาดใหญ่",
    workloadBody: "การทำงานนี้อาจใช้หน่วยความจำมากบนอุปกรณ์นี้ FastFiles ไม่ระบุขนาดไฟล์สูงสุดตายตัว เพราะข้อจำกัดของเบราว์เซอร์แตกต่างกันในแต่ละอุปกรณ์",
    continue: "ดำเนินการต่อ",
  },
};

export default function FastFilesApp() {
  const [queue, setQueue] = useState<FileQueueItem[]>([]);
  const [activeTool, setActiveTool] = useState<ToolDefinition | null>(null);
  const [activeQr, setActiveQr] = useState(false);
  const router = useRouter();
  const preferences = usePreferences();
  const { language, theme, setTheme, toggleLanguage } = preferences;
  const [catalogKey, setCatalogKey] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState("");
  const [acceptLargeWorkload, setAcceptLargeWorkload] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = copy[language];

  const acceptFiles = useCallback(async (incoming: File[], source?: "drop" | "picker" | "paste") => {
    if (!incoming.length) return;
    setChecking(true);
    let inspected: FileQueueItem[];
    try {
      inspected = await inspectFiles(incoming);
    } catch {
      setNotice(language === "th" ? "ไม่สามารถอ่านไฟล์ได้ กรุณาลองอีกครั้ง" : "Could not read your files. Please try again.");
      return;
    } finally {
      setChecking(false);
    }
    setQueue((current) => {
      const fingerprints = new Set(current.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`));
      const additions = inspected.filter((item) => !fingerprints.has(`${item.file.name}:${item.file.size}:${item.file.lastModified}`));
      return [...current, ...additions];
    });
    if (source === "paste") {
      const count = incoming.length;
      setNotice(language === "th" ? `วางจาก clipboard ${count} ไฟล์สำเร็จ` : `Pasted ${count} file${count > 1 ? "s" : ""} from clipboard`);
      window.setTimeout(() => setNotice((current) => current.includes("clipboard") || current.includes("Pasted") ? "" : current), 2500);
    } else {
      setNotice("");
    }
    setActiveTool(null);
    setActiveQr(false);
    setAcceptLargeWorkload(false);
  }, [language]);

  useEffect(() => {
    if (activeTool || activeQr) return;
    const onPaste = (event: ClipboardEvent) => {
      const pasted = [...(event.clipboardData?.files ?? [])].map((file) => {
        if (file.name === "image.png" || file.name === "Untitled" || !file.name) {
          const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
          const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
          return new File([file], `clipboard-${stamp}.${ext}`, { type: file.type });
        }
        return file;
      });
      if (pasted.length) void acceptFiles(pasted, "paste");
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFiles, activeTool, activeQr]);

  const hasQueue = queue.length > 0;
  useEffect(() => {
    if (activeTool || activeQr || hasQueue) window.scrollTo({ top: 0, behavior: "instant" });
  }, [hasQueue, activeTool, activeQr]);

  const reset = () => {
    setQueue([]);
    setActiveTool(null);
    setActiveQr(false);
    setNotice("");
    setAcceptLargeWorkload(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const files = useMemo(() => usableFiles(queue), [queue]);
  const summary = useMemo(() => summarizeQueue(queue), [queue]);
  const availableTools = useMemo(() => toolsFor(files), [files]);
  const kind = groupKind(files);
  const largeWorkload = isLargeWorkload(summary) && !acceptLargeWorkload;
  const removeFile = (id: string) => {
    setQueue((current) => current.filter((item) => item.id !== id));
    setActiveTool(null);
    setAcceptLargeWorkload(false);
  };

  const reorderFiles = (from: number, to: number) => {
    setQueue((current) => {
      if (from < 0 || to < 0 || from >= current.length || to >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const openPicker = () => {
    if (inputRef.current) inputRef.current.value = "";
    inputRef.current?.click();
  };

  const openTool = (tool: CatalogTool) => {
    if (tool.id === "qr") {
      if (queue.length) setActiveQr(true);
      else router.push("/qr");
    } else if (availableTools.some((item) => item.id === tool.id) && !largeWorkload && !summary.errorCount) {
      setActiveTool(tool);
    } else {
      router.push(`/tools/${tool.id}`);
    }
  };

  const goHome = () => {
    reset();
    setCatalogKey((key) => key + 1);
    window.scrollTo({ top: 0 });
  };

  if (activeQr) {
    return (
      <QRGenerator
        language={language}
        theme={theme}
        onThemeChange={setTheme}
        onToggleLanguage={toggleLanguage}
        onBack={() => setActiveQr(false)}
      />
    );
  }

  if (activeTool && files.length) {
    const Workspace = activeTool.id === "word-to-pdf" || activeTool.id === "pdf-to-word" ? DocumentToolWorkspace : ToolWorkspace;
    return (
      <Workspace
        tool={activeTool}
        files={files}
        language={language}
        onToggleLanguage={toggleLanguage}
        onBack={() => setActiveTool(null)}
        onReset={reset}
      />
    );
  }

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
      <SiteHeader {...preferences} onHome={goHome} />

      <input ref={inputRef} hidden multiple type="file" accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/html,image/jpeg,image/png,image/webp,image/avif,.pdf,.docx,.html,.htm,.jpg,.jpeg,.png,.webp,.avif" onChange={(event) => void acceptFiles([...(event.target.files ?? [])])} />

      {!hasQueue && <DropSurface language={language} onBrowse={openPicker} checking={checking} />}

      {notice && <div role="status" className="notice-bar"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Close">×</button></div>}

      {hasQueue && (
        <section className="detected-panel section-shell">
          <h1 className="sr-only">{language === "th" ? "จัดการไฟล์" : "Your files"}</h1>
          <div className="detected-card">
            <FileQueue items={queue} summary={summary} language={language} onRemove={removeFile} onReorder={reorderFiles} onAdd={openPicker} onClear={reset} />

            {largeWorkload && (
              <div className="workload-warning" role="alert">
                <div><strong>{t.workload}</strong><p>{t.workloadBody}</p></div>
                <div><button className="secondary-button" onClick={reset}>{t.clear}</button><button className="primary-button small" onClick={() => setAcceptLargeWorkload(true)}>{t.continue}</button></div>
              </div>
            )}

            <div className="detected-head suggestions-head"><div><h2>{t.ask}</h2></div></div>
            {files.length === 0 || summary.errorCount > 0 ? <p className="inline-guidance">{t.noReady}</p> : kind === "mixed" ? <p className="inline-guidance">{t.mixed}</p> : (
              <div className={`suggested-tools tool-card-grid ${largeWorkload ? "disabled-zone" : ""}`}>
                {availableTools.map((tool) => <ToolCard key={tool.id} tool={tool} language={language} disabled={largeWorkload} onClick={() => setActiveTool(tool)} />)}
              </div>
            )}
          </div>
        </section>
      )}

      <div inert={checking} aria-busy={checking}>
        <ToolCatalog key={catalogKey} language={language} onOpen={openTool} />
      </div>

      <section className="privacy-section section-shell" id="privacy">
        <ShieldCheck size={32} aria-hidden="true" />
        <div>
          <h2>{language === "th" ? "ประมวลผลบนอุปกรณ์ของคุณ" : "Your files stay on your device"}</h2>
          <p>{language === "th"
            ? "FastFiles จัดการไฟล์และสร้าง QR Code ในเบราว์เซอร์โดยไม่ต้องสมัครสมาชิก บันทึกผลลัพธ์ก่อนปิดหน้าเว็บ เบราว์เซอร์จะจำภาษา ธีม มุมมอง และเครื่องมือโปรดของคุณ"
            : "FastFiles processes files and QR content in your browser. No account is needed. Download your results before closing the tab. This browser remembers your language, theme, view, and favorite tools."}</p>
        </div>
      </section>
      <footer className="about-strip section-shell" id="about">
        <div className="brand"><FastFilesMark /> FastFiles</div>
        <p>{language === "th" ? "เครื่องมือสำหรับจัดการ PDF เอกสาร รูปภาพ และ QR Code ในเบราว์เซอร์" : "Browser tools for PDFs, documents, images, and QR codes."}</p>
        <span>FastFiles v{APP_VERSION}</span>
      </footer>
      {dragging && <div className="drag-overlay"><Upload size={48} aria-hidden="true" /><strong>{language === "th" ? "วางไฟล์ได้ทุกที่" : "Drop files anywhere"}</strong><span>PDF · DOCX · HTML · JPG · PNG · WEBP · AVIF</span></div>}
    </main>
  );
}
