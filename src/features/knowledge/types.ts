import type { Models } from "node-appwrite";

export type KnowledgePageStatus = "DRAFT" | "PUBLISHED" | "REVIEW";
export type KnowledgePageMemberRole = "OWNER" | "EDITOR" | "VIEWER";

export interface KnowledgePageCategoryDocument extends Models.Document {
    teamId: string;
    name: string;
    metadata: string | null;
}

export interface KnowledgePageMemberDocument extends Models.Document {
    teamId: string;
    role: KnowledgePageMemberRole;
    name: string;
    userId: string;
    email: string;
    avatarId: string | null;
}

export interface KnowledgePageDocument extends Models.Document {
    teamId: string;
    parentId: string | null;
    position: number;
    categoryId: string | null;
    title: string;
    content: string;
    status: KnowledgePageStatus;
    isArchived: boolean;
    archivedAt: string | null;
    isTemplate: boolean;
    tasksIds: string[];
    dealsIds: string[];
    createdBy: string;
    isFeatured: boolean;
    lastEditedBy: string;
}
