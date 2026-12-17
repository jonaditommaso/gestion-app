import { test, expect } from "@playwright/test";
import { getFavoritesExcludingRecent } from "../../src/features/knowledge/knowledgeListUtils";
import type { KnowledgePage } from "../../src/features/knowledge/mocks/knowledgeData";

const page = (id: string, favorite: boolean): KnowledgePage => ({
    id,
    title: id,
    category: "guides",
    updated: "today",
    author: "Test",
    status: "draft",
    tags: [],
    spaceId: "general",
    favorite,
    needsReview: false,
    blocks: [],
    linkedTaskIds: [],
    backlinks: [],
    comments: [],
    versions: [],
    followed: false,
    archived: false,
});

test("las favoritas excluyen paginas ya presentes en recientes", () => {
    const recent = [page("recent-favorite", true)];
    const pages = [recent[0], page("favorite-only", true), page("not-favorite", false)];

    expect(getFavoritesExcludingRecent(pages, recent, 4).map((item) => item.id))
        .toEqual(["favorite-only"]);
});

test("favoritas devuelve lista vacia si todas estan en recientes", () => {
    const recent = [page("one", true), page("two", true)];
    expect(getFavoritesExcludingRecent(recent, recent, 4)).toEqual([]);
});
