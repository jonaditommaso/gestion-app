"use client";

import { useTranslations } from "next-intl";
import type { KnowledgeTemplate } from "../mocks/knowledgeData";
import {
    templatePreviewConfigs,
    type TemplateAccent,
    type TemplatePreviewSection,
} from "./TemplatePreviewData";

type TemplatePagePreviewProps = {
    template: KnowledgeTemplate;
    id: string;
};

const accentStyles: Record<
    TemplateAccent,
    { icon: string; iconSurface: string; titleLine: string; board: string }
> = {
    slate: {
        icon: "text-slate-600 dark:text-slate-300",
        iconSurface: "border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-800/70",
        titleLine: "bg-slate-400/30 dark:bg-slate-300/20",
        board: "bg-slate-100/80 dark:bg-slate-800/60",
    },
    violet: {
        icon: "text-violet-600 dark:text-violet-300",
        iconSurface: "border-violet-200 bg-violet-50 dark:border-violet-700/70 dark:bg-violet-950/50",
        titleLine: "bg-violet-400/30 dark:bg-violet-300/25",
        board: "bg-violet-50/80 dark:bg-violet-950/35",
    },
    emerald: {
        icon: "text-emerald-600 dark:text-emerald-300",
        iconSurface: "border-emerald-200 bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/50",
        titleLine: "bg-emerald-400/30 dark:bg-emerald-300/25",
        board: "bg-emerald-50/80 dark:bg-emerald-950/35",
    },
    amber: {
        icon: "text-amber-600 dark:text-amber-300",
        iconSurface: "border-amber-200 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/50",
        titleLine: "bg-amber-400/30 dark:bg-amber-300/25",
        board: "bg-amber-50/80 dark:bg-amber-950/35",
    },
    sky: {
        icon: "text-sky-600 dark:text-sky-300",
        iconSurface: "border-sky-200 bg-sky-50 dark:border-sky-700/70 dark:bg-sky-950/50",
        titleLine: "bg-sky-400/30 dark:bg-sky-300/25",
        board: "bg-sky-50/80 dark:bg-sky-950/35",
    },
};

const SkeletonLine = ({ width = "full" }: { width?: "full" | "wide" | "medium" }) => (
    <div
        className={`h-1.5 rounded-full bg-muted-foreground/15 ${
            width === "wide" ? "w-4/5" : width === "medium" ? "w-3/5" : "w-full"
        }`}
    />
);

const PreviewSection = ({
    section,
    accent,
}: {
    section: TemplatePreviewSection;
    accent: keyof typeof accentStyles;
}) => {
    if (section.type === "title") {
        return <div className={`mb-3 h-3.5 rounded-md ${accentStyles[accent].titleLine} ${section.width === "wide" ? "w-4/5" : section.width === "medium" ? "w-3/5" : "w-full"}`} />;
    }

    if (section.type === "fields") {
        return (
            <div className="mb-3 flex flex-wrap gap-1.5">
                {section.fields.map((field) => (
                    <span key={field} className="rounded-md border border-border bg-muted/70 px-2 py-1 text-[8px] text-muted-foreground">
                        {field}
                    </span>
                ))}
            </div>
        );
    }

    if (section.type === "heading") {
        return <div className="mb-2 mt-1"><SkeletonLine width={section.width} /></div>;
    }

    if (section.type === "lines") {
        return (
            <div className="mb-3 space-y-1.5">
                {Array.from({ length: section.lines }, (_, index) => (
                    <SkeletonLine key={index} width={index === section.lines - 1 ? "wide" : "full"} />
                ))}
            </div>
        );
    }

    if (section.type === "bullets") {
        return (
            <div className="mb-3 space-y-2">
                {Array.from({ length: section.items }, (_, index) => (
                    <div key={index} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                        <SkeletonLine width={index === section.items - 1 ? "medium" : "wide"} />
                    </div>
                ))}
            </div>
        );
    }

    if (section.type === "numbered") {
        return (
            <div className="mb-3 space-y-2">
                {Array.from({ length: section.items }, (_, index) => (
                    <div key={index} className="flex items-start gap-2">
                        <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-muted-foreground/15 text-[6px] font-semibold text-muted-foreground">
                            {index + 1}
                        </span>
                        <SkeletonLine width={index === section.items - 1 ? "medium" : "wide"} />
                    </div>
                ))}
            </div>
        );
    }

    if (section.type === "checklist") {
        return (
            <div className="mb-3 space-y-2">
                {Array.from({ length: section.items }, (_, index) => (
                    <div key={index} className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-[3px] border border-border bg-background" />
                        <SkeletonLine width={index === section.items - 1 ? "medium" : "wide"} />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="mb-1 grid grid-cols-3 gap-1.5">
            {Array.from({ length: section.columns }, (_, index) => (
                <div key={index} className={`h-14 rounded-md border border-border/70 p-1.5 ${accentStyles[accent].board}`}>
                    <div className="h-1 w-3/5 rounded-full bg-muted-foreground/15" />
                    <div className="mt-2 h-7 rounded-[4px] bg-background/80" />
                </div>
            ))}
        </div>
    );
};

const TemplatePagePreview = ({ template, id }: TemplatePagePreviewProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const config = templatePreviewConfigs[template];
    const Icon = config.icon;
    const accent = accentStyles[config.accent];

    return (
        <div
            id={id}
            role="dialog"
            aria-label={t(`templates.options.${template}.title`)}
            className="w-[292px] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_16px_42px_rgba(20,37,27,0.16)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.38)]"
        >
            <div className="border-b border-border px-3.5 py-3">
                <div className="flex items-center gap-2">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg border ${accent.iconSurface}`}>
                        <Icon className={`h-3.5 w-3.5 ${accent.icon}`} />
                    </span>
                    <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-foreground">
                            {t(`templates.options.${template}.title`)}
                        </p>
                        <p className="mt-0.5 truncate text-[9px] text-muted-foreground">
                            {t(`templates.options.${template}.description`)}
                        </p>
                    </div>
                </div>
            </div>

            <div className="px-3.5 py-3">
                <div className="rounded-lg border border-border/80 bg-background p-3">
                    {config.sections.map((section, index) => (
                        <PreviewSection key={`${section.type}-${index}`} section={section} accent={config.accent} />
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-between border-t border-border px-3.5 py-2 text-[8.5px] text-muted-foreground">
                <span>{t("template-preview.enter")}</span>
                <span>{t("template-preview.navigate")}</span>
            </div>
        </div>
    );
};

export default TemplatePagePreview;
