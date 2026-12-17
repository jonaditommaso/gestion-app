import { test, expect } from "@playwright/test";
import {
    templatePreviewConfigs,
    templatePreviewTemplateIds,
} from "../../src/features/knowledge/components/TemplatePreviewData";

test.describe("Knowledge — preview de plantillas", () => {
    test("cada plantilla tiene una estructura de preview", () => {
        for (const template of templatePreviewTemplateIds) {
            expect(templatePreviewConfigs[template].icon).toBeTruthy();
            expect(templatePreviewConfigs[template].sections.length).toBeGreaterThan(0);
        }
    });

    test("notas de reunion incluye campos de fecha y asistentes", () => {
        const fieldsSection = templatePreviewConfigs.meeting.sections.find(
            (section) => section.type === "fields",
        );

        expect(fieldsSection).toBeDefined();
        if (fieldsSection?.type === "fields") {
            expect(fieldsSection.fields).toContain("Fecha");
            expect(fieldsSection.fields).toContain("Asistentes");
        }
    });
});
