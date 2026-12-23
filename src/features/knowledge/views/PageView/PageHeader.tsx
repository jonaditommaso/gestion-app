"use client";

import { useState, type ReactNode } from "react";
import { Archive, ArrowLeft, Check, ChevronRight, Copy, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Share2, Star, Trash2 } from "lucide-react";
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { KnowledgePage } from "../../mocks/knowledgeData";

export type PageHeaderAction = "duplicate" | "pin" | "share" | "template" | "archive" | "delete";

type PageHeaderProps = {
    page: KnowledgePage;
    breadcrumbs: KnowledgePage[];
    pinned: boolean;
    connectedCount: number;
    panelOpen: boolean;
    sidebarCollapsed: boolean;
    onGoHome: () => void;
    onTogglePanel: () => void;
    onToggleSidebar: () => void;
    onOpenPage: (pageId: string) => void;
    onAction: (action: PageHeaderAction) => void;
    toolbar?: ReactNode;
};

const PageHeader = ({ page, breadcrumbs, pinned, connectedCount, panelOpen, sidebarCollapsed, onGoHome, onTogglePanel, onToggleSidebar, onOpenPage, onAction, toolbar }: PageHeaderProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [confirmArchive, setConfirmArchive] = useState(false);

    return (
        <>
            <header className="relative shrink-0 border-b border-sidebar-border bg-sidebar-accent">
                <div className="flex h-[54px] items-center justify-between gap-3 px-3 sm:px-5">
                    <div className="flex min-w-0 flex-1 items-center gap-1 text-[10px]">
                        <button type="button" aria-label={sidebarCollapsed ? t("sidebar.expand") : t("sidebar.collapse")} onClick={onToggleSidebar} className="mr-1 hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:flex">
                            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                        </button>
                        <button type="button" aria-label={t("open-sidebar")} onClick={onToggleSidebar} className="mr-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden">
                            <Menu className="h-4 w-4" />
                        </button>
                        <button type="button" aria-label={t("navigation.back-home")} onClick={onGoHome} className="mr-1 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                            <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={onGoHome} className="shrink-0 font-semibold text-[#55745b] transition-colors hover:text-foreground dark:text-emerald-300">{t("brand")}</button>
                        {breadcrumbs.map((crumb) => (
                            <span key={crumb.id} className="flex min-w-0 items-center gap-1">
                                <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                                <button type="button" onClick={() => onOpenPage(crumb.id)} className={`max-w-[150px] truncate ${crumb.id === page.id ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{crumb.title}</button>
                            </span>
                        ))}
                    </div>
                    {toolbar && (
                        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center justify-center overflow-hidden rounded-lg border border-border bg-background/70 px-1 md:flex">
                            {toolbar}
                        </div>
                    )}
                    <div className="flex shrink-0 items-center gap-2">
                        <span className="hidden items-center gap-1 text-[9px] text-muted-foreground sm:flex">
                            {page.isPersisted && <Check className="h-3 w-3" />}
                            {page.isPersisted ? t("saved") : t("page-status.draft")}
                        </span>
                        <button type="button" onClick={onTogglePanel} aria-label={panelOpen ? t("connected.hide-panel") : t("connected.show-panel")} aria-expanded={panelOpen} className={`flex h-8 items-center gap-1.5 rounded-lg border border-border px-2 text-[9px] transition-colors ${panelOpen ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                            {panelOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                            <span className="hidden sm:inline">{t("details-title")}</span>
                            {connectedCount > 0 && <span className="rounded-full bg-background px-1.5 py-0.5 text-[8px] tabular-nums text-muted-foreground">{connectedCount}</span>}
                        </button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button type="button" aria-label={t("page-actions.label")} className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground">
                                    <MoreHorizontal className="h-4 w-4" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52 rounded-xl border-border p-1.5">
                                <DropdownMenuItem onSelect={() => onAction("pin")} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-background transition-all duration-200"><Star className={`mr-2 h-3.5 w-3.5 ${pinned ? "fill-current" : ""}`} />{pinned ? t("page-actions.unfeature") : t("page-actions.feature")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => onAction("duplicate")} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-background transition-all duration-200"><Copy className="mr-2 h-3.5 w-3.5" />{t("page-actions.duplicate")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => onAction("share")} disabled={!page.isPersisted} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-background transition-all duration-200"><Share2 className="mr-2 h-3.5 w-3.5" />{t("page-actions.share")}</DropdownMenuItem>
                                {/* <DropdownMenuItem onSelect={() => onAction("template")} className="rounded-lg py-2 text-[10px]">{t("page-actions.save-template")}</DropdownMenuItem> */}
                                <DropdownMenuSeparator className="bg-border" />
                                <DropdownMenuItem onSelect={() => setConfirmArchive(true)} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-background transition-all duration-200"><Archive className="mr-2 h-3.5 w-3.5" />{t("page-actions.archive")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="rounded-lg py-2 text-[10px] text-red-600 focus:text-red-700 cursor-pointer hover:bg-background transition-all duration-200 "><Trash2 className="mr-2 h-3.5 w-3.5" />{t("page-actions.delete")}</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </header>

            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent className="max-w-[390px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px] text-foreground">{t("page-actions.delete-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("page-actions.delete-description", { title: page.title })}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmDelete(false)} className="text-[10px]">{t("cancel")}</Button>
                        <Button onClick={() => {
                            onAction("delete");
                            setConfirmDelete(false);
                        }} className="bg-red-700 text-[10px] text-white hover:bg-red-800">{t("page-actions.delete")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={confirmArchive} onOpenChange={setConfirmArchive}>
                <DialogContent className="max-w-[390px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px] text-foreground">{t("page-actions.archive-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("page-actions.archive-description", { title: page.title })}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmArchive(false)} className="text-[10px]">{t("cancel")}</Button>
                        <Button onClick={() => {
                            onAction("archive");
                            setConfirmArchive(false);
                        }} className="bg-[#173b2e] text-[10px] text-white hover:bg-[#234b39]">{t("page-actions.archive")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default PageHeader;
