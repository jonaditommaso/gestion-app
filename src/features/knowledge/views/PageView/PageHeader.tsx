"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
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

export type PageHeaderAction = "copy" | "duplicate" | "pin" | "template" | "archive" | "delete";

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
};

const PageHeader = ({ page, breadcrumbs, pinned, connectedCount, panelOpen, sidebarCollapsed, onGoHome, onTogglePanel, onToggleSidebar, onOpenPage, onAction }: PageHeaderProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [confirmArchive, setConfirmArchive] = useState(false);

    return (
        <>
            <header className="shrink-0 border-b border-[#e8ece6] bg-white/95">
                <div className="flex h-[54px] items-center justify-between gap-3 px-3 sm:px-5">
                    <div className="flex min-w-0 items-center gap-1 text-[10px]">
                        <button type="button" aria-label={sidebarCollapsed ? t("sidebar.expand") : t("sidebar.collapse")} onClick={onToggleSidebar} className="mr-1 hidden rounded-md p-1.5 text-[#768378] hover:bg-[#f1f5ef] lg:flex">
                            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                        </button>
                        <button type="button" aria-label={t("open-sidebar")} onClick={onToggleSidebar} className="mr-1 rounded-md p-1.5 text-[#6e7c71] hover:bg-[#f1f5ef] lg:hidden">
                            <Menu className="h-4 w-4" />
                        </button>
                        <button type="button" aria-label={t("navigation.back-home")} onClick={onGoHome} className="mr-1 rounded-md p-1.5 text-[#758176] transition-colors hover:bg-[#f1f5ef] hover:text-[#365540]">
                            <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={onGoHome} className="shrink-0 font-semibold text-[#55745b] transition-colors hover:text-[#284d34]">{t("brand")}</button>
                        {breadcrumbs.map((crumb) => (
                            <span key={crumb.id} className="flex min-w-0 items-center gap-1">
                                <ChevronRight className="h-3 w-3 shrink-0 text-[#bdc6bd]" />
                                <button type="button" onClick={() => onOpenPage(crumb.id)} className={`max-w-[150px] truncate ${crumb.id === page.id ? "font-semibold text-[#536458]" : "text-[#89948b] hover:text-[#365540]"}`}>{crumb.title}</button>
                            </span>
                        ))}
                        <span className={`ml-2 hidden rounded-full px-2 py-1 text-[9px] font-semibold sm:inline-flex ${page.status === "published" ? "bg-[#eaf4ed] text-[#356a4c]" : page.status === "review" ? "bg-[#fbf2df] text-[#8b6a24]" : "bg-[#f0f2ef] text-[#707b71]"}`}>
                            {t(`page-status.${page.status}`)}
                        </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <span className="hidden items-center gap-1 text-[9px] text-[#8a968d] sm:flex">
                            <Check className="h-3 w-3" />
                            {t("saved")}
                        </span>
                        <button type="button" onClick={onTogglePanel} aria-label={panelOpen ? t("connected.hide-panel") : t("connected.show-panel")} aria-expanded={panelOpen} className={`flex h-8 items-center gap-1.5 rounded-lg border px-2 text-[9px] transition-colors ${panelOpen ? "border-[#cbd8c8] bg-[#f3f7f1] text-[#486a4e]" : "border-[#e6ebe4] text-[#748076] hover:bg-[#f6f8f5]"}`}>
                            {panelOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                            <span className="hidden sm:inline">{t("details-title")}</span>
                            {connectedCount > 0 && <span className="rounded-full bg-[#e9ede7] px-1.5 py-0.5 text-[8px] tabular-nums text-[#748176]">{connectedCount}</span>}
                        </button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button type="button" aria-label={t("page-actions.label")} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e7ebe5] text-[#78847a] hover:bg-[#f5f7f3]">
                                    <MoreHorizontal className="h-4 w-4" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52 rounded-xl border-[#e2e8e0] p-1.5">
                                <DropdownMenuItem onSelect={() => onAction("copy")} className="rounded-lg py-2 text-[10px]">{t("page-actions.copy-link")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => onAction("pin")} className="rounded-lg py-2 text-[10px]">{pinned ? t("page-actions.unpin") : t("page-actions.pin")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => onAction("duplicate")} className="rounded-lg py-2 text-[10px]">{t("page-actions.duplicate")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => onAction("template")} className="rounded-lg py-2 text-[10px]">{t("page-actions.save-template")}</DropdownMenuItem>
                                <DropdownMenuSeparator className="bg-[#edf0eb]" />
                                <DropdownMenuItem onSelect={() => setConfirmArchive(true)} className="rounded-lg py-2 text-[10px]">{t("page-actions.archive")}</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="rounded-lg py-2 text-[10px] text-red-600 focus:text-red-700">{t("page-actions.delete")}</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </header>

            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent className="max-w-[390px] rounded-2xl border-[#e2e8e0]">
                    <DialogHeader>
                        <DialogTitle className="text-[16px] text-[#314638]">{t("page-actions.delete-title")}</DialogTitle>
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
                <DialogContent className="max-w-[390px] rounded-2xl border-[#e2e8e0]">
                    <DialogHeader>
                        <DialogTitle className="text-[16px] text-[#314638]">{t("page-actions.archive-title")}</DialogTitle>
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
