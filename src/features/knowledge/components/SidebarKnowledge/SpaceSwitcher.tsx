"use client";

import { useState } from "react";
import { ChevronDown, Plus, Shapes } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { KnowledgeSpace } from "../../mocks/knowledgeData";

type SpaceSwitcherProps = {
    spaces: KnowledgeSpace[];
    activeSpaceId: string;
    onSelect: (spaceId: string) => void;
    onCreateSpace: (name: string) => void;
};

const SpaceSwitcher = ({ spaces, activeSpaceId, onSelect, onCreateSpace }: SpaceSwitcherProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const [createOpen, setCreateOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const activeSpace = spaces.find((space) => space.id === activeSpaceId) ?? spaces[0];

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button type="button" className="flex h-9 w-full items-center gap-2 rounded-lg border border-background bg-sidebar px-2.5 text-left text-[11px] font-semibold text-muted-foreground hover:bg-muted-foreground/20">
                        <Shapes className="h-3.5 w-3.5 text-[#6b826e]" />
                        <span className="min-w-0 flex-1 truncate">{activeSpace.name}</span>
                        <ChevronDown className="h-3 w-3 text-[#9aa49c]" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[230px] rounded-xl border-[#e2e8e0] p-1.5">
                    {spaces.map((space) => (
                        <DropdownMenuItem key={space.id} onSelect={() => onSelect(space.id)} className="rounded-lg py-2 text-[11px] focus:bg-[#f1f5ef]">
                            <Shapes className="mr-2 h-3.5 w-3.5 text-[#6b826e]" />
                            {space.name}
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator className="bg-[#edf0eb]" />
                    <DropdownMenuItem onSelect={() => setCreateOpen(true)} className="rounded-lg py-2 text-[11px] text-[#55765a] focus:bg-[#f1f5ef]">
                        <Plus className="mr-2 h-3.5 w-3.5" />
                        {t("spaces.new")}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-w-[390px] rounded-2xl border-[#e2e8e0]">
                    <DialogHeader>
                        <DialogTitle className="text-[16px] text-[#314638]">{t("spaces.create-title")}</DialogTitle>
                        <DialogDescription className="text-[11px]">{t("spaces.create-description")}</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(event) => {
                        event.preventDefault();
                        const name = newName.trim();
                        if (!name) return;
                        onCreateSpace(name);
                        setNewName("");
                        setCreateOpen(false);
                    }} className="space-y-3">
                        <Input autoFocus value={newName} onChange={(event) => setNewName(event.target.value)} placeholder={t("spaces.name-placeholder")} className="h-9 text-[11px]" />
                        <Button type="submit" disabled={!newName.trim()} className="h-9 w-full bg-[#173b2e] text-[11px] text-white hover:bg-[#234b39]">{t("spaces.create")}</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default SpaceSwitcher;
