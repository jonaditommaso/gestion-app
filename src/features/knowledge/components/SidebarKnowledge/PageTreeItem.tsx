"use client";

import { useState } from "react";
import { Archive, ChevronRight, Copy, MoreHorizontal, Share2, Star, Trash2 } from "lucide-react";
import type { KnowledgePage } from "../../mocks/knowledgeData";
import CategoryMark from "../CategoryMark";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

type PageTreeItemProps = {
    page: KnowledgePage;
    pages: KnowledgePage[];
    activePageId: string | null;
    depth: number;
    onSelect: (id: string) => void;
    onCreateChild: (parentId: string) => void;
    onDropPage: (draggedId: string, targetId: string) => void;
    onPageAction: (pageId: string, action: "feature" | "duplicate" | "share" | "archive" | "delete") => void;
    onClose: () => void;
    expandLabel: string;
    collapseLabel: string;
    createChildLabel: string;
};

const PageTreeItem = ({ page, pages, activePageId, depth, onSelect, onCreateChild, onDropPage, onPageAction, onClose, expandLabel, collapseLabel, createChildLabel }: PageTreeItemProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [expanded, setExpanded] = useState(true);
    const [confirmArchive, setConfirmArchive] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const children = pages.filter((candidate) => candidate.parentId === page.id);
    const isActive = page.id === activePageId;

    return (
        <div>
            <div
                draggable
                onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", page.id);
                    event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                    event.preventDefault();
                    const draggedId = event.dataTransfer.getData("text/plain");
                    if (draggedId && draggedId !== page.id) onDropPage(draggedId, page.id);
                }}
                style={{ paddingLeft: `${8 + depth * 12}px` }}
                className={`group/tree-item flex h-8 items-center gap-1 rounded-lg pr-1.5 ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}
            >
                {children.length ? (
                    <button type="button" aria-label={expanded ? collapseLabel : expandLabel} onClick={() => setExpanded((current) => !current)} className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-sidebar-accent">
                        <ChevronRight className={`h-3 w-3 transition-transform ${expanded ? "rotate-90" : ""}`} />
                    </button>
                ) : <span className="w-5 shrink-0" />}
                <button type="button" onClick={() => {
                    onSelect(page.id);
                    onClose();
                }} title={page.title} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <CategoryMark category={page.category} label="" />
                    <span className="truncate text-[10px] font-medium">{page.title}</span>
                </button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button type="button" aria-label={t("page-actions.label")} className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-sidebar-accent hover:text-sidebar-foreground group-hover/tree-item:opacity-100">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52 rounded-xl border-border p-1.5">
                        <DropdownMenuItem onSelect={() => onPageAction(page.id, "feature")} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-muted-foreground/10 transition-all duration-200">
                            <Star className={`mr-2 h-3.5 w-3.5 ${page.favorite ? "fill-current" : ""}`} />
                            {page.favorite ? t("page-actions.unfeature") : t("page-actions.feature")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onPageAction(page.id, "duplicate")} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-muted-foreground/10 transition-all duration-200">
                            <Copy className="mr-2 h-3.5 w-3.5" />
                            {t("page-actions.duplicate")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onPageAction(page.id, "share")} disabled={!page.isPersisted} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-muted-foreground/10 transition-all duration-200">
                            <Share2 className="mr-2 h-3.5 w-3.5" />
                            {t("page-actions.share")}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-border" />
                        <DropdownMenuItem onSelect={() => setConfirmArchive(true)} className="rounded-lg py-2 text-[10px] cursor-pointer hover:bg-muted-foreground/10 transition-all duration-200">
                            <Archive className="mr-2 h-3.5 w-3.5" />
                            {t("page-actions.archive")}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="rounded-lg py-2 text-[10px] text-red-600 focus:text-red-700 cursor-pointer hover:bg-muted-foreground/10 transition-all duration-200">
                            <Trash2 className="mr-2 h-3.5 w-3.5" />
                            {t("page-actions.delete")}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <Dialog open={confirmArchive} onOpenChange={setConfirmArchive}>
                <DialogContent className="max-w-[390px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px]">{t("page-actions.archive-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("page-actions.archive-description", { title: page.title })}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmArchive(false)} className="text-[10px]">{t("cancel")}</Button>
                        <Button onClick={() => { onPageAction(page.id, "archive"); setConfirmArchive(false); }} className="bg-[#173b2e] text-[10px] text-white hover:bg-[#234b39]">{t("page-actions.archive")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <DialogContent className="max-w-[390px] rounded-2xl border-border">
                    <DialogHeader>
                        <DialogTitle className="text-[16px]">{t("page-actions.delete-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("page-actions.delete-description", { title: page.title })}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmDelete(false)} className="text-[10px]">{t("cancel")}</Button>
                        <Button onClick={() => { onPageAction(page.id, "delete"); setConfirmDelete(false); }} className="bg-red-700 text-[10px] text-white hover:bg-red-800">{t("page-actions.delete")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {expanded && children.length > 0 && (
                <div>
                    {children.map((child) => (
                        <PageTreeItem
                            key={child.id}
                            page={child}
                            pages={pages}
                            activePageId={activePageId}
                            depth={depth + 1}
                            onSelect={onSelect}
                            onCreateChild={onCreateChild}
                            onDropPage={onDropPage}
                            onPageAction={onPageAction}
                            onClose={onClose}
                            expandLabel={expandLabel}
                            collapseLabel={collapseLabel}
                            createChildLabel={createChildLabel}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default PageTreeItem;
