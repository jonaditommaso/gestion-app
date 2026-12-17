"use client";

import { ChevronDown, FilePlus2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { KnowledgeTemplate } from "../../mocks/knowledgeData";
import { templatePreviewTemplateIds } from "../TemplatePreviewData";
import { DocumentIcon, templateDocumentTypes } from "../../documentVisuals";

type NewPageSplitButtonProps = {
    onCreate: (template: KnowledgeTemplate) => void;
};

const NewPageSplitButton = ({ onCreate }: NewPageSplitButtonProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const splitRef = useRef<HTMLDivElement>(null);
    const [menuWidth, setMenuWidth] = useState<number | undefined>(undefined);

    useEffect(() => {
        const element = splitRef.current;
        if (!element) return;
        const updateWidth = () => setMenuWidth(element.getBoundingClientRect().width);
        updateWidth();
        const observer = new ResizeObserver(updateWidth);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <Popover>
            <PopoverAnchor asChild>
                <div ref={splitRef} className="flex h-9 w-full">
                    <Button onClick={() => onCreate("blank")} className="h-full min-w-0 flex-1 justify-start gap-2 rounded-r-none border-r border-white/20 bg-[#173b2e] px-3 text-[11px] font-semibold text-white hover:bg-[#234b39]">
                        <FilePlus2 className="h-3.5 w-3.5" />
                        <span className="truncate">{t("new-page")}</span>
                    </Button>
                <PopoverTrigger asChild>
                    <button type="button" aria-label={t("templates.title")} className="flex w-9 shrink-0 items-center justify-center rounded-r-lg bg-[#173b2e] text-white transition-colors hover:bg-[#234b39]">
                        <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                </PopoverTrigger>
                </div>
            </PopoverAnchor>
            <PopoverContent
                align="start"
                side="bottom"
                sideOffset={6}
                style={menuWidth ? { width: menuWidth } : undefined}
                className="rounded-xl border-border p-1.5"
            >
                    <div className="space-y-0.5">
                        {templatePreviewTemplateIds.map((id) => (
                            <button
                                type="button"
                                key={id}
                                onClick={() => onCreate(id)}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[11px] hover:bg-accent hover:text-accent-foreground"
                            >
                                <DocumentIcon documentType={templateDocumentTypes[id]} />
                                <span className="min-w-0 flex-1 truncate">{t(`templates.options.${id}.title`)}</span>
                            </button>
                        ))}
                    </div>
            </PopoverContent>
        </Popover>
    );
};

export default NewPageSplitButton;
