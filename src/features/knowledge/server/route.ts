import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { ID, Query } from "node-appwrite";
import { DATABASE_ID, PAGES_CATEGORIES_ID, PAGES_ID, PAGES_MEMBERS_ID } from "@/config";
import { getActiveContext } from "@/features/team/server/utils";
import { sessionMiddleware, demoGuard } from "@/lib/session-middleware";
import {
    createKnowledgePageSchema,
    updateKnowledgePageSchema,
    createKnowledgeCategorySchema,
    updateKnowledgeCategorySchema,
} from "../schemas";
import type { KnowledgePageCategoryDocument, KnowledgePageDocument, KnowledgePageMemberDocument } from "../types";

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

            const { pageId, title, content, status, parentId, categoryId } = ctx.req.valid("json");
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