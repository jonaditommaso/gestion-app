"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useAppContext } from "@/context/AppContext";
import { useGetMembers } from "@/features/team/api/use-get-members";
import { useGetPageMembers } from "../api/use-get-page-members";
import { useGetPageParticipants } from "../api/use-get-page-participants";
import { useUpdatePageParticipants } from "../api/use-update-page-participants";
import type { KnowledgePageMemberDocument, KnowledgePageParticipantDocument } from "../types";
import type { KnowledgePage } from "../mocks/knowledgeData";

type MeetingParticipantsProps = {
    page: KnowledgePage;
};

const initials = (name: string): string =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

const MeetingParticipants = ({ page }: MeetingParticipantsProps) => {
    const t = useTranslations("landing.docs.knowledge.participants");
    const { isDemo } = useAppContext();
    const teamMembersQuery = useGetMembers();
    const pageMembersQuery = useGetPageMembers();
    const participantsQuery = useGetPageParticipants(page.id);
    const mutations = useUpdatePageParticipants();
    const [open, setOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [demoParticipants, setDemoParticipants] = useState<KnowledgePageParticipantDocument[]>([]);

    const serverParticipants = participantsQuery.data?.documents ?? [];
    const participants = isDemo ? demoParticipants : serverParticipants;
    const pageMembers = pageMembersQuery.data?.documents ?? [];
    const teamMembers = teamMembersQuery.data?.members ?? [];
    const members: Array<{ $id: string; name: string; email: string }> = isDemo
        ? teamMembers.map((member) => ({ $id: member.userId, name: member.name, email: member.email }))
        : pageMembers.map((member: KnowledgePageMemberDocument) => ({
            $id: member.$id,
            name: member.name,
            email: member.email,
        }));
    const participantMemberIds = new Set(participants.map((participant) => participant.memberId));
    const availableMembers = members.filter((member) => !participantMemberIds.has(member.$id));

    useEffect(() => {
        if (!open) setSelectedIds([]);
    }, [open]);

    const addSelected = () => {
        const selected = members.filter((member) => selectedIds.includes(member.$id));
        if (selected.length === 0) return;

        if (isDemo) {
            setDemoParticipants((current) => [
                ...current,
                ...selected.map((member, index) => ({
                    $id: `demo-participant-${member.$id}-${index}`,
                    $collectionId: "demo",
                    $databaseId: "demo",
                    $createdAt: new Date().toISOString(),
                    $updatedAt: new Date().toISOString(),
                    $permissions: [],
                    pageId: page.id,
                    memberId: member.$id,
                    teamId: "demo-team-id",
                    name: member.name,
                })),
            ]);
        } else {
            mutations.add.mutate({
                pageId: page.id,
                participants: selected.map((member) => ({ memberId: member.$id, name: member.name })),
            });
        }
        setOpen(false);
    };

    const removeParticipant = (participant: KnowledgePageParticipantDocument) => {
        if (isDemo) {
            setDemoParticipants((current) => current.filter((item) => item.$id !== participant.$id));
            return;
        }
        mutations.remove.mutate({ pageId: page.id, participantId: participant.$id });
    };

    return (
        <section className="mb-6">
            <p className="mb-2 text-[11px] font-semibold text-muted-foreground">{t("title")}</p>
            {members.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">{t("no-members")}</p>
            ) : (
                <div className="flex min-h-8 flex-wrap items-center gap-1.5">
                    {participants.map((participant) => (
                        <span
                            key={participant.$id}
                            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-muted/50 pl-1 pr-1.5 text-[10px] font-medium text-foreground"
                        >
                            <Avatar className="h-5 w-5">
                                <AvatarFallback className="text-[7px]">{initials(participant.name)}</AvatarFallback>
                            </Avatar>
                            <span>{participant.name}</span>
                            <button
                                type="button"
                                aria-label={t("remove", { name: participant.name })}
                                onClick={() => removeParticipant(participant)}
                                className="flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    ))}

                    <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger asChild>
                            {participants.length === 0 ? (
                                <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5 rounded-full px-2.5 text-[10px]">
                                    <Plus className="h-3 w-3" />
                                    {t("add")}
                                </Button>
                            ) : (
                                <button
                                    type="button"
                                    aria-label={t("add")}
                                    disabled={availableMembers.length === 0}
                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </DialogTrigger>
                        <DialogContent className="max-w-[480px] rounded-2xl border-border">
                            <DialogHeader>
                                <DialogTitle className="text-[16px]">{t("modal-title")}</DialogTitle>
                                <DialogDescription className="text-[11px]">{t("modal-description")}</DialogDescription>
                            </DialogHeader>
                            <div className="max-h-[320px] space-y-1 overflow-y-auto">
                                {availableMembers.map((member) => {
                                    const selected = selectedIds.includes(member.$id);
                                    return (
                                        <button
                                            type="button"
                                            key={member.$id}
                                            onClick={() => setSelectedIds((current) => (
                                                selected
                                                    ? current.filter((id) => id !== member.$id)
                                                    : [...current, member.$id]
                                            ))}
                                            className={`flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${selected ? "border-[#173b2e] bg-[#edf3eb]" : "border-transparent hover:bg-muted/60"}`}
                                        >
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback className="text-[9px]">{initials(member.name)}</AvatarFallback>
                                            </Avatar>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[11px] font-semibold text-foreground">{member.name}</span>
                                                <span className="block truncate text-[9px] text-muted-foreground">{member.email}</span>
                                            </span>
                                        </button>
                                    );
                                })}
                                {availableMembers.length === 0 && (
                                    <p className="py-6 text-center text-[11px] text-muted-foreground">{t("all-added")}</p>
                                )}
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>{t("cancel")}</Button>
                                <Button type="button" size="sm" disabled={selectedIds.length === 0} onClick={addSelected} className="bg-[#173b2e] text-white hover:bg-[#234b39]">
                                    {t("add-selected")}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    {participants.length > 0 && (
                        <button
                            type="button"
                            disabled={mutations.assign.isPending}
                            onClick={() => {
                                if (isDemo) return;
                                mutations.assign.mutate(page.id);
                            }}
                            className="h-7 rounded-full border border-border px-2.5 text-[10px] font-medium text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
                        >
                            {t("assign")}
                        </button>
                    )}
                </div>
            )}
        </section>
    );
};

export default MeetingParticipants;
