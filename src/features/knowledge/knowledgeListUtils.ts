import type { KnowledgePage } from "./mocks/knowledgeData";

export const getFavoritesExcludingRecent = (
    pages: KnowledgePage[],
    recentPages: KnowledgePage[],
    limit: number,
): KnowledgePage[] => {
    const recentIds = new Set(recentPages.map((page) => page.id));
    return pages
        .filter((page) => page.favorite && !recentIds.has(page.id))
        .slice(0, limit);
};
