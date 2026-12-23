"use client";

import {
    BookOpen,
    FileText,
    ListChecks,
    PanelsTopLeft,
    Users,
    type LucideIcon,
} from "lucide-react";
import type { KnowledgePage, KnowledgeTemplate } from "./mocks/knowledgeData";

export type KnowledgeDocumentType = "blank" | "meeting" | "guide" | "team" | "playbook" | "project" | "proposal";

export type KnowledgeDocumentVisual = {
    icon: LucideIcon;
    accent: "slate" | "violet" | "emerald" | "amber" | "sky";
    iconClass: string;
    surfaceClass: string;
};

export const documentVisuals: Record<KnowledgeDocumentType, KnowledgeDocumentVisual> = {
    blank: {
        icon: FileText,
        accent: "slate",
        iconClass: "text-slate-600 dark:text-slate-300",
        surfaceClass: "border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800/70",
    },
    meeting: {
        icon: Users,
        accent: "violet",
        iconClass: "text-violet-600 dark:text-violet-300",
        surfaceClass: "border-violet-200 bg-violet-50 dark:border-violet-700/70 dark:bg-violet-950/50",
    },
    guide: {
        icon: BookOpen,
        accent: "emerald",
        iconClass: "text-emerald-600 dark:text-emerald-300",
        surfaceClass: "border-emerald-200 bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/50",
    },
    team: {
        icon: Users,
        accent: "amber",
        iconClass: "text-amber-700 dark:text-amber-300",
        surfaceClass: "border-amber-200 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/50",
    },
    playbook: {
        icon: ListChecks,
        accent: "amber",
        iconClass: "text-amber-600 dark:text-amber-300",
        surfaceClass: "border-amber-200 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/50",
    },
    project: {
        icon: PanelsTopLeft,
        accent: "sky",
        iconClass: "text-sky-600 dark:text-sky-300",
        surfaceClass: "border-sky-200 bg-sky-50 dark:border-sky-700/70 dark:bg-sky-950/50",
    },
    proposal: {
        icon: FileText,
        accent: "amber",
        iconClass: "text-amber-600 dark:text-amber-300",
        surfaceClass: "border-amber-200 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/50",
    },
};

export const templateDocumentTypes: Record<KnowledgeTemplate, KnowledgeDocumentType> = {
    blank: "blank",
    meeting: "meeting",
    guide: "guide",
    project: "project",
    proposal: "proposal",
};

export const getDocumentType = (page: KnowledgePage): KnowledgeDocumentType => {
    if (page.documentType) return page.documentType;
    if (page.category === "people") return "team";
    if (page.category === "templates") return "meeting";
    if (page.category === "process") return "playbook";
    return "guide";
};

type DocumentIconProps = {
    documentType: KnowledgeDocumentType;
};

export const DocumentIcon = ({ documentType }: DocumentIconProps) => {
    const visual = documentVisuals[documentType];
    const Icon = visual.icon;
    return (
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${visual.surfaceClass}`}>
            <Icon className={`h-3.5 w-3.5 ${visual.iconClass}`} />
        </span>
    );
};
