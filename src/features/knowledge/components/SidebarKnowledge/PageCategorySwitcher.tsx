"use client";

import { useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    Briefcase,
    ChevronDown,
    FileText,
    Folder,
    Layers,
    ListChecks,
    Settings,
    Shapes,
    Users,
    type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreatePageCategory } from "../../api/use-create-page-category";
import { useDeletePageCategory } from "../../api/use-delete-page-category";
import { useGetPageCategories } from "../../api/use-get-page-categories";
import { useUpdatePageCategory } from "../../api/use-update-page-category";
import type { KnowledgePageCategoryDocument } from "../../types";

type CategoryMetadata = {
    icon?: string;
    color?: string;
};

type PageCategorySwitcherProps = {
    onCategoryChange: (categoryId: string | null) => void;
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

const parseMetadata = (metadata: string | null): CategoryMetadata => {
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

const getColorClasses = (color: string | undefined): string => (
    colorOptions.find((item) => item.id === color)?.classes
    ?? colorOptions[0].classes
);

const PageCategorySwitcher = ({ onCategoryChange }: PageCategorySwitcherProps) => {
    const t = useTranslations("landing.docs.knowledge.category");
    const categoriesQuery = useGetPageCategories();
    const createMutation = useCreatePageCategory();
    const updateMutation = useUpdatePageCategory();
    const deleteMutation = useDeletePageCategory();
    const categories = useMemo(
        () => categoriesQuery.data?.documents ?? [],
        [categoriesQuery.data],
    );
    const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [manageOpen, setManageOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<KnowledgePageCategoryDocument | null>(null);
    const [name, setName] = useState("");
    const [icon, setIcon] = useState("folder");
    const [color, setColor] = useState("slate");
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

    useEffect(() => {
        if (categories.length === 0) {
            setActiveCategoryId(null);
            onCategoryChange(null);
            return;
        }
        if (!activeCategoryId || !categories.some((category) => category.$id === activeCategoryId)) {
            setActiveCategoryId(categories[0].$id);
            onCategoryChange(categories[0].$id);
        }
    }, [activeCategoryId, categories, onCategoryChange]);

    const openCreate = () => {
        setEditingCategory(null);
        setName("");
        setIcon("folder");
        setColor("slate");
        setDialogOpen(true);
    };

    const openEdit = (category: KnowledgePageCategoryDocument) => {
        const metadata = parseMetadata(category.metadata);
        setEditingCategory(category);
        setName(category.name);
        setIcon(metadata.icon ?? "folder");
        setColor(metadata.color ?? "slate");
        setDialogOpen(true);
    };

    const submitCategory = () => {
        const trimmedName = name.trim();
        if (!trimmedName) return;
        const metadata = JSON.stringify({ icon, color });
        if (editingCategory) {
            updateMutation.mutate({
                param: { categoryId: editingCategory.$id },
                json: { name: trimmedName, metadata },
            }, { onSuccess: () => setDialogOpen(false) });
        } else {
            createMutation.mutate({
                json: { name: trimmedName, metadata },
            }, {
                onSuccess: ({ data }) => {
                    setActiveCategoryId(data.$id);
                    onCategoryChange(data.$id);
                    setDialogOpen(false);
                },
            });
        }
    };

    const activeCategory = categories.find((category) => category.$id === activeCategoryId) ?? null;
    const activeMetadata = activeCategory ? parseMetadata(activeCategory.metadata) : {};
    const activeIcon = iconOptions.find((item) => item.id === (activeMetadata.icon ?? "folder"))?.icon ?? Shapes;
    const ActiveIcon = activeIcon;
    const activeColorClasses = getColorClasses(activeMetadata.color);

    if (categories.length === 0) {
        return (
            <>
                <Button type="button" variant="outline" onClick={openCreate} className="h-9 w-full justify-start gap-2 rounded-lg border-background px-2.5 text-[11px] text-muted-foreground">
                    <Shapes className="h-3.5 w-3.5" />
                    {t("create-first")}
                </Button>
                {dialogOpen && (
                    <CategoryDialog
                        open={dialogOpen}
                        onOpenChange={setDialogOpen}
                        name={name}
                        onNameChange={setName}
                        icon={icon}
                        onIconChange={setIcon}
                        color={color}
                        onColorChange={setColor}
                        onSubmit={submitCategory}
                        pending={createMutation.isPending}
                        editingCategory={null}
                    />
                )}
            </>
        );
    }

    return (
        <>
            <div className="flex items-center gap-1.5">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button type="button" className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-background bg-sidebar px-2.5 text-left text-[11px] font-semibold text-muted-foreground hover:bg-muted-foreground/20">
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${activeColorClasses}`}>
                                <ActiveIcon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1 truncate">{activeCategory?.name}</span>
                            <ChevronDown className="h-3 w-3 shrink-0" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-[230px] rounded-xl border-border p-1.5">
                        {categories.map((category) => {
                            const metadata = parseMetadata(category.metadata);
                            const Icon = iconOptions.find((item) => item.id === metadata.icon)?.icon ?? Folder;
                            const colorClasses = getColorClasses(metadata.color);
                            return (
                                <DropdownMenuItem
                                    key={category.$id}
                                    onSelect={() => {
                                        setActiveCategoryId(category.$id);
                                        onCategoryChange(category.$id);
                                    }}
                                    className="rounded-lg py-2 text-[11px]"
                                >
                                    <span className={`mr-2 flex h-6 w-6 items-center justify-center rounded-md border ${colorClasses}`}>
                                        <Icon className="h-3.5 w-3.5" />
                                    </span>
                                    {category.name}
                                </DropdownMenuItem>
                            );
                        })}
                        <DropdownMenuSeparator className="bg-border" />
                        <DropdownMenuItem onSelect={openCreate} className="rounded-lg py-2 text-[11px]">
                            <Shapes className="mr-2 h-3.5 w-3.5" />
                            {t("new")}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <Button type="button" variant="ghost" size="icon" aria-label={t("manage")} onClick={() => setManageOpen(true)} className="h-9 w-9 shrink-0 rounded-lg border border-background">
                    <Settings className="h-3.5 w-3.5" />
                </Button>
            </div>

            <Dialog open={manageOpen} onOpenChange={setManageOpen}>
                <DialogContent className="max-w-[420px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px]">{t("manage-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("manage-description")}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1">
                        {categories.map((category) => {
                            const metadata = parseMetadata(category.metadata);
                            const Icon = iconOptions.find((item) => item.id === metadata.icon)?.icon ?? Folder;
                            return (
                                <button
                                    type="button"
                                    key={category.$id}
                                    onClick={() => openEdit(category)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] hover:bg-muted"
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span className="min-w-0 flex-1 truncate">{category.name}</span>
                                    <Settings className="h-3 w-3 text-muted-foreground" />
                                </button>
                            );
                        })}
                        <Button type="button" variant="outline" onClick={openCreate} className="mt-2 h-9 w-full justify-start gap-2 text-[11px]">
                            <Shapes className="h-3.5 w-3.5" />
                            {t("new")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {dialogOpen && (
                <CategoryDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    name={name}
                    onNameChange={setName}
                    icon={icon}
                    onIconChange={setIcon}
                    color={color}
                    onColorChange={setColor}
                    onSubmit={submitCategory}
                    pending={createMutation.isPending || updateMutation.isPending}
                    editingCategory={editingCategory}
                    onDelete={() => setConfirmDeleteOpen(true)}
                />
            )}

            <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
                <DialogContent className="max-w-[390px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px]">{t("delete-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("delete-description", { name: editingCategory?.name ?? "" })}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setConfirmDeleteOpen(false)} className="text-[11px]">{t("cancel")}</Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => {
                                if (!editingCategory) return;
                                deleteMutation.mutate({ param: { categoryId: editingCategory.$id } }, {
                                    onSuccess: () => {
                                        setConfirmDeleteOpen(false);
                                        setDialogOpen(false);
                                        setManageOpen(false);
                                    },
                                });
                            }}
                            disabled={deleteMutation.isPending}
                            className="text-[11px]"
                        >
                            {t("delete")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

type CategoryDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    name: string;
    onNameChange: (name: string) => void;
    icon: string;
    onIconChange: (icon: string) => void;
    color: string;
    onColorChange: (color: string) => void;
    onSubmit: () => void;
    pending: boolean;
    editingCategory: KnowledgePageCategoryDocument | null;
    onDelete?: () => void;
};

const CategoryDialog = ({
    open,
    onOpenChange,
    name,
    onNameChange,
    icon,
    onIconChange,
    color,
    onColorChange,
    onSubmit,
    pending,
    editingCategory,
    onDelete,
}: CategoryDialogProps) => {
    const t = useTranslations("landing.docs.knowledge.category");

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[390px] rounded-2xl border-border">
                <DialogHeader>
                    <DialogTitle className="text-[16px]">{editingCategory ? t("edit-title") : t("create-title")}</DialogTitle>
                    <DialogDescription className="text-[11px]">{t("dialog-description")}</DialogDescription>
                </DialogHeader>
                <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="knowledge-category-name" className="text-[10px]">{t("name")}</Label>
                        <Input id="knowledge-category-name" autoFocus value={name} onChange={(event) => onNameChange(event.target.value)} placeholder={t("name-placeholder")} className="h-9 text-[11px]" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px]">{t("icon")}</Label>
                        <div className="flex flex-wrap gap-1.5">
                            {iconOptions.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        type="button"
                                        key={item.id}
                                        onClick={() => onIconChange(item.id)}
                                        aria-label={item.id}
                                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${icon === item.id ? "border-ring bg-accent text-accent-foreground" : "border-border text-muted-foreground hover:bg-muted"}`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px]">{t("color")}</Label>
                        <div className="flex flex-wrap gap-2">
                            {colorOptions.map((item) => (
                                <button
                                    type="button"
                                    key={item.id}
                                    onClick={() => onColorChange(item.id)}
                                    aria-label={item.id}
                                    className={`h-7 w-7 rounded-full border-2 ${item.classes} ${color === item.id ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        {editingCategory && onDelete ? (
                            <Button type="button" variant="ghost" onClick={onDelete} className="text-[11px] text-red-600 hover:text-red-700">{t("delete")}</Button>
                        ) : <span />}
                        <div className="flex gap-2">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="text-[11px]">{t("cancel")}</Button>
                            <Button type="submit" disabled={pending || !name.trim()} className="bg-[#173b2e] text-[11px] text-white hover:bg-[#234b39]">{editingCategory ? t("save") : t("create")}</Button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default PageCategorySwitcher;
