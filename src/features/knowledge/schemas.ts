import { z } from "zod";

export const knowledgePageStatusSchema = z.enum(["DRAFT", "PUBLISHED", "REVIEW"]);

export const createKnowledgePageSchema = z.object({
    pageId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,36}$/).optional(),
    title: z.string(),
    content: z.string(),
    status: knowledgePageStatusSchema,
    parentId: z.string().nullish(),
    categoryId: z.string().nullish(),
    dealsIds: z.array(z.string()).optional(),
    tasksIds: z.array(z.string()).optional(),
});

export const updateKnowledgePageSchema = z.object({
    title: z.string().optional(),
    content: z.string().optional(),
    status: knowledgePageStatusSchema.optional(),
    isFeatured: z.boolean().optional(),
    categoryId: z.string().nullish(),
    dealsIds: z.array(z.string()).optional(),
    tasksIds: z.array(z.string()).optional(),
}).refine((value) => Object.keys(value).length > 0);

export const knowledgeCategoryMetadataSchema = z.object({
    icon: z.string().optional(),
    color: z.string().optional(),
}).passthrough();

export const createKnowledgeCategorySchema = z.object({
    name: z.string().trim().min(1),
    metadata: z.string().optional().nullable(),
});

export const updateKnowledgeCategorySchema = z.object({
    name: z.string().trim().min(1).optional(),
    metadata: z.string().optional().nullable(),
}).refine((value) => Object.keys(value).length > 0);

export const addKnowledgePageMembersSchema = z.object({
    members: z.array(z.object({
        userId: z.string().trim().min(1),
        name: z.string().trim().min(1),
        email: z.string().trim().email(),
        role: z.enum(["OWNER", "EDITOR", "VIEWER"]),
        avatarId: z.string().trim().min(1).optional().nullable(),
    })).min(1),
});

export const updateKnowledgePageMemberSchema = z.object({
    role: z.enum(["OWNER", "EDITOR", "VIEWER"]),
});

export const shareKnowledgePageSchema = z.object({
    pageId: z.string().trim().min(1),
    pageTitle: z.string().trim().min(1),
    recipients: z.array(z.object({
        userId: z.string().trim().min(1),
        name: z.string().trim().min(1),
        email: z.string().trim().email(),
        role: z.enum(["EDITOR", "VIEWER"]),
    })).min(1),
    message: z.string().trim().optional(),
    locale: z.enum(["es", "en", "it"]),
});

export const addKnowledgePageParticipantsSchema = z.object({
    participants: z.array(z.object({
        memberId: z.string().trim().min(1),
        name: z.string().trim().min(1),
    })).min(1),
});
