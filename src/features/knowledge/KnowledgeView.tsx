"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import SidebarKnowledge from "./components/SidebarKnowledge";
import PageEditor from "./views/PageView/PageEditor";
import PageHeader, { type PageHeaderAction } from "./views/PageView/PageHeader";
import KnowledgeInitialView from "./views/KnowledgeInitialView";
import DetailsPanel from "./components/DetailsPanel";
// import KnowledgeSearch from "./views/KnowledgeInitialView/PagesSearch";
import PagesTableView from "./views/PagesTableView";
import {
    initialKnowledgePages,
    initialKnowledgeSpaces,
    mockRelatedItems,
    mockTasks,
    type EditorBlock,
    type KnowledgeCategory,
    type KnowledgePage,
    type KnowledgeSpace,
    type KnowledgeStatus,
    type KnowledgeTemplate,
    type Task,
} from "./mocks/knowledgeData";

type ViewMode = "home" | "table" | "page";

const KnowledgeView = () => {
    const t = useTranslations("landing.docs.knowledge");
    const [pages, setPages] = useState<KnowledgePage[]>(() => initialKnowledgePages.map((page) => ({
        ...page,
        blocks: [...page.blocks],
        linkedTaskIds: [...page.linkedTaskIds],
        backlinks: [...page.backlinks],
        comments: [...page.comments],
        versions: [...page.versions],
        tags: [...page.tags],
    })));
    const tasks: Task[] = mockTasks;
    const [spaces, setSpaces] = useState<KnowledgeSpace[]>(initialKnowledgeSpaces);
    const [activeSpaceId, setActiveSpaceId] = useState("general");
    const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>("home");
    const [searchQuery, setSearchQuery] = useState("");
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isContextOpen, setIsContextOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    // const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [tableStatusFilter, setTableStatusFilter] = useState<KnowledgeStatus | "all">("all");
    const pageUrlInitialized = useRef(false);

    const selectedPage = pages.find((page) => page.id === selectedPageId) ?? null;
    const activeSpacePages = pages.filter((page) => page.spaceId === activeSpaceId && !page.archived);
    const linkedTasks = selectedPage ? tasks.filter((task) => selectedPage.linkedTaskIds.includes(task.id)) : [];
    const availableTasks = selectedPage ? tasks.filter((task) => !selectedPage.linkedTaskIds.includes(task.id)) : [];
    const pinnedPageIds = pages.filter((page) => page.favorite).map((page) => page.id);
    const breadcrumbs = useMemo(() => {
        if (!selectedPage) return [];
        const path: KnowledgePage[] = [];
        let current: KnowledgePage | undefined = selectedPage;
        while (current) {
            path.unshift(current);
            current = current.parentId ? pages.find((page) => page.id === current?.parentId) : undefined;
        }
        return path;
    }, [pages, selectedPage]);
    const connectedCount = selectedPage
        ? linkedTasks.length + (selectedPage.related ? 1 : 0) + selectedPage.backlinks.length
        : 0;

    useEffect(() => {
        const timeout = window.setTimeout(() => setIsLoading(false), 350);
        return () => window.clearTimeout(timeout);
    }, []);

    useEffect(() => {
        if (pageUrlInitialized.current) return;
        pageUrlInitialized.current = true;
        const pageId = new URLSearchParams(window.location.search).get("page");
        const page = pages.find((candidate) => candidate.id === pageId);
        if (page) {
            setSelectedPageId(page.id);
            setActiveSpaceId(page.spaceId);
            setViewMode("page");
            setIsContextOpen(true);
        } else if (new URLSearchParams(window.location.search).get("view") === "all") {
            setSelectedPageId(null);
            setViewMode("table");
        }
    }, [pages]);

    useEffect(() => {
        let homeShortcutArmed = false;
        let shortcutTimeout: number | undefined;
        const handleShortcut = (event: KeyboardEvent) => {
            const target = event.target;
            if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
            if (event.key.toLocaleLowerCase() === "g") {
                homeShortcutArmed = true;
                window.clearTimeout(shortcutTimeout);
                shortcutTimeout = window.setTimeout(() => {
                    homeShortcutArmed = false;
                }, 900);
                return;
            }
            if (event.key.toLocaleLowerCase() === "h" && homeShortcutArmed) {
                event.preventDefault();
                goHome();
                homeShortcutArmed = false;
                window.clearTimeout(shortcutTimeout);
                return;
            }
            homeShortcutArmed = false;
            window.clearTimeout(shortcutTimeout);
        };
        window.addEventListener("keydown", handleShortcut);
        return () => {
            window.removeEventListener("keydown", handleShortcut);
            window.clearTimeout(shortcutTimeout);
        };
    }, []);

    const updatePage = (pageId: string, updates: Partial<KnowledgePage>) => {
        setPages((current) => current.map((page) => page.id === pageId ? { ...page, ...updates, updated: "today" } : page));
    };

    const openPage = (pageId: string) => {
        const page = pages.find((candidate) => candidate.id === pageId);
        if (!page) return;
        setSelectedPageId(pageId);
        setActiveSpaceId(page.spaceId);
        setViewMode("page");
        setIsContextOpen(true);
        setIsSidebarOpen(false);
        setIsSidebarCollapsed(false);
        // setIsSearchOpen(false);
        window.history.replaceState(window.history.state, "", `/knowledge?page=${encodeURIComponent(pageId)}`);
    };

    function goHome() {
        setSelectedPageId(null);
        setViewMode("home");
        setIsContextOpen(false);
        setIsSidebarOpen(false);
        // setIsSearchOpen(false);
        setSearchQuery("");
        window.history.replaceState(window.history.state, "", "/knowledge");
    }

    const goToTable = (statusFilter: KnowledgeStatus | "all" = "all") => {
        setSelectedPageId(null);
        setViewMode("table");
        setIsContextOpen(false);
        setIsSidebarOpen(false);
        // setIsSearchOpen(false);
        setTableStatusFilter(statusFilter);
        window.history.replaceState(window.history.state, "", "/knowledge?view=all");
    };

    const handleCreatePage = (template: KnowledgeTemplate, parentId?: string, projectName?: string) => {
        const categoryByTemplate: Record<KnowledgeTemplate, KnowledgeCategory> = {
            blank: "guides",
            guide: "guides",
            meeting: "templates",
            playbook: "process",
            project: "process",
        };
        const pageBlocks: Record<KnowledgeTemplate, EditorBlock[]> = {
            blank: [{ id: `block-${Date.now()}`, type: "paragraph", text: "" }],
            guide: [
                { id: `block-${Date.now()}-1`, type: "h2", text: t("templates.defaults.guide.heading") },
                { id: `block-${Date.now()}-2`, type: "paragraph", text: t("templates.defaults.guide.paragraph") },
                { id: `block-${Date.now()}-3`, type: "h2", text: t("templates.defaults.guide.steps") },
                { id: `block-${Date.now()}-4`, type: "numberedList", text: "" },
            ],
            meeting: [
                { id: `block-${Date.now()}-1`, type: "h2", text: t("templates.defaults.meeting.objective") },
                { id: `block-${Date.now()}-2`, type: "paragraph", text: "" },
                { id: `block-${Date.now()}-3`, type: "h2", text: t("templates.defaults.meeting.decisions") },
                { id: `block-${Date.now()}-4`, type: "checklist", text: "" },
                { id: `block-${Date.now()}-5`, type: "h2", text: t("templates.defaults.meeting.nextSteps") },
            ],
            playbook: [
                { id: `block-${Date.now()}-1`, type: "paragraph", text: t("templates.defaults.playbook.intro") },
                { id: `block-${Date.now()}-2`, type: "h2", text: t("templates.defaults.playbook.steps") },
                { id: `block-${Date.now()}-3`, type: "numberedList", text: "" },
                { id: `block-${Date.now()}-4`, type: "h2", text: t("templates.defaults.playbook.checklist") },
                { id: `block-${Date.now()}-5`, type: "checklist", text: "" },
            ],
            project: [
                { id: `block-${Date.now()}-1`, type: "paragraph", text: t("templates.defaults.project.intro") },
                { id: `block-${Date.now()}-2`, type: "kanban" },
            ],
        };
        const page: KnowledgePage = {
            id: `page-${Date.now()}`,
            title: t(`templates.pageTitles.${template}`),
            category: categoryByTemplate[template],
            updated: "today",
            author: t("you"),
            responsible: t("you"),
            status: "draft",
            tags: [],
            spaceId: activeSpaceId,
            parentId,
            favorite: false,
            needsReview: false,
            blocks: pageBlocks[template],
            linkedTaskIds: [],
            related: projectName ? `Proyecto · ${projectName}` : template === "project" ? `Proyecto · ${t("templates.defaults.project.name")}` : undefined,
            backlinks: [],
            comments: [],
            versions: [],
            followed: false,
            archived: false,
        };
        setPages((current) => [...current, page]);
        setSelectedPageId(page.id);
        setActiveSpaceId(page.spaceId);
        setViewMode("page");
        setIsContextOpen(true);
        setIsSidebarOpen(false);
        setIsSidebarCollapsed(false);
        // setIsSearchOpen(false);
        window.history.replaceState(window.history.state, "", `/knowledge?page=${encodeURIComponent(page.id)}`);
    };

    const handleCreateSpace = (name: string) => {
        const space: KnowledgeSpace = { id: `space-${Date.now()}`, name };
        setSpaces((current) => [...current, space]);
        setActiveSpaceId(space.id);
    };

    const handleDropPage = (draggedId: string, targetId: string) => {
        const dragged = pages.find((page) => page.id === draggedId);
        const target = pages.find((page) => page.id === targetId);
        if (!dragged || !target || dragged.spaceId !== target.spaceId || dragged.id === target.id) return;
        setPages((current) => {
            const next = [...current];
            const from = next.findIndex((page) => page.id === draggedId);
            const to = next.findIndex((page) => page.id === targetId);
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, { ...moved, updated: "today" });
            return next;
        });
    };

    const handleCreateChild = (parentId: string) => handleCreatePage("blank", parentId);

    const handleToggleFavorite = (pageId: string) => {
        const target = pages.find((page) => page.id === pageId);
        if (target) {
            setPages((current) => current.map((page) => page.id === pageId ? { ...page, favorite: !page.favorite } : page));
        }
    };

    const handlePageAction = (action: PageHeaderAction) => {
        if (!selectedPage) return;
        if (action === "copy") {
            void navigator.clipboard.writeText(window.location.href)
                .then(() => toast.success(t("page-actions.link-copied")))
                .catch(() => toast.error(t("page-actions.copy-error")));
        } else if (action === "duplicate") {
            const duplicate: KnowledgePage = {
                ...selectedPage,
                id: `page-${Date.now()}`,
                title: `${selectedPage.title} · ${t("page-actions.copy-suffix")}`,
                updated: "today",
                blocks: selectedPage.blocks.map((block, index) => ({ ...block, id: `duplicate-${Date.now()}-${index}`, task: block.task ? { ...block.task } : undefined })),
                tags: [...selectedPage.tags],
                linkedTaskIds: [...selectedPage.linkedTaskIds],
                backlinks: [],
                comments: [],
                versions: [],
                favorite: false,
            };
            setPages((current) => [...current, duplicate]);
            openPage(duplicate.id);
        } else if (action === "pin") {
            handleToggleFavorite(selectedPage.id);
        } else if (action === "template") {
            toast.success(t("page-actions.template-saved"));
        } else if (action === "archive") {
            updatePage(selectedPage.id, { archived: true });
            goHome();
        } else if (action === "delete") {
            setPages((current) => current.filter((page) => page.id !== selectedPage.id));
            goHome();
        }
    };

    const handleAddTag = (tag: string) => {
        if (selectedPage && !selectedPage.tags.includes(tag)) updatePage(selectedPage.id, { tags: [...selectedPage.tags, tag] });
    };

    const handleLinkTask = () => {
        if (!selectedPage) return;
        const task = availableTasks[0];
        if (!task) {
            toast.message(t("connected.no-available-tasks"));
            return;
        }
        updatePage(selectedPage.id, { linkedTaskIds: [...selectedPage.linkedTaskIds, task.id] });
    };

    const handleLinkProject = () => {
        if (selectedPage) updatePage(selectedPage.id, { related: mockRelatedItems[0] });
    };

    const handleLinkPage = (pageId: string) => {
        if (!selectedPage) return;
        const targetPage = pages.find((page) => page.id === pageId);
        if (!targetPage || selectedPage.backlinks.includes(targetPage.title)) return;
        updatePage(selectedPage.id, { backlinks: [...selectedPage.backlinks, targetPage.title] });
    };

    return (
        <div className="relative flex h-full min-h-0 overflow-hidden rounded-tl-2xl border border-background bg-background shadow-[0_8px_35px_rgba(27,54,39,0.04)]">
            {(viewMode !== "home" || isSidebarOpen) && (
                <SidebarKnowledge
                    pages={pages}
                    pinnedPageIds={pinnedPageIds}
                    selectedPageId={selectedPageId}
                    homeActive={false}
                    tableActive={viewMode === "table"}
                    mobileOpen={isSidebarOpen}
                    collapsed={isSidebarCollapsed}
                    spaces={spaces}
                    activeSpaceId={activeSpaceId}
                    // onOpenSearch={() => setIsSearchOpen(true)}
                    onSelectPage={openPage}
                    onGoHome={goHome}
                    onGoToTable={() => goToTable()}
                    onCreateFromTemplate={handleCreatePage}
                    onCreateSpace={handleCreateSpace}
                    onSpaceChange={setActiveSpaceId}
                    onCreateChild={handleCreateChild}
                    onDropPage={handleDropPage}
                    onClose={() => setIsSidebarOpen(false)}
                />
            )}

            <main className="flex min-w-0 flex-1 flex-col bg-sidebar">
                {viewMode === "page" && selectedPage ? (
                    <PageHeader
                        page={selectedPage}
                        breadcrumbs={breadcrumbs}
                        pinned={selectedPage.favorite}
                        connectedCount={connectedCount}
                        panelOpen={isContextOpen}
                        sidebarCollapsed={isSidebarCollapsed}
                        onGoHome={goHome}
                        onTogglePanel={() => setIsContextOpen((open) => !open)}
                        onToggleSidebar={() => {
                            if (window.matchMedia("(min-width: 1024px)").matches) setIsSidebarCollapsed((collapsed) => !collapsed);
                            else setIsSidebarOpen(true);
                        }}
                        onOpenPage={openPage}
                        onAction={handlePageAction}
                    />
                ) : (
                    <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-sidebar-accent bg-sidebar-accent px-3 sm:px-5">
                        <div className="flex items-center gap-2">
                            {viewMode === "home" ? (
                                <button
                                    type="button"
                                    aria-label={isSidebarOpen ? t("sidebar.collapse") : t("sidebar.expand")}
                                    onClick={() => {
                                        setIsSidebarOpen((open) => !open);
                                        setIsSidebarCollapsed(false);
                                    }}
                                    className="flex rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                                >
                                    {isSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
                                </button>
                            ) : (
                                <>
                                    <button type="button" aria-label={t("sidebar.expand")} onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)} className="hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:flex">
                                        {isSidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                                    </button>
                                    <button type="button" aria-label={t("open-sidebar")} onClick={() => setIsSidebarOpen(true)} className="mr-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden">
                                        <Menu className="h-4 w-4" />
                                    </button>
                                </>
                            )}
                            <span className="text-[11px] font-semibold text-[#55745b] dark:text-emerald-300">GestioPedia</span>
                            {viewMode === "table" && <span className="text-[10px] text-muted-foreground">/ {t("all-pages")}</span>}
                        </div>
                    </header>
                )}

                <div className={`min-h-0 flex-1 ${viewMode === "home" ? "overflow-hidden" : "overflow-y-auto"}`}>
                    {viewMode === "page" && selectedPage ? (
                        <PageEditor
                            page={selectedPage}
                            isLoading={isLoading}
                            onTitleChange={(title) => updatePage(selectedPage.id, { title })}
                            onBlocksChange={(blocks) => updatePage(selectedPage.id, { blocks })}
                        />
                    ) : viewMode === "table" ? (
                        <PagesTableView key={tableStatusFilter} pages={pages} spaces={spaces} initialStatusFilter={tableStatusFilter} onSelectPage={openPage} />
                    ) : (
                        <KnowledgeInitialView
                            pages={activeSpacePages}
                            query={searchQuery}
                            onQueryChange={setSearchQuery}
                            onSelectPage={openPage}
                            onCreateTemplate={handleCreatePage}
                            onToggleFavorite={handleToggleFavorite}
                            onGoToReview={() => goToTable("review")}
                        />
                    )}
                </div>
            </main>

            {isContextOpen && selectedPage && (
                <>
                    <button type="button" aria-label={t("connected.hide-panel")} onClick={() => setIsContextOpen(false)} className="absolute inset-0 z-20 bg-[#14251b]/20 xl:hidden" />
                    <div className="absolute inset-y-0 right-0 z-30 shadow-2xl xl:static xl:z-0 xl:shadow-none">
                        <DetailsPanel
                            page={selectedPage}
                            pages={pages}
                            tasks={linkedTasks}
                            onCategoryChange={(category) => updatePage(selectedPage.id, { category })}
                            onStatusChange={(status) => updatePage(selectedPage.id, { status })}
                            onResponsibleChange={(responsible) => updatePage(selectedPage.id, { responsible })}
                            onAddTag={handleAddTag}
                            onLinkTask={handleLinkTask}
                            onLinkProject={handleLinkProject}
                            onLinkPage={handleLinkPage}
                        />
                    </div>
                </>
            )}

            {/* {isSearchOpen && (
                <div role="presentation" onMouseDown={() => setIsSearchOpen(false)} className="absolute inset-0 z-[60] flex items-start justify-center bg-[#14251b]/25 px-4 pt-[14vh] backdrop-blur-[2px]">
                    <div role="presentation" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-[620px]">
                        <KnowledgeSearch
                            pages={activeSpacePages}
                            query={searchQuery}
                            onQueryChange={setSearchQuery}
                            onSelectPage={openPage}
                            autoFocus
                            onClose={() => setIsSearchOpen(false)}
                        />
                    </div>
                </div>
            )} */}
        </div>
    );
};

export default KnowledgeView;
