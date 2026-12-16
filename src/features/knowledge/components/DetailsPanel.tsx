"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleCheck, CircleDashed, Clock3, FilePlus2, Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MultiSelect } from "@/components/ui/multi-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { mockResponsiblePeople, type KnowledgeCategory, type KnowledgePage, type KnowledgeStatus, type Task } from "../mocks/knowledgeData";
import CategoryMark from "./CategoryMark";

export type DetailsPanelTab = "properties" | "linked";

type DetailsPanelProps = {
    page: KnowledgePage;
    pages: KnowledgePage[];
    tasks: Task[];
    onCategoryChange: (category: KnowledgeCategory) => void;
    onStatusChange: (status: KnowledgeStatus) => void;
    onResponsibleChange: (responsible: string) => void;
    onAddTag: (tag: string) => void;
    onLinkTask: () => void;
    onLinkProject: () => void;
    onLinkPage: (pageId: string) => void;
};

const DetailsPanel = ({
    page,
    pages,
    tasks,
    onCategoryChange,
    onStatusChange,
    onResponsibleChange,
    onAddTag,
    onLinkTask,
    onLinkProject,
    onLinkPage,
}: DetailsPanelProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [activeTab, setActiveTab] = useState<DetailsPanelTab>("properties");
    const [newTag, setNewTag] = useState("");
    const tabs: DetailsPanelTab[] = ["properties", "linked"];
    const statusOptions = [
        { value: "draft" as const, icon: CircleDashed, className: "bg-muted text-muted-foreground", iconClass: "text-muted-foreground" },
        { value: "published" as const, icon: CircleCheck, className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300", iconClass: "text-emerald-800 dark:text-emerald-300" },
        { value: "review" as const, icon: Clock3, className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300", iconClass: "text-amber-800 dark:text-amber-300" },
    ];
    const currentStatus = statusOptions.find((status) => status.value === page.status) ?? statusOptions[0];
    const responsibleOptions = Array.from(new Set([
        ...mockResponsiblePeople,
        ...(page.responsible ? [page.responsible] : []),
    ]));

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
                                {(["guides", "process", "people", "templates"] as KnowledgeCategory[]).map((category) => (
                                    <button key={category} type="button" onClick={() => onCategoryChange(category)} className={page.category === category ? "rounded-full ring-2 ring-[#a9c2a5] ring-offset-1" : "rounded-full opacity-55 hover:opacity-100"}>
                                        <CategoryMark category={category} label={t(`categories.${category}`)} chip />
                                    </button>
                                ))}
                            </div>
                        </PanelSection>
                        <PanelSection title={t("panel.responsible")}>
                            <MultiSelect
                                options={responsibleOptions.map((person) => ({ label: person, value: person }))}
                                selected={page.responsible ? [page.responsible] : []}
                                onChange={(values) => onResponsibleChange(values[values.length - 1] ?? "")}
                                showAvatars
                                showRemoveButton={false}
                                placeholder={t("properties.add-responsible")}
                                className="min-h-9 h-9 rounded-lg border-input bg-background px-2.5 py-1 text-[10px] text-foreground"
                            />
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
                        {page.tags.length > 0 && (
                            <PanelSection title={t("panel.tags")}>
                                <div className="flex flex-wrap gap-1.5">
                                    {page.tags.map((tag) => <span key={tag} className="rounded-full bg-muted px-2.5 py-1 text-[9px] text-muted-foreground">{tag}</span>)}
                                </div>
                            </PanelSection>
                        )}
                        <form onSubmit={(event) => {
                            event.preventDefault();
                            const tag = newTag.trim();
                            if (!tag || page.tags.includes(tag)) return;
                            onAddTag(tag);
                            setNewTag("");
                        }} className="flex gap-1.5">
                            <input value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder={t("panel.add-tag")} className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 text-[10px] text-foreground outline-none placeholder:text-muted-foreground focus:border-ring" />
                            <button type="submit" aria-label={t("panel.add-tag")} className="flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"><Plus className="h-3.5 w-3.5" /></button>
                        </form>
                        <PanelSection title={t("connected.author")}>
                            <p className="text-[10px] text-foreground">{page.author}</p>
                        </PanelSection>
                        <PanelSection title={t("connected.last-edited")}>
                            <p className="text-[10px] text-foreground">{t(`times.${page.updated}`)}</p>
                        </PanelSection>
                    </div>
                )}

                {activeTab === "linked" && (
                    <div className="space-y-5">
                        {page.related ? (
                            <PanelSection title={t("connected.related")}>
                                <div className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                                    <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                    <span className="truncate text-[10px] font-medium text-foreground">{page.related}</span>
                                </div>
                            </PanelSection>
                        ) : (
                            <EmptyPanelAction title={t("connected.related")} action={t("panel.link-project")} onClick={onLinkProject} />
                        )}
                        {tasks.length > 0 ? (
                            <PanelSection title={t("connected.tasks")}>
                                <div className="space-y-1.5">
                                    {tasks.map((task) => (
                                        <div key={task.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
                                            <span className={`h-1.5 w-1.5 rounded-full ${task.status === "Done" ? "bg-emerald-500" : task.status === "Doing" ? "bg-amber-500" : "bg-slate-400"}`} />
                                            <span className="min-w-0 flex-1 truncate text-[10px] text-foreground">{task.title}</span>
                                            <span className="text-[8px] text-muted-foreground">{task.status}</span>
                                        </div>
                                    ))}
                                </div>
                                <Button variant="outline" onClick={onLinkTask} className="mt-2 h-8 w-full gap-1.5 text-[9px]"><Link2 className="h-3 w-3" />{t("connected.link-task")}</Button>
                            </PanelSection>
                        ) : (
                            <EmptyPanelAction title={t("connected.tasks")} action={t("connected.link-task")} onClick={onLinkTask} />
                        )}
                        {page.backlinks.length > 0 ? (
                            <PanelSection title={t("connected.backlinks")}>
                                {page.backlinks.map((backlink) => {
                                    const matchingPage = pages.find((candidate) => candidate.title === backlink.replace(/^(Guía|Playbook|Notas de reunión) · /, ""));
                                    return <button key={backlink} type="button" onClick={() => matchingPage && onLinkPage(matchingPage.id)} className="flex w-full items-center gap-2 py-1.5 text-left text-[10px] text-muted-foreground hover:text-foreground"><FilePlus2 className="h-3 w-3 shrink-0" /><span className="truncate">{backlink}</span></button>;
                                })}
                            </PanelSection>
                        ) : (
                            <PanelSection title={t("connected.backlinks")}>
                                <select defaultValue="" onChange={(event) => {
                                    if (event.target.value) onLinkPage(event.target.value);
                                    event.target.value = "";
                                }} className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[10px] text-foreground outline-none focus:border-ring">
                                    <option value="">{t("panel.link-page")}</option>
                                    {pages.filter((candidate) => candidate.id !== page.id && !page.backlinks.includes(candidate.title)).map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.title}</option>)}
                                </select>
                            </PanelSection>
                        )}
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

const EmptyPanelAction = ({ title, action, onClick }: { title: string; action: string; onClick: () => void }) => (
    <section>
        <h3 className="mb-2 text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</h3>
        <button type="button" onClick={onClick} className="flex h-9 w-full items-center gap-2 rounded-lg border border-dashed border-border px-2.5 text-left text-[9px] font-medium text-foreground hover:bg-accent hover:text-accent-foreground">
            <Plus className="h-3 w-3" />
            {action}
        </button>
    </section>
);

export default DetailsPanel;
