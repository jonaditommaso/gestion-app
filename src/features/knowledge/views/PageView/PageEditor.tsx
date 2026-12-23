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

const childrenToHtml = (children: EditorBlock[] | undefined, deleteLabel: string): string => {
    if (!children || children.length === 0) return "";

    return children.map((child) => {
        if (child.type === "h2") return `<h2>${escapeHtml(child.text ?? "")}</h2>`;
        if (child.type === "h3") return `<h3>${escapeHtml(child.text ?? "")}</h3>`;
        if (child.type === "bulletedList") return `<ul><li>${escapeHtml(child.text ?? "")}${childrenToHtml(child.children, deleteLabel)}</li></ul>`;
        if (child.type === "numberedList") return `<ol><li>${escapeHtml(child.text ?? "")}${childrenToHtml(child.children, deleteLabel)}</li></ol>`;
        if (child.type === "checklist") return `<label data-knowledge-checklist-item="true" class="group/checklist-item flex items-center gap-2 py-1${child.checked ? " opacity-60" : ""}"><input type="checkbox"${child.checked ? " checked" : ""} class="size-4 shrink-0 accent-primary"> <span data-knowledge-checklist-text="true" contenteditable="true" class="min-w-0 flex-1 outline-none${child.checked ? " line-through text-muted-foreground opacity-50" : ""}" style="${child.checked ? "text-decoration: line-through; color: var(--muted-foreground);" : "text-decoration: none;"}">${escapeHtml(child.text ?? "")}</span><button type="button" data-delete-knowledge-checklist-item="true" contenteditable="false" aria-label="${escapeHtml(deleteLabel)}" class="ml-auto flex size-8 shrink-0 items-center justify-center rounded-md text-lg leading-none text-muted-foreground/70 transition-colors hover:bg-muted hover:text-destructive">\u00D7</button></label>`;
        if (child.type === "divider") return "<hr>";
        if (child.type === "image") return `<img src="${escapeHtml(child.text ?? "")}" alt="">`;
        if (child.type === "quote") return `<blockquote>${escapeHtml(child.text ?? "")}</blockquote>`;
        if (child.type === "code") return `<pre><code>${escapeHtml(child.text ?? "")}</code></pre>`;
        return `<p>${escapeHtml(child.text ?? "")}</p>`;
    }).join("");
};

const blocksToHtml = (blocks: EditorBlock[], deleteLabel: string): string => {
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

    blocks.forEach((block, index) => {
        const text = block.text ?? "";

        if (block.type === "h2") html.push(`<h2>${escapeHtml(text)}</h2>`);
        else if (block.type === "h3") html.push(`<h3>${escapeHtml(text)}</h3>`);
        else if (block.type === "bulletedList") html.push(`<ul><li>${escapeHtml(text)}${childrenToHtml(block.children, deleteLabel)}</li></ul>`);
        else if (block.type === "numberedList") html.push(`<ol><li>${escapeHtml(text)}${childrenToHtml(block.children, deleteLabel)}</li></ol>`);
        else if (block.type === "checklist") {
            if (index === 0 || blocks[index - 1]?.type !== "checklist") html.push('<div data-knowledge-checklist="true">');
            html.push(`<label data-knowledge-checklist-item="true" class="group/checklist-item flex items-center gap-2 py-1${block.checked ? " opacity-60" : ""}"><input type="checkbox"${block.checked ? " checked" : ""} class="size-4 shrink-0 accent-primary"> <span data-knowledge-checklist-text="true" contenteditable="true" class="min-w-0 flex-1 outline-none${block.checked ? " line-through text-muted-foreground opacity-50" : ""}" style="${block.checked ? "text-decoration: line-through; color: var(--muted-foreground);" : "text-decoration: none;"}">${escapeHtml(text)}</span><button type="button" data-delete-knowledge-checklist-item="true" contenteditable="false" aria-label="${escapeHtml(deleteLabel)}" class="ml-auto flex size-8 shrink-0 items-center justify-center rounded-md text-lg leading-none text-muted-foreground/70 transition-colors hover:bg-muted hover:text-destructive">\u00D7</button></label>`);
            if (index === blocks.length - 1 || blocks[index + 1]?.type !== "checklist") html.push("</div>");
        }
        else if (block.type === "quote") html.push(`<blockquote>${escapeHtml(text)}</blockquote>`);
        else if (block.type === "code") html.push(`<pre><code>${escapeHtml(text)}</code></pre>`);
        else if (block.type === "divider") html.push("<hr>");
        else if (block.type === "image") html.push(`<img src="${escapeHtml(text)}" alt="">`);
        else if (block.type === "link") html.push(`<p><a href="${escapeHtml(text)}">${escapeHtml(text)}</a></p>`);
        else if (block.type === "linkedTasks") html.push(
            `<div data-linked-task-block="true" data-title="${escapeHtml(block.title ?? "")}" data-empty-title="${escapeHtml(block.emptyTitle ?? "")}" data-description="${escapeHtml(block.description ?? "")}" data-create-label="${escapeHtml(block.createLabel ?? "")}" data-link-label="${escapeHtml(block.linkLabel ?? "")}" contenteditable="false" class="my-6 rounded-xl border border-border bg-muted/30 p-4"><p class="font-semibold">${escapeHtml(block.title ?? block.text ?? "")}</p><p class="mt-2 text-sm text-muted-foreground">${escapeHtml(block.description ?? "")}</p></div>`
        );
        else html.push(`<p>${/<[a-z][\s\S]*>/i.test(text) ? text : escapeHtml(text)}</p>`);
    });

    return html.join("");
};

const htmlToBlocks = (html: string, documentType: KnowledgePage["documentType"]): EditorBlock[] => {
    const container = document.createElement("div");
    container.innerHTML = html;
    const blocks: EditorBlock[] = [];
    let blockIndex = 0;

    container.childNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        const id = `block-${Date.now()}-${blockIndex++}`;

        if (node.matches("h2")) blocks.push({ id, type: "h2", text: node.textContent ?? "" });
        else if (node.matches("h3")) blocks.push({ id, type: "h3", text: node.textContent ?? "" });
        else if (node.matches("blockquote")) blocks.push({ id, type: "quote", text: node.textContent ?? "" });
        else if (node.matches("pre")) blocks.push({ id, type: "code", text: node.textContent ?? "" });
        else if (node.matches("hr")) blocks.push({ id, type: "divider" });
        else if (node.matches("img")) blocks.push({ id, type: "image", text: node.getAttribute("src") ?? "" });
        else if (node.matches("[data-knowledge-checklist]")) {
            node.querySelectorAll<HTMLInputElement>("input[type='checkbox']").forEach((checkbox) => {
                const label = checkbox.closest("label");
                blocks.push({
                    id: `block-${Date.now()}-${blockIndex++}`,
                    type: "checklist",
                    checked: checkbox.checked,
                    text: (label?.querySelector("span")?.textContent ?? label?.textContent ?? "").replace(/\u200B/g, "").trim(),
                });
            });
        } else if (node.matches("[data-linked-task-block]")) {
            blocks.push({
                id,
                type: "linkedTasks",
                text: node.dataset.title ?? "",
                title: node.dataset.title,
                emptyTitle: node.dataset.emptyTitle,
                description: node.dataset.description,
                createLabel: node.dataset.createLabel,
                linkLabel: node.dataset.linkLabel,
            });
        } else if (node.matches("ul")) {
            node.querySelectorAll(":scope > li").forEach((item) => {
                blocks.push({ id: `block-${Date.now()}-${blockIndex++}`, type: "bulletedList", text: item.textContent ?? "" });
            });
        } else if (node.matches("ol")) {
            node.querySelectorAll(":scope > li").forEach((item) => {
                blocks.push({ id: `block-${Date.now()}-${blockIndex++}`, type: "numberedList", text: item.textContent ?? "" });
            });
        } else if (node.matches("table")) {
            blocks.push({ id, type: "table", text: node.textContent ?? "" });
        } else if (node.matches("div")) {
            const checklist = node.querySelectorAll<HTMLInputElement>("input[type='checkbox']");
            if (checklist.length > 0) {
                checklist.forEach((checkbox) => {
                    const label = checkbox.closest("label");
                    blocks.push({
                        id: `block-${Date.now()}-${blockIndex++}`,
                        type: "checklist",
                        checked: checkbox.checked,
                        text: (label?.querySelector("span")?.textContent ?? label?.textContent ?? "").replace(/\u200B/g, "").trim(),
                    });
                });
            } else if (node.innerHTML.trim()) {
                blocks.push({ id, type: "paragraph", text: node.innerHTML });
            }
        } else {
            blocks.push({ id, type: "paragraph", text: node.innerHTML });
        }
    });

    if (blocks.length === 0) {
        blocks.push({ id: "page-content", type: "paragraph", text: "" });
    }

    if (documentType === "meeting") {
        return [{
            id: "page-content",
            type: "paragraph",
            text: `<div data-knowledge-document-type="meeting">${html}</div>`,
        }];
    }

    return blocks;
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
                showChecklist
                value={blocksToHtml(page.blocks, t("delete-checklist-item"))}
                onChange={(html) => onBlocksChange(htmlToBlocks(html, page.documentType))}
                placeholder={t("editor.write-placeholder")}
                className="border-0 rounded-none shadow-none"
                editorClassName="min-h-[calc(100vh-220px)] max-h-none overflow-y-visible p-0 text-[15px] leading-7 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:leading-tight [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-base [&_h3]:font-semibold [&_p]:my-2 [&_ul]:my-3 [&_ol]:my-3 [&_blockquote]:my-4 [&_input[type=checkbox]]:cursor-pointer sm:text-base"
            />
        </article>
    );
};

export default PageEditor;
