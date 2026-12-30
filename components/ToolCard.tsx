import {
  CodeXml, Columns2, FileCode2, FileImage, FileInput, FileOutput, FilePenLine,
  FileSearch, Files, Hash, ImageDown, ImagePlus, LayoutGrid, Minimize2, QrCode,
  RotateCw, ScanText, Scissors, Stamp, Star, type LucideIcon,
} from "lucide-react";
import type { ToolDefinition, ToolId } from "@/lib/tools";
import type { Language } from "./usePreferences";

export type CardId = ToolId | "qr";
export const qrTool = { id: "qr", label: "QR Generator", thai: "สร้าง QR Code" } as const;
export type CatalogTool = ToolDefinition | typeof qrTool;

const details: Record<CardId, { icon: LucideIcon; tone: string; en: string; th: string }> = {
  "merge-pdf": { icon: Files, tone: "blue", en: "Combine multiple PDFs into one file.", th: "รวม PDF หลายไฟล์ให้เป็นไฟล์เดียว" },
  "split-pdf": { icon: Scissors, tone: "orange", en: "Split a PDF or extract selected pages.", th: "แยกไฟล์หรือดึงเฉพาะหน้าที่ต้องการ" },
  "pdf-n-up": { icon: Columns2, tone: "violet", en: "Fit multiple pages on a single sheet.", th: "จัดหลายหน้าลงในแผ่นเดียว พร้อมดูตัวอย่าง" },
  "compress-pdf": { icon: Minimize2, tone: "teal", en: "Reduce the size of scanned PDFs.", th: "ลดขนาด PDF ที่สแกนมาจากเอกสาร" },
  "organize-pdf": { icon: LayoutGrid, tone: "rose", en: "Reorder, duplicate, or remove pages.", th: "เรียงใหม่ ทำสำเนา หรือลบหน้า" },
  "rotate-pdf": { icon: RotateCw, tone: "cyan", en: "Rotate all pages in one go.", th: "หมุนทุกหน้าในเอกสารพร้อมกัน" },
  "word-to-pdf": { icon: FileInput, tone: "blue", en: "Convert a Word document to PDF.", th: "แปลงเอกสาร DOCX เป็น PDF" },
  "pdf-to-word": { icon: FileOutput, tone: "violet", en: "Keep the layout or get editable text.", th: "เลือกคงหน้าตาเดิมหรือให้แก้ไขข้อความได้" },
  "images-to-pdf": { icon: FileImage, tone: "teal", en: "Arrange your images in one PDF.", th: "จัดรูปภาพหลายรูปลงใน PDF เดียว" },
  "pdf-to-images": { icon: ImageDown, tone: "orange", en: "Save PDF pages as PNG images.", th: "บันทึกหน้า PDF เป็นภาพ PNG" },
  "page-numbers": { icon: Hash, tone: "cyan", en: "Choose where page numbers appear.", th: "ใส่เลขหน้าและกำหนดตำแหน่งได้" },
  "pdf-sign": { icon: FilePenLine, tone: "rose", en: "Draw, type, or add a signature image.", th: "วาด พิมพ์ หรือเลือกรูปลายเซ็น" },
  "pdf-text": { icon: ScanText, tone: "violet", en: "Save selectable text as a TXT file.", th: "ดึงข้อความที่เลือกได้เป็นไฟล์ TXT" },
  "pdf-metadata": { icon: FileSearch, tone: "blue", en: "View, edit, or clear document details.", th: "ดู แก้ไข หรือล้างข้อมูลเอกสาร" },
  "image-convert": { icon: ImagePlus, tone: "teal", en: "Crop, resize, compress, or convert.", th: "ครอป ปรับขนาด บีบอัด หรือแปลงรูปภาพ" },
  "image-resize": { icon: ImagePlus, tone: "teal", en: "Resize one image or a whole batch.", th: "ปรับขนาดรูปเดี่ยวหรือหลายรูปพร้อมกัน" },
  "image-compress": { icon: Minimize2, tone: "teal", en: "Make images smaller for sharing.", th: "ลดขนาดรูปสำหรับส่งต่อ" },
  watermark: { icon: Stamp, tone: "violet", en: "Mark an image or PDF as your own.", th: "เพิ่มลายน้ำให้รูปภาพหรือ PDF" },
  "html-to-pdf": { icon: CodeXml, tone: "orange", en: "Turn an HTML file or code into a PDF.", th: "แปลงไฟล์หรือโค้ด HTML เป็น PDF" },
  "pdf-to-html": { icon: FileCode2, tone: "blue", en: "View PDF pages as an offline website.", th: "แปลงหน้า PDF เป็นเว็บที่เปิดดูได้ออฟไลน์" },
  qr: { icon: QrCode, tone: "rose", en: "Share links, Wi-Fi, contacts, and more.", th: "สร้าง QR สำหรับลิงก์ Wi-Fi รายชื่อ และอื่น ๆ" },
};

export function toolDescription(id: CardId, language: Language) {
  return details[id][language];
}

export function ToolIcon({ id }: { id: CardId }) {
  const { icon: Icon, tone } = details[id];
  return <span className="tool-icon" data-tone={tone} aria-hidden="true"><Icon size={24} strokeWidth={1.9} /></span>;
}

type Props = {
  tool: CatalogTool;
  language: Language;
  onClick: () => void;
  disabled?: boolean;
  favorite?: boolean;
  onFavorite?: () => void;
};

export default function ToolCard({ tool, language, onClick, disabled, favorite, onFavorite }: Props) {
  const thai = language === "th";
  const label = thai ? tool.thai : tool.label;
  const favoriteLabel = thai
    ? favorite ? `นำ${label}ออกจากรายการโปรด` : `เพิ่ม${label}ในรายการโปรด`
    : favorite ? `Remove ${label} from favorites` : `Add ${label} to favorites`;

  return (
    <div className="tool-tile">
      <button type="button" className="tool-card" onClick={onClick} aria-label={label} disabled={disabled}>
        <ToolIcon id={tool.id} />
        <span className="tool-info">
          <strong className="tool-name">{label}</strong>
          <span className="tool-description">{toolDescription(tool.id, language)}</span>
        </span>
      </button>
      {onFavorite && (
        <button type="button" className="favorite" role="switch" aria-checked={favorite} aria-label={thai ? `รายการโปรด ${label}` : `Favorite ${label}`} title={favoriteLabel} onClick={onFavorite}>
          <Star size={18} aria-hidden="true" fill={favorite ? "currentColor" : "none"} />
        </button>
      )}
    </div>
  );
}
