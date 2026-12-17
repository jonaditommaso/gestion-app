"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowDownUp, ArrowUp, CalendarDays, Folder, Star, Tag, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { KnowledgePage, KnowledgeStatus } from "../../mocks/knowledgeData";
import { DocumentIcon, getDocumentType } from "../../documentVisuals";
import { useGetPageCategories } from "../../api/use-get-page-categories";
import FilterPopover from "./FilterPopover";
import { useGetPageMembers } from "../../api/use-get-page-members";

type PagesTableViewProps = {
    pages: KnowledgePage[];
    initialStatusFilter?: KnowledgeStatus | "all";
    onSelectPage: (pageId: string) => void;
};

type SortKey = "title" | "category" | "responsible" | "status" | "related" | "tags" | "updated";

const statuses: KnowledgeStatus[] = ["draft", "published", "review"];

const PagesTableView = ({ pages, initialStatusFilter = "all", onSelectPage }: PagesTableViewProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [responsibleFilter, setResponsibleFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState<KnowledgeStatus | "all">(initialStatusFilter);
    const [tagFilter, setTagFilter] = useState("all");
    const [ageFilter, setAgeFilter] = useState("all");
    const [favoriteFilter, setFavoriteFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [sortKey, setSortKey] = useState<SortKey>("updated");
    const [ascending, setAscending] = useState(false);

    const pageMembersQuery = useGetPageMembers();
    const responsibles = useMemo(() => {
        const memberNames = (pageMembersQuery.data?.documents ?? [])
            .map((member) => member.name ?? member.email ?? member.userId)
            .filter((value): value is string => Boolean(value));
        return [...new Set(memberNames)];
    }, [pageMembersQuery.data]);
    // TODO: Tags are not backed by a collection yet. Keep using page.tags mock data until PAGES_TAGS is available.
    const tags = useMemo(() => [...new Set(pages.flatMap((page) => page.tags))], [pages]);
    const categoriesQuery = useGetPageCategories();
    const categories = useMemo(
        () => categoriesQuery.data?.documents ?? [],
        [categoriesQuery.data],
    );
    const filteredPages = useMemo(() => {
        const now = pages.filter((page) => {
            if (responsibleFilter !== "all" && page.responsible !== responsibleFilter) return false;
            if (statusFilter !== "all" && page.status !== statusFilter) return false;
            if (tagFilter !== "all" && !page.tags.includes(tagFilter)) return false;
            if (ageFilter !== "all" && page.updated !== ageFilter) return false;
            if (favoriteFilter === "favorites" && !page.favorite) return false;
            if (favoriteFilter === "not-favorites" && page.favorite) return false;
            if (categoryFilter !== "all" && page.categoryId !== categoryFilter) return false;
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
    }, [pages, responsibleFilter, statusFilter, tagFilter, ageFilter, favoriteFilter, categoryFilter, sortKey, ascending, t]);

    const sort = (key: SortKey) => {
        if (sortKey === key) setAscending((current) => !current);
        else {
            setSortKey(key);
            setAscending(true);
        }
    };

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
                <FilterPopover
                    label={t("table.filter-responsible")}
                    icon={UserRound}
                    value={responsibleFilter}
                    options={[
                        { value: "all", label: t("table.all-responsibles") },
                        ...responsibles.map((person) => ({ value: person, label: person })),
                    ]}
                    onChange={setResponsibleFilter}
                />
                <FilterPopover
                    label={t("table.filter-status")}
                    icon={ArrowDownUp}
                    value={statusFilter}
                    options={[
                        { value: "all", label: t("table.all-statuses") },
                        ...statuses.map((status) => ({
                            value: status,
                            label: t(`page-status.${status}`),
                            dotClass: status === "published"
                                ? "bg-emerald-500"
                                : status === "review"
                                    ? "bg-amber-500"
                                    : "bg-slate-400",
                        })),
                    ]}
                    onChange={(value) => setStatusFilter(value as KnowledgeStatus | "all")}
                />
                <FilterPopover
                    label={t("table.filter-tag")}
                    icon={Tag}
                    value={tagFilter}
                    options={[
                        { value: "all", label: t("table.all-tags") },
                        ...tags.map((tag) => ({ value: tag, label: tag })),
                    ]}
                    onChange={setTagFilter}
                />
                <FilterPopover
                    label={t("table.filter-age")}
                    icon={CalendarDays}
                    value={ageFilter}
                    options={[
                        { value: "all", label: t("table.any-age") },
                        ...["today", "two-hours", "yesterday", "three-days", "last-week"].map((age) => ({
                            value: age,
                            label: t(`times.${age}`),
                        })),
                    ]}
                    onChange={setAgeFilter}
                />
                <FilterPopover
                    label={t("table.filter-favorite")}
                    icon={Star}
                    value={favoriteFilter}
                    options={[
                        { value: "all", label: t("table.all-favorites") },
                        { value: "favorites", label: t("table.only-favorites") },
                        { value: "not-favorites", label: t("table.not-favorites") },
                    ]}
                    onChange={setFavoriteFilter}
                />
                <FilterPopover
                    label={t("table.filter-category")}
                    icon={Folder}
                    value={categoryFilter}
                    options={[
                        { value: "all", label: t("table.all-categories") },
                        ...categories.map((category) => ({ value: category.$id, label: category.name })),
                    ]}
                    onChange={setCategoryFilter}
                />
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
                                        <DocumentIcon documentType={getDocumentType(page)} />
                                        <span className="truncate text-[11px] font-semibold text-foreground">{page.title}</span>
                                    </div>
                                </td>
                                <td className="px-3 py-3">
                                    {(() => {
                                        const category = categories.find((item) => item.$id === page.categoryId);
                                        return category ? (
                                            <span className="rounded-full border border-border bg-muted/70 px-2 py-1 text-[9px] font-semibold text-foreground">{category.name}</span>
                                        ) : (
                                            <span className="text-[10px] text-muted-foreground">—</span>
                                        );
                                    })()}
                                </td>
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
