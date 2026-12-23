"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Home, LayoutList } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeTemplate } from "../../mocks/knowledgeData";
import NewPageSplitButton from "./NewPageSplitButton";
import PageTree from "./PageTree";
import PageCategorySwitcher from "./PageCategorySwitcher";

type SidebarKnowledgeProps = {
    pages: KnowledgePage[];
    pinnedPageIds: string[];
    selectedPageId: string | null;
    homeActive: boolean;
    tableActive: boolean;
    mobileOpen: boolean;
    collapsed: boolean;
    // onOpenSearch: () => void;
    onSelectPage: (pageId: string) => void;
    onGoHome: () => void;
    onGoToTable: () => void;
    onCreateFromTemplate: (template: KnowledgeTemplate, parentId?: string, projectName?: string, categoryId?: string | null) => void;
    onCreateChild: (parentId: string) => void;
    onDropPage: (draggedId: string, targetId: string) => void;
    onPageAction: (pageId: string, action: "feature" | "duplicate" | "share" | "archive" | "delete") => void;
    onClose: () => void;
};

const SidebarKnowledge = ({
    pages,
    pinnedPageIds,
    selectedPageId,
    homeActive,
    tableActive,
    mobileOpen,
    collapsed,
    // onOpenSearch,
    onSelectPage,
    onGoHome,
    onGoToTable,
    onCreateFromTemplate,
    onCreateChild,
    onDropPage,
    onPageAction,
    onClose,
}: SidebarKnowledgeProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const currentSpacePages = useMemo(() => pages.filter((page) => !page.archived), [pages]);
    const [sidebarWidth, setSidebarWidth] = useState(280);
    const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
    const [isResizing, setIsResizing] = useState(false);
    const resizeStart = useRef({ x: 0, width: 280 });

    useEffect(() => {
        if (!isResizing) return;
        const handleMove = (event: PointerEvent) => {
            const width = resizeStart.current.width + event.clientX - resizeStart.current.x;
            setSidebarWidth(Math.min(360, Math.max(240, width)));
        };
        const handleUp = () => setIsResizing(false);
        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleUp);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
        return () => {
            window.removeEventListener("pointermove", handleMove);
            window.removeEventListener("pointerup", handleUp);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
        };
    }, [isResizing]);

    return (
        <>
            {mobileOpen && <button type="button" aria-label={t("close-sidebar")} onClick={onClose} className="fixed inset-0 z-40 bg-[#14251b]/35 backdrop-blur-[2px] lg:hidden" />}
            {(!collapsed || mobileOpen) && (
                <aside style={{ width: sidebarWidth }} className={`relative z-20 flex shrink-0 flex-col border-r border-background bg-sidebar transition-transform duration-200 lg:static lg:translate-x-0 ${mobileOpen ? "fixed inset-y-0 left-0 translate-x-0 shadow-2xl" : `fixed inset-y-0 -left-full lg:relative lg:left-auto ${collapsed ? "lg:hidden" : ""}`}`}>
                    <div className="border-b border-background px-3.5 py-3.5">
                        <div className="flex items-center gap-2">
                            <div className="min-w-0 flex-1">
                                <PageCategorySwitcher onCategoryChange={setActiveCategoryId} />
                            </div>
                            {/* <button type="button" aria-label={t("search-placeholder")} onClick={onOpenSearch} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-background bg-sidebar text-muted-foreground hover:bg-muted-foreground/20">
                                <Search className="h-3.5 w-3.5" />
                            </button> */}
                        </div>
                        <div className="mt-2.5">
                            <NewPageSplitButton onCreate={(template) => onCreateFromTemplate(template, undefined, undefined, activeCategoryId)} />
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
                        <nav className="mb-4 space-y-0.5">
                            <button type="button" onClick={() => {
                                onGoHome();
                                onClose();
                            }} className={`flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium transition-colors ${homeActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}>
                                <Home className="h-3.5 w-3.5" />
                                {t("home-label")}
                            </button>
                            <button type="button" onClick={() => {
                                onGoToTable();
                                onClose();
                            }} className={`flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[10px] font-medium transition-colors ${tableActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}>
                                <LayoutList className="h-3.5 w-3.5" />
                                {t("all-pages")}
                            </button>
                        </nav>
                        <PageTree
                            pages={currentSpacePages}
                            pinnedPageIds={pinnedPageIds}
                            activePageId={selectedPageId}
                            searchQuery=""
                            onSelectPage={onSelectPage}
                            onCreateChild={onCreateChild}
                            onDropPage={onDropPage}
                            onPageAction={onPageAction}
                            onClose={onClose}
                        />
                    </div>
                    <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={t("sidebar.resize")}
                        onPointerDown={(event) => {
                            event.preventDefault();
                            resizeStart.current = { x: event.clientX, width: sidebarWidth };
                            setIsResizing(true);
                        }}
                        className="absolute inset-y-0 right-[-3px] z-50 w-[6px] cursor-col-resize"
                    />
                </aside>
            )}
        </>
    );
};

export default SidebarKnowledge;
