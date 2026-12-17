import { BookOpen, FileText, ListChecks, PanelsTopLeft, Users, type LucideIcon } from "lucide-react";
import type { KnowledgeTemplate } from "../mocks/knowledgeData";

export type TemplatePreviewSection =
    | { type: "title"; width: "full" | "wide" | "medium" }
    | { type: "fields"; fields: string[] }
    | { type: "heading"; width: "full" | "wide" | "medium" }
    | { type: "lines"; lines: number }
    | { type: "checklist"; items: number }
    | { type: "board"; columns: number };

export type TemplateAccent = "slate" | "violet" | "emerald" | "amber" | "sky";

export type TemplatePreviewConfig = {
    icon: LucideIcon;
    sections: TemplatePreviewSection[];
    accent: TemplateAccent;
};

export const templatePreviewTemplateIds: KnowledgeTemplate[] = [
    "blank",
    "meeting",
    "guide",
    "playbook",
    "project",
];

export const templatePreviewConfigs: Record<KnowledgeTemplate, TemplatePreviewConfig> = {
    blank: {
        icon: FileText,
        accent: "slate",
        sections: [
            { type: "title", width: "wide" },
            { type: "lines", lines: 3 },
        ],
    },
    meeting: {
        icon: Users,
        accent: "violet",
        sections: [
            { type: "fields", fields: ["Fecha", "Asistentes"] },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "checklist", items: 2 },
            { type: "heading", width: "wide" },
            { type: "lines", lines: 1 },
        ],
    },
    guide: {
        icon: BookOpen,
        accent: "emerald",
        sections: [
            { type: "heading", width: "wide" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 3 },
        ],
    },
    playbook: {
        icon: ListChecks,
        accent: "amber",
        sections: [
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 3 },
            { type: "heading", width: "wide" },
            { type: "checklist", items: 3 },
        ],
    },
    project: {
        icon: PanelsTopLeft,
        accent: "sky",
        sections: [
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "board", columns: 3 },
        ],
    },
};
