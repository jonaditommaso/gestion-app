"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Plus, Trash2, UserPlus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useAppContext } from "@/context/AppContext";
import { useGetMembers } from "@/features/team/api/use-get-members";
import { useAddPageMembers } from "../api/use-add-page-members";
import { useGetPageMembers } from "../api/use-get-page-members";
import { useRemovePageMember } from "../api/use-remove-page-member";
import { useUpdatePageMember } from "../api/use-update-page-member";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { KnowledgePageMemberRole } from "../types";

const initials = (name: string): string =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

type RolePickerProps = {
    trigger: ReactNode;
    title: string;
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: (role: KnowledgePageMemberRole) => void;
};

const RolePicker = ({ trigger, title, confirmLabel, cancelLabel, onConfirm }: RolePickerProps) => {
    const t = useTranslations("landing.docs.knowledge.members");
    const [open, setOpen] = useState(false);
    const [role, setRole] = useState<KnowledgePageMemberRole | null>(null);

    const roleStyles: Record<KnowledgePageMemberRole, string> = {
        OWNER: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200",
        EDITOR: "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-200",
        VIEWER: "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800/70 dark:text-slate-200",
    };
    const selectedRoleStyles: Record<KnowledgePageMemberRole, string> = {
        OWNER: "ring-2 ring-amber-400",
        EDITOR: "ring-2 ring-sky-400",
        VIEWER: "ring-2 ring-slate-400",
    };

    return (
        <Popover open={open} onOpenChange={(nextOpen) => {
            setOpen(nextOpen);
            if (!nextOpen) setRole(null);
        }}>
            <PopoverTrigger asChild>
                {trigger}
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-[280px] rounded-xl p-3">
                <p className="mb-2 text-[10px] font-semibold text-foreground">{title}</p>
                <div className="grid grid-cols-3 gap-1.5">
                    {(["OWNER", "EDITOR", "VIEWER"] as const).map((option) => (
                        <button
                            type="button"
                            key={option}
                            onClick={() => setRole(option)}
                            className={`h-8 rounded-lg border px-1 text-[9px] font-semibold transition-shadow ${roleStyles[option]} ${role === option ? selectedRoleStyles[option] : ""}`}
                        >
                            {option === "OWNER" ? t("role-owner") : option === "EDITOR" ? t("role-editor") : t("role-viewer")}
                        </button>
                    ))}
                </div>
                <div className="mt-3 flex justify-end gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} className="h-8 text-[10px]">
                        {cancelLabel}
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={!role}
                        onClick={() => {
                            if (!role) return;
                            onConfirm(role);
                            setOpen(false);
                        }}
                        className="h-8 bg-[#173b2e] text-[10px] text-white hover:bg-[#234b39]"
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
};

const ManageKnowledgeMembersModal = () => {
    const t = useTranslations("landing.docs.knowledge.members");
    const { currentUser } = useAppContext();
    const teamMembersQuery = useGetMembers();
    const pageMembersQuery = useGetPageMembers();
    const addMutation = useAddPageMembers();
    const removeMutation = useRemovePageMember();
    const updateMutation = useUpdatePageMember();
    const [open, setOpen] = useState(false);

    const organizationMembers = teamMembersQuery.data?.members ?? [];
    const pageMembers = useMemo(
        () => pageMembersQuery.data?.documents ?? [],
        [pageMembersQuery.data],
    );
    const currentMember = organizationMembers.find((member) => member.userId === currentUser?.$id);

    const addMember = (member: {
        userId: string;
        name: string;
        email: string;
        avatarId?: string;
        role: KnowledgePageMemberRole;
    }) => {
        addMutation.mutate({
            json: {
                members: [{
                    userId: member.userId,
                    name: member.name,
                    email: member.email,
                    role: member.role,
                    avatarId: member.avatarId,
                }],
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" className="h-8 gap-2 rounded-lg px-3 text-[10px]">
                    <Users className="h-3.5 w-3.5" />
                    {t("manage")}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[480px] rounded-2xl border-border">
                <DialogHeader>
                    <DialogTitle className="text-[16px]">{t("title")}</DialogTitle>
                    <DialogDescription className="text-[11px]">{t("description")}</DialogDescription>
                </DialogHeader>

                {(() => {
                    const pageMemberUserIds = new Set(pageMembers.map((member) => member.userId));
                    const pendingMembers = organizationMembers.filter((member) => !pageMemberUserIds.has(member.userId));
                    if (pendingMembers.length === 0) return null;
                    return (
                        <RolePicker
                            title={t("batch-title")}
                            confirmLabel={t("confirm")}
                            cancelLabel={t("cancel")}
                            trigger={
                                <Button type="button" variant="outline" className="h-8 gap-2 rounded-lg px-3 text-[10px]">
                                    <Users className="h-3.5 w-3.5" />
                                    {t("add-all")}
                                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[8px] tabular-nums">{pendingMembers.length}</span>
                                </Button>
                            }
                            onConfirm={(role) => {
                                addMutation.mutate({
                                    json: {
                                        members: pendingMembers.map((member) => ({
                                            userId: member.userId,
                                            name: member.name,
                                            email: member.email,
                                            role,
                                            avatarId: member.prefs.image,
                                        })),
                                    },
                                });
                            }}
                        />
                    );
                })()}

                {currentMember && (
                    <div className="space-y-1">
                        <p className="px-2 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("my-user")}</p>
                        <div className="flex items-center gap-3 rounded-lg px-2.5 py-2">
                            <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-[9px]">{initials(currentMember.name)}</AvatarFallback>
                            </Avatar>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[11px] font-semibold text-foreground">{currentMember.name}</span>
                                <span className="block truncate text-[9px] text-muted-foreground">{currentMember.email}</span>
                            </span>
                            {(() => {
                                const currentPageMember = pageMembers.find((candidate) => candidate.userId === currentMember.userId);
                                if (currentPageMember) {
                                    return (
                                        <Select
                                            value={currentPageMember.role}
                                            onValueChange={(role) => updateMutation.mutate({
                                                param: { memberId: currentPageMember.$id },
                                                json: { role: role as KnowledgePageMemberRole },
                                            })}
                                            disabled={updateMutation.isPending}
                                        >
                                            <SelectTrigger className="h-8 w-[92px] rounded-lg text-[9px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="OWNER">{t("role-owner")}</SelectItem>
                                                <SelectItem value="EDITOR">{t("role-editor")}</SelectItem>
                                                <SelectItem value="VIEWER">{t("role-viewer")}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    );
                                }
                                return (
                                    <RolePicker
                                        title={t("choose-role")}
                                        confirmLabel={t("confirm")}
                                        cancelLabel={t("cancel")}
                                        trigger={
                                            <Button type="button" variant="outline" size="sm" disabled={addMutation.isPending} className="h-8 gap-1.5 rounded-lg px-2.5 text-[10px]">
                                                <UserPlus className="h-3 w-3" />
                                                {t("add")}
                                            </Button>
                                        }
                                        onConfirm={(role) => addMember({
                                            ...currentMember,
                                            avatarId: currentMember.prefs.image,
                                            role,
                                        })}
                                    />
                                );
                            })()}
                        </div>
                        <Separator />
                    </div>
                )}

                <div className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
                    {organizationMembers.filter((member) => member.userId !== currentUser?.$id).map((member) => {
                        const pageMember = pageMembers.find((candidate) => candidate.userId === member.userId);
                        const isAdded = Boolean(pageMember);

                        return (
                            <div key={member.userId} className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-muted/60">
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback className="text-[9px]">{initials(member.name)}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11px] font-semibold text-foreground">{member.name}</p>
                                    <p className="truncate text-[9px] text-muted-foreground">{member.email}</p>
                                </div>
                                {isAdded && pageMember ? (
                                    <div className="flex items-center gap-1.5">
                                        <Select
                                            value={pageMember.role}
                                            onValueChange={(role) => updateMutation.mutate({
                                                param: { memberId: pageMember.$id },
                                                json: { role: role as KnowledgePageMemberRole },
                                            })}
                                            disabled={updateMutation.isPending}
                                        >
                                            <SelectTrigger className="h-8 w-[92px] rounded-lg text-[9px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="OWNER">{t("role-owner")}</SelectItem>
                                                <SelectItem value="EDITOR">{t("role-editor")}</SelectItem>
                                                <SelectItem value="VIEWER">{t("role-viewer")}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={t("remove-member", { name: member.name })}
                                            onClick={() => removeMutation.mutate({ param: { memberId: pageMember.$id } })}
                                            disabled={removeMutation.isPending}
                                            className="h-8 w-8 text-muted-foreground hover:text-red-600"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ) : (
                                    <RolePicker
                                        title={t("choose-role")}
                                        confirmLabel={t("confirm")}
                                        cancelLabel={t("cancel")}
                                        trigger={
                                            <Button type="button" variant="outline" size="sm" disabled={addMutation.isPending} className="h-8 gap-1.5 rounded-lg px-2.5 text-[10px]">
                                                <Plus className="h-3 w-3" />
                                                {t("add")}
                                            </Button>
                                        }
                                        onConfirm={(role) => addMember({
                                            ...member,
                                            avatarId: member.prefs.image,
                                            role,
                                        })}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>

                {organizationMembers.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-[10px] text-muted-foreground">
                        {t("no-members")}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ManageKnowledgeMembersModal;
