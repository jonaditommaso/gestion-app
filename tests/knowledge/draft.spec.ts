import { test, expect } from "@playwright/test";
import {
    claimDraftPersistence,
    createKnowledgeDraft,
    hasRealDraftEdit,
    type DraftPersistenceState,
} from "../../src/features/knowledge/draft-state";
import type { EditorBlock } from "../../src/features/knowledge/mocks/knowledgeData";

const blankBlocks: EditorBlock[] = [
    { id: "blank-template-block", type: "paragraph", text: "" },
];

test.describe("Knowledge — borradores", () => {
    test("salir sin editar no solicita la creación", () => {
        const draft = createKnowledgeDraft(
            "draft-1",
            "Sin título",
            blankBlocks,
            "general",
            "guides",
        );
        let createRequests = 0;

        if (hasRealDraftEdit(draft, draft.page.title, draft.page.blocks)) {
            createRequests += 1;
        }

        expect(createRequests).toBe(0);
    });

    test("editar una vez solicita exactamente un documento", () => {
        const draft = createKnowledgeDraft(
            "draft-2",
            "Sin título",
            blankBlocks,
            "general",
            "guides",
        );
        const editedBlocks: EditorBlock[] = [
            { id: "new-editor-id", type: "paragraph", text: "Contenido real" },
        ];
        let state: DraftPersistenceState = "idle";
        let createRequests = 0;

        if (hasRealDraftEdit(draft, draft.page.title, editedBlocks)) {
            const nextState = claimDraftPersistence(state);
            if (nextState) {
                state = nextState;
                createRequests += 1;
            }
        }

        expect(createRequests).toBe(1);
    });

    test("doble click no reclama dos persistencias", () => {
        let state: DraftPersistenceState = "idle";

        const firstClaim = claimDraftPersistence(state);
        if (firstClaim) state = firstClaim;
        const secondClaim = claimDraftPersistence(state);

        expect(firstClaim).toBe("creating");
        expect(secondClaim).toBeNull();
    });
});
