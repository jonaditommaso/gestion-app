"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import SidebarKnowledge from "./components/SidebarKnowledge";
import PageEditor from "./views/PageView/PageEditor";
import PageHeader, { type PageHeaderAction } from "./views/PageView/PageHeader";
import HorizontalToolbar from "@/components/RichTextArea/HorizontalToolbar";
import KnowledgeInitialView from "./views/KnowledgeInitialView";
import DetailsPanel from "./components/DetailsPanel";
// import KnowledgeSearch from "./views/KnowledgeInitialView/PagesSearch";
import PagesTableView from "./views/PagesTableView";
import { useAppContext } from "@/context/AppContext";
import { useArchivePage } from "./api/use-archive-page";
import { useCreatePage } from "./api/use-create-page";
import { useDeletePage } from "./api/use-delete-page";
import { useGetPages } from "./api/use-get-pages";
import { useUpdatePage } from "./api/use-update-page";
import type { KnowledgePageDocument, KnowledgePageStatus } from "./types";
import {
    claimDraftPersistence,
    createKnowledgeDraft,
    hasRealDraftEdit,
    type DraftPersistenceState,
    type KnowledgeDraft,
} from "./draft-state";
import { templateDocumentTypes } from "./documentVisuals";
import ManageKnowledgeMembersModal from "./components/ManageKnowledgeMembersModal";
import SharePageModal from "./components/SharePageModal";
import { useCurrentUserPermissions } from "@/features/roles/hooks/useCurrentUserPermissions";
import { PERMISSIONS } from "@/features/roles/constants";
import {
    type EditorBlock,
    type KnowledgeCategory,
    type KnowledgePage,
    type KnowledgeStatus,
    type KnowledgeTemplate,
} from "./mocks/knowledgeData";

type ViewMode = "home" | "table" | "page";
type PageUpdatePayload = {
    title?: string;
    content?: string;
    status?: KnowledgePageStatus;
    isFeatured?: boolean;
    categoryId?: string | null;
    dealsIds?: string[];
    tasksIds?: string[];
};

const isEditorBlock = (value: unknown): value is EditorBlock => (
    typeof value === "object"
    && value !== null
    && "id" in value
    && typeof value.id === "string"
    && "type" in value
    && typeof value.type === "string"
);

const parsePageContent = (content: string): EditorBlock[] => {
    try {
        const parsed: unknown = JSON.parse(content);
        if (Array.isArray(parsed) && parsed.every(isEditorBlock)) return parsed;
    } catch {
        return [{ id: "page-content", type: "paragraph", text: content }];
    }

    return [{ id: "page-content", type: "paragraph", text: content }];
};

const cloneEditorBlocks = (blocks: EditorBlock[]): EditorBlock[] => blocks.map((block) => ({
    ...block,
    task: block.task ? { ...block.task } : undefined,
    children: block.children ? cloneEditorBlocks(block.children) : undefined,
}));

const toKnowledgePage = (document: KnowledgePageDocument, author: string): KnowledgePage => {
    const blocks = parsePageContent(document.content);
    const isLegacyMeetingTemplate = blocks.length >= 5
        && blocks[0]?.type === "h2"
        && blocks[1]?.type === "paragraph"
        && blocks[2]?.type === "h2"
        && blocks[3]?.type === "checklist"
        && blocks[4]?.type === "h2";
    const isMeetingTemplateWithTopics = blocks.length >= 9
        && blocks[0]?.type === "h2"
        && blocks[1]?.type === "paragraph"
        && blocks[2]?.type === "h2"
        && blocks[3]?.type === "bulletedList"
        && blocks[5]?.type === "h2"
        && blocks[6]?.type === "paragraph"
        && blocks[7]?.type === "h2"
        && blocks[8]?.type === "checklist";
    const isRichMeetingTemplate = blocks.length === 1
        && blocks[0]?.type === "paragraph"
        && (blocks[0].text?.includes('data-knowledge-document-type="meeting"') ?? false);
    const isMeetingTemplate = isLegacyMeetingTemplate || isMeetingTemplateWithTopics || isRichMeetingTemplate;

    return {
        id: document.$id,
        isPersisted: true,
        categoryId: document.categoryId,
        documentType: isMeetingTemplate ? "meeting" : "blank",
        title: document.title,
        category: isMeetingTemplate ? "templates" : "guides",
        updated: "today",
        createdAt: document.$createdAt,
        updatedAt: document.$updatedAt,
        author,
        status: document.status === "PUBLISHED" ? "published" : document.status === "REVIEW" ? "review" : "draft",
        tags: [],
        parentId: document.parentId ?? undefined,
        favorite: document.isFeatured,
        needsReview: document.status === "REVIEW",
        blocks,
        linkedTaskIds: document.tasksIds ?? [],
        linkedDealIds: document.dealsIds ?? [],
        backlinks: [],
        comments: [],
        versions: [],
        followed: false,
        archived: document.isArchived,
    };
};

const KnowledgeView = () => {
    const t = useTranslations("landing.docs.knowledge");
    const { isDemo, isLoadingTeamContext } = useAppContext();
    const { hasPermission } = useCurrentUserPermissions();
    const canManageKnowledgeMembers = hasPermission(PERMISSIONS.MANAGE_USERS) && !isDemo;
    const pagesQuery = useGetPages();
    const createPageMutation = useCreatePage();
    const updatePageMutation = useUpdatePage();
    const archivePageMutation = useArchivePage();
    const deletePageMutation = useDeletePage();
    const [pages, setPages] = useState<KnowledgePage[]>([]);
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
    const saveTimeouts = useRef(new Map<string, number>());
    const pendingPageUpdates = useRef(new Map<string, PageUpdatePayload>());
    const draftRef = useRef<KnowledgeDraft | null>(null);
    const draftPersistenceStateRef = useRef<DraftPersistenceState>("idle");
    const [draft, setDraft] = useState<KnowledgeDraft | null>(null);
    const [sharePageId, setSharePageId] = useState<string | null>(null);

    const selectedPage = (draft?.page.id === selectedPageId ? draft.page : null)
        ?? pages.find((page) => page.id === selectedPageId)
        ?? null;
    const activeSpacePages = pages.filter((page) => !page.archived);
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
        ? selectedPage.linkedTaskIds.length + (selectedPage.linkedDealIds?.length ?? 0) + (selectedPage.related ? 1 : 0) + selectedPage.backlinks.length
        : 0;

    useEffect(() => {
        if (!pagesQuery.data) return;
        const serverPages = pagesQuery.data.documents.map((document) => toKnowledgePage(document, t("you")));
        const serverPageIds = new Set(serverPages.map((page) => page.id));
        setPages((current) => [
            ...current.filter((page) => !page.isPersisted || serverPageIds.has(page.id)),
            ...serverPages.filter((page) => !current.some((existing) => existing.id === page.id)),
        ]);
    }, [pagesQuery.data, t]);

    useEffect(() => {
        const timeout = window.setTimeout(() => setIsLoading(false), 350);
        return () => window.clearTimeout(timeout);
    }, []);

    useEffect(() => {
        if (pageUrlInitialized.current || (!isDemo && isLoadingTeamContext) || pagesQuery.isLoading) return;
        pageUrlInitialized.current = true;
        const pageId = new URLSearchParams(window.location.search).get("page");
        const pageDocument = pagesQuery.data?.documents.find((candidate) => candidate.$id === pageId);
        const page = pages.find((candidate) => candidate.id === pageId)
            ?? (pageDocument ? toKnowledgePage(pageDocument, t("you")) : undefined);
        if (page) {
            if (!pages.some((candidate) => candidate.id === page.id)) {
                setPages((current) => [...current, page]);
            }
            setSelectedPageId(page.id);
            setViewMode("page");
            setIsContextOpen(true);
        } else if (new URLSearchParams(window.location.search).get("view") === "all") {
            setSelectedPageId(null);
            setViewMode("table");
        }
    }, [isDemo, isLoadingTeamContext, pages, pagesQuery.data, pagesQuery.isLoading, t]);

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

    useEffect(() => {
        const handlePopState = () => {
            if (!draftRef.current) return;
            const pageId = new URLSearchParams(window.location.search).get("page");
            if (pageId !== draftRef.current.page.id) {
                draftRef.current = null;
                setDraft(null);
                draftPersistenceStateRef.current = "idle";
                setSelectedPageId(null);
                setViewMode("home");
                setIsContextOpen(false);
            }
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    const schedulePageSave = (pageId: string, json: PageUpdatePayload) => {
        const existingTimeout = saveTimeouts.current.get(pageId);
        if (existingTimeout !== undefined) window.clearTimeout(existingTimeout);
        pendingPageUpdates.current.set(pageId, {
            ...pendingPageUpdates.current.get(pageId),
            ...json,
        });

        const timeout = window.setTimeout(() => {
            saveTimeouts.current.delete(pageId);
            const updates = pendingPageUpdates.current.get(pageId);
            pendingPageUpdates.current.delete(pageId);
            if (updates) updatePageMutation.mutate({ param: { pageId }, json: updates });
        }, 500);
        saveTimeouts.current.set(pageId, timeout);
    };

    const persistDraft = (page: KnowledgePage) => {
        const currentDraft = draftRef.current;
        if (!currentDraft || currentDraft.page.id !== page.id) return;

        const nextState = claimDraftPersistence(draftPersistenceStateRef.current);
        if (!nextState) return;
        draftPersistenceStateRef.current = nextState;

        const persistedParent = page.parentId
            && pages.find((candidate) => candidate.id === page.parentId)?.isPersisted
            ? page.parentId
            : undefined;

        if (isDemo) {
            const localPage = { ...page, isPersisted: true };
            draftRef.current = null;
            setDraft(null);
            draftPersistenceStateRef.current = "persisted";
            setPages((current) => [...current, localPage]);
            setSelectedPageId(localPage.id);
            draftPersistenceStateRef.current = "idle";
            return;
        }

        void createPageMutation.mutateAsync({
            json: {
                pageId: page.id,
                title: page.title,
                content: JSON.stringify(page.blocks),
                status: "DRAFT",
                parentId: persistedParent,
                categoryId: page.categoryId,
                tasksIds: page.linkedTaskIds,
                dealsIds: page.linkedDealIds ?? [],
            },
        }).then(({ data }) => {
            const latestDraft = draftRef.current;
            const latestPage = latestDraft?.page.id === page.id ? latestDraft.page : page;
            const serverPage = {
                ...toKnowledgePage(data, t("you")),
                ...latestPage,
                id: data.$id,
                isPersisted: true,
                parentId: data.parentId ?? undefined,
            };

            draftRef.current = null;
            setDraft(null);
            setPages((current) => {
                if (current.some((candidate) => candidate.id === serverPage.id)) return current;
                return [...current, serverPage];
            });
            setSelectedPageId(serverPage.id);
            draftPersistenceStateRef.current = "idle";

            const pendingUpdates = pendingPageUpdates.current.get(page.id);
            pendingPageUpdates.current.delete(page.id);
            if (pendingUpdates) {
                updatePageMutation.mutate({
                    param: { pageId: serverPage.id },
                    json: pendingUpdates,
                });
            }
        }).catch(() => {
            draftPersistenceStateRef.current = "idle";
        });
    };

    const updatePage = (pageId: string, updates: Partial<KnowledgePage>) => {
        if (draftRef.current?.page.id === pageId) {
            const currentDraft = draftRef.current;
            const nextPage = { ...currentDraft.page, ...updates, updated: "today" };
            const nextDraft: KnowledgeDraft = { ...currentDraft, page: nextPage };
            draftRef.current = nextDraft;
            setDraft(nextDraft);

            if (draftPersistenceStateRef.current === "idle") {
                const hasLinkChange = updates.linkedTaskIds !== undefined || updates.linkedDealIds !== undefined;
                const hasFavoriteChange = updates.favorite !== undefined;
                if (hasRealDraftEdit(currentDraft, nextPage.title, nextPage.blocks) || hasLinkChange || hasFavoriteChange) {
                    if (hasFavoriteChange) {
                        pendingPageUpdates.current.set(pageId, {
                            ...pendingPageUpdates.current.get(pageId),
                            isFeatured: nextPage.favorite,
                        });
                    }
                    persistDraft(nextPage);
                }
            } else if (draftPersistenceStateRef.current === "creating") {
                const json: PageUpdatePayload = {};
                if (updates.title !== undefined) json.title = updates.title;
                if (updates.blocks !== undefined) json.content = JSON.stringify(updates.blocks);
                if (updates.status !== undefined) {
                    json.status = updates.status === "published" ? "PUBLISHED" : updates.status === "review" ? "REVIEW" : "DRAFT";
                }
                if (updates.favorite !== undefined) json.isFeatured = updates.favorite;
                if (updates.categoryId !== undefined) json.categoryId = updates.categoryId;
                if (updates.linkedDealIds !== undefined) json.dealsIds = updates.linkedDealIds;
                if (updates.linkedTaskIds !== undefined) json.tasksIds = updates.linkedTaskIds;
                if (Object.keys(json).length > 0) {
                    pendingPageUpdates.current.set(pageId, {
                        ...pendingPageUpdates.current.get(pageId),
                        ...json,
                    });
                }
            }
            return;
        }

        const existingPage = pages.find((page) => page.id === pageId);
        setPages((current) => current.map((page) => page.id === pageId ? { ...page, ...updates, updated: "today" } : page));

        const json: PageUpdatePayload = {};
        if (updates.title !== undefined) json.title = updates.title;
        if (updates.blocks !== undefined) json.content = JSON.stringify(updates.blocks);
        if (updates.status !== undefined) {
            json.status = updates.status === "published" ? "PUBLISHED" : updates.status === "review" ? "REVIEW" : "DRAFT";
        }
        if (updates.favorite !== undefined) json.isFeatured = updates.favorite;
        if (updates.categoryId !== undefined) json.categoryId = updates.categoryId;
        if (updates.linkedDealIds !== undefined) json.dealsIds = updates.linkedDealIds;
        if (updates.linkedTaskIds !== undefined) json.tasksIds = updates.linkedTaskIds;
        if (!existingPage?.isPersisted) {
            return;
        }
        if (Object.keys(json).length > 0) schedulePageSave(pageId, json);
    };

    const showPage = (page: KnowledgePage) => {
        setSelectedPageId(page.id);
        setViewMode("page");
        setIsContextOpen(true);
        setIsSidebarOpen(false);
        setIsSidebarCollapsed(false);
        window.history.replaceState(window.history.state, "", `/knowledge?page=${encodeURIComponent(page.id)}`);
    };

    const openPage = (pageId: string) => {
        draftRef.current = null;
        setDraft(null);
        draftPersistenceStateRef.current = "idle";
        const page = pages.find((candidate) => candidate.id === pageId);
        if (!page) return;
        showPage(page);
    };

    function goHome() {
        draftRef.current = null;
        setDraft(null);
        draftPersistenceStateRef.current = "idle";
        setSelectedPageId(null);
        setViewMode("home");
        setIsContextOpen(false);
        setIsSidebarOpen(false);
        // setIsSearchOpen(false);
        setSearchQuery("");
        window.history.replaceState(window.history.state, "", "/knowledge");
    }

    const goToTable = (statusFilter: KnowledgeStatus | "all" = "all") => {
        draftRef.current = null;
        setDraft(null);
        draftPersistenceStateRef.current = "idle";
        setSelectedPageId(null);
        setViewMode("table");
        setIsContextOpen(false);
        setIsSidebarOpen(false);
        // setIsSearchOpen(false);
        setTableStatusFilter(statusFilter);
        window.history.replaceState(window.history.state, "", "/knowledge?view=all");
    };

    const handleCreatePage = (template: KnowledgeTemplate, parentId?: string, projectName?: string, categoryId?: string | null) => {
        const categoryByTemplate: Record<KnowledgeTemplate, KnowledgeCategory> = {
            blank: "guides",
            guide: "guides",
            meeting: "templates",
            project: "process",
            proposal: "guides",
        };
        const pageBlocks: Record<KnowledgeTemplate, EditorBlock[]> = {
            blank: [{ id: `block-${Date.now()}`, type: "paragraph", text: "" }],
            guide: [
                { id: `block-${Date.now()}-1`, type: "h2", text: t("templates.defaults.guide.heading") },
                { id: `block-${Date.now()}-2`, type: "paragraph", text: t("templates.defaults.guide.paragraph") },
                { id: `block-${Date.now()}-3`, type: "h2", text: t("templates.defaults.guide.prerequisites") },
                { id: `block-${Date.now()}-4`, type: "paragraph", text: t("templates.defaults.guide.prerequisitesParagraph") },
                { id: `block-${Date.now()}-5`, type: "h2", text: t("templates.defaults.guide.procedure") },
                { id: `block-${Date.now()}-6`, type: "numberedList", text: "" },
                { id: `block-${Date.now()}-7`, type: "h2", text: t("templates.defaults.guide.result") },
                { id: `block-${Date.now()}-8`, type: "paragraph", text: t("templates.defaults.guide.resultParagraph") },
            ],
            meeting: [
                { id: `block-${Date.now()}-1`, type: "h2", text: t("templates.defaults.meeting.objective") },
                { id: `block-${Date.now()}-2`, type: "paragraph", text: "" },
                { id: `block-${Date.now()}-3`, type: "h2", text: t("templates.defaults.meeting.topics") },
                {
                    id: `block-${Date.now()}-4`,
                    type: "bulletedList",
                    text: t("templates.defaults.meeting.topic"),
                    children: [
                        { id: `block-${Date.now()}-4-1`, type: "bulletedList", text: t("templates.defaults.meeting.topicNotes") },
                    ],
                },
                { id: `block-${Date.now()}-5`, type: "h2", text: t("templates.defaults.meeting.decisions") },
                { id: `block-${Date.now()}-6`, type: "paragraph", text: "" },
                { id: `block-${Date.now()}-7`, type: "h2", text: t("templates.defaults.meeting.nextSteps") },
                { id: `block-${Date.now()}-8`, type: "checklist", text: "" },
            ],
            project: [
                { id: `block-${Date.now()}-1`, type: "paragraph", text: t("templates.defaults.project.intro") },
                { id: `block-${Date.now()}-2`, type: "h2", text: t("templates.defaults.project.context") },
                { id: `block-${Date.now()}-3`, type: "paragraph", text: t("templates.defaults.project.contextPrompt") },
                { id: `block-${Date.now()}-4`, type: "h2", text: t("templates.defaults.project.objectives") },
                { id: `block-${Date.now()}-5`, type: "paragraph", text: t("templates.defaults.project.objectivesPrompt") },
                { id: `block-${Date.now()}-6`, type: "h2", text: t("templates.defaults.project.scope") },
                {
                    id: `block-${Date.now()}-7`,
                    type: "bulletedList",
                    text: t("templates.defaults.project.included"),
                    children: [
                        { id: `block-${Date.now()}-7-1`, type: "bulletedList", text: t("templates.defaults.project.includedText") },
                    ],
                },
                {
                    id: `block-${Date.now()}-8`,
                    type: "bulletedList",
                    text: t("templates.defaults.project.outOfScope"),
                    children: [
                        { id: `block-${Date.now()}-8-1`, type: "bulletedList", text: t("templates.defaults.project.outOfScopeText") },
                    ],
                },
                { id: `block-${Date.now()}-9`, type: "h2", text: t("templates.defaults.project.milestones") },
                { id: `block-${Date.now()}-10`, type: "paragraph", text: t("templates.defaults.project.milestonesPrompt") },
                { id: `block-${Date.now()}-11`, type: "h2", text: t("templates.defaults.project.relatedTasks") },
                {
                    id: `block-${Date.now()}-12`,
                    type: "linkedTasks",
                    text: t("templates.defaults.project.linkedTasksText"),
                    title: t("templates.defaults.project.relatedTasks"),
                    emptyTitle: t("templates.defaults.project.noLinkedTasks"),
                    description: t("templates.defaults.project.linkedTasksDescription"),
                    createLabel: t("templates.defaults.project.createTask"),
                    linkLabel: t("templates.defaults.project.linkExistingTask"),
                },
                { id: `block-${Date.now()}-13`, type: "h2", text: t("templates.defaults.project.risks") },
                { id: `block-${Date.now()}-14`, type: "paragraph", text: t("templates.defaults.project.risksPrompt") },
            ],
            proposal: [
                { id: `block-${Date.now()}-1`, type: "paragraph", text: t("templates.defaults.proposal.intro") },
                { id: `block-${Date.now()}-2`, type: "h2", text: t("templates.defaults.proposal.context") },
                { id: `block-${Date.now()}-3`, type: "paragraph", text: t("templates.defaults.proposal.contextPrompt") },
                { id: `block-${Date.now()}-4`, type: "h2", text: t("templates.defaults.proposal.solution") },
                { id: `block-${Date.now()}-5`, type: "paragraph", text: t("templates.defaults.proposal.solutionPrompt") },
                { id: `block-${Date.now()}-6`, type: "h2", text: t("templates.defaults.proposal.benefits") },
                { id: `block-${Date.now()}-7`, type: "paragraph", text: t("templates.defaults.proposal.benefitsPrompt") },
                { id: `block-${Date.now()}-8`, type: "h2", text: t("templates.defaults.proposal.alternatives") },
                { id: `block-${Date.now()}-9`, type: "paragraph", text: t("templates.defaults.proposal.alternativesPrompt") },
                { id: `block-${Date.now()}-10`, type: "h2", text: t("templates.defaults.proposal.considerations") },
                { id: `block-${Date.now()}-11`, type: "paragraph", text: t("templates.defaults.proposal.considerationsPrompt") },
                { id: `block-${Date.now()}-12`, type: "h2", text: t("templates.defaults.proposal.decision") },
                { id: `block-${Date.now()}-13`, type: "checklist", text: t("templates.defaults.proposal.pending") },
                { id: `block-${Date.now()}-14`, type: "checklist", text: t("templates.defaults.proposal.approved") },
                { id: `block-${Date.now()}-15`, type: "checklist", text: t("templates.defaults.proposal.rejected") },
                { id: `block-${Date.now()}-16`, type: "checklist", text: t("templates.defaults.proposal.postponed") },
                { id: `block-${Date.now()}-17`, type: "h3", text: t("templates.defaults.proposal.decisionReason") },
                { id: `block-${Date.now()}-18`, type: "paragraph", text: t("templates.defaults.proposal.decisionReasonPrompt") },
                { id: `block-${Date.now()}-19`, type: "h3", text: t("templates.defaults.proposal.nextSteps") },
                { id: `block-${Date.now()}-20`, type: "paragraph", text: t("templates.defaults.proposal.nextStepsPrompt") },
            ],
        };
        const page: KnowledgePage = {
            id: `page-${Date.now()}`,
            categoryId,
            documentType: templateDocumentTypes[template],
            title: t(`templates.pageTitles.${template}`),
            category: categoryByTemplate[template],
            updated: "today",
            author: t("you"),
            status: "draft",
            tags: [],
            parentId,
            favorite: false,
            needsReview: false,
            blocks: pageBlocks[template],
            linkedTaskIds: [],
            linkedDealIds: [],
            related: projectName ? `Proyecto · ${projectName}` : template === "project" ? `Proyecto · ${t("templates.defaults.project.name")}` : undefined,
            backlinks: [],
            comments: [],
            versions: [],
            followed: false,
            archived: false,
        };

        if (draftRef.current) {
            showPage(draftRef.current.page);
            return;
        }

        const draftId = crypto.randomUUID();
        const newDraft = createKnowledgeDraft(
            { ...page, id: draftId },
        );
        draftRef.current = newDraft;
        setDraft(newDraft);
        draftPersistenceStateRef.current = "idle";
        showPage(newDraft.page);
    };

    const handleDropPage = (draggedId: string, targetId: string) => {
        const dragged = pages.find((page) => page.id === draggedId);
        const target = pages.find((page) => page.id === targetId);
        if (!dragged || !target || dragged.id === target.id) return;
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
        if (target) updatePage(pageId, { favorite: !target.favorite });
    };

    const handleDuplicatePage = async (source: KnowledgePage) => {
        const duplicate: KnowledgePage = {
            ...source,
            id: `page-${Date.now()}`,
            isPersisted: false,
            title: t("page-actions.copy-prefix", { title: source.title }),
            updated: "today",
            blocks: cloneEditorBlocks(source.blocks),
            tags: [...source.tags],
            linkedTaskIds: [...source.linkedTaskIds],
            linkedDealIds: [...(source.linkedDealIds ?? [])],
            backlinks: [],
            comments: [],
            versions: [],
            favorite: false,
        };

        if (isDemo) {
            setPages((current) => [...current, duplicate]);
            showPage(duplicate);
            return;
        }
        if (!source.isPersisted) {
            setPages((current) => [...current, duplicate]);
            showPage(duplicate);
            return;
        }

        try {
            const duplicateId = crypto.randomUUID();
            const { data } = await createPageMutation.mutateAsync({
                json: {
                    pageId: duplicateId,
                    title: duplicate.title,
                    content: JSON.stringify(duplicate.blocks),
                    status: source.status === "published" ? "PUBLISHED" : source.status === "review" ? "REVIEW" : "DRAFT",
                    parentId: source.parentId,
                    categoryId: source.categoryId,
                    tasksIds: duplicate.linkedTaskIds,
                    dealsIds: duplicate.linkedDealIds ?? [],
                },
            });
            const serverDuplicate: KnowledgePage = {
                ...toKnowledgePage(data, t("you")),
                ...duplicate,
                id: data.$id,
                isPersisted: true,
                parentId: data.parentId ?? undefined,
            };
            setPages((current) => [...current, serverDuplicate]);
            showPage(serverDuplicate);
        } catch {
            return;
        }
    };

    const handleArchivePage = async (source: KnowledgePage) => {
        const pendingTimeout = saveTimeouts.current.get(source.id);
        if (pendingTimeout !== undefined) {
            window.clearTimeout(pendingTimeout);
            saveTimeouts.current.delete(source.id);
        }
        const pendingUpdates = pendingPageUpdates.current.get(source.id);
        pendingPageUpdates.current.delete(source.id);
        if (isDemo) {
            setPages((current) => current.filter((page) => page.id !== source.id));
            if (selectedPageId === source.id) goHome();
            return;
        }
        if (source.isPersisted) {
            try {
                if (pendingUpdates) {
                    await updatePageMutation.mutateAsync({
                        param: { pageId: source.id },
                        json: pendingUpdates,
                    });
                }
                await archivePageMutation.mutateAsync({ param: { pageId: source.id } });
            } catch {
                return;
            }
        } else {
            setPages((current) => current.filter((page) => page.id !== source.id));
        }
        setPages((current) => current.filter((page) => page.id !== source.id));
        if (selectedPageId === source.id) goHome();
    };

    const handleDeletePage = async (source: KnowledgePage) => {
        const pendingTimeout = saveTimeouts.current.get(source.id);
        if (pendingTimeout !== undefined) {
            window.clearTimeout(pendingTimeout);
            saveTimeouts.current.delete(source.id);
        }
        pendingPageUpdates.current.delete(source.id);
        if (source.isPersisted && !isDemo) {
            try {
                await deletePageMutation.mutateAsync({ param: { pageId: source.id } });
            } catch {
                return;
            }
        }
        setPages((current) => current.filter((page) => page.id !== source.id));
        if (selectedPageId === source.id) goHome();
    };

    const handlePageAction = async (action: PageHeaderAction) => {
        if (!selectedPage) return;
        if (draftRef.current?.page.id === selectedPage.id) {
            if (action === "pin") {
                updatePage(selectedPage.id, { favorite: !selectedPage.favorite });
                return;
            }
            if (action === "share") {
                setSharePageId(selectedPage.id);
                return;
            }
            if (action === "archive" || action === "delete") {
                draftRef.current = null;
                setDraft(null);
                draftPersistenceStateRef.current = "idle";
                pendingPageUpdates.current.delete(selectedPage.id);
                goHome();
                return;
            }
            // Save as template is intentionally disabled for now.
            if (action === "template") return;
        }
        if (action === "duplicate") {
            await handleDuplicatePage(selectedPage);
        } else if (action === "share") {
            setSharePageId(selectedPage.id);
        } else if (action === "pin") {
            handleToggleFavorite(selectedPage.id);
        // } else if (action === "template") {
        //     toast.success(t("page-actions.template-saved"));
        } else if (action === "archive") {
            await handleArchivePage(selectedPage);
        } else if (action === "delete") {
            await handleDeletePage(selectedPage);
        }
    };

    const handleLinkTasks = (taskIds: string[]) => {
        if (!selectedPage) return;
        updatePage(selectedPage.id, { linkedTaskIds: taskIds });
    };

    const handleLinkDeals = (dealIds: string[]) => {
        if (!selectedPage) return;
        updatePage(selectedPage.id, { linkedDealIds: dealIds });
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
                    // onOpenSearch={() => setIsSearchOpen(true)}
                    onSelectPage={openPage}
                    onGoHome={goHome}
                    onGoToTable={() => goToTable()}
                    onCreateFromTemplate={handleCreatePage}
                    onCreateChild={handleCreateChild}
                    onDropPage={handleDropPage}
                    onPageAction={(pageId, action) => {
                        if (action === "feature") {
                            const target = pages.find((page) => page.id === pageId);
                            if (target) updatePage(pageId, { favorite: !target.favorite });
                        } else if (action === "share") {
                            setSharePageId(pageId);
                        } else if (action === "duplicate") {
                            setSelectedPageId(pageId);
                            const target = pages.find((page) => page.id === pageId);
                            if (target) void handleDuplicatePage(target);
                        } else if (action === "archive") {
                            const target = pages.find((page) => page.id === pageId);
                            if (target) void handleArchivePage(target);
                        } else if (action === "delete") {
                            const target = pages.find((page) => page.id === pageId);
                            if (target) void handleDeletePage(target);
                        }
                    }}
                    onClose={() => setIsSidebarOpen(false)}
                />
            )}

            <main className="flex min-w-0 flex-1 flex-col bg-sidebar">
                {viewMode === "page" && selectedPage ? (
                    <PageHeader
                        page={selectedPage}
                        breadcrumbs={breadcrumbs}
                        toolbar={<HorizontalToolbar editorId={`knowledge-editor-${selectedPage.id}`} />}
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
                        {canManageKnowledgeMembers && <ManageKnowledgeMembersModal />}
                    </header>
                )}

                <div className={`min-h-0 flex-1 ${viewMode === "home" ? "overflow-hidden" : "overflow-y-auto"}`}>
                    {viewMode === "page" && selectedPage ? (
                        <PageEditor
                            page={selectedPage}
                            isLoading={isLoading || pagesQuery.isLoading}
                            onTitleChange={(title) => updatePage(selectedPage.id, { title })}
                            onBlocksChange={(blocks) => updatePage(selectedPage.id, { blocks })}
                        />
                    ) : viewMode === "table" ? (
                        <PagesTableView key={tableStatusFilter} pages={pages} initialStatusFilter={tableStatusFilter} onSelectPage={openPage} />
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
                            onCategoryChange={(categoryId) => updatePage(selectedPage.id, { categoryId })}
                            onStatusChange={(status) => updatePage(selectedPage.id, { status })}
                            onResponsibleChange={(responsible) => updatePage(selectedPage.id, { responsible })}
                            onLinkTasks={handleLinkTasks}
                            onLinkDeals={handleLinkDeals}
                            onLinkPage={handleLinkPage}
                        />
                    </div>
                </>
            )}
            <SharePageModal
                page={(draft?.page.id === sharePageId ? draft.page : null) ?? pages.find((page) => page.id === sharePageId) ?? null}
                open={sharePageId !== null}
                onClose={() => setSharePageId(null)}
            />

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
