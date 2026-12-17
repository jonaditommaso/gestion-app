import { z } from "zod";

export const knowledgePageStatusSchema = z.enum(["DRAFT", "PUBLISHED", "REVIEW"]);

export const createKnowledgePageSchema = z.object({
    pageId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,36}$/).optional(),
    title: z.string(),
    content: z.string(),
    status: knowledgePageStatusSchema,
    parentId: z.string().nullish(),
    categoryId: z.string().nullish(),
});

export const updateKnowledgePageSchema = z.object({
    title: z.string().optional(),
    content: z.string().optional(),
    status: knowledgePageStatusSchema.optional(),
    isFeatured: z.boolean().optional(),
    categoryId: z.string().nullish(),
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
