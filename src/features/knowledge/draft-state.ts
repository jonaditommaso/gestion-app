import type { EditorBlock, KnowledgePage } from "./mocks/knowledgeData";

export type KnowledgeDraft = {
    page: KnowledgePage;
    baselineTitle: string;
    baselineBlocks: EditorBlock[];
};

export type DraftPersistenceState = "idle" | "creating" | "persisted";

const normalizeBlock = (block: EditorBlock): {
    type: EditorBlock["type"];
    text: string;
    checked: boolean | null;
    taskId: string | null;
} => ({
    type: block.type,
    text: block.text ?? "",
    checked: block.checked ?? null,
    taskId: block.task?.id ?? null,
});

export const normalizeDraftBlocks = (blocks: EditorBlock[]): string =>
    JSON.stringify(blocks.map(normalizeBlock));

export const createKnowledgeDraft = (
    id: string,
    title: string,
    blocks: EditorBlock[],
    category: KnowledgePage["category"],
    categoryId?: string | null,
): KnowledgeDraft => {
    const page: KnowledgePage = {
        id,
        isPersisted: false,
        categoryId: categoryId ?? null,
        title,
        category,
        updated: "today",
        author: "",
        status: "draft",
        tags: [],
        favorite: false,
        needsReview: false,
        blocks,
        linkedTaskIds: [],
        backlinks: [],
        comments: [],
        versions: [],
        followed: false,
        archived: false,
    };

    return {
        page,
        baselineTitle: title,
        baselineBlocks: blocks,
    };
};

export const hasRealDraftEdit = (
    draft: KnowledgeDraft,
    title: string,
    blocks: EditorBlock[],
): boolean =>
    title !== draft.baselineTitle
    || normalizeDraftBlocks(blocks) !== normalizeDraftBlocks(draft.baselineBlocks);

export const claimDraftPersistence = (
    state: DraftPersistenceState,
): DraftPersistenceState | null =>
    state === "idle" ? "creating" : null;
