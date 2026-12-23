"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import type { KnowledgePage } from "../../mocks/knowledgeData";
import CategoryMark from "../../components/CategoryMark";

type PagesSearchProps = {
    pages: KnowledgePage[];
    query: string;
    onQueryChange: (query: string) => void;
    onSelectPage: (pageId: string) => void;
    autoFocus?: boolean;
    enableSlashShortcut?: boolean;
    onClose?: () => void;
};

const PagesSearch = ({
    pages,
    query,
    onQueryChange,
    onSelectPage,
    autoFocus = false,
    enableSlashShortcut = false,
    onClose,
}: PagesSearchProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const inputRef = useRef<HTMLInputElement>(null);
    const listId = useId();
    const [activeIndex, setActiveIndex] = useState(0);
    const searchTerm = query.trim().toLocaleLowerCase();
    const results = useMemo(() => {
        if (!searchTerm) return [];
        return pages.filter((page) =>
            page.title.toLocaleLowerCase().includes(searchTerm)
            || page.blocks.some((block) => block.text?.toLocaleLowerCase().includes(searchTerm))
        );
    }, [pages, searchTerm]);

    useEffect(() => {
        if (autoFocus) inputRef.current?.focus();
    }, [autoFocus]);

    useEffect(() => {
        setActiveIndex(0);
    }, [query, pages]);

    useEffect(() => {
        if (!enableSlashShortcut) return;
        const handleShortcut = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const target = event.target;
            if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
            if (event.key === "/") {
                event.preventDefault();
                inputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", handleShortcut);
        return () => window.removeEventListener("keydown", handleShortcut);
    }, [enableSlashShortcut]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Escape" && onClose) {
            event.preventDefault();
            onClose();
            return;
        }
        if (results.length === 0) return;
        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((current) => Math.min(current + 1, results.length - 1));
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((current) => Math.max(current - 1, 0));
        } else if (event.key === "Enter") {
            event.preventDefault();
            onSelectPage(results[activeIndex]?.id ?? results[0].id);
        }
    };

    return (
        <div className="relative w-full">
            <label className="relative block">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    ref={inputRef}
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t("home.search-placeholder")}
                    aria-label={t("home.search-placeholder")}
                    aria-expanded={Boolean(searchTerm)}
                    aria-controls={listId}
                    aria-activedescendant={searchTerm && results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined}
                    role="combobox"
                    autoFocus={autoFocus}
                    className="h-12 rounded-xl bg-muted pl-10 text-[12px] shadow-[0_7px_24px_rgba(27,54,39,0.07)] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
                />
                <kbd className="pointer-events-none absolute right-3.5 top-1/2 flex h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-background px-1.5 text-[10px] font-semibold text-muted-foreground shadow-sm">
                    /
                </kbd>
            </label>

            {searchTerm && (
                <div id={listId} role="listbox" className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_16px_45px_rgba(27,54,39,0.14)]">
                    {results.length > 0 ? results.map((page, index) => (
                        <button
                            key={page.id}
                            id={`${listId}-${page.id}`}
                            type="button"
                            role="option"
                            aria-selected={index === activeIndex}
                            onMouseEnter={() => setActiveIndex(index)}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => onSelectPage(page.id)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${index === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent hover:text-accent-foreground"}`}
                        >
                            <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-foreground">{page.title}</span>
                            <CategoryMark category={page.category} label={t(`categories.${page.category}`)} chip />
                            <span className="shrink-0 text-[12px] leading-none text-slate-600 dark:text-slate-300">{t(`times.${page.updated}`)}</span>
                        </button>
                    )) : (
                        <p className="px-3 py-4 text-center text-[10px] text-muted-foreground">{t("empty-title")}</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default PagesSearch;
