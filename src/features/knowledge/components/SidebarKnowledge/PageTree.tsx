"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Pin } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage } from "../../mocks/knowledgeData";
import PageTreeItem from "./PageTreeItem";

type PageTreeProps = {
    pages: KnowledgePage[];
    pinnedPageIds: string[];
    activePageId: string | null;
    searchQuery: string;
    onSelectPage: (id: string) => void;
    onCreateChild: (parentId: string) => void;
    onDropPage: (draggedId: string, targetId: string) => void;
    onPageAction: (pageId: string, action: "feature" | "duplicate" | "share" | "archive" | "delete") => void;
    onClose: () => void;
};

const PageTree = ({ pages, pinnedPageIds, activePageId, searchQuery, onSelectPage, onCreateChild, onDropPage, onPageAction, onClose }: PageTreeProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [pinnedExpanded, setPinnedExpanded] = useState(true);
    const filteredPages = useMemo(() => {
        const query = searchQuery.trim().toLocaleLowerCase();
        if (!query) return pages;
        const matches = pages.filter((page) => page.title.toLocaleLowerCase().includes(query));
        const ancestorIds = new Set<string>();
        matches.forEach((match) => {
            let parentId = match.parentId;
            while (parentId) {
                ancestorIds.add(parentId);
                parentId = pages.find((page) => page.id === parentId)?.parentId;
            }
        });
        return pages.filter((page) => matches.includes(page) || ancestorIds.has(page.id));
    }, [pages, searchQuery]);
    const pinnedPages = filteredPages.filter((page) => pinnedPageIds.includes(page.id));
    const rootPages = filteredPages.filter((page) => !page.parentId || !filteredPages.some((candidate) => candidate.id === page.parentId));

    return (
        <div className="space-y-4">
            {pinnedPages.length > 0 && (
                <section>
                    <button type="button" onClick={() => setPinnedExpanded((current) => !current)} className="mb-1.5 flex h-6 w-full items-center gap-2 px-2 text-left">
                        <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${pinnedExpanded ? "" : "-rotate-90"}`} />
                        <Pin className="h-3 w-3 text-muted-foreground" />
                        <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{t("pinned")}</span>
                    </button>
                    {pinnedExpanded && (
                        <div className="space-y-0.5">
                            {pinnedPages.map((page) => (
                                <PageTreeItem
                                    key={`pinned-${page.id}`}
                                    page={page}
                                    pages={[]}
                                    activePageId={activePageId}
                                    depth={0}
                                    onSelect={onSelectPage}
                                    onCreateChild={onCreateChild}
                                    onDropPage={onDropPage}
                                    onPageAction={onPageAction}
                                    onClose={onClose}
                                    expandLabel={t("tree.expand")}
                                    collapseLabel={t("tree.collapse")}
                                    createChildLabel={t("tree.create-child")}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}
            <section>
                <div className="space-y-0.5">
                    {rootPages.map((page) => (
                        <PageTreeItem
                            key={page.id}
                            page={page}
                            pages={filteredPages}
                            activePageId={activePageId}
                            depth={0}
                            onSelect={onSelectPage}
                            onCreateChild={onCreateChild}
                            onDropPage={onDropPage}
                            onPageAction={onPageAction}
                            onClose={onClose}
                            expandLabel={t("tree.expand")}
                            collapseLabel={t("tree.collapse")}
                            createChildLabel={t("tree.create-child")}
                        />
                    ))}
                    {searchQuery.trim() && filteredPages.length === 0 && (
                        <p className="px-2 py-4 text-[10px] text-muted-foreground">{t("empty-title")}</p>
                    )}
                </div>
            </section>
        </div>
    );
};

export default PageTree;
