import { z } from "zod";

export const knowledgePageStatusSchema = z.enum(["DRAFT", "PUBLISHED", "REVIEW"]);

export const createKnowledgePageSchema = z.object({
    pageId: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,36}$/).optional(),
    title: z.string(),
    content: z.string(),
    status: knowledgePageStatusSchema,
    parentId: z.string().nullish(),
});

export const updateKnowledgePageSchema = z.object({
    title: z.string().optional(),
    content: z.string().optional(),
    status: knowledgePageStatusSchema.optional(),
    isFeatured: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0);
