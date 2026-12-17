"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeTemplate } from "../../mocks/knowledgeData";
// import CategoryMark from "../../components/CategoryMark";
import PagesSearch from "./PagesSearch";
import { SectionHeading } from "./SectionHeading";
import PageListSection from "./PageListSection";
import TemplatePagePreview from "../../components/TemplatePagePreview";
import {
    templatePreviewConfigs,
    templatePreviewTemplateIds,
} from "../../components/TemplatePreviewData";
import type { TemplateAccent } from "../../components/TemplatePreviewData";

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

    const recentPages = pages.slice(0, maxItems);
    const favoritePages = pages.filter((page) => page.favorite).slice(0, maxItems);
    const reviewCount = pages.filter((page) => page.needsReview).length;

    return (
        <div className="h-full overflow-hidden px-4 py-3 sm:px-8">
            <div className="flex h-full w-full items-center justify-center">
                <div className="w-full max-w-[1040px] mb-24">
                    <section className="mx-auto max-w-[680px] text-center">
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

                    <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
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
                                    const Icon = templatePreviewConfigs[id].icon;
                                    const accent = templatePreviewConfigs[id].accent;
                                    const rowAccentClasses: Record<TemplateAccent, string> = {
                                        slate: "hover:bg-slate-100/70 dark:hover:bg-slate-800/50",
                                        violet: "hover:bg-violet-50 dark:hover:bg-violet-950/35",
                                        emerald: "hover:bg-emerald-50 dark:hover:bg-emerald-950/35",
                                        amber: "hover:bg-amber-50 dark:hover:bg-amber-950/35",
                                        sky: "hover:bg-sky-50 dark:hover:bg-sky-950/35",
                                    };
                                    const iconAccentClasses: Record<TemplateAccent, string> = {
                                        slate: "text-slate-600 dark:text-slate-300",
                                        violet: "text-violet-600 dark:text-violet-300",
                                        emerald: "text-emerald-600 dark:text-emerald-300",
                                        amber: "text-amber-600 dark:text-amber-300",
                                        sky: "text-sky-600 dark:text-sky-300",
                                    };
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
                                        className={`group flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${rowAccentClasses[accent]}`}
                                    >
                                        <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${iconAccentClasses[accent]}`} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[10px] font-medium text-foreground">{t(`templates.options.${id}.title`)}</span>
                                        </span>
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
                        <button type="button" onClick={onGoToReview} className="mx-auto mt-4 flex items-center gap-1 text-[9px] font-medium text-muted-foreground hover:text-foreground">
                            {t("home.review-line", { count: reviewCount })}
                        </button>
                    )}
                </div>
            </div>

        </div>
    );
};

export default KnowledgeInitialView;
