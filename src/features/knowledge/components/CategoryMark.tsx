"use client";

import { BookOpen, Files, Users, Workflow } from "lucide-react";
import type { KnowledgeCategory } from "../mocks/knowledgeData";

type CategoryMarkProps = {
    category: KnowledgeCategory;
    label: string;
    chip?: boolean;
};

const categoryStyles: Record<KnowledgeCategory, { icon: typeof BookOpen; iconClass: string; chipClass: string }> = {
    guides: { icon: BookOpen, iconClass: "text-[#3e7d5a]", chipClass: "bg-[#eaf4ed] text-[#356a4c]" },
    process: { icon: Workflow, iconClass: "text-[#5570a1]", chipClass: "bg-[#edf1f8] text-[#4c6391]" },
    people: { icon: Users, iconClass: "text-[#a96c3e]", chipClass: "bg-[#f8efe7] text-[#905c36]" },
    templates: { icon: Files, iconClass: "text-[#8862a6]", chipClass: "bg-[#f3edf8] text-[#765394]" },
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
