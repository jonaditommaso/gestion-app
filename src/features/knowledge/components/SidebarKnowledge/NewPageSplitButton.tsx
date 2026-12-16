"use client";

import { ChevronDown, FilePlus2, FileText, ListChecks, PanelsTopLeft, Users, BookOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { KnowledgeTemplate } from "../../mocks/knowledgeData";

type NewPageSplitButtonProps = {
    onCreate: (template: KnowledgeTemplate) => void;
};

const templates: { id: KnowledgeTemplate; icon: typeof FileText }[] = [
    { id: "blank", icon: FileText },
    { id: "meeting", icon: Users },
    { id: "guide", icon: BookOpen },
    { id: "playbook", icon: ListChecks },
    { id: "project", icon: PanelsTopLeft },
];

const NewPageSplitButton = ({ onCreate }: NewPageSplitButtonProps) => {
    const t = useTranslations("landing.docs.knowledge");

    return (
        <div className="flex h-9 w-full">
            <Button onClick={() => onCreate("blank")} className="h-full min-w-0 flex-1 justify-start gap-2 rounded-r-none border-r border-white/20 bg-[#173b2e] px-3 text-[11px] font-semibold text-white hover:bg-[#234b39]">
                <FilePlus2 className="h-3.5 w-3.5" />
                <span className="truncate">{t("new-page")}</span>
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button type="button" aria-label={t("templates.title")} className="flex w-9 shrink-0 items-center justify-center rounded-r-lg bg-[#173b2e] text-white transition-colors hover:bg-[#234b39]">
                        <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl border-border p-1.5">
                    {templates.map(({ id, icon: Icon }) => (
                        <DropdownMenuItem key={id} onSelect={() => onCreate(id)} className="gap-2.5 rounded-lg py-2 text-[11px] focus:bg-accent focus:text-accent-foreground">
                            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                            {t(`templates.options.${id}.title`)}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
};

export default NewPageSplitButton;
