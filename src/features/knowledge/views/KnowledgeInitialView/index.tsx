"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeTemplate } from "../../mocks/knowledgeData";
// import CategoryMark from "../../components/CategoryMark";
import PagesSearch from "./PagesSearch";
import { SectionHeading } from "./SectionHeading";
import PageListSection from "./PageListSection";
import TemplatePagePreview from "../../components/TemplatePagePreview";
import {
    templatePreviewTemplateIds,
} from "../../components/TemplatePreviewData";
import { DocumentIcon, templateDocumentTypes } from "../../documentVisuals";
import { getFavoritesExcludingRecent } from "../../knowledgeListUtils";

type HomeViewProps = {
    pages: KnowledgePage[];
    query: string;
    onQueryChange: (query: string) => void;
    onSelectPage: (pageId: string) => void;
    onCreateTemplate: (template: KnowledgeTemplate) => void;
    onToggleFavorite: (pageId: string) => void;
    onGoToReview: () => void;
};

const KnowledgeInitialView = ({
    pages,
    query,
    onQueryChange,
    onSelectPage,
    onCreateTemplate,
    onToggleFavorite,
    onGoToReview,
}: HomeViewProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [maxItems, setMaxItems] = useState(4);
    const [activeTemplate, setActiveTemplate] = useState<KnowledgeTemplate | null>(null);
    const [canHoverPreview, setCanHoverPreview] = useState(false);
    const openTimer = useRef<number | null>(null);
    const closeTimer = useRef<number | null>(null);
    const templateButtons = useRef<Array<HTMLButtonElement | null>>([]);
    const previewId = "knowledge-template-preview";

    const clearOpenTimer = () => {
        if (openTimer.current !== null) window.clearTimeout(openTimer.current);
        openTimer.current = null;
    };

    const clearCloseTimer = () => {
        if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
        closeTimer.current = null;
    };

    const openPreview = (template: KnowledgeTemplate, delayed: boolean) => {
        clearOpenTimer();
        clearCloseTimer();
        if (activeTemplate !== null && !delayed) {
            setActiveTemplate(template);
            return;
        }
        if (activeTemplate !== null) {
            setActiveTemplate(template);
            return;
        }
        if (delayed) {
            openTimer.current = window.setTimeout(() => setActiveTemplate(template), 200);
        } else {
            setActiveTemplate(template);
        }
    };

    const closePreview = (delayed = true) => {
        clearOpenTimer();
        clearCloseTimer();
        if (delayed) {
            closeTimer.current = window.setTimeout(() => {
                setActiveTemplate(null);
            }, 120);
        } else {
            setActiveTemplate(null);
        }
    };

    useEffect(() => {
        const media = window.matchMedia("(max-height: 719px)");
        const update = () => setMaxItems(media.matches ? 3 : 4);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    useEffect(() => {
        const hoverMedia = window.matchMedia("(hover: hover) and (pointer: fine)");
        const updateHover = () => setCanHoverPreview(hoverMedia.matches);
        updateHover();
        hoverMedia.addEventListener("change", updateHover);
        return () => {
            hoverMedia.removeEventListener("change", updateHover);
            clearOpenTimer();
            clearCloseTimer();
        };
    }, []);

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const target = event.target;
            if (target instanceof HTMLElement && (
                target.isContentEditable
                || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
            )) return;
            if (event.key.toLocaleLowerCase() === "b") {
                event.preventDefault();
                onCreateTemplate("blank");
            }
        };
        window.addEventListener("keydown", handleShortcut);
        return () => window.removeEventListener("keydown", handleShortcut);
    }, [onCreateTemplate]);

    const recentPages = pages.slice(0, maxItems);
    const favoritePages = getFavoritesExcludingRecent(pages, recentPages, maxItems);
    const reviewCount = pages.filter((page) => page.needsReview).length;

    return (
        <div className="h-full overflow-hidden px-4 py-3 sm:px-8">
            <div className="flex h-full w-full items-center justify-center">
                <div className="w-full max-w-[680px]">
                    <section className="w-full text-center">
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{t("home.eyebrow")}</p>
                        <h1 className="mb-4 text-[25px] font-semibold tracking-[-0.05em] text-foreground sm:text-[29px]">{t("home.search-title")}</h1>
                        <PagesSearch
                            pages={pages}
                            query={query}
                            onQueryChange={onQueryChange}
                            onSelectPage={onSelectPage}
                            autoFocus
                            enableSlashShortcut
                        />
                    </section>

                    <div className="mt-5 grid grid-cols-3 gap-3">
                        <section
                            className="relative min-w-0"
                            onPointerLeave={() => {
                                if (canHoverPreview) closePreview();
                            }}
                        >
                            <SectionHeading title={t("home.start")} />
                            <div
                                role="listbox"
                                aria-label={t("home.start")}
                                className="space-y-0.5"
                            >
                                {templatePreviewTemplateIds.map((id, index) => {
                                    return (
                                    <button
                                        key={id}
                                        type="button"
                                        ref={(element) => {
                                            templateButtons.current[index] = element;
                                        }}
                                        role="option"
                                        aria-selected={activeTemplate === id}
                                        aria-describedby={activeTemplate === id ? previewId : undefined}
                                        onClick={() => onCreateTemplate(id)}
                                        onPointerEnter={() => {
                                            if (canHoverPreview) openPreview(id, true);
                                        }}
                                        onFocus={() => {
                                            if (canHoverPreview) openPreview(id, false);
                                        }}
                                        onKeyDown={(event) => {
                                            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                                                event.preventDefault();
                                                const direction = event.key === "ArrowDown" ? 1 : -1;
                                                const nextIndex = (index + direction + templatePreviewTemplateIds.length) % templatePreviewTemplateIds.length;
                                                templateButtons.current[nextIndex]?.focus();
                                            } else if (event.key === "Enter") {
                                                event.preventDefault();
                                                onCreateTemplate(id);
                                            } else if (event.key === "Escape") {
                                                event.preventDefault();
                                                closePreview(false);
                                            }
                                        }}
                                        className={`group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/70`}
                                    >
                                        <DocumentIcon documentType={templateDocumentTypes[id]} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[10px] font-medium text-foreground">{t(`templates.options.${id}.title`)}</span>
                                        </span>
                                        {id === "blank" && (
                                            <kbd className="ml-auto flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 text-[9px] font-semibold text-muted-foreground shadow-sm">
                                                B
                                            </kbd>
                                        )}
                                    </button>
                                    );
                                })}
                            </div>
                            {activeTemplate && canHoverPreview && (
                                <div
                                    className="absolute left-full top-0 z-50 ml-3"
                                    onPointerEnter={() => clearCloseTimer()}
                                    onPointerLeave={() => closePreview()}
                                >
                                    <TemplatePagePreview template={activeTemplate} id={previewId} />
                                </div>
                            )}
                        </section>

                        <PageListSection
                            title={t("home.recent")}
                            pages={recentPages}
                            onSelectPage={onSelectPage}
                            onToggleFavorite={onToggleFavorite}
                            showFavoriteIndicator
                        />

                        <PageListSection
                            title={t("home.favorites")}
                            pages={favoritePages}
                            onSelectPage={onSelectPage}
                            onToggleFavorite={onToggleFavorite}
                            emptyMessage={t("home.favorite-empty")}
                        />
                    </div>

                    {reviewCount > 0 && (
                        <button
                            type="button"
                            onClick={onGoToReview}
                            className="mx-auto mt-4 flex h-8 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 text-[11px] font-semibold text-amber-800 transition-colors hover:border-amber-300 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:border-amber-700 dark:hover:bg-amber-950"
                        >
                            <CircleAlert className="h-3.5 w-3.5" />
                            {t("review-chip", { count: reviewCount })}
                        </button>
                    )}
                </div>
            </div>

        </div>
    );
};

export default KnowledgeInitialView;
