"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { EditorBlock, KnowledgePage } from "../../mocks/knowledgeData";
import MeetingParticipants from "../../components/MeetingParticipants";
import RichTextArea from "@/components/RichTextArea";

type PageEditorProps = {
    page: KnowledgePage;
    isLoading: boolean;
    onTitleChange: (title: string) => void;
    onBlocksChange: (blocks: EditorBlock[]) => void;
};

const escapeHtml = (value: string): string => value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const blocksToHtml = (blocks: EditorBlock[]): string => {
    if (blocks.length === 1 && blocks[0].type === "paragraph") {
        const text = blocks[0].text ?? "";
        const meetingMarker = 'data-knowledge-document-type="meeting"';
        if (text.includes(meetingMarker)) {
            const markerMatch = text.match(/<div[^>]*data-knowledge-document-type="meeting"[^>]*>([\s\S]*)<\/div>/i);
            if (markerMatch) return markerMatch[1];
        }
        if (/<[a-z][\s\S]*>/i.test(text)) return text;
    }

    const html: string[] = [];

    blocks.forEach((block) => {
        const text = block.text ?? "";

        if (block.type === "h2") html.push(`<h2>${escapeHtml(text)}</h2>`);
        else if (block.type === "h3") html.push(`<h3>${escapeHtml(text)}</h3>`);
        else if (block.type === "bulletedList") html.push(`<ul><li>${escapeHtml(text)}</li></ul>`);
        else if (block.type === "numberedList") html.push(`<ol><li>${escapeHtml(text)}</li></ol>`);
        else if (block.type === "checklist") html.push(`<div>${block.checked ? "&#9745;" : "&#9744;"} ${escapeHtml(text)}</div>`);
        else if (block.type === "quote") html.push(`<blockquote>${escapeHtml(text)}</blockquote>`);
        else if (block.type === "code") html.push(`<pre><code>${escapeHtml(text)}</code></pre>`);
        else if (block.type === "divider") html.push("<hr>");
        else if (block.type === "image") html.push(`<img src="${escapeHtml(text)}" alt="">`);
        else if (block.type === "link") html.push(`<p><a href="${escapeHtml(text)}">${escapeHtml(text)}</a></p>`);
        else html.push(`<p>${/<[a-z][\s\S]*>/i.test(text) ? text : escapeHtml(text)}</p>`);
    });

    return html.join("");
};

const htmlToBlocks = (html: string, documentType: KnowledgePage["documentType"]): EditorBlock[] => {
    const content = documentType === "meeting"
        ? `<div data-knowledge-document-type="meeting">${html}</div>`
        : html;

    return [{
        id: "page-content",
        type: "paragraph",
        text: content,
    }];
};

const PageEditor = ({
    page,
    isLoading,
    onTitleChange,
    onBlocksChange,
}: PageEditorProps) => {
    const t = useTranslations("landing.docs.knowledge");

    if (isLoading) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                <LoaderCircle className="h-5 w-5 animate-spin" />
                <p className="text-[11px]">{t("editor.loading")}</p>
            </div>
        );
    }

    return (
        <article className="mx-auto w-full max-w-[920px] px-6 pb-24 pt-12 sm:px-10 sm:pt-16">
            <div className="mb-8">
                <input
                    aria-label={t("editor.title-label")}
                    value={page.title}
                    onChange={(event) => onTitleChange(event.target.value)}
                    className="w-full border-0 bg-transparent p-0 text-[36px] font-semibold leading-tight tracking-[-0.045em] text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
                />
            </div>
            {page.documentType === "meeting" && <MeetingParticipants page={page} />}
            <RichTextArea
                key={page.id}
                editorId={`knowledge-editor-${page.id}`}
                hideToolbar
                value={blocksToHtml(page.blocks)}
                onChange={(html) => onBlocksChange(htmlToBlocks(html, page.documentType))}
                placeholder={t("editor.write-placeholder")}
                className="border-0 rounded-none shadow-none"
                editorClassName="min-h-[calc(100vh-220px)] max-h-none overflow-y-visible p-0 text-[15px] leading-7 prose-p:my-2 sm:text-base"
            />
        </article>
    );
};

export default PageEditor;
