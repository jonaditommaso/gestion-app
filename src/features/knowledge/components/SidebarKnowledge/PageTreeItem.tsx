"use client";

import { useState } from "react";
import { ChevronRight, FilePlus2 } from "lucide-react";
import type { KnowledgePage } from "../../mocks/knowledgeData";
import CategoryMark from "../CategoryMark";

type PageTreeItemProps = {
    page: KnowledgePage;
    pages: KnowledgePage[];
    activePageId: string | null;
    depth: number;
    onSelect: (id: string) => void;
    onCreateChild: (parentId: string) => void;
    onDropPage: (draggedId: string, targetId: string) => void;
    onClose: () => void;
    expandLabel: string;
    collapseLabel: string;
    createChildLabel: string;
};

const PageTreeItem = ({ page, pages, activePageId, depth, onSelect, onCreateChild, onDropPage, onClose, expandLabel, collapseLabel, createChildLabel }: PageTreeItemProps) => {
    const [expanded, setExpanded] = useState(true);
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
                <button type="button" aria-label={createChildLabel} onClick={() => onCreateChild(page.id)} className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-sidebar-accent hover:text-sidebar-foreground group-hover/tree-item:opacity-100">
                    <FilePlus2 className="h-3 w-3" />
                </button>
            </div>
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
