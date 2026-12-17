import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ID, Query } from "node-appwrite";
import { DATABASE_ID, PAGES_ID } from "@/config";
import { getActiveContext } from "@/features/team/server/utils";
import { sessionMiddleware, demoGuard } from "@/lib/session-middleware";
import {
    createKnowledgePageSchema,
    updateKnowledgePageSchema,
} from "../schemas";
import type { KnowledgePageDocument } from "../types";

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

            const { pageId, title, content, status, parentId } = ctx.req.valid("json");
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
                    categoryId: null,
                    title,
                    content,
                    status,
                    isArchived: false,
                    archivedAt: null,
                    isTemplate: false,
                    tasksIds: [],
                    dealsIds: [],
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
    );

export default app;