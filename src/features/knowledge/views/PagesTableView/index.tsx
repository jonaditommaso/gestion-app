"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeSpace, KnowledgeStatus } from "../../mocks/knowledgeData";
import CategoryMark from "../../components/CategoryMark";

type PagesTableViewProps = {
    pages: KnowledgePage[];
    spaces: KnowledgeSpace[];
    initialStatusFilter?: KnowledgeStatus | "all";
    onSelectPage: (pageId: string) => void;
};

type SortKey = "title" | "category" | "responsible" | "status" | "related" | "tags" | "updated";

const statuses: KnowledgeStatus[] = ["draft", "published", "review"];

const PagesTableView = ({ pages, spaces, initialStatusFilter = "all", onSelectPage }: PagesTableViewProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [spaceFilter, setSpaceFilter] = useState("all");
    const [responsibleFilter, setResponsibleFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState<KnowledgeStatus | "all">(initialStatusFilter);
    const [tagFilter, setTagFilter] = useState("all");
    const [ageFilter, setAgeFilter] = useState("all");
    const [sortKey, setSortKey] = useState<SortKey>("updated");
    const [ascending, setAscending] = useState(false);

    const responsibles = useMemo(() => [...new Set(pages.map((page) => page.responsible).filter((value): value is string => Boolean(value)))], [pages]);
    const tags = useMemo(() => [...new Set(pages.flatMap((page) => page.tags))], [pages]);
    const filteredPages = useMemo(() => {
        const now = pages.filter((page) => {
            if (spaceFilter !== "all" && page.spaceId !== spaceFilter) return false;
            if (responsibleFilter !== "all" && page.responsible !== responsibleFilter) return false;
            if (statusFilter !== "all" && page.status !== statusFilter) return false;
            if (tagFilter !== "all" && !page.tags.includes(tagFilter)) return false;
            if (ageFilter !== "all" && page.updated !== ageFilter) return false;
            return !page.archived;
        });
        return now.sort((first, second) => {
            const firstValue = sortKey === "category" ? t(`categories.${first.category}`)
                : sortKey === "status" ? t(`page-status.${first.status}`)
                : sortKey === "related" ? first.related ?? ""
                : sortKey === "tags" ? first.tags.join(", ")
                : sortKey === "updated" ? first.updated
                : sortKey === "responsible" ? first.responsible ?? ""
                : first.title;
            const secondValue = sortKey === "category" ? t(`categories.${second.category}`)
                : sortKey === "status" ? t(`page-status.${second.status}`)
                : sortKey === "related" ? second.related ?? ""
                : sortKey === "tags" ? second.tags.join(", ")
                : sortKey === "updated" ? second.updated
                : sortKey === "responsible" ? second.responsible ?? ""
                : second.title;
            const comparison = firstValue.localeCompare(secondValue);
            return ascending ? comparison : -comparison;
        });
    }, [pages, spaceFilter, responsibleFilter, statusFilter, tagFilter, ageFilter, sortKey, ascending, t]);

    const sort = (key: SortKey) => {
        if (sortKey === key) setAscending((current) => !current);
        else {
            setSortKey(key);
            setAscending(true);
        }
    };

    const filterClass = "h-8 min-w-[110px] rounded-lg border border-input bg-background px-2.5 text-[10px] text-foreground outline-none focus:border-ring";
    const columnLabel: Record<SortKey, string> = {
        title: t("table.title"),
        category: t("table.category"),
        responsible: t("table.responsible"),
        status: t("table.status"),
        related: t("table.project"),
        tags: t("table.tags"),
        updated: t("table.updated"),
    };

    return (
        <div className="mx-auto w-full max-w-[1320px] px-5 pb-10 pt-7 sm:px-8">
            <div className="mb-6">
                <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.17em] text-muted-foreground">{t("home.library-eyebrow")}</p>
                <h1 className="text-[26px] font-semibold tracking-[-0.045em] text-foreground">{t("all-pages")}</h1>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
                <select aria-label={t("table.filter-space")} value={spaceFilter} onChange={(event) => setSpaceFilter(event.target.value)} className={filterClass}>
                    <option value="all">{t("table.all-spaces")}</option>
                    {spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}
                </select>
                <select aria-label={t("table.filter-responsible")} value={responsibleFilter} onChange={(event) => setResponsibleFilter(event.target.value)} className={filterClass}>
                    <option value="all">{t("table.all-responsibles")}</option>
                    {responsibles.map((person) => <option key={person} value={person}>{person}</option>)}
                </select>
                <select aria-label={t("table.filter-status")} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as KnowledgeStatus | "all")} className={filterClass}>
                    <option value="all">{t("table.all-statuses")}</option>
                    {statuses.map((status) => <option key={status} value={status}>{t(`page-status.${status}`)}</option>)}
                </select>
                <select aria-label={t("table.filter-tag")} value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} className={filterClass}>
                    <option value="all">{t("table.all-tags")}</option>
                    {tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                </select>
                <select aria-label={t("table.filter-age")} value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)} className={filterClass}>
                    <option value="all">{t("table.any-age")}</option>
                    {["today", "two-hours", "yesterday", "three-days", "last-week"].map((age) => <option key={age} value={age}>{t(`times.${age}`)}</option>)}
                </select>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border bg-background">
                <table className="w-full min-w-[1000px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-border bg-muted">
                            {(Object.keys(columnLabel) as SortKey[]).map((key) => (
                                <th key={key} className="px-3 py-2.5">
                                    <button type="button" onClick={() => sort(key)} className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.09em] text-muted-foreground">
                                        {columnLabel[key]}
                                        {sortKey === key ? ascending ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowDownUp className="h-3 w-3 opacity-35" />}
                                    </button>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {filteredPages.map((page) => (
                            <tr key={page.id} className="group cursor-pointer transition-colors hover:bg-muted/50" onClick={() => onSelectPage(page.id)}>
                                <td className="max-w-[260px] px-3 py-3">
                                    <div className="flex items-center gap-2.5">
                                        <CategoryMark category={page.category} label="" />
                                        <span className="truncate text-[11px] font-semibold text-foreground">{page.title}</span>
                                    </div>
                                </td>
                                <td className="px-3 py-3"><CategoryMark category={page.category} label={t(`categories.${page.category}`)} chip /></td>
                                <td className="px-3 py-3 text-[10px] text-muted-foreground">{page.responsible ?? "—"}</td>
                                <td className="px-3 py-3">
                                    <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${page.status === "published" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : page.status === "review" ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
                                        {t(`page-status.${page.status}`)}
                                    </span>
                                </td>
                                <td className="max-w-[155px] truncate px-3 py-3 text-[10px] text-muted-foreground">{page.related?.split(" · ")[1] ?? "—"}</td>
                                <td className="max-w-[140px] px-3 py-3">
                                    <div className="flex gap-1">
                                        {page.tags.map((tag) => <span key={tag} className="rounded-full bg-muted px-2 py-1 text-[9px] text-muted-foreground">{tag}</span>)}
                                    </div>
                                </td>
                                <td className="whitespace-nowrap px-3 py-3 text-[10px] text-muted-foreground">{t(`times.${page.updated}`)}</td>
                            </tr>
                        ))}
                        {filteredPages.length === 0 && (
                            <tr><td colSpan={7} className="px-6 py-12 text-center text-[11px] text-muted-foreground">{t("table.no-results")}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PagesTableView;
