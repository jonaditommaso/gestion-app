"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Send, Share2, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppContext } from "@/context/AppContext";
import { useGetMembers } from "@/features/team/api/use-get-members";
import { useGetPageMembers } from "../api/use-get-page-members";
import { useSharePage } from "../api/use-share-page";
import type { KnowledgePage } from "../mocks/knowledgeData";
import type { KnowledgePageMemberRole } from "../types";

type SharePageModalProps = {
    page: KnowledgePage | null;
    open: boolean;
    onClose: () => void;
};

type ShareableMember = {
    userId: string;
    name: string;
    email: string;
};

const SharePageModal = ({ page, open, onClose }: SharePageModalProps) => {
    const t = useTranslations("landing.docs.knowledge.share");
    const locale = useLocale() as "es" | "en" | "it";
    const { currentUser, isDemo } = useAppContext();
    const teamMembersQuery = useGetMembers();
    const pageMembersQuery = useGetPageMembers();
    const shareMutation = useSharePage();
    const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
    const [role, setRole] = useState<KnowledgePageMemberRole>("VIEWER");
    const [message, setMessage] = useState("");

    const members = useMemo<ShareableMember[]>(() => (
        (teamMembersQuery.data?.members ?? [])
            .filter((member) => member.userId !== currentUser?.$id)
            .map((member) => ({
                userId: member.userId,
                name: member.name,
                email: member.email,
            }))
    ), [currentUser?.$id, teamMembersQuery.data]);

    const pageMemberUserIds = useMemo(
        () => new Set((pageMembersQuery.data?.documents ?? []).map((member) => member.userId)),
        [pageMembersQuery.data],
    );
    const selectedMembers = members.filter((member) => selectedUserIds.has(member.userId));
    const canChooseEditor = selectedMembers.length > 0
        && selectedMembers.every((member) => pageMemberUserIds.has(member.userId));

    const toggleMember = (userId: string) => {
        setSelectedUserIds((current) => {
            const next = new Set(current);
            if (next.has(userId)) next.delete(userId);
            else next.add(userId);
            return next;
        });
    };

    const handleClose = () => {
        setSelectedUserIds(new Set());
        setRole("VIEWER");
        setMessage("");
        onClose();
    };

    const handleShare = () => {
        if (!page || selectedMembers.length === 0) return;
        if (role === "EDITOR" && !canChooseEditor) return;
        shareMutation.mutate({
            json: {
                pageId: page.id,
                pageTitle: page.title,
                recipients: selectedMembers.map((member) => ({
                    ...member,
                    role: role === "EDITOR" ? "EDITOR" : "VIEWER",
                })),
                message: message.trim() || undefined,
                locale,
            },
        }, {
            onSuccess: handleClose,
        });
    };

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
            <DialogContent className="max-w-[480px] rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-[16px]">
                        <Share2 className="h-4 w-4" />
                        {t("title")}
                    </DialogTitle>
                </DialogHeader>
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="truncate text-[11px] font-medium text-foreground">{page?.title}</span>
                </div>
                {members.length === 0 ? (
                    <p className="rounded-lg border border-border p-4 text-center text-[11px] text-muted-foreground">{t("no-members")}</p>
                ) : (
                    <ScrollArea className="h-[180px] rounded-lg border border-border p-2">
                        <div className="space-y-1">
                            {members.map((member) => (
                                <button
                                    type="button"
                                    key={member.userId}
                                    onClick={() => toggleMember(member.userId)}
                                    className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${selectedUserIds.has(member.userId) ? "bg-muted" : "hover:bg-muted/60"}`}
                                >
                                    <Checkbox checked={selectedUserIds.has(member.userId)} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[11px] font-semibold text-foreground">{member.name}</span>
                                        <span className="block truncate text-[9px] text-muted-foreground">{member.email}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </ScrollArea>
                )}
                <div className="space-y-2">
                    <label className="text-[10px] font-semibold text-muted-foreground">{t("permission")}</label>
                    <Select
                        value={role === "EDITOR" ? "EDITOR" : "VIEWER"}
                        onValueChange={(value) => setRole(value as KnowledgePageMemberRole)}
                        disabled={selectedMembers.length === 0}
                    >
                        <SelectTrigger className="h-9 rounded-lg text-[10px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="VIEWER">{t("viewer")}</SelectItem>
                            <SelectItem value="EDITOR" disabled={!canChooseEditor}>{t("editor")}</SelectItem>
                        </SelectContent>
                    </Select>
                    {!canChooseEditor && role === "EDITOR" && (
                        <p className="text-[9px] text-muted-foreground">{t("editor-disabled")}</p>
                    )}
                </div>
                <Textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={t("message-placeholder")}
                    className="min-h-[72px] resize-none rounded-lg text-[11px]"
                />
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={handleClose} className="h-8 text-[10px]">{t("cancel")}</Button>
                    <Button
                        type="button"
                        onClick={handleShare}
                        disabled={isDemo || selectedMembers.length === 0 || shareMutation.isPending}
                        className="h-8 gap-2 bg-[#173b2e] text-[10px] text-white hover:bg-[#234b39]"
                    >
                        <Send className="h-3.5 w-3.5" />
                        {t("send")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default SharePageModal;
