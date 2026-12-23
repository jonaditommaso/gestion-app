import { type LucideIcon } from "lucide-react";
import type { KnowledgeTemplate } from "../mocks/knowledgeData";
import { documentVisuals } from "../documentVisuals";

export type TemplatePreviewSection =
    | { type: "title"; width: "full" | "wide" | "medium" }
    | { type: "fields"; fields: string[] }
    | { type: "heading"; width: "full" | "wide" | "medium" }
    | { type: "lines"; lines: number }
    | { type: "bullets"; items: number }
    | { type: "numbered"; items: number }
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
    "project",
    "proposal",
];

export const templatePreviewConfigs: Record<KnowledgeTemplate, TemplatePreviewConfig> = {
    blank: {
        icon: documentVisuals.blank.icon,
        accent: "slate",
        sections: [
            { type: "title", width: "wide" },
            { type: "lines", lines: 3 },
        ],
    },
    meeting: {
        icon: documentVisuals.meeting.icon,
        accent: "violet",
        sections: [
            { type: "fields", fields: ["Fecha", "Asistentes"] },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "bullets", items: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 1 },
            { type: "heading", width: "wide" },
            { type: "checklist", items: 2 },
        ],
    },
    guide: {
        icon: documentVisuals.guide.icon,
        accent: "emerald",
        sections: [
            { type: "heading", width: "wide" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "numbered", items: 3 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
        ],
    },
    project: {
        icon: documentVisuals.project.icon,
        accent: "sky",
        sections: [
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "checklist", items: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
        ],
    },
    proposal: {
        icon: documentVisuals.proposal.icon,
        accent: "amber",
        sections: [
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "lines", lines: 2 },
            { type: "heading", width: "medium" },
            { type: "checklist", items: 4 },
        ],
    },
};
