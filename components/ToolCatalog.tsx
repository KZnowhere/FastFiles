import { useEffect, useRef, useState } from "react";
import { Blocks, FileText, Image as Picture, LayoutGrid, List, Search, Star, Wrench, X } from "lucide-react";
import { TOOL_CATEGORIES, TOOLS, searchTools, type ToolCategory } from "@/lib/tools";
import ToolCard, { qrTool, type CardId, type CatalogTool } from "./ToolCard";
import { readPreference, savePreference, type Language } from "./usePreferences";

const filters = [
  { key: "all", en: "All tools", th: "ทั้งหมด", icon: Blocks },
  { key: "pdf", en: "PDF", th: "PDF", icon: FileText },
  { key: "image", en: "Images", th: "รูปภาพ", icon: Picture },
  { key: "general", en: "General", th: "ทั่วไป", icon: Wrench },
  { key: "favorites", en: "Favorites", th: "รายการโปรด", icon: Star },
] as const;

type Filter = (typeof filters)[number]["key"];
const groups = TOOL_CATEGORIES.map((category) => {
  const tools: CatalogTool[] = category.toolIds.flatMap((id) => TOOLS.filter((tool) => tool.id === id));
  if (category.key === "general") tools.push(qrTool);
  return { ...category, tools };
});

function readFavorites(): CardId[] {
  try {
    const data: unknown = JSON.parse(readPreference("favorites") || "[]");
    return Array.isArray(data) ? data.filter((id) => id === "qr" || TOOLS.some((tool) => tool.id === id)) : [];
  } catch {
    return [];
  }
}

export default function ToolCatalog({ language, onOpen }: { language: Language; onOpen: (tool: CatalogTool) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [favorites, setFavorites] = useState<CardId[]>([]);
  const [list, setList] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const input = useRef<HTMLInputElement>(null);
  const thai = language === "th";

  useEffect(() => {
    setFavorites(readFavorites());
    setList(readPreference("view") === "list");
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘ K");
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
        input.current?.closest("section")?.scrollIntoView({ block: "start" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function toggleFavorite(id: CardId) {
    const next = favorites.includes(id) ? favorites.filter((value) => value !== id) : [...favorites, id];
    setFavorites(next);
    savePreference("favorites", JSON.stringify(next));
  }

  const matches = new Set<CardId>(searchTools(query).map((tool) => tool.id));
  if (query.toLowerCase().trim().split(/\s+/).every((word) =>
    "qr code generator wifi wi-fi url vcard sms email contact คิวอาร์ ไวไฟ สร้าง อีเมล ลิงก์".includes(word))) matches.add("qr");

  const showGroup = (key: ToolCategory["key"]) => filter === "all" || filter === "favorites" || key === filter;
  const visible = groups.filter((group) => showGroup(group.key)).map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => matches.has(tool.id) && (filter !== "favorites" || favorites.includes(tool.id))),
  })).filter((group) => group.tools.length);
  const results = visible.flatMap((group) => group.tools);
  const noFavorites = filter === "favorites" && !favorites.length;

  return (
    <section className="tool-section section-shell" id="tools" aria-labelledby="tools-title" data-view={list ? "list" : "grid"}>
      <h2 className="sr-only" id="tools-title">{thai ? "เครื่องมือทั้งหมด" : "Tool library"}</h2>
      <div className="catalog-toolbar">
        <div className="catalog-filters" role="group" aria-label={thai ? "หมวดหมู่" : "Filter tools"}>
          {filters.map(({ key, icon: Icon, ...label }) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              <Icon aria-hidden="true" size={17} />{label[language]}
            </button>
          ))}
        </div>
        <div className="tool-search-wrap">
          <Search size={18} aria-hidden="true" />
          <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder={thai ? "ค้นหาเครื่องมือ" : "Search tools…"}
            aria-label={thai ? "คุณต้องการทำอะไร?" : "What do you want to do?"}
            aria-keyshortcuts="Control+K Meta+K"
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape") setQuery("");
              if (event.key === "Enter" && results.length) onOpen(results[0]);
            }} />
          {query ? <button type="button" aria-label={thai ? "ล้างคำค้น" : "Clear search"} onClick={() => { setQuery(""); input.current?.focus(); }}>
            <X size={16} />
          </button> : <kbd aria-hidden="true">{shortcut}</kbd>}
        </div>
        <div className="catalog-view" role="group" aria-label={thai ? "มุมมอง" : "View"}>
          {[LayoutGrid, List].map((Icon, index) => {
            const name = (thai ? ["ตาราง", "รายการ"] : ["Grid view", "List view"])[index];
            return (
              <button type="button" key={name} aria-label={name} title={name} aria-pressed={list === Boolean(index)}
                onClick={() => { setList(Boolean(index)); savePreference("view", index ? "list" : "grid"); }}>
                <Icon size={18} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="sr-only">{thai ? `พบ ${results.length} เครื่องมือ` : `${results.length} tools found`}</p>
      {visible.map((group) => (
        <div key={group.key} className="tool-category">
          <div className="category-heading">
            <h3>{group[language]}</h3><span>{group.tools.length}</span>
          </div>
          <div className="tool-card-grid">
            {group.tools.map((tool) => (
              <ToolCard key={tool.id} language={language} tool={tool} onClick={() => onOpen(tool)}
                favorite={favorites.includes(tool.id)} onFavorite={() => toggleFavorite(tool.id)} />
            ))}
          </div>
        </div>
      ))}
      {!results.length && (
        <div className="catalog-empty">
          {noFavorites ? <Star aria-hidden="true" /> : <Search aria-hidden="true" />}
          <strong>{noFavorites ? thai ? "ยังไม่มีเครื่องมือโปรด" : "No favorites yet" : thai ? "ไม่พบเครื่องมือ" : "No matching tools"}</strong>
          <span>{noFavorites ? thai ? "กดรูปดาวบนเครื่องมือเพื่อเก็บไว้ที่นี่" : "Select the star on a tool to save it here." : thai ? "ลองคำค้นอื่นหรือเปลี่ยนหมวดหมู่" : "Try another keyword or category."}</span>
          <button type="button" className="secondary-button" onClick={() => { setFilter("all"); setQuery(""); }}>
            {thai ? "ดูเครื่องมือทั้งหมด" : "View all tools"}
          </button>
        </div>
      )}
    </section>
  );
}
