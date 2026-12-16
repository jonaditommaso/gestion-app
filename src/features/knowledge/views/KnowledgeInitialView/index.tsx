"use client";

import { useEffect, useState } from "react";
import { BookOpen, FileText, ListChecks, PanelsTopLeft, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeTemplate } from "../../mocks/knowledgeData";
// import CategoryMark from "../../components/CategoryMark";
import PagesSearch from "./PagesSearch";
import { SectionHeading } from "./SectionHeading";
import PageListSection from "./PageListSection";

type HomeViewProps = {
    pages: KnowledgePage[];
    query: string;
    onQueryChange: (query: string) => void;
    onSelectPage: (pageId: string) => void;
    onCreateTemplate: (template: KnowledgeTemplate) => void;
    onToggleFavorite: (pageId: string) => void;
    onGoToReview: () => void;
};

const templateOptions: { id: KnowledgeTemplate; icon: typeof FileText }[] = [
    { id: "blank", icon: FileText },
    { id: "meeting", icon: Users },
    { id: "guide", icon: BookOpen },
    { id: "playbook", icon: ListChecks },
    { id: "project", icon: PanelsTopLeft },
];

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

    useEffect(() => {
        const media = window.matchMedia("(max-height: 719px)");
        const update = () => setMaxItems(media.matches ? 3 : 4);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    const recentPages = pages.slice(0, maxItems);
    const favoritePages = pages.filter((page) => page.favorite).slice(0, maxItems);
    const reviewCount = pages.filter((page) => page.needsReview).length;

    return (
        <div className="h-full overflow-hidden px-4 py-3 sm:px-8">
            <div className="flex h-full w-full items-center justify-center">
                <div className="w-full max-w-[1040px]">
                    <section className="mx-auto max-w-[680px] text-center">
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#7d927e]">{t("home.eyebrow")}</p>
                        <h1 className="mb-4 text-[25px] font-semibold tracking-[-0.05em] text-[#263b2d] sm:text-[29px]">{t("home.search-title")}</h1>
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
                        <section className="min-w-0">
                            <SectionHeading title={t("home.start")} />
                            <div className="space-y-0.5">
                                {templateOptions.map(({ id, icon: Icon }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => onCreateTemplate(id)}
                                        className="group flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#f1f5ef]"
                                    >
                                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#617c66]" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[10px] font-medium text-[#526258] group-hover:text-[#31563c]">{t(`templates.options.${id}.title`)}</span>
                                            {/* <span className="mt-0.5 block text-[8px] leading-[1.35] text-[#89948b]">{t(`templates.options.${id}.description`)}</span> */}
                                        </span>
                                    </button>
                                ))}
                            </div>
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
                        <button type="button" onClick={onGoToReview} className="mx-auto mt-4 flex items-center gap-1 text-[9px] font-medium text-[#728078] hover:text-[#3f6748]">
                            {t("home.review-line", { count: reviewCount })}
                        </button>
                    )}
                </div>
            </div>

        </div>
    );
};

export default KnowledgeInitialView;
