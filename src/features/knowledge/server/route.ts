import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ID, Query, Databases } from "node-appwrite";
import { DATABASE_ID, MEMBERSHIPS_ID, MESSAGES_ID, PAGES_ASSIGNEES_ID, PAGES_CATEGORIES_ID, PAGES_ID, PAGES_MEMBERS_ID, PAGES_PARTICIPANTS_ID, ROLES_PERMISSIONS_ID } from "@/config";
import { getActiveContext } from "@/features/team/server/utils";
import { sessionMiddleware, demoGuard } from "@/lib/session-middleware";
import {
    createKnowledgePageSchema,
    updateKnowledgePageSchema,
    createKnowledgeCategorySchema,
    updateKnowledgeCategorySchema,
    addKnowledgePageMembersSchema,
    updateKnowledgePageMemberSchema,
    addKnowledgePageParticipantsSchema,
    shareKnowledgePageSchema,
} from "../schemas";
import type { KnowledgePageCategoryDocument, KnowledgePageDocument, KnowledgePageMemberDocument, KnowledgePageParticipantDocument, KnowledgePageAssigneeDocument } from "../types";
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS, type RoleType } from "@/features/roles/constants";
import type { Membership } from "@/features/team/types";

const hasManageUsersPermission = async (
    databases: Databases,
    teamId: string,
    role: string,
): Promise<boolean> => {
    const rolePermissions = await databases.listDocuments(
        DATABASE_ID,
        ROLES_PERMISSIONS_ID,
        [
            Query.equal("teamId", teamId),
            Query.equal("role", role),
            Query.limit(1),
        ],
    );
    const storedPermissions = rolePermissions.documents[0]?.permissions;
    const permissions = Array.isArray(storedPermissions)
        ? storedPermissions as string[]
        : DEFAULT_ROLE_PERMISSIONS[role as RoleType] ?? [];
    return permissions.includes(PERMISSIONS.MANAGE_USERS);
};

const app = new Hono()
    .get(
        "/pages",
        sessionMiddleware,
        async (ctx) => {
            const user = ctx.get("user");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const result = await ctx.get("databases").listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("isArchived", false),
                    Query.orderDesc("position"),
                    Query.limit(5000),
                ],
            );

            return ctx.json({ data: { documents: result.documents, total: result.total } });
        },
    )
    .post(
        "/pages",
        sessionMiddleware,
        demoGuard,
        zValidator("json", createKnowledgePageSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId, title, content, status, parentId, categoryId, tasksIds, dealsIds } = ctx.req.valid("json");
            let resolvedCategoryId: string | null = null;
            if (categoryId) {
                const category = await databases.listDocuments<KnowledgePageCategoryDocument>(
                    DATABASE_ID,
                    PAGES_CATEGORIES_ID,
                    [
                        Query.equal("$id", categoryId),
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.limit(1),
                    ],
                );
                if (category.total === 0) return ctx.json({ error: "Category not found" }, 404);
                resolvedCategoryId = category.documents[0].$id;
            }
            if (parentId) {
                const parent = await databases.listDocuments<KnowledgePageDocument>(
                    DATABASE_ID,
                    PAGES_ID,
                    [
                        Query.equal("$id", parentId),
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.limit(1),
                    ],
                );
                if (parent.total === 0) return ctx.json({ error: "Parent page not found" }, 404);
            }

            if (pageId) {
                const existing = await databases.listDocuments<KnowledgePageDocument>(
                    DATABASE_ID,
                    PAGES_ID,
                    [
                        Query.equal("$id", pageId),
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.limit(1),
                    ],
                );
                if (existing.documents[0]) {
                    return ctx.json({ data: existing.documents[0] });
                }
            }

            const lastPage = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.orderDesc("position"),
                    Query.limit(1),
                ],
            );
            const position = (lastPage.documents[0]?.position ?? 0) + 1;

            const page = await databases.createDocument<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                pageId ?? ID.unique(),
                {
                    teamId: context.org.appwriteTeamId,
                    parentId: parentId ?? null,
                    position,
                    categoryId: resolvedCategoryId,
                    title,
                    content,
                    status,
                    isArchived: false,
                    archivedAt: null,
                    isTemplate: false,
                    tasksIds: tasksIds ?? [],
                    dealsIds: dealsIds ?? [],
                    createdBy: user.$id,
                    isFeatured: false,
                    lastEditedBy: user.$id,
                },
            );

            return ctx.json({ data: page }, 201);
        },
    )
    .patch(
        "/pages/:pageId",
        sessionMiddleware,
        demoGuard,
        zValidator("json", updateKnowledgePageSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("$id", pageId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const page = existing.documents[0];
            if (!page) return ctx.json({ error: "Page not found" }, 404);

            const updates = ctx.req.valid("json");
            if (updates.categoryId !== undefined && updates.categoryId !== null) {
                const category = await databases.listDocuments<KnowledgePageCategoryDocument>(
                    DATABASE_ID,
                    PAGES_CATEGORIES_ID,
                    [
                        Query.equal("$id", updates.categoryId),
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.limit(1),
                    ],
                );
                if (category.total === 0) return ctx.json({ error: "Category not found" }, 404);
            }
            const updated = await databases.updateDocument<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                page.$id,
                { ...updates, lastEditedBy: user.$id },
            );

            return ctx.json({ data: updated });
        },
    )
    .post(
        "/pages/:pageId/archive",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("$id", pageId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const page = existing.documents[0];
            if (!page) return ctx.json({ error: "Page not found" }, 404);

            const archived = await databases.updateDocument<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                page.$id,
                {
                    isArchived: true,
                    archivedAt: new Date().toISOString(),
                    lastEditedBy: user.$id,
                },
            );

            return ctx.json({ data: archived });
        },
    )
    .delete(
        "/pages/:pageId",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("$id", pageId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const page = existing.documents[0];
            if (!page) return ctx.json({ error: "Page not found" }, 404);

            await databases.deleteDocument(DATABASE_ID, PAGES_ID, page.$id);

            return ctx.json({ data: { $id: page.$id } });
        },
    )
    .get(
        "/categories",
        sessionMiddleware,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const result = await databases.listDocuments<KnowledgePageCategoryDocument>(
                DATABASE_ID,
                PAGES_CATEGORIES_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.orderAsc("name"),
                    Query.limit(500),
                ],
            );

            return ctx.json({ data: { documents: result.documents, total: result.total } });
        },
    )
    .get(
        "/members",
        sessionMiddleware,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const result = await databases.listDocuments<KnowledgePageMemberDocument>(
                DATABASE_ID,
                PAGES_MEMBERS_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(500),
                ],
            );

            return ctx.json({ data: { documents: result.documents, total: result.total } });
        },
    )
    .post(
        "/members",
        sessionMiddleware,
        demoGuard,
        zValidator("json", addKnowledgePageMembersSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);
            const allowed = await hasManageUsersPermission(
                databases,
                context.org.appwriteTeamId,
                context.membership.role,
            );
            if (!allowed) return ctx.json({ error: "Unauthorized" }, 403);

            const { members } = ctx.req.valid("json");
            const memberships = await databases.listDocuments<Membership>(
                DATABASE_ID,
                MEMBERSHIPS_ID,
                [
                    Query.equal("organizationId", context.membership.organizationId),
                    Query.limit(500),
                ],
            );
            const organizationUserIds = new Set(memberships.documents.map((membership) => membership.userId));
            const validMembers = members.filter((member) => organizationUserIds.has(member.userId));

            const results = await Promise.all(validMembers.map(async (member) => {
                const existing = await databases.listDocuments<KnowledgePageMemberDocument>(
                    DATABASE_ID,
                    PAGES_MEMBERS_ID,
                    [
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.equal("userId", member.userId),
                        Query.limit(1),
                    ],
                );
                if (existing.documents[0]) return { document: existing.documents[0], added: false };

                const document = await databases.createDocument<KnowledgePageMemberDocument>(
                    DATABASE_ID,
                    PAGES_MEMBERS_ID,
                    ID.unique(),
                    {
                        teamId: context.org.appwriteTeamId,
                        userId: member.userId,
                        name: member.name,
                        email: member.email,
                        role: member.role,
                        avatarId: member.avatarId ?? null,
                    },
                );
                return { document, added: true };
            }));

            const created = results.map((result) => result.document);
            const added = results.filter((result) => result.added).length;
            return ctx.json({ data: { documents: created, added } }, 201);
        },
    )
    .delete(
        "/members/:memberId",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);
            const allowed = await hasManageUsersPermission(
                databases,
                context.org.appwriteTeamId,
                context.membership.role,
            );
            if (!allowed) return ctx.json({ error: "Unauthorized" }, 403);

            const { memberId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageMemberDocument>(
                DATABASE_ID,
                PAGES_MEMBERS_ID,
                [
                    Query.equal("$id", memberId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const member = existing.documents[0];
            if (!member) return ctx.json({ error: "Member not found" }, 404);

            await databases.deleteDocument(DATABASE_ID, PAGES_MEMBERS_ID, member.$id);
            return ctx.json({ data: { $id: member.$id } });
        },
    )
    .patch(
        "/members/:memberId",
        sessionMiddleware,
        demoGuard,
        zValidator("json", updateKnowledgePageMemberSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);
            const allowed = await hasManageUsersPermission(
                databases,
                context.org.appwriteTeamId,
                context.membership.role,
            );
            if (!allowed) return ctx.json({ error: "Unauthorized" }, 403);

            const { memberId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageMemberDocument>(
                DATABASE_ID,
                PAGES_MEMBERS_ID,
                [
                    Query.equal("$id", memberId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const member = existing.documents[0];
            if (!member) return ctx.json({ error: "Member not found" }, 404);

            const { role } = ctx.req.valid("json");
            const updated = await databases.updateDocument<KnowledgePageMemberDocument>(
                DATABASE_ID,
                PAGES_MEMBERS_ID,
                member.$id,
                { role },
            );
            return ctx.json({ data: updated });
        },
    )
    .post(
        "/share",
        sessionMiddleware,
        demoGuard,
        zValidator("json", shareKnowledgePageSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId, pageTitle, recipients, message, locale } = ctx.req.valid("json");
            const pages = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("$id", pageId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const page = pages.documents[0];
            if (!page) return ctx.json({ error: "Page not found" }, 404);

            const origin = ctx.req.header("origin") || ctx.req.header("referer")?.replace(/\/$/, "") || "";
            const pageLink = `${origin}/knowledge?page=${encodeURIComponent(pageId)}`;
            const shareHeaders: Record<"es" | "en" | "it", (name: string) => string> = {
                es: (name) => `${name} te ha compartido una página`,
                en: (name) => `${name} shared a page with you`,
                it: (name) => `${name} ha condiviso una pagina con te`,
            };

            await Promise.all(recipients.map(async (recipient) => {
                const existingMembers = await databases.listDocuments<KnowledgePageMemberDocument>(
                    DATABASE_ID,
                    PAGES_MEMBERS_ID,
                    [
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.equal("userId", recipient.userId),
                        Query.limit(1),
                    ],
                );
                const existingMember = existingMembers.documents[0];
                if (existingMember) {
                    await databases.updateDocument<KnowledgePageMemberDocument>(
                        DATABASE_ID,
                        PAGES_MEMBERS_ID,
                        existingMember.$id,
                        { role: recipient.role },
                    );
                } else {
                    await databases.createDocument<KnowledgePageMemberDocument>(
                        DATABASE_ID,
                        PAGES_MEMBERS_ID,
                        ID.unique(),
                        {
                            teamId: context.org.appwriteTeamId,
                            userId: recipient.userId,
                            name: recipient.name,
                            email: recipient.email,
                            role: recipient.role,
                            avatarId: null,
                        },
                    );
                }

                const header = shareHeaders[locale](user.name);
                const messageContent = message?.trim()
                    ? `📄 ${header}: "${pageTitle}"\n\n💬 "${message.trim()}"\n\n🔗 ${pageLink}`
                    : `📄 ${header}: "${pageTitle}"\n\n🔗 ${pageLink}`;
                await databases.createDocument(
                    DATABASE_ID,
                    MESSAGES_ID,
                    ID.unique(),
                    {
                        read: false,
                        content: messageContent,
                        to: recipient.userId,
                        from: user.$id,
                        userId: user.$id,
                    },
                );
            }));

            return ctx.json({ data: { shared: recipients.length } });
        },
    )
    .get(
        "/pages/:pageId/participants",
        sessionMiddleware,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const result = await databases.listDocuments<KnowledgePageParticipantDocument>(
                DATABASE_ID,
                PAGES_PARTICIPANTS_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("pageId", pageId),
                    Query.limit(500),
                ],
            );
            return ctx.json({ data: { documents: result.documents, total: result.total } });
        },
    )
    .post(
        "/pages/:pageId/participants",
        sessionMiddleware,
        demoGuard,
        zValidator("json", addKnowledgePageParticipantsSchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const { participants } = ctx.req.valid("json");
            const created = await Promise.all(participants.map(async (participant) => {
                const existing = await databases.listDocuments<KnowledgePageParticipantDocument>(
                    DATABASE_ID,
                    PAGES_PARTICIPANTS_ID,
                    [
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.equal("pageId", pageId),
                        Query.equal("memberId", participant.memberId),
                        Query.limit(1),
                    ],
                );
                if (existing.documents[0]) return existing.documents[0];
                return databases.createDocument<KnowledgePageParticipantDocument>(
                    DATABASE_ID,
                    PAGES_PARTICIPANTS_ID,
                    ID.unique(),
                    {
                        pageId,
                        memberId: participant.memberId,
                        teamId: context.org.appwriteTeamId,
                        name: participant.name,
                    },
                );
            }));
            return ctx.json({ data: { documents: created } }, 201);
        },
    )
    .delete(
        "/pages/:pageId/participants/:participantId",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId, participantId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageParticipantDocument>(
                DATABASE_ID,
                PAGES_PARTICIPANTS_ID,
                [
                    Query.equal("$id", participantId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("pageId", pageId),
                    Query.limit(1),
                ],
            );
            if (!existing.documents[0]) return ctx.json({ error: "Participant not found" }, 404);
            await databases.deleteDocument(DATABASE_ID, PAGES_PARTICIPANTS_ID, participantId);
            const assignees = await databases.listDocuments<KnowledgePageAssigneeDocument>(
                DATABASE_ID,
                PAGES_ASSIGNEES_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("pageId", pageId),
                    Query.equal("memberId", existing.documents[0].memberId),
                    Query.limit(500),
                ],
            );
            await Promise.all(assignees.documents.map((assignee) =>
                databases.deleteDocument(DATABASE_ID, PAGES_ASSIGNEES_ID, assignee.$id),
            ));
            return ctx.json({ data: { $id: participantId } });
        },
    )
    .post(
        "/pages/:pageId/participants/assign",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { pageId } = ctx.req.param();
            const participants = await databases.listDocuments<KnowledgePageParticipantDocument>(
                DATABASE_ID,
                PAGES_PARTICIPANTS_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("pageId", pageId),
                    Query.limit(500),
                ],
            );

            const created = await Promise.all(participants.documents.map(async (participant) => {
                const existing = await databases.listDocuments<KnowledgePageAssigneeDocument>(
                    DATABASE_ID,
                    PAGES_ASSIGNEES_ID,
                    [
                        Query.equal("teamId", context.org.appwriteTeamId),
                        Query.equal("pageId", pageId),
                        Query.equal("memberId", participant.memberId),
                        Query.limit(1),
                    ],
                );
                if (existing.documents[0]) return existing.documents[0];
                return databases.createDocument<KnowledgePageAssigneeDocument>(
                    DATABASE_ID,
                    PAGES_ASSIGNEES_ID,
                    ID.unique(),
                    {
                        pageId,
                        memberId: participant.memberId,
                        teamId: context.org.appwriteTeamId,
                        name: participant.name,
                    },
                );
            }));
            return ctx.json({ data: { documents: created } }, 201);
        },
    )
    .post(
        "/categories",
        sessionMiddleware,
        demoGuard,
        zValidator("json", createKnowledgeCategorySchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { name, metadata } = ctx.req.valid("json");
            const category = await databases.createDocument<KnowledgePageCategoryDocument>(
                DATABASE_ID,
                PAGES_CATEGORIES_ID,
                ID.unique(),
                {
                    teamId: context.org.appwriteTeamId,
                    name,
                    metadata: metadata ?? null,
                },
            );

            return ctx.json({ data: category }, 201);
        },
    )
    .patch(
        "/categories/:categoryId",
        sessionMiddleware,
        demoGuard,
        zValidator("json", updateKnowledgeCategorySchema),
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { categoryId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageCategoryDocument>(
                DATABASE_ID,
                PAGES_CATEGORIES_ID,
                [
                    Query.equal("$id", categoryId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const category = existing.documents[0];
            if (!category) return ctx.json({ error: "Category not found" }, 404);

            const updates = ctx.req.valid("json");
            const updated = await databases.updateDocument<KnowledgePageCategoryDocument>(
                DATABASE_ID,
                PAGES_CATEGORIES_ID,
                category.$id,
                updates,
            );

            return ctx.json({ data: updated });
        },
    )
    .delete(
        "/categories/:categoryId",
        sessionMiddleware,
        demoGuard,
        async (ctx) => {
            const user = ctx.get("user");
            const databases = ctx.get("databases");
            const context = await getActiveContext(user, ctx.get("activeOrgId"));
            if (!context) return ctx.json({ error: "No active organization" }, 400);

            const { categoryId } = ctx.req.param();
            const existing = await databases.listDocuments<KnowledgePageCategoryDocument>(
                DATABASE_ID,
                PAGES_CATEGORIES_ID,
                [
                    Query.equal("$id", categoryId),
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.limit(1),
                ],
            );
            const category = existing.documents[0];
            if (!category) return ctx.json({ error: "Category not found" }, 404);

            const pages = await databases.listDocuments<KnowledgePageDocument>(
                DATABASE_ID,
                PAGES_ID,
                [
                    Query.equal("teamId", context.org.appwriteTeamId),
                    Query.equal("categoryId", categoryId),
                    Query.limit(5000),
                ],
            );
            await Promise.all(pages.documents.map((page) =>
                databases.updateDocument<KnowledgePageDocument>(
                    DATABASE_ID,
                    PAGES_ID,
                    page.$id,
                    { categoryId: null, lastEditedBy: user.$id },
                )
            ));

            await databases.deleteDocument(DATABASE_ID, PAGES_CATEGORIES_ID, category.$id);
            return ctx.json({ data: { $id: category.$id } });
        },
    );

export default app;