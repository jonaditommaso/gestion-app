"use client";

import { BookOpen, Files, Users, Workflow } from "lucide-react";
import type { KnowledgeCategory } from "../mocks/knowledgeData";

type CategoryMarkProps = {
    category: KnowledgeCategory;
    label: string;
    chip?: boolean;
};

const categoryStyles: Record<KnowledgeCategory, { icon: typeof BookOpen; iconClass: string; chipClass: string }> = {
    guides: { icon: BookOpen, iconClass: "text-emerald-700 dark:text-emerald-300", chipClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
    process: { icon: Workflow, iconClass: "text-blue-700 dark:text-blue-300", chipClass: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" },
    people: { icon: Users, iconClass: "text-amber-700 dark:text-amber-300", chipClass: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
    templates: { icon: Files, iconClass: "text-violet-700 dark:text-violet-300", chipClass: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300" },
};

const CategoryMark = ({ category, label, chip = false }: CategoryMarkProps) => {
    const config = categoryStyles[category];
    const Icon = config.icon;

    return chip ? (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold ${config.chipClass}`}>
            <Icon className="h-3 w-3" />
            {label}
        </span>
    ) : (
        <Icon aria-label={label} className={`h-3.5 w-3.5 shrink-0 ${config.iconClass}`} />
    );
};

export default CategoryMark;
