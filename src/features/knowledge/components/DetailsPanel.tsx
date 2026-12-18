"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    BookOpen,
    Briefcase,
    CircleCheck,
    CircleDashed,
    Clock3,
    FileText,
    Folder,
    Layers,
    Link2,
    ListChecks,
    Shapes,
    Users,
    type LucideIcon,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MultiSelect } from "@/components/ui/multi-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { KnowledgePage, KnowledgeStatus } from "../mocks/knowledgeData";
import { useGetPageCategories } from "../api/use-get-page-categories";
import { useGetPageMembers } from "../api/use-get-page-members";
import { useGetDeals } from "@/features/sells/api/use-get-deals";
import { useGetSalesBoards } from "@/features/sells/api/use-get-sales-boards";
import { useGetWorkspaces } from "@/features/workspaces/api/use-get-workspaces";
import { useGetTasks } from "@/features/tasks/api/use-get-tasks";
import { useGetMembers as useGetWorkspaceMembers } from "@/features/members/api/use-get-members";
import { useAppContext } from "@/context/AppContext";
import { ChevronDown } from "lucide-react";
import type { KnowledgePageCategoryDocument, KnowledgePageMemberDocument } from "../types";
import type { Task as WorkspaceTask } from "@/features/tasks/types";

export type DetailsPanelTab = "properties" | "linked";

type DetailsPanelProps = {
    page: KnowledgePage;
    pages: KnowledgePage[];
    onCategoryChange: (categoryId: string | null) => void;
    onStatusChange: (status: KnowledgeStatus) => void;
    onResponsibleChange: (responsible: string) => void;
    onLinkTasks: (taskIds: string[]) => void;
    onLinkDeals: (dealIds: string[]) => void;
    onLinkPage: (pageId: string) => void;
};

type CategoryMetadata = {
    icon?: string;
    color?: string;
};

type LinkedDealOption = {
    id: string;
    title: string;
};

type LinkedTaskOption = {
    id: string;
    title: string;
    status: string;
};

type WorkspaceOption = {
    id: string;
    name: string;
};

const iconOptions: Array<{ id: string; icon: LucideIcon }> = [
    { id: "folder", icon: Folder },
    { id: "file", icon: FileText },
    { id: "book", icon: BookOpen },
    { id: "users", icon: Users },
    { id: "briefcase", icon: Briefcase },
    { id: "checklist", icon: ListChecks },
    { id: "layers", icon: Layers },
];

const colorOptions = [
    { id: "slate", classes: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200" },
    { id: "violet", classes: "border-violet-300 bg-violet-100 text-violet-700 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-200" },
    { id: "emerald", classes: "border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200" },
    { id: "amber", classes: "border-amber-300 bg-amber-100 text-amber-700 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200" },
    { id: "sky", classes: "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200" },
];

const parseCategoryMetadata = (metadata: string | null): CategoryMetadata => {
    if (!metadata) return {};
    try {
        const parsed: unknown = JSON.parse(metadata);
        if (typeof parsed !== "object" || parsed === null) return {};
        const record = parsed as Record<string, unknown>;
        return {
            icon: typeof record.icon === "string" ? record.icon : undefined,
            color: typeof record.color === "string" ? record.color : undefined,
        };
    } catch {
        return {};
    }
};

const getCategoryColorClasses = (color: string | undefined): string => (
    colorOptions.find((item) => item.id === color)?.classes
    ?? colorOptions[0].classes
);

const formatTimestamp = (value: string | undefined, locale: string): string | null => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

const DetailsPanel = ({
    page,
    pages,
    onCategoryChange,
    onStatusChange,
    onResponsibleChange,
    onLinkTasks,
    onLinkDeals,
    onLinkPage,
}: DetailsPanelProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const locale = useLocale();
    const { currentUser } = useAppContext();
    const categoriesQuery = useGetPageCategories();
    const pageMembersQuery = useGetPageMembers();
    const dealsQuery = useGetDeals();
    const boardsQuery = useGetSalesBoards();
    const workspacesQuery = useGetWorkspaces();
    const categories: KnowledgePageCategoryDocument[] = categoriesQuery.data?.documents ?? [];
    const pageMembers: KnowledgePageMemberDocument[] = pageMembersQuery.data?.documents ?? [];
    const deals: LinkedDealOption[] = (dealsQuery.data?.documents ?? []).map((deal) => ({
        id: deal.id,
        title: deal.title,
    }));
    const boards = boardsQuery.data?.documents ?? [];
    const workspaces: WorkspaceOption[] = (workspacesQuery.data?.documents ?? []).map((workspace) => ({
        id: workspace.$id,
        name: "name" in workspace && typeof workspace.name === "string"
            ? workspace.name
            : t("connected.select-workspace"),
    }));
    const linkedDealIds = page.linkedDealIds ?? [];
    const [activeTab, setActiveTab] = useState<DetailsPanelTab>("properties");
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
    const workspaceMembersQuery = useGetWorkspaceMembers({
        workspaceId: selectedWorkspaceId ?? "",
        enabled: !!selectedWorkspaceId,
    });
    const tasksQuery = useGetTasks({
        workspaceId: selectedWorkspaceId ?? undefined,
        limit: 500,
        enabled: !!selectedWorkspaceId,
    });
    const tabs: DetailsPanelTab[] = ["properties", "linked"];
    const statusOptions = [
        { value: "draft" as const, icon: CircleDashed, className: "bg-muted text-muted-foreground", iconClass: "text-muted-foreground" },
        { value: "published" as const, icon: CircleCheck, className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300", iconClass: "text-emerald-800 dark:text-emerald-300" },
        { value: "review" as const, icon: Clock3, className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300", iconClass: "text-amber-800 dark:text-amber-300" },
    ];
    const currentStatus = statusOptions.find((status) => status.value === page.status) ?? statusOptions[0];
    const responsibleOptions = pageMembers.map((member) => ({
        label: member.name,
        value: member.name,
    }));
    const workspaceMembers = workspaceMembersQuery.data?.documents ?? [];
    const currentWorkspaceMember = workspaceMembers.find((member) => member.userId === currentUser?.$id);
    const allWorkspaceTasks: WorkspaceTask[] = (tasksQuery.data?.documents ?? []) as WorkspaceTask[];
    const myTasks = allWorkspaceTasks.filter((task) => {
        if (task.archived === true) return false;
        return task.assignees?.some((assignee) =>
            assignee.userId === currentUser?.$id || assignee.$id === currentWorkspaceMember?.$id
        ) ?? false;
    });
    const linkedTasks: LinkedTaskOption[] = myTasks
        .filter((task) => page.linkedTaskIds.includes(task.$id))
        .map((task) => ({ id: task.$id, title: task.name, status: task.status }));
    //const availableTasks = myTasks.filter((task) => !page.linkedTaskIds.includes(task.$id));

    useEffect(() => {
        if (!selectedWorkspaceId && workspaces.length > 0) {
            setSelectedWorkspaceId(workspaces[0].id);
        }
    }, [selectedWorkspaceId, workspaces]);

    useEffect(() => {
        if (!selectedBoardId && boards.length > 0) {
            setSelectedBoardId(boards[0].id);
        }
    }, [selectedBoardId, boards]);

    return (
        <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border-border bg-sidebar text-sidebar-foreground">
            <div className="shrink-0 border-b border-border px-4 py-3">
                <h2 className="mb-2 text-[11px] font-semibold text-foreground">{t("details-title")}</h2>
                <div className="grid w-full grid-cols-2 gap-1">
                    {tabs.map((tab) => (
                        <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded-md py-2 text-[9px] font-semibold transition-colors ${activeTab === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                            {t(`panel.tabs.${tab}`)}
                        </button>
                    ))}
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {activeTab === "properties" && (
                    <div className="space-y-5">
                        <PanelSection title={t("panel.category")}>
                            <div className="flex flex-wrap gap-1.5">
                                {categories.length === 0 ? (
                                    <p className="text-[9px] text-muted-foreground">
                                        {t("panel.no-categories")}
                                    </p>
                                ) : categories.map((category) => {
                                    const metadata = parseCategoryMetadata(category.metadata);
                                    const Icon = iconOptions.find((item) => item.id === metadata.icon)?.icon ?? Shapes;
                                    const colorClasses = getCategoryColorClasses(metadata.color);
                                    const selected = page.categoryId === category.$id;
                                    return (
                                        <button
                                            key={category.$id}
                                            type="button"
                                            onClick={() => onCategoryChange(selected ? null : category.$id)}
                                            aria-pressed={selected}
                                            className={`flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[9px] font-semibold transition-all ${colorClasses} ${selected ? "ring-2 ring-[#a9c2a5] ring-offset-1 ring-offset-sidebar" : "opacity-55 hover:opacity-100"}`}
                                        >
                                            <Icon className="h-3 w-3 shrink-0" />
                                            <span className="max-w-[110px] truncate">{category.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </PanelSection>
                        <PanelSection title={t("panel.responsible")}>
                            {responsibleOptions.length === 0 ? (
                                <p className="text-[9px] text-muted-foreground">
                                    {t("panel.no-members")}
                                </p>
                            ) : (
                                <MultiSelect
                                    options={responsibleOptions}
                                    selected={page.responsible ? [page.responsible] : []}
                                    onChange={(values) => onResponsibleChange(values[values.length - 1] ?? "")}
                                    showAvatars
                                    showRemoveButton={false}
                                    placeholder={t("properties.add-responsible")}
                                    className="min-h-9 h-9 rounded-lg border-input bg-background px-2.5 py-1 text-[10px] text-foreground"
                                />
                            )}
                        </PanelSection>
                        <PanelSection title={t("panel.status")}>
                            <Select value={page.status} onValueChange={(status) => onStatusChange(status as KnowledgeStatus)}>
                                <SelectTrigger
                                    className={`h-9 rounded-lg border-input px-2.5 text-[10px] font-semibold ${currentStatus.className}`}
                                >
                                    <span className="flex items-center gap-2">
                                        <SelectValue />
                                    </span>
                                </SelectTrigger>
                                <SelectContent>
                                    {statusOptions.map(({ value, icon: StatusIcon, iconClass }) => (
                                        <SelectItem key={value} value={value} className="text-[10px]">
                                            <span className="flex items-center gap-2">
                                                <StatusIcon className={`h-3.5 w-3.5 ${iconClass}`} />
                                                {t(`page-status.${value}`)}
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </PanelSection>
                        <PanelSection title={t("connected.author")}>
                            <p className="text-[10px] text-foreground">{page.author}</p>
                        </PanelSection>
                        <PanelSection title={t("connected.created")}>
                            <p className="text-[10px] text-foreground">
                                {formatTimestamp(page.createdAt, locale) ?? t("today")}
                            </p>
                        </PanelSection>
                        <PanelSection title={t("connected.last-edited")}>
                            <p className="text-[10px] text-foreground">
                                {formatTimestamp(page.updatedAt, locale) ?? t("today")}
                            </p>
                        </PanelSection>
                    </div>
                )}

                {activeTab === "linked" && (
                    <div className="space-y-5">
                        {page.related ? (
                            <PanelSection title={t("connected.project")}>
                                <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                                    <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span className="truncate text-[10px] font-medium text-foreground">{page.related}</span>
                                </div>
                            </PanelSection>
                        ) : (
                            <PanelSection title={t("connected.project")}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button type="button" className="flex h-9 w-full items-center justify-between rounded-lg border border-dashed border-border bg-background px-2.5 text-[10px] text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                                            <span>{t("panel.link-page")}</span>
                                            <ChevronDown className="h-3 w-3" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" className="w-[280px]">
                                        {pages.filter((candidate) => candidate.id !== page.id).map((candidate) => (
                                            <DropdownMenuItem key={candidate.id} onSelect={() => onLinkPage(candidate.id)} className="text-[10px]">
                                                {candidate.title}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </PanelSection>
                        )}
                        <PanelSection title={t("connected.tasks")}>
                            {linkedTasks.length > 0 && (
                                <div className="mb-2 space-y-1.5">
                                    {linkedTasks.map((task) => (
                                        <div key={task.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
                                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                            <span className="min-w-0 flex-1 truncate text-[10px] text-foreground">{task.title}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button type="button" className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-[10px] text-foreground hover:bg-accent">
                                        <span>{workspaces.find((workspace) => workspace.id === selectedWorkspaceId)?.name ?? t("connected.select-workspace")}</span>
                                        <ChevronDown className="h-3 w-3" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-[280px]">
                                    <DropdownMenuLabel className="text-[9px] text-muted-foreground">{t("connected.select-workspace")}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {workspaces.map((workspace) => (
                                        <DropdownMenuItem key={workspace.id} onSelect={() => setSelectedWorkspaceId(workspace.id)} className="text-[10px]">
                                            {workspace.name}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <MultiSelect
                                options={myTasks.map((task) => ({ label: task.name, value: task.$id }))}
                                selected={page.linkedTaskIds}
                                onChange={onLinkTasks}
                                showRemoveButton
                                placeholder={myTasks.length > 0 ? t("connected.link-task") : t("connected.no-available-tasks")}
                                className="mt-2 min-h-9 h-auto rounded-lg border-dashed border-input bg-background px-2.5 py-1 text-[10px]"
                            />
                        </PanelSection>
                        <PanelSection title={t("connected.linked-deals")}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button type="button" className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-[10px] text-foreground hover:bg-accent">
                                            <span>{boards.find((board) => board.id === selectedBoardId)?.name ?? t("connected.select-pipeline")}</span>
                                            <ChevronDown className="h-3 w-3" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" className="w-[280px]">
                                        <DropdownMenuLabel className="text-[9px] text-muted-foreground">{t("connected.select-pipeline")}</DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        {boards.map((board) => (
                                            <DropdownMenuItem key={board.id} onSelect={() => setSelectedBoardId(board.id)} className="text-[10px]">
                                                {board.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <MultiSelect
                                    options={deals.map((deal) => ({ label: deal.title, value: deal.id }))}
                                    selected={linkedDealIds}
                                    onChange={onLinkDeals}
                                    showRemoveButton
                                    placeholder={deals.length > 0 ? t("connected.link-deal") : t("connected.no-deals")}
                                    className="mt-2 min-h-9 h-auto rounded-lg border-dashed border-input bg-background px-2.5 py-1 text-[10px]"
                                />
                        </PanelSection>
                    </div>
                )}
            </div>
        </aside>
    );
};

const PanelSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section>
        <h3 className="mb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</h3>
        {children}
    </section>
);

export default DetailsPanel;
