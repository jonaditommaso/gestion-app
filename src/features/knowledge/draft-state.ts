import type { EditorBlock, KnowledgePage } from "./mocks/knowledgeData";

export type KnowledgeDraft = {
    page: KnowledgePage;
    baselineTitle: string;
    baselineBlocks: EditorBlock[];
};

export type DraftPersistenceState = "idle" | "creating" | "persisted";

type NormalizedDraftBlock = {
    type: EditorBlock["type"];
    text: string;
    checked: boolean | null;
    taskId: string | null;
    children: NormalizedDraftBlock[] | null;
};

const normalizeBlock = (block: EditorBlock): NormalizedDraftBlock => ({
    type: block.type,
    text: block.text ?? "",
    checked: block.checked ?? null,
    taskId: block.task?.id ?? null,
    children: block.children?.map(normalizeBlock) ?? null,
});

export const normalizeDraftBlocks = (blocks: EditorBlock[]): string =>
    JSON.stringify(blocks.map(normalizeBlock));

export const createKnowledgeDraft = (
    sourcePageOrId: KnowledgePage | string,
    title?: string,
    blocks?: EditorBlock[],
    category?: KnowledgePage["category"],
    categoryId?: string | null,
    documentType?: KnowledgePage["documentType"],
): KnowledgeDraft => {
    const page: KnowledgePage = typeof sourcePageOrId === "string"
        ? {
            id: sourcePageOrId,
            isPersisted: false,
            categoryId: categoryId ?? null,
            documentType,
            title: title ?? "",
            category: category ?? "guides",
            updated: "today",
            author: "",
            status: "draft",
            tags: [],
            favorite: false,
            needsReview: false,
            blocks: blocks ?? [],
            linkedTaskIds: [],
            linkedDealIds: [],
            backlinks: [],
            comments: [],
            versions: [],
            followed: false,
            archived: false,
        }
        : {
            ...sourcePageOrId,
            isPersisted: false,
        };

    return {
        page,
        baselineTitle: page.title,
        baselineBlocks: page.blocks,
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
