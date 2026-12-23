import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { createWorkspaceSchema, updateWorkspaceSchema } from '../schema';
import { sessionMiddleware } from '@/lib/session-middleware';
import { DATABASE_ID, MEMBERS_ID, TASKS_ID, WORKSPACES_ID } from '@/config';
import { ID, Permission, Query, Role } from 'node-appwrite';
import { MemberRole } from '../members/types';
import { generateRandomCode } from '@/lib/utils';
import { getMember } from '../members/utils';
import { z as zod } from 'zod';
import { WorkspaceType } from '../types';
import { getActiveContext } from '@/features/team/server/utils';
import { planLimits } from '@/features/pricing/plan-limits';
import { stripGithubTokenFromMetadata } from '@/features/github/server/route';
import { createAdminClient } from '@/lib/appwrite';

const app = new Hono()

    .get(
        '/',
        sessionMiddleware,
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const context = await getActiveContext(user, ctx.get('activeOrgId'));
            if (!context) return ctx.json({ data: { documents: [], total: 0 } });

            const workspaces = await databases.listDocuments(
                DATABASE_ID,
                WORKSPACES_ID,
                [
                    Query.orderDesc('$createdAt'),
                    Query.equal('teamId', context.org.appwriteTeamId),
                ]
            );

            const { databases: adminDatabases } = await createAdminClient();

            await Promise.all(workspaces.documents.map(async workspace => {
                if (workspace.createdBy !== user.$id) return;

                const existingMember = await adminDatabases.listDocuments(
                    DATABASE_ID,
                    MEMBERS_ID,
                    [
                        Query.equal('workspaceId', workspace.$id),
                        Query.equal('userId', user.$id),
                        Query.limit(1),
                    ]
                );

                if (existingMember.total > 0) return;

                await adminDatabases.createDocument(
                    DATABASE_ID,
                    MEMBERS_ID,
                    ID.unique(),
                    {
                        userId: user.$id,
                        workspaceId: workspace.$id,
                        role: MemberRole.ADMIN,
                        name: user.name,
                        email: user.email,
                        avatarId: typeof user.prefs?.image === 'string' && user.prefs.image.length <= 50
                            ? user.prefs.image
                            : null,
                    },
                    [
                        Permission.read(Role.user(user.$id)),
                        Permission.update(Role.user(user.$id)),
                        Permission.delete(Role.user(user.$id)),
                    ]
                );
            }));

            const safeDocuments = workspaces.documents.map(ws => ({
                ...ws,
                metadata: stripGithubTokenFromMetadata(ws.metadata as string | undefined),
            }));

            return ctx.json({ data: { ...workspaces, documents: safeDocuments } })
        }
    )
    .get(
        '/count',
        sessionMiddleware,
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const context = await getActiveContext(user, ctx.get('activeOrgId'));
            if (!context) return ctx.json({ data: { count: 0 } });

            const workspaces = await databases.listDocuments(
                DATABASE_ID,
                WORKSPACES_ID,
                [Query.equal('teamId', context.org.appwriteTeamId)]
            );

            return ctx.json({ data: { count: workspaces.total } })
        }
    )
    .post(
        '/', // nuestro base endpoint es /workspaces que definimos en [[...route]], asique ponemos el slash vacio
        zValidator('json', createWorkspaceSchema),
        sessionMiddleware,
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const { name } = ctx.req.valid('json');

            const context = await getActiveContext(user, ctx.get('activeOrgId'));
            if (!context) return ctx.json({ error: 'No active organization' }, 400);

            const workspaceLimit = planLimits[context.org.plan].workspaces;
            if (workspaceLimit !== -1) {
                const existing = await databases.listDocuments(
                    DATABASE_ID,
                    WORKSPACES_ID,
                    [Query.equal('teamId', context.org.appwriteTeamId), Query.limit(1)]
                );
                if (existing.total >= workspaceLimit) {
                    return ctx.json({ error: 'Plan limit reached' }, 403);
                }
            }

            const workspace = await databases.createDocument(
                DATABASE_ID,
                WORKSPACES_ID,
                ID.unique(),
                {
                    name,
                    createdBy: user.$id,
                    teamId: context.org.appwriteTeamId,
                    inviteCode: generateRandomCode(6),
                }
            );

            const { databases: adminDatabases } = await createAdminClient();

            await adminDatabases.createDocument(
                DATABASE_ID,
                MEMBERS_ID,
                ID.unique(),
                {
                    userId: user.$id,
                    workspaceId: workspace.$id,
                    role: MemberRole.ADMIN,
                    name: user.name,
                    email: user.email,
                    avatarId: typeof user.prefs?.image === 'string' && user.prefs.image.length <= 50
                        ? user.prefs.image
                        : null
                },
                [
                    Permission.read(Role.user(user.$id)),
                    Permission.update(Role.user(user.$id)),
                    Permission.delete(Role.user(user.$id)),
                ]
            )

            return ctx.json({ data: workspace })
        }
    )
    .patch(
        '/:workspaceId',
        sessionMiddleware,
        zValidator('json', updateWorkspaceSchema),
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const { workspaceId } = ctx.req.param();
            const { name, description, metadata, archived } = ctx.req.valid('json');

            const member = await getMember({
                databases,
                workspaceId,
                userId: user.$id
            });

            if (!member || member.role !== MemberRole.ADMIN) {
                return ctx.json({ error: 'Unauthorized' }, 401)
            }

            const updateData: Partial<WorkspaceType> = {};
            if (name !== undefined) updateData.name = name;
            if (description !== undefined) updateData.description = description;
            if (metadata !== undefined) {
                let parsedMeta: Record<string, unknown> = {};
                try {
                    parsedMeta = typeof metadata === 'string' ? JSON.parse(metadata) : {};
                } catch { /* invalid JSON — skip check */ }
                const orgContext = await getActiveContext(user, ctx.get('activeOrgId'));
                if (orgContext?.org?.plan === 'FREE') {
                    const existingWorkspace = await databases.getDocument<WorkspaceType>(
                        DATABASE_ID,
                        WORKSPACES_ID,
                        workspaceId
                    );
                    const existingMeta = existingWorkspace.metadata
                        ? JSON.parse(existingWorkspace.metadata) as Record<string, unknown>
                        : {};

                    const customStatusesChanged = JSON.stringify(parsedMeta.customStatuses) !== JSON.stringify(existingMeta.customStatuses);
                    const customTaskFieldsChanged = JSON.stringify(parsedMeta.customTaskFields) !== JSON.stringify(existingMeta.customTaskFields);
                    if (customStatusesChanged || customTaskFieldsChanged) {
                        return ctx.json({ error: 'Plan limit reached' }, 403);
                    }
                }
                updateData.metadata = metadata;
            }
            if (archived !== undefined) updateData.archived = archived;

            const workspace = await databases.updateDocument(
                DATABASE_ID,
                WORKSPACES_ID,
                workspaceId,
                updateData
            );

            return ctx.json({ data: workspace });

        }
    )
    .post(
        '/:workspaceId/join',
        sessionMiddleware,
        zValidator('json', zod.object({ code: zod.string() })),
        async ctx => {
            const { workspaceId } = ctx.req.param();
            const { code } = ctx.req.valid('json');

            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const member = await getMember({
                databases,
                workspaceId,
                userId: user.$id,
            });

            if (member) {
                return ctx.json({ error: 'Ya es miembro' }, 400)
            }

            const workspace = await databases.getDocument<WorkspaceType>(
                DATABASE_ID,
                WORKSPACES_ID,
                workspaceId
            );

            if (workspace.inviteCode !== code) {
                return ctx.json({ error: 'Invalid invite code' }, 400)
            }

            await databases.createDocument(
                DATABASE_ID,
                MEMBERS_ID,
                ID.unique(),
                {
                    workspaceId,
                    userId: user.$id,
                    role: MemberRole.MEMBER,
                    name: user.name,
                    email: user.email,
                    avatarId: user.prefs?.image || null
                }
            );

            return ctx.json({ data: workspace });

        }
    )
    .delete(
        '/:workspaceId',
        sessionMiddleware,
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const { workspaceId } = ctx.req.param();

            const member = await getMember({
                databases,
                workspaceId,
                userId: user.$id
            });

            if (!member || member.role !== MemberRole.ADMIN) {
                return ctx.json({ error: 'Unauthorized' }, 401)
            }

            // Delete all tasks of the workspace
            const tasks = await databases.listDocuments(
                DATABASE_ID,
                TASKS_ID,
                [Query.equal('workspaceId', workspaceId)]
            );

            for (const task of tasks.documents) {
                await databases.deleteDocument(
                    DATABASE_ID,
                    TASKS_ID,
                    task.$id
                );
            }

            // Delete all members of the workspace
            const members = await databases.listDocuments(
                DATABASE_ID,
                MEMBERS_ID,
                [Query.equal('workspaceId', workspaceId)]
            );

            for (const member of members.documents) {
                await databases.deleteDocument(
                    DATABASE_ID,
                    MEMBERS_ID,
                    member.$id
                );
            }

            // Delete the workspace
            await databases.deleteDocument(
                DATABASE_ID,
                WORKSPACES_ID,
                workspaceId
            );

            return ctx.json({ data: { $id: workspaceId } })
        }
    )
    .post(
        '/:workspaceId/reset-invite-code',
        sessionMiddleware,
        async ctx => {
            const databases = ctx.get('databases');
            const user = ctx.get('user');

            const { workspaceId } = ctx.req.param();

            const member = await getMember({
                databases,
                workspaceId,
                userId: user.$id
            });

            if (!member || member.role !== MemberRole.ADMIN) {
                return ctx.json({ error: 'Unauthorized' }, 401)
            }

            const workspace = await databases.updateDocument(
                DATABASE_ID,
                WORKSPACES_ID,
                workspaceId,
                {
                    inviteCode: generateRandomCode(6)
                }
            );

            return ctx.json({ data: workspace })
        }
    )
export default app;