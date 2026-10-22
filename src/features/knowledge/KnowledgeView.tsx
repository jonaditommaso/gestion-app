'use client'

import { useMemo, useState } from "react";
import {
    ArrowDownUp,
    ArrowRight,
    BookOpen,
    Bookmark,
    Check,
    Clock3,
    FileText,
    FolderOpen,
    Lightbulb,
    Plus,
    Search,
    Sparkles,
    Star,
    Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Category = "guides" | "people" | "process" | "templates";
type Scope = "recent" | "popular" | "saved";

type KnowledgePage = {
    id: string;
    title: string;
    description: string;
    category: Category;
    updated: string;
    author: string;
    initials: string;
    readTime: string;
    color: string;
    icon: typeof BookOpen;
    popularity: number;
    content: string[];
};

const initialPages: KnowledgePage[] = [
    {
        id: "getting-started",
        title: "documents.getting-started.title",
        description: "documents.getting-started.description",
        category: "guides",
        updated: "today",
        author: "Lucía Fernández",
        initials: "LF",
        readTime: "4",
        color: "bg-emerald-100 text-emerald-800",
        icon: Sparkles,
        popularity: 94,
        content: [
            "documents.getting-started.body-1",
            "documents.getting-started.body-2",
            "documents.getting-started.body-3",
        ],
    },
    {
        id: "sales-playbook",
        title: "documents.sales-playbook.title",
        description: "documents.sales-playbook.description",
        category: "process",
        updated: "yesterday",
        author: "Mateo Rossi",
        initials: "MR",
        readTime: "6",
        color: "bg-amber-100 text-amber-800",
        icon: ArrowDownUp,
        popularity: 88,
        content: [
            "documents.sales-playbook.body-1",
            "documents.sales-playbook.body-2",
            "documents.sales-playbook.body-3",
        ],
    },
    {
        id: "team-handbook",
        title: "documents.team-handbook.title",
        description: "documents.team-handbook.description",
        category: "people",
        updated: "two-days",
        author: "Valentina Cruz",
        initials: "VC",
        readTime: "5",
        color: "bg-sky-100 text-sky-800",
        icon: Users,
        popularity: 73,
        content: [
            "documents.team-handbook.body-1",
            "documents.team-handbook.body-2",
            "documents.team-handbook.body-3",
        ],
    },
    {
        id: "meeting-notes",
        title: "documents.meeting-notes.title",
        description: "documents.meeting-notes.description",
        category: "templates",
        updated: "three-days",
        author: "Sofía Bianchi",
        initials: "SB",
        readTime: "2",
        color: "bg-violet-100 text-violet-800",
        icon: FileText,
        popularity: 61,
        content: [
            "documents.meeting-notes.body-1",
            "documents.meeting-notes.body-2",
            "documents.meeting-notes.body-3",
        ],
    },
    {
        id: "expenses-guide",
        title: "documents.expenses-guide.title",
        description: "documents.expenses-guide.description",
        category: "guides",
        updated: "last-week",
        author: "Lucía Fernández",
        initials: "LF",
        readTime: "3",
        color: "bg-rose-100 text-rose-800",
        icon: BookOpen,
        popularity: 48,
        content: [
            "documents.expenses-guide.body-1",
            "documents.expenses-guide.body-2",
            "documents.expenses-guide.body-3",
        ],
    },
    {
        id: "onboarding-checklist",
        title: "documents.onboarding-checklist.title",
        description: "documents.onboarding-checklist.description",
        category: "templates",
        updated: "last-week",
        author: "Tomás Silva",
        initials: "TS",
        readTime: "2",
        color: "bg-orange-100 text-orange-800",
        icon: Check,
        popularity: 38,
        content: [
            "documents.onboarding-checklist.body-1",
            "documents.onboarding-checklist.body-2",
            "documents.onboarding-checklist.body-3",
        ],
    },
];

const KnowledgeView = () => {
    const t = useTranslations("landing.docs.knowledge");
    const [pages, setPages] = useState(initialPages);
    const [selectedPageId, setSelectedPageId] = useState(initialPages[0].id);
    const [selectedCategory, setSelectedCategory] = useState<Category | "all">("all");
    const [scope, setScope] = useState<Scope>("recent");
    const [searchQuery, setSearchQuery] = useState("");
    const [savedPageIds, setSavedPageIds] = useState<string[]>(["sales-playbook"]);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [newCategory, setNewCategory] = useState<Category>("guides");
    const [isReaderOpen, setIsReaderOpen] = useState(false);

    const selectedPage = pages.find((page) => page.id === selectedPageId) ?? pages[0];
    const visiblePages = useMemo(() => {
        const query = searchQuery.trim().toLocaleLowerCase();
        const filteredPages = pages.filter((page) => {
            const matchesCategory = selectedCategory === "all" || page.category === selectedCategory;
            const matchesScope = scope !== "saved" || savedPageIds.includes(page.id);
            const title = page.title.startsWith("documents.") ? t(page.title) : page.title;
            const description = page.description.startsWith("documents.") ? t(page.description) : page.description;
            const matchesQuery = !query
                || title.toLocaleLowerCase().includes(query)
                || description.toLocaleLowerCase().includes(query);

            return matchesCategory && matchesScope && matchesQuery;
        });

        return scope === "popular"
            ? [...filteredPages].sort((first, second) => second.popularity - first.popularity)
            : filteredPages;
    }, [pages, savedPageIds, scope, searchQuery, selectedCategory, t]);

    const toggleSaved = (pageId: string) => {
        setSavedPageIds((current) => current.includes(pageId)
            ? current.filter((id) => id !== pageId)
            : [...current, pageId]);
    };

    const handleCreatePage = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = newTitle.trim();
        if (!title) return;

        const page: KnowledgePage = {
            id: `page-${Date.now()}`,
            title,
            description: newDescription.trim() || t("new-page-default-description"),
            category: newCategory,
            updated: "today",
            author: t("you"),
            initials: "YO",
            readTime: "1",
            color: "bg-lime-100 text-lime-800",
            icon: FileText,
            popularity: 0,
            content: [newDescription.trim() || t("new-page-default-body")],
        };

        setPages((current) => [page, ...current]);
        setSelectedPageId(page.id);
        setSelectedCategory("all");
        setScope("recent");
        setSearchQuery("");
        setNewTitle("");
        setNewDescription("");
        setNewCategory("guides");
        setIsCreateOpen(false);
    };

    const categories: { id: Category | "all"; label: string; count: number }[] = [
        { id: "all", label: t("all-pages"), count: pages.length },
        { id: "guides", label: t("categories.guides"), count: pages.filter((page) => page.category === "guides").length },
        { id: "process", label: t("categories.process"), count: pages.filter((page) => page.category === "process").length },
        { id: "people", label: t("categories.people"), count: pages.filter((page) => page.category === "people").length },
        { id: "templates", label: t("categories.templates"), count: pages.filter((page) => page.category === "templates").length },
    ];

    return (
        <div className="flex h-full min-h-0 overflow-hidden rounded-tl-2xl border border-border/70 bg-[#f7f8f5] text-foreground dark:bg-[#111713]">
            <aside className="hidden w-[218px] shrink-0 flex-col border-r border-border/70 bg-white/65 px-4 py-5 sm:flex dark:bg-[#151d18]">
                <div className="mb-7 flex items-center gap-3 px-1">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950 text-lime-200 shadow-sm">
                        <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-sm font-bold tracking-tight">{t("brand")}</p>
                        <p className="text-[11px] text-muted-foreground">{t("workspace")}</p>
                    </div>
                </div>

                <Button
                    className="mb-6 w-full justify-start gap-2 bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    onClick={() => setIsCreateOpen(true)}
                >
                    <Plus className="h-4 w-4" />
                    {t("new-page")}
                </Button>

                <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t("library")}
                </div>
                <nav className="space-y-1" aria-label={t("library")}>
                    {categories.map((category) => {
                        const isActive = selectedCategory === category.id;
                        const CategoryIcon = category.id === "all" ? FolderOpen : FileText;

                        return (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(category.id);
                                    setScope("recent");
                                }}
                                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors ${
                                    isActive
                                        ? "bg-emerald-50 font-semibold text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-100"
                                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                                }`}
                            >
                                <CategoryIcon className="h-4 w-4 shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{category.label}</span>
                                <span className="text-[10px] tabular-nums opacity-70">{category.count}</span>
                            </button>
                        );
                    })}
                </nav>

                <div className="my-5 border-t border-border/70" />
                <button
                    type="button"
                    onClick={() => {
                        setScope("saved");
                        setSelectedCategory("all");
                    }}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors ${
                        scope === "saved"
                            ? "bg-amber-50 font-semibold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
                            : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    }`}
                >
                    <Bookmark className="h-4 w-4" />
                    <span className="flex-1">{t("saved-pages")}</span>
                    <span className="text-[10px] tabular-nums opacity-70">{savedPageIds.length}</span>
                </button>

                <Card className="mt-auto border-emerald-900/10 bg-[#f1f5ed] p-3.5 shadow-none dark:border-emerald-100/10 dark:bg-emerald-950/35">
                    <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white text-emerald-800 shadow-sm dark:bg-emerald-900 dark:text-lime-200">
                        <Lightbulb className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-semibold">{t("side-tip-title")}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{t("side-tip-description")}</p>
                </Card>
            </aside>

            <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
                <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-white/40 px-5 py-3 dark:bg-white/[0.02] sm:px-7">
                    <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
                        <BookOpen className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-300" />
                        <span>{t("brand")}</span>
                        <span className="text-border">/</span>
                        <span className="truncate text-foreground">{t("library")}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                        <Avatar className="h-7 w-7 border-2 border-background">
                            <AvatarFallback className="bg-amber-100 text-[9px] font-semibold text-amber-900">LF</AvatarFallback>
                        </Avatar>
                        <Avatar className="-ml-2 h-7 w-7 border-2 border-background">
                            <AvatarFallback className="bg-sky-100 text-[9px] font-semibold text-sky-900">MR</AvatarFallback>
                        </Avatar>
                        <Avatar className="-ml-2 h-7 w-7 border-2 border-background">
                            <AvatarFallback className="bg-rose-100 text-[9px] font-semibold text-rose-900">VC</AvatarFallback>
                        </Avatar>
                        <span className="ml-1 hidden text-[10px] text-muted-foreground lg:inline">{t("contributors")}</span>
                    </div>
                </div>

                <div className="mx-auto w-full max-w-[1120px] px-5 pb-8 pt-7 sm:px-7">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-800 dark:text-lime-300">
                                {t("eyebrow")}
                            </p>
                            <h1 className="text-[26px] font-bold tracking-[-0.04em] sm:text-[32px]">{t("page-title")}</h1>
                            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground sm:text-[13px]">
                                {t("page-description")}
                            </p>
                        </div>
                        <Button
                            className="gap-2 bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 sm:hidden"
                            size="sm"
                            onClick={() => setIsCreateOpen(true)}
                        >
                            <Plus className="h-4 w-4" />
                            {t("new-page")}
                        </Button>
                    </div>

                    <nav className="mb-5 flex gap-1.5 overflow-x-auto pb-1 sm:hidden" aria-label={t("library")}>
                        {categories.map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(category.id);
                                    setScope("recent");
                                }}
                                className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-medium transition-colors ${
                                    selectedCategory === category.id
                                        ? "border-emerald-900 bg-emerald-900 text-white"
                                        : "border-border/70 bg-white/70 text-muted-foreground dark:bg-white/[0.04]"
                                }`}
                            >
                                {category.label}
                            </button>
                        ))}
                    </nav>

                    <section className="relative mb-7 overflow-hidden rounded-2xl bg-[#173b2e] px-5 py-5 text-white shadow-sm sm:px-7 sm:py-6">
                        <div className="pointer-events-none absolute -right-5 -top-20 h-56 w-56 rounded-full border border-white/10" />
                        <div className="pointer-events-none absolute -right-1 -top-14 h-44 w-44 rounded-full border border-white/10" />
                        <div className="pointer-events-none absolute -bottom-16 right-28 h-32 w-32 rounded-full bg-lime-300/10 blur-2xl" />
                        <div className="relative flex flex-wrap items-center justify-between gap-5">
                            <div className="max-w-lg">
                                <Badge className="mb-3 border border-lime-100/20 bg-lime-100/10 text-[9px] font-medium tracking-wide text-lime-100 hover:bg-lime-100/10">
                                    <Sparkles className="mr-1 h-3 w-3" />
                                    {t("spotlight-label")}
                                </Badge>
                                <h2 className="max-w-md text-[19px] font-semibold leading-snug tracking-tight sm:text-[22px]">
                                    {t("spotlight-title")}
                                </h2>
                                <p className="mt-1.5 max-w-md text-[11px] leading-relaxed text-emerald-50/75 sm:text-xs">
                                    {t("spotlight-description")}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setSelectedPageId("getting-started")}
                                    className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-lime-200 transition-colors hover:text-white"
                                >
                                    {t("spotlight-action")}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            <div className="hidden min-w-[175px] rounded-xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm sm:block">
                                <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-emerald-50/60">{t("knowledge-pulse")}</p>
                                <div className="mt-2 flex items-end justify-between">
                                    <div>
                                        <p className="text-[26px] font-semibold leading-none">24</p>
                                        <p className="mt-1 text-[10px] text-emerald-50/60">{t("pages-this-month")}</p>
                                    </div>
                                    <div className="flex h-8 items-end gap-1">
                                        {[13, 20, 16, 25, 19, 29, 24].map((height, index) => (
                                            <span
                                                key={index}
                                                className={`w-1.5 rounded-full ${index === 6 ? "bg-lime-300" : "bg-emerald-100/35"}`}
                                                style={{ height: `${height}px` }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1 rounded-lg bg-[#e9ede7] p-1 dark:bg-white/[0.06]">
                            {(["recent", "popular", "saved"] as Scope[]).map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setScope(item)}
                                    className={`rounded-md px-3 py-1.5 text-[10px] font-medium transition-all ${
                                        scope === item
                                            ? "bg-white text-foreground shadow-sm dark:bg-white/10"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {t(`scope.${item}`)}
                                </button>
                            ))}
                        </div>
                        <label className="relative w-full sm:w-[215px]">
                            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder={t("search-placeholder")}
                                className="h-8 border-border/70 bg-white/80 pl-8 text-[11px] shadow-none dark:bg-white/[0.04]"
                                aria-label={t("search-placeholder")}
                            />
                        </label>
                    </div>

                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold tracking-tight">{t("pages-heading")}</h2>
                        <span className="text-[10px] text-muted-foreground">{t("page-count", { count: visiblePages.length })}</span>
                    </div>

                    {visiblePages.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                            {visiblePages.map((page) => {
                                const PageIcon = page.icon;
                                const isSelected = page.id === selectedPageId;
                                const isSaved = savedPageIds.includes(page.id);

                                return (
                                    <Card
                                        key={page.id}
                                        className={`group relative overflow-hidden border bg-white/80 p-4 shadow-none transition-all hover:-translate-y-0.5 hover:border-emerald-900/25 hover:shadow-md dark:bg-white/[0.035] ${
                                            isSelected ? "border-emerald-900/30 ring-1 ring-emerald-900/10 dark:border-emerald-300/25 dark:ring-emerald-300/10" : "border-border/70"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <button
                                                type="button"
                                                aria-label={page.title.startsWith("documents.") ? t(page.title) : page.title}
                                                onClick={() => {
                                                    setSelectedPageId(page.id);
                                                    if (window.matchMedia("(max-width: 1279px)").matches) setIsReaderOpen(true);
                                                }}
                                                className={`flex h-9 w-9 items-center justify-center rounded-xl ${page.color}`}
                                            >
                                                <PageIcon className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={isSaved ? t("remove-saved") : t("save-page")}
                                                onClick={() => toggleSaved(page.id)}
                                                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/40 dark:hover:text-amber-200"
                                            >
                                                <Star className={`h-3.5 w-3.5 ${isSaved ? "fill-amber-400 text-amber-500" : ""}`} />
                                            </button>
                                        </div>
                                        <div className="mt-3">
                                            <Badge variant="secondary" className="mb-2 h-5 bg-muted/70 px-1.5 text-[9px] font-medium text-muted-foreground">
                                                {t(`categories.${page.category}`)}
                                            </Badge>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedPageId(page.id);
                                                    if (window.matchMedia("(max-width: 1279px)").matches) setIsReaderOpen(true);
                                                }}
                                                className="block max-w-full truncate text-left text-[13px] font-semibold tracking-tight hover:text-emerald-800 focus-visible:outline-none focus-visible:underline dark:hover:text-emerald-300"
                                            >
                                                {page.title.startsWith("documents.") ? t(page.title) : page.title}
                                            </button>
                                            <p className="mt-1 line-clamp-2 min-h-[32px] text-[10px] leading-relaxed text-muted-foreground">
                                                {page.description.startsWith("documents.") ? t(page.description) : page.description}
                                            </p>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                                            <div className="flex min-w-0 items-center gap-1.5">
                                                <Avatar className="h-5 w-5">
                                                    <AvatarFallback className="bg-stone-100 text-[8px] font-semibold text-stone-700 dark:bg-white/10 dark:text-stone-200">
                                                        {page.initials}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="truncate text-[9px] text-muted-foreground">{page.author}</span>
                                            </div>
                                            <span className="flex shrink-0 items-center gap-1 text-[9px] text-muted-foreground">
                                                <Clock3 className="h-3 w-3" />
                                                {page.updated === "today" ? t("today") : page.updated === "yesterday" ? t("yesterday") : page.updated === "two-days" ? t("two-days") : page.updated === "three-days" ? t("three-days") : page.updated === "last-week" ? t("last-week") : page.updated}
                                            </span>
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-white/40 px-5 text-center dark:bg-white/[0.02]">
                            <Search className="mb-2 h-5 w-5 text-muted-foreground/60" />
                            <p className="text-xs font-medium">{t("empty-title")}</p>
                            <p className="mt-1 text-[10px] text-muted-foreground">{t("empty-description")}</p>
                        </div>
                    )}
                </div>
            </main>

            <aside className="hidden w-[285px] shrink-0 flex-col border-l border-border/70 bg-[#f0f3ed] dark:bg-[#161e19] xl:flex">
                {selectedPage && (
                    <>
                        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                                <BookOpen className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-300" />
                                {t("quick-read")}
                            </div>
                            <button
                                type="button"
                                onClick={() => toggleSaved(selectedPage.id)}
                                aria-label={savedPageIds.includes(selectedPage.id) ? t("remove-saved") : t("save-page")}
                                className={`rounded-md p-1.5 transition-colors ${
                                    savedPageIds.includes(selectedPage.id)
                                        ? "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                                        : "text-muted-foreground hover:bg-white/70 hover:text-foreground dark:hover:bg-white/10"
                                }`}
                            >
                                <Bookmark className={`h-4 w-4 ${savedPageIds.includes(selectedPage.id) ? "fill-current" : ""}`} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4">
                            <Badge variant="secondary" className="mb-3 bg-white/70 text-[9px] font-medium text-muted-foreground dark:bg-white/10">
                                {t(`categories.${selectedPage.category}`)}
                            </Badge>
                            <h2 className="text-[18px] font-bold leading-snug tracking-tight">
                                {selectedPage.title.startsWith("documents.") ? t(selectedPage.title) : selectedPage.title}
                            </h2>
                            <div className="mt-3 flex items-center gap-2">
                                <Avatar className="h-7 w-7">
                                    <AvatarFallback className="bg-amber-100 text-[9px] font-semibold text-amber-900">{selectedPage.initials}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="text-[10px] font-medium">{selectedPage.author}</p>
                                    <p className="text-[9px] text-muted-foreground">{t("edited")} · {selectedPage.updated === "today" ? t("today") : selectedPage.updated === "yesterday" ? t("yesterday") : selectedPage.updated === "two-days" ? t("two-days") : selectedPage.updated === "three-days" ? t("three-days") : selectedPage.updated === "last-week" ? t("last-week") : selectedPage.updated}</p>
                                </div>
                                <span className="ml-auto flex items-center gap-1 text-[9px] text-muted-foreground">
                                    <Clock3 className="h-3 w-3" />
                                    {t("read-time", { count: Number(selectedPage.readTime) })}
                                </span>
                            </div>
                            <div className="my-4 border-t border-border/70" />
                            <p className="text-[11px] leading-relaxed text-muted-foreground">
                                {selectedPage.description.startsWith("documents.") ? t(selectedPage.description) : selectedPage.description}
                            </p>
                            <div className="mt-5 space-y-4">
                                {selectedPage.content.map((paragraph, index) => (
                                    <div key={`${selectedPage.id}-${index}`}>
                                        {index === 0 && <h3 className="mb-1.5 text-[11px] font-semibold">{t("preview-section", { number: index + 1 })}</h3>}
                                        <p className="text-[10px] leading-[1.75] text-muted-foreground">
                                            {paragraph.startsWith("documents.") ? t(paragraph) : paragraph}
                                        </p>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-5 rounded-xl border border-emerald-900/10 bg-white/65 p-3 dark:border-emerald-100/10 dark:bg-white/[0.04]">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                        <Lightbulb className="h-3.5 w-3.5" />
                                    </div>
                                    <p className="text-[10px] font-semibold">{t("linked-idea")}</p>
                                </div>
                                <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">{t("linked-idea-description")}</p>
                            </div>
                        </div>
                        <div className="border-t border-border/60 p-3">
                            <Button
                                variant="outline"
                                className="h-8 w-full gap-2 border-border/70 bg-white/70 text-[10px] dark:bg-white/[0.04]"
                                onClick={() => setIsReaderOpen(true)}
                            >
                                {t("open-page")}
                                <ArrowRight className="h-3 w-3" />
                            </Button>
                        </div>
                    </>
                )}
            </aside>

            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>{t("create-dialog.title")}</DialogTitle>
                        <DialogDescription>{t("create-dialog.description")}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreatePage} className="space-y-4">
                        <div className="space-y-1.5">
                            <label htmlFor="knowledge-page-title" className="text-xs font-medium">{t("create-dialog.title-label")}</label>
                            <Input
                                id="knowledge-page-title"
                                value={newTitle}
                                onChange={(event) => setNewTitle(event.target.value)}
                                placeholder={t("create-dialog.title-placeholder")}
                                maxLength={90}
                                required
                                autoFocus
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="knowledge-page-category" className="text-xs font-medium">{t("create-dialog.category-label")}</label>
                            <select
                                id="knowledge-page-category"
                                value={newCategory}
                                onChange={(event) => setNewCategory(event.target.value as Category)}
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                                <option value="guides">{t("categories.guides")}</option>
                                <option value="process">{t("categories.process")}</option>
                                <option value="people">{t("categories.people")}</option>
                                <option value="templates">{t("categories.templates")}</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="knowledge-page-description" className="text-xs font-medium">{t("create-dialog.content-label")}</label>
                            <Textarea
                                id="knowledge-page-description"
                                value={newDescription}
                                onChange={(event) => setNewDescription(event.target.value)}
                                placeholder={t("create-dialog.content-placeholder")}
                                rows={4}
                                maxLength={500}
                            />
                        </div>
                        <DialogFooter className="gap-2 sm:gap-2">
                            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>{t("cancel")}</Button>
                            <Button type="submit" disabled={!newTitle.trim()} className="gap-2 bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600">
                                <Plus className="h-4 w-4" />
                                {t("create-dialog.create-button")}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={isReaderOpen} onOpenChange={setIsReaderOpen}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
                    <DialogHeader>
                        <Badge variant="secondary" className="mb-1 w-fit bg-emerald-50 text-[10px] text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
                            {t(`categories.${selectedPage.category}`)}
                        </Badge>
                        <DialogTitle className="text-left text-2xl">
                            {selectedPage.title.startsWith("documents.") ? t(selectedPage.title) : selectedPage.title}
                        </DialogTitle>
                        <DialogDescription className="text-left">
                            {selectedPage.description.startsWith("documents.") ? t(selectedPage.description) : selectedPage.description}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center gap-2 border-y border-border/70 py-3">
                        <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-amber-100 text-[9px] font-semibold text-amber-900">{selectedPage.initials}</AvatarFallback>
                        </Avatar>
                        <p className="text-xs font-medium">{selectedPage.author}</p>
                        <span className="text-xs text-muted-foreground">· {t("edited")} {selectedPage.updated === "today" ? t("today") : selectedPage.updated === "yesterday" ? t("yesterday") : selectedPage.updated === "two-days" ? t("two-days") : selectedPage.updated === "three-days" ? t("three-days") : selectedPage.updated === "last-week" ? t("last-week") : selectedPage.updated}</span>
                        <span className="ml-auto flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock3 className="h-3 w-3" />
                            {t("read-time", { count: Number(selectedPage.readTime) })}
                        </span>
                    </div>
                    <div className="space-y-5 py-1">
                        {selectedPage.content.map((paragraph, index) => (
                            <section key={`${selectedPage.id}-full-${index}`}>
                                {index === 0 && <h3 className="mb-2 text-sm font-semibold">{t("preview-section", { number: index + 1 })}</h3>}
                                <p className="text-sm leading-7 text-muted-foreground">
                                    {paragraph.startsWith("documents.") ? t(paragraph) : paragraph}
                                </p>
                            </section>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default KnowledgeView;
