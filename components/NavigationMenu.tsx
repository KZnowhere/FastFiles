"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS, TOOL_CATEGORIES, type ToolDefinition } from "@/lib/tools";
import { ToolIcon } from "./ToolCard";
import styles from "./NavigationMenu.module.css";

type Language = "en" | "th";

type Props = {
  language: Language;
  variant?: "desktop" | "mobile";
};

export default function NavigationMenu({ language, variant = "desktop" }: Props) {
  const [open, setOpen] = useState(false);
  const [collapsedCats, setCollapsedCats] = useState<Set<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = variant === "mobile" ? "fastfiles-tool-menu-mobile" : "fastfiles-tool-menu";
  const pathname = usePathname();
  const qrLabel = language === "th" ? "สร้าง QR Code" : "QR Generator";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const panel = document.getElementById(menuId);
    const trigger = rootRef.current?.querySelector("button");
    const compact = window.matchMedia("(max-width: 980px)");
    const close = () => setOpen(false);
    compact.addEventListener("change", close);
    panel?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    if (variant === "mobile") {
      document.body.style.overflow = "hidden";
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") close();
      if (event.key === "Escape") {
        setOpen(false);
        trigger?.focus();
      }
      if (event.key === "Tab" && panel) {
        const links = panel.querySelectorAll<HTMLElement>("button, a");
        if (event.shiftKey && document.activeElement === links[0]) {
          event.preventDefault();
          setOpen(false);
          trigger?.focus();
        } else if (!event.shiftKey && document.activeElement === links[links.length - 1]) {
          setOpen(false);
          trigger?.focus();
        }
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const menu = document.getElementById("fastfiles-tool-menu");
      const mobileMenu = document.getElementById("fastfiles-tool-menu-mobile");
      const root = rootRef.current;
      if (root?.contains(event.target as Node)) return;
      if (menu?.contains(event.target as Node)) return;
      if (mobileMenu?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      compact.removeEventListener("change", close);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, variant, menuId]);

  const toggleCat = (key: string) => {
    setCollapsedCats((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  /* One shared PDF / Image / General taxonomy on desktop and mobile. */
  const desktopDropdown = (
    <div
      id="fastfiles-tool-menu"
      data-testid="navigation-dropdown"
      className={styles.megaMenu}
      role="navigation"
      aria-label={language === "th" ? "เมนูเครื่องมือ" : "Tools menu"}
    >
      <div className={styles.megaInner}>
        {TOOL_CATEGORIES.map((cat) => {
          const catTools = cat.toolIds
            .map((id) => TOOLS.find((t) => t.id === id))
            .filter(Boolean) as ToolDefinition[];
          return (
            <div key={cat.key} className={styles.megaCol}>
              <h3 className={styles.megaTitle}>{language === "th" ? cat.th : cat.en}</h3>
              <div className={styles.megaLinks}>
                {catTools.map((tool) => (
                  <Link
                    key={tool.id}
                    href={`/tools/${tool.id}`}
                    className={`${styles.megaLink} ${pathname === `/tools/${tool.id}` ? styles.activeLink : ""}`}
                    onClick={() => setOpen(false)}
                  >
                    <ToolIcon id={tool.id} />{language === "th" ? tool.thai : tool.label}
                  </Link>
                ))}
                {cat.key === "general" && (
                  <Link
                    data-testid="nav-qr-generator"
                    href="/qr"
                    className={`${styles.megaLink} ${pathname === "/qr" ? styles.activeLink : ""}`}
                    onClick={() => setOpen(false)}
                  >
                    <ToolIcon id="qr" />{qrLabel}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const mobileDropdown = (
    <div
      id="fastfiles-tool-menu-mobile"
      data-testid="navigation-dropdown"
      className={styles.mobileDropdown}
      role="navigation"
      aria-label={language === "th" ? "เมนูเครื่องมือ" : "Tools menu"}
    >
      {TOOL_CATEGORIES.map((cat) => {
        const catTools = cat.toolIds
          .map((id) => TOOLS.find((t) => t.id === id))
          .filter(Boolean) as ToolDefinition[];
        const isExpanded = !collapsedCats.has(cat.key);
        return (
          <div key={cat.key} className={styles.catGroup}>
            <button
              type="button"
              className={styles.catHeader}
              onClick={() => toggleCat(cat.key)}
              aria-expanded={isExpanded}
            >
              <span>{language === "th" ? cat.th : cat.en}</span>
              <svg
                className={`${styles.chevron} ${isExpanded ? styles.chevronOpen : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {isExpanded && (
              <div className={styles.catLinks}>
                {catTools.map((tool) => (
                  <Link
                    key={tool.id}
                    href={`/tools/${tool.id}`}
                    className={pathname === `/tools/${tool.id}` ? styles.activeLink : ""}
                    onClick={() => setOpen(false)}
                  >
                    <ToolIcon id={tool.id} />{language === "th" ? tool.thai : tool.label}
                  </Link>
                ))}
                {cat.key === "general" && (
                  <Link
                    data-testid="nav-qr-generator"
                    href="/qr"
                    className={pathname === "/qr" ? styles.activeLink : ""}
                    onClick={() => setOpen(false)}
                  >
                    <ToolIcon id="qr" />{qrLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className={styles.infoLinks}>
        <Link href="/#privacy" onClick={() => setOpen(false)}>{language === "th" ? "ความเป็นส่วนตัว" : "Privacy"}</Link>
        <Link href="/#about" onClick={() => setOpen(false)}>{language === "th" ? "เกี่ยวกับ" : "About"}</Link>
      </div>
    </div>
  );

  return (
    <div className={styles.root} ref={rootRef}>
      {variant === "mobile" ? (
        <button
          type="button"
          className={styles.menuButton}
          aria-label={language === "th" ? "เปิดเมนูเครื่องมือ" : "Open tools menu"}
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => {
            setOpen((v) => !v);
          }}
        >
          {open ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 12h18M3 6h18M3 18h18" />
            </svg>
          )}
        </button>
      ) : (
        <button
          type="button"
          className={styles.desktopTrigger}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={language === "th" ? "เครื่องมือ" : "Tools"}
        >
          {language === "th" ? "เครื่องมือ" : "Tools"}
          <svg
            className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}

      {open &&
        typeof document !== "undefined" &&
        createPortal(variant === "mobile" ? mobileDropdown : desktopDropdown, document.body)}
    </div>
  );
}
