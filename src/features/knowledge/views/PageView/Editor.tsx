"use client";

import { useMemo } from "react";
import { BubbleMenu, EditorContent, ReactRenderer, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Mention from "@tiptap/extension-mention";
import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Image from "@tiptap/extension-image";
import { Extension, Node, mergeAttributes, type Editor as TiptapEditor } from "@tiptap/core";
import { Suggestion, type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import tippy, { type Instance } from "tippy.js";
import { Bold, Code2, Italic, Link2, ListTodo } from "lucide-react";
import { useTranslations } from "next-intl";
import type { EditorBlock, KnowledgePage } from "../../mocks/knowledgeData";
import { mentionSuggestions } from "../../mocks/knowledgeData";
import SlashMenu, { type SlashItem, type SlashMenuHandle } from "./SlashMenu";
import MentionList, { type MentionItem, type MentionListHandle } from "./MentionList";

type EditorProps = {
    page: KnowledgePage;
    onBlocksChange: (blocks: EditorBlock[]) => void;
};

type SlashMenuProps = SuggestionProps<SlashItem, SlashItem>;
type MentionListProps = SuggestionProps<MentionItem, MentionNodeAttrs>;

const MockBlock = Node.create({
    name: "mockBlock",
    group: "block",
    atom: true,
    addAttributes() {
        return {
            kind: { default: "task" },
            text: { default: "" },
            tone: { default: "info" },
            title: { default: "" },
            emptyTitle: { default: "" },
            description: { default: "" },
            createLabel: { default: "" },
            linkLabel: { default: "" },
        };
    },
    parseHTML() {
        return [{
            tag: "div[data-mock-block]",
            getAttrs: (element) => {
                const node = element as HTMLElement;
                return {
                    kind: node.dataset.mockBlock ?? "task",
                    text: node.dataset.text ?? node.textContent ?? "",
                    tone: node.dataset.tone ?? "info",
                    title: node.dataset.title ?? "",
                    emptyTitle: node.dataset.emptyTitle ?? "",
                    description: node.dataset.description ?? "",
                    createLabel: node.dataset.createLabel ?? "",
                    linkLabel: node.dataset.linkLabel ?? "",
                };
            },
        }];
    },
    renderHTML({ HTMLAttributes }) {
        const kind = String(HTMLAttributes.kind ?? "task");
        const text = String(HTMLAttributes.text ?? "");
        const tone = String(HTMLAttributes.tone ?? "info");
        if (kind === "linkedTasks") {
            const title = String(HTMLAttributes.title ?? "");
            const emptyTitle = String(HTMLAttributes.emptyTitle ?? "");
            const description = String(HTMLAttributes.description ?? "");
            const createLabel = String(HTMLAttributes.createLabel ?? "");
            const linkLabel = String(HTMLAttributes.linkLabel ?? "");
            return ["div", mergeAttributes(HTMLAttributes, {
                "data-mock-block": kind,
                "data-text": text,
                "data-title": title,
                "data-empty-title": emptyTitle,
                "data-description": description,
                "data-create-label": createLabel,
                "data-link-label": linkLabel,
                contenteditable: "false",
                class: "knowledge-mock-block knowledge-linked-tasks",
            }), [
                "div",
                { class: "knowledge-linked-tasks-header" },
                [
                    "p",
                    { class: "knowledge-linked-tasks-title" },
                    title,
                ],
                [
                    "span",
                    { class: "knowledge-linked-tasks-count" },
                    text,
                ],
            ], [
                "div",
                { class: "knowledge-linked-tasks-empty" },
                [
                    "div",
                    { class: "knowledge-linked-tasks-icon", "aria-hidden": "true" },
                    "▣",
                ],
                [
                    "p",
                    { class: "knowledge-linked-tasks-empty-title" },
                    emptyTitle,
                ],
                [
                    "p",
                    { class: "knowledge-linked-tasks-description" },
                    description,
                ],
                [
                    "div",
                    { class: "knowledge-linked-tasks-actions" },
                    [
                        "button",
                        { type: "button", class: "knowledge-linked-tasks-create", "data-linked-task-action": "create" },
                        createLabel,
                    ],
                    [
                        "button",
                        { type: "button", class: "knowledge-linked-tasks-link", "data-linked-task-action": "link" },
                        linkLabel,
                    ],
                ],
            ]];
        }
        return ["div", mergeAttributes(HTMLAttributes, {
            "data-mock-block": kind,
            "data-tone": tone,
            class: `knowledge-mock-block knowledge-mock-${kind}`,
        }), text];
    },
});

const createSlashSuggestionRenderer = () => {
    let reactRenderer: ReactRenderer<SlashMenuHandle, SlashMenuProps> | null = null;
    let popup: Instance | null = null;

    return {
        onStart(props: SlashMenuProps) {
            reactRenderer = new ReactRenderer(SlashMenu, {
                props,
                editor: props.editor,
            });
            popup = tippy(document.body, {
                getReferenceClientRect: () => props.clientRect?.() ?? new DOMRect(),
                appendTo: () => document.body,
                content: reactRenderer.element,
                showOnCreate: true,
                interactive: true,
                trigger: "manual",
                placement: "bottom-start",
                maxWidth: "none",
            });
        },
        onUpdate(props: SlashMenuProps) {
            reactRenderer?.updateProps(props);
            popup?.setProps({ getReferenceClientRect: () => props.clientRect?.() ?? new DOMRect() });
        },
        onKeyDown(props: SuggestionKeyDownProps) {
            return reactRenderer?.ref?.onKeyDown(props) ?? false;
        },
        onExit() {
            popup?.destroy();
            reactRenderer?.destroy();
            popup = null;
            reactRenderer = null;
        },
    };
};

const createMentionSuggestionRenderer = () => {
    let reactRenderer: ReactRenderer<MentionListHandle, MentionListProps> | null = null;
    let popup: Instance | null = null;

    return {
        onStart(props: MentionListProps) {
            reactRenderer = new ReactRenderer(MentionList, {
                props,
                editor: props.editor,
            });
            popup = tippy(document.body, {
                getReferenceClientRect: () => props.clientRect?.() ?? new DOMRect(),
                appendTo: () => document.body,
                content: reactRenderer.element,
                showOnCreate: true,
                interactive: true,
                trigger: "manual",
                placement: "bottom-start",
                maxWidth: "none",
            });
        },
        onUpdate(props: MentionListProps) {
            reactRenderer?.updateProps(props);
            popup?.setProps({ getReferenceClientRect: () => props.clientRect?.() ?? new DOMRect() });
        },
        onKeyDown(props: SuggestionKeyDownProps) {
            return reactRenderer?.ref?.onKeyDown(props) ?? false;
        },
        onExit() {
            popup?.destroy();
            reactRenderer?.destroy();
            popup = null;
            reactRenderer = null;
        },
    };
};

const executeSlashCommand = (editor: TiptapEditor, range: { from: number; to: number }, command: string) => {
    editor.chain().focus().deleteRange(range).run();
    if (command === "paragraph") editor.chain().focus().setParagraph().run();
    if (command === "h2") editor.chain().focus().toggleHeading({ level: 2 }).run();
    if (command === "h3") editor.chain().focus().toggleHeading({ level: 3 }).run();
    if (command === "bulletedList") editor.chain().focus().toggleBulletList().run();
    if (command === "numberedList") editor.chain().focus().toggleOrderedList().run();
    if (command === "checklist") editor.chain().focus().toggleTaskList().run();
    if (command === "quote") editor.chain().focus().toggleBlockquote().run();
    if (command === "code") editor.chain().focus().toggleCodeBlock().run();
    if (command === "divider") editor.chain().focus().setHorizontalRule().run();
    if (command === "table") editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
    if (command === "image") editor.chain().focus().setImage({ src: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='960' height='360'%3E%3Crect width='100%25' height='100%25' fill='%23eef3eb'/%3E%3Cpath d='M0 290L260 120L430 250L610 90L960 320V360H0Z' fill='%23bfd0ba'/%3E%3C/svg%3E" }).run();
    if (command === "link") editor.chain().focus().insertContent({
        type: "text",
        marks: [{ type: "link", attrs: { href: "https://" } }],
        text: "https://",
    }).run();
    if (command === "task") editor.chain().focus().insertContent({ type: "mockBlock", attrs: { kind: "task", text: "Nueva tarea" } }).run();
    if (command === "kanban") editor.chain().focus().insertContent({ type: "mockBlock", attrs: { kind: "kanban", text: "Tablero filtrado" } }).run();
    if (command.startsWith("callout")) {
        const tone = command === "callout-warning" ? "warning" : command === "callout-success" ? "success" : "info";
        editor.chain().focus().insertContent({ type: "mockBlock", attrs: { kind: "callout", tone, text: "Información importante" } }).run();
    }
};

const escapeHtml = (value: string) => value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const bulletChildrenToHtml = (block: EditorBlock): string => {
    const children = block.children ?? [];
    if (children.length === 0) return "";

    const nestedBullets = children.filter((child) => child.type === "bulletedList");
    const nestedNumbered = children.filter((child) => child.type === "numberedList");
    const otherChildren = children.filter((child) => child.type !== "bulletedList" && child.type !== "numberedList");
    const nestedListHtml = nestedBullets.length > 0
        ? `<ul>${nestedBullets.map((child) => `<li><p>${escapeHtml(child.text ?? "")}</p>${bulletChildrenToHtml(child)}</li>`).join("")}</ul>`
        : "";
    const nestedNumberedHtml = nestedNumbered.length > 0
        ? `<ol>${nestedNumbered.map((child) => `<li><p>${escapeHtml(child.text ?? "")}</p>${bulletChildrenToHtml(child)}</li>`).join("")}</ol>`
        : "";
    const otherHtml = otherChildren.map((child) => {
        const text = escapeHtml(child.text ?? "");
        if (child.type === "h2") return `<h2>${text}</h2>`;
        if (child.type === "h3") return `<h3>${text}</h3>`;
        if (child.type === "quote") return `<blockquote><p>${text}</p></blockquote>`;
        if (child.type === "code") return `<pre><code>${text}</code></pre>`;
        if (child.type === "image") return `<img src="${text}">`;
        if (child.type === "link") return `<p><a href="${text || "https://"}">${text || "https://"}</a></p>`;
        if (child.type === "divider") return "<hr>";
        return `<p>${text}</p>`;
    }).join("");

    return nestedListHtml + nestedNumberedHtml + otherHtml;
};

const blocksToHtml = (blocks: EditorBlock[]) => {
    const html: string[] = [];

    for (let index = 0; index < blocks.length; index += 1) {
        const block = blocks[index];
        const text = escapeHtml(block.text ?? "");

        if (block.type === "checklist") {
            const items: string[] = [];
            while (index < blocks.length && blocks[index].type === "checklist") {
                const item = blocks[index];
                items.push(`<li data-type="taskItem" data-checked="${item.checked ? "true" : "false"}"><label contenteditable="false"><input type="checkbox"${item.checked ? " checked" : ""}></label><div contenteditable="true"><p>${escapeHtml(item.text ?? "")}</p></div></li>`);
                index += 1;
            }
            index -= 1;
            html.push(`<ul data-type="taskList">${items.join("")}</ul>`);
            continue;
        }
        if (block.type === "h2") html.push(`<h2>${text}</h2>`);
        else if (block.type === "h3") html.push(`<h3>${text}</h3>`);
        else if (block.type === "bulletedList") html.push(`<ul><li><p>${text}</p>${bulletChildrenToHtml(block)}</li></ul>`);
        else if (block.type === "numberedList") {
            const items: string[] = [];
            while (index < blocks.length && blocks[index].type === "numberedList") {
                const item = blocks[index];
                items.push(`<li><p>${escapeHtml(item.text ?? "")}</p>${bulletChildrenToHtml(item)}</li>`);
                index += 1;
            }
            index -= 1;
            html.push(`<ol>${items.join("")}</ol>`);
        }
        else if (block.type === "quote") html.push(`<blockquote><p>${text}</p></blockquote>`);
        else if (block.type === "code") html.push(`<pre><code>${text}</code></pre>`);
        else if (block.type === "divider") html.push("<hr>");
        else if (block.type === "table") html.push("<table><tbody><tr><th><p>Proyecto</p></th><th><p>Responsable</p></th><th><p>Estado</p></th></tr><tr><td><p>Proyecto actual</p></td><td><p>Equipo</p></td><td><p>En curso</p></td></tr></tbody></table>");
        else if (block.type === "image") html.push("<img src=\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='960' height='360'%3E%3Crect width='100%25' height='100%25' fill='%23eef3eb'/%3E%3Cpath d='M0 290L260 120L430 250L610 90L960 320V360H0Z' fill='%23bfd0ba'/%3E%3C/svg%3E\">");
        else if (block.type === "link") html.push(`<p><a href="${text || "https://"}">${text || "https://"}</a></p>`);
        else if (block.type === "task") html.push(`<div data-mock-block="task" data-text="${text}">${text}</div>`);
        else if (block.type === "kanban") html.push(`<div data-mock-block="kanban" data-text="${text}">${text}</div>`);
        else if (block.type === "linkedTasks") {
            html.push(
                `<div data-mock-block="linkedTasks" data-text="${text}" data-title="${escapeHtml(block.title ?? "")}" data-empty-title="${escapeHtml(block.emptyTitle ?? "")}" data-description="${escapeHtml(block.description ?? "")}" data-create-label="${escapeHtml(block.createLabel ?? "")}" data-link-label="${escapeHtml(block.linkLabel ?? "")}"></div>`
            );
        }
        else if (block.type === "callout") {
            const [tone, ...rest] = (block.text ?? "info").split(" · ");
            html.push(`<div data-mock-block="callout" data-tone="${escapeHtml(tone)}" data-text="${escapeHtml(rest.join(" · "))}">${escapeHtml(rest.join(" · "))}</div>`);
        } else html.push(`<p>${text}</p>`);
    }

    return html.join("");
};

const htmlToBlocks = (html: string): EditorBlock[] => {
    const container = document.createElement("div");
    container.innerHTML = html;
    const blocks: EditorBlock[] = [];
    const add = (type: EditorBlock["type"], text = "", checked?: boolean) => {
        blocks.push({ id: `block-${Date.now()}-${blocks.length}`, type, text, ...(checked === undefined ? {} : { checked }) });
    };
    const readNestedBulletChildren = (list: HTMLElement): EditorBlock[] => (
        Array.from(list.children).filter((child) => child instanceof HTMLElement && child.matches("li")).map((item, itemPosition) => {
            const listItem = item as HTMLElement;
            const nestedBlock: EditorBlock = {
                id: `block-${Date.now()}-${blocks.length}-${itemPosition}`,
                type: "bulletedList",
                text: Array.from(listItem.children)
                    .filter((child) => child.matches("p"))
                    .map((child) => child.textContent ?? "")
                    .join("\n"),
                children: [],
            };
            const nestedChildren: EditorBlock[] = [];

            listItem.querySelectorAll(":scope > ul, :scope > ol").forEach((nestedList) => {
                if (!(nestedList instanceof HTMLElement)) return;
                nestedChildren.push(...readNestedBulletChildren(nestedList));
            });

            listItem.querySelectorAll(":scope > p").forEach((paragraph, index) => {
                if (index === 0) return;
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "paragraph",
                    text: paragraph.textContent ?? "",
                });
            });

            listItem.querySelectorAll(":scope > img").forEach((image) => {
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "image",
                    text: image.getAttribute("src") ?? "",
                });
            });

            listItem.querySelectorAll(":scope > blockquote").forEach((quote) => {
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "quote",
                    text: quote.textContent ?? "",
                });
            });

            nestedBlock.children = nestedChildren.length > 0 ? nestedChildren : undefined;
            return nestedBlock;
        })
    );
    const readNestedNumberedChildren = (list: HTMLElement): EditorBlock[] => (
        Array.from(list.children).filter((child) => child instanceof HTMLElement && child.matches("li")).map((item, itemPosition) => {
            const listItem = item as HTMLElement;
            const nestedBlock: EditorBlock = {
                id: `block-${Date.now()}-${blocks.length}-${itemPosition}`,
                type: "numberedList",
                text: Array.from(listItem.children)
                    .filter((child) => child.matches("p"))
                    .map((child) => child.textContent ?? "")
                    .join("\n"),
                children: [],
            };
            const nestedChildren: EditorBlock[] = [];

            listItem.querySelectorAll(":scope > ul").forEach((nestedList) => {
                if (nestedList instanceof HTMLElement) nestedChildren.push(...readNestedBulletChildren(nestedList));
            });
            listItem.querySelectorAll(":scope > ol").forEach((nestedList) => {
                if (nestedList instanceof HTMLElement) nestedChildren.push(...readNestedNumberedChildren(nestedList));
            });
            listItem.querySelectorAll(":scope > p").forEach((paragraph, index) => {
                if (index === 0) return;
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "paragraph",
                    text: paragraph.textContent ?? "",
                });
            });
            listItem.querySelectorAll(":scope > img").forEach((image) => {
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "image",
                    text: image.getAttribute("src") ?? "",
                });
            });
            listItem.querySelectorAll(":scope > a").forEach((link) => {
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "link",
                    text: link.getAttribute("href") ?? "",
                });
            });
            listItem.querySelectorAll(":scope > blockquote").forEach((quote) => {
                nestedChildren.push({
                    id: `block-${Date.now()}-${blocks.length}-${nestedChildren.length}`,
                    type: "quote",
                    text: quote.textContent ?? "",
                });
            });

            nestedBlock.children = nestedChildren.length > 0 ? nestedChildren : undefined;
            return nestedBlock;
        })
    );

    container.childNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches("h2")) add("h2", node.textContent ?? "");
        else if (node.matches("h3")) add("h3", node.textContent ?? "");
        else if (node.matches("blockquote")) add("quote", node.textContent ?? "");
        else if (node.matches("pre")) add("code", node.textContent ?? "");
        else if (node.matches("hr")) add("divider");
        else if (node.matches("table")) add("table", node.textContent ?? "");
        else if (node.matches("img")) add("image", node.getAttribute("src") ?? "");
        else if (node.matches("div[data-mock-block]")) {
            const kind = node.dataset.mockBlock;
            if (kind === "task") add("task", node.textContent ?? "");
            else if (kind === "kanban") add("kanban", node.textContent ?? "");
            else if (kind === "linkedTasks") {
                blocks.push({
                    id: `block-${Date.now()}-${blocks.length}`,
                    type: "linkedTasks",
                    text: node.dataset.text ?? "",
                    title: node.dataset.title ?? "",
                    emptyTitle: node.dataset.emptyTitle ?? "",
                    description: node.dataset.description ?? "",
                    createLabel: node.dataset.createLabel ?? "",
                    linkLabel: node.dataset.linkLabel ?? "",
                });
            }
            else if (kind === "callout") add("callout", `${node.dataset.tone ?? "info"} · ${node.textContent ?? ""}`);
        } else if (node.matches("ul[data-type='taskList']")) {
            node.querySelectorAll("li").forEach((item) => add("checklist", item.textContent ?? "", item.dataset.checked === "true"));
        } else if (node.matches("ul")) {
            readNestedBulletChildren(node).forEach((item) => blocks.push(item));
        } else if (node.matches("ol")) {
            readNestedNumberedChildren(node).forEach((item) => blocks.push(item));
        } else add("paragraph", node.textContent ?? "");
    });
    return blocks;
};

const Editor = ({ page, onBlocksChange }: EditorProps) => {
    const t = useTranslations("landing.docs.knowledge");
    const slashItems = useMemo<SlashItem[]>(() => [
        { id: "paragraph", label: t("editor.commands.paragraph"), description: t("editor.command-description.paragraph") },
        { id: "h2", label: t("editor.commands.h2"), description: t("editor.command-description.h2") },
        { id: "h3", label: t("editor.commands.h3"), description: t("editor.command-description.h3") },
        { id: "bulletedList", label: t("editor.commands.bulletedList"), description: t("editor.command-description.list") },
        { id: "numberedList", label: t("editor.commands.numberedList"), description: t("editor.command-description.list") },
        { id: "checklist", label: t("editor.commands.checklist"), description: t("editor.command-description.checklist") },
        { id: "quote", label: t("editor.commands.quote"), description: t("editor.command-description.quote") },
        { id: "code", label: t("editor.commands.code"), description: t("editor.command-description.code") },
        { id: "divider", label: t("editor.commands.divider"), description: t("editor.command-description.divider") },
        { id: "table", label: t("editor.commands.table"), description: t("editor.command-description.table") },
        { id: "image", label: t("editor.commands.image"), description: t("editor.command-description.image") },
        { id: "link", label: t("editor.commands.link"), description: t("editor.command-description.link") },
        { id: "task", label: t("editor.commands.task"), description: t("editor.command-description.task") },
        { id: "kanban", label: t("editor.commands.kanban"), description: t("editor.command-description.kanban") },
        { id: "callout-info", label: t("editor.commands.callout-info"), description: t("editor.command-description.callout") },
        { id: "callout-warning", label: t("editor.commands.callout-warning"), description: t("editor.command-description.callout") },
        { id: "callout-success", label: t("editor.commands.callout-success"), description: t("editor.command-description.callout") },
    ], [t]);

    const mentionItems = useMemo<MentionItem[]>(() => mentionSuggestions
        .filter((item) => item.type === "person" || item.type === "page" || item.type === "task")
        .map((item) => ({ id: `${item.type}-${item.label}`, label: item.label, detail: t(`editor.mention-types.${item.type}`) })), [t]);

    const slashSuggestion = useMemo(() => ({
        items: ({ query }: { query: string }) => slashItems.filter((item) => item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase())),
        command: ({ editor, range, props }: { editor: TiptapEditor; range: { from: number; to: number }; props: SlashItem }) => executeSlashCommand(editor, range, props.id),
        render: createSlashSuggestionRenderer,
    }), [slashItems]);

    const mentionSuggestion = useMemo(() => ({
        items: ({ query }: { query: string }) => mentionItems.filter((item) => item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase())),
        command: ({ editor, range, props }: { editor: TiptapEditor; range: { from: number; to: number }; props: MentionNodeAttrs }) => {
            editor.chain().focus().deleteRange(range).insertContent({ type: "mention", attrs: { id: props.id, label: props.label } }).run();
        },
        render: createMentionSuggestionRenderer,
    }), [mentionItems]);

    const SlashCommand = useMemo(() => Extension.create({
        name: "slashCommand",
        addProseMirrorPlugins() {
            return [Suggestion({ editor: this.editor, ...slashSuggestion })];
        },
    }), [slashSuggestion]);

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({ heading: { levels: [2, 3] } }),
            Link.configure({ openOnClick: false }),
            Placeholder.configure({ placeholder: t("editor.write-placeholder") }),
            Table.configure({ resizable: true }),
            TableRow,
            TableHeader,
            TableCell,
            TaskList,
            TaskItem.configure({ nested: true }),
            Image,
            Mention.configure({ suggestion: mentionSuggestion }),
            MockBlock,
            SlashCommand,
        ],
        content: blocksToHtml(page.blocks),
        editorProps: { attributes: { class: "knowledge-editor-content" } },
        onUpdate: ({ editor: currentEditor }) => onBlocksChange(htmlToBlocks(currentEditor.getHTML())),
    });

    if (!editor) return null;

    const insertTaskFromSelection = () => {
        const { from, to } = editor.state.selection;
        const text = editor.state.doc.textBetween(from, to, " ").trim();
        editor.chain().focus().deleteSelection().insertContent({ type: "mockBlock", attrs: { kind: "task", text: text || t("editor.task-placeholder") } }).run();
    };

    return (
        <>
            <BubbleMenu editor={editor} tippyOptions={{ duration: 100 }} shouldShow={({ state }) => !state.selection.empty}>
                <div className="flex items-center gap-0.5 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-[0_10px_28px_rgba(27,54,39,0.14)]">
                    <ToolbarButton active={editor.isActive("bold")} label={t("editor.toolbar.bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-3.5 w-3.5" /></ToolbarButton>
                    <ToolbarButton active={editor.isActive("italic")} label={t("editor.toolbar.italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-3.5 w-3.5" /></ToolbarButton>
                    <ToolbarButton active={editor.isActive("code")} label={t("editor.toolbar.code")} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 className="h-3.5 w-3.5" /></ToolbarButton>
                    <ToolbarButton active={editor.isActive("link")} label={t("editor.toolbar.link")} onClick={() => {
                        const href = window.prompt(t("editor.link-url"));
                        if (href) editor.chain().focus().toggleLink({ href }).run();
                    }}><Link2 className="h-3.5 w-3.5" /></ToolbarButton>
                    <button type="button" onClick={insertTaskFromSelection} className="ml-1 flex h-7 items-center gap-1.5 rounded-lg px-2 text-[9px] font-semibold text-foreground hover:bg-accent">
                        <ListTodo className="h-3.5 w-3.5" />
                        {t("editor.convert-task")}
                    </button>
                </div>
            </BubbleMenu>
            <EditorContent editor={editor} />
            <style jsx global>{`
                .knowledge-editor-content { min-height: 260px; outline: none; color: hsl(var(--foreground)); font-size: 16px; line-height: 1.7; }
                .knowledge-editor-content p { margin: 0 0 0.9em; }
                .knowledge-editor-content h2 { margin: 1.45em 0 0.55em; font-size: 24px; line-height: 1.35; font-weight: 650; letter-spacing: -0.025em; }
                .knowledge-editor-content h3 { margin: 1.25em 0 0.45em; font-size: 18px; line-height: 1.4; font-weight: 650; }
                .knowledge-editor-content ul, .knowledge-editor-content ol { padding-left: 1.35em; margin: 0.65em 0 1em; }
                .knowledge-editor-content ul:not([data-type='taskList']) { list-style-type: disc; }
                .knowledge-editor-content ul:not([data-type='taskList']) ul { list-style-type: circle; }
                .knowledge-editor-content ul:not([data-type='taskList']) ul ul { list-style-type: square; }
                .knowledge-editor-content ul[data-type='taskList'] { list-style: none; padding-left: 0; }
                .knowledge-editor-content li[data-type='taskItem'] { display: grid; grid-template-columns: 1.15em minmax(0, 1fr); align-items: start; column-gap: 0.55em; list-style: none; min-height: 1.7em; }
                .knowledge-editor-content li[data-type='taskItem'] > label { display: flex; align-items: center; justify-content: flex-start; width: 1.15em; height: 1.7em; margin: 0; user-select: none; }
                .knowledge-editor-content li[data-type='taskItem'] > label input { width: 0.95em; height: 0.95em; margin: 0; cursor: pointer; }
                .knowledge-editor-content li[data-type='taskItem'] > div { min-width: 0; width: 100%; cursor: text; }
                .knowledge-editor-content li[data-type='taskItem'] > div > p { min-height: 1.7em; margin: 0; width: 100%; cursor: text; }
                .knowledge-editor-content blockquote { border-left: 3px solid hsl(var(--border)); padding-left: 1em; color: hsl(var(--muted-foreground)); font-style: italic; }
                .knowledge-editor-content pre { border-radius: 12px; background: #1d3025; color: #e7f1e5; padding: 1em; overflow-x: auto; }
                .knowledge-editor-content table { width: 100%; border-collapse: collapse; margin: 1em 0; }
                .knowledge-editor-content th, .knowledge-editor-content td { border: 1px solid hsl(var(--border)); padding: 0.55em 0.7em; }
                .knowledge-editor-content img { max-width: 100%; border-radius: 12px; }
                .knowledge-editor-content [data-type='mention'] { border-radius: 999px; background: hsl(var(--muted)); padding: 0.12em 0.45em; color: hsl(var(--foreground)); font-weight: 600; }
                .knowledge-editor-content .knowledge-mock-block { margin: 1em 0; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--muted)); padding: 0.85em 1em; color: hsl(var(--foreground)); }
                .knowledge-editor-content .knowledge-mock-kanban { background: hsl(var(--secondary)); border-color: hsl(var(--border)); }
                .knowledge-editor-content .knowledge-linked-tasks { overflow: hidden; border-radius: 14px; background: hsl(var(--card)); padding: 0; }
                .knowledge-linked-tasks-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid hsl(var(--border)); padding: 0.85em 1em; }
                .knowledge-linked-tasks-title { margin: 0; font-size: 13px; font-weight: 700; }
                .knowledge-linked-tasks-count { border-radius: 999px; background: hsl(var(--muted)); padding: 0.25em 0.65em; color: hsl(var(--muted-foreground)); font-size: 10px; font-weight: 650; }
                .knowledge-linked-tasks-empty { display: flex; min-height: 150px; flex-direction: column; align-items: center; justify-content: center; padding: 1.25em; text-align: center; }
                .knowledge-linked-tasks-icon { display: flex; width: 42px; height: 42px; align-items: center; justify-content: center; margin-bottom: 0.75em; border-radius: 10px; border: 1px solid hsl(var(--border)); background: hsl(var(--muted)); color: hsl(var(--muted-foreground)); font-size: 20px; }
                .knowledge-linked-tasks-empty-title { margin: 0 0 0.2em; font-size: 14px; font-weight: 700; }
                .knowledge-linked-tasks-description { max-width: 440px; margin: 0 0 1em; color: hsl(var(--muted-foreground)); font-size: 12px; line-height: 1.5; }
                .knowledge-linked-tasks-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.55em; }
                .knowledge-linked-tasks-actions button { border-radius: 999px; padding: 0.55em 0.9em; font-size: 11px; font-weight: 700; cursor: pointer; }
                .knowledge-linked-tasks-create { border: 1px solid hsl(var(--foreground)); background: hsl(var(--foreground)); color: hsl(var(--background)); }
                .knowledge-linked-tasks-link { border: 1px solid hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); }
                .knowledge-editor-content .knowledge-mock-callout[data-tone='warning'], .knowledge-editor-content .knowledge-mock-callout[data-tone='success'] { background: hsl(var(--muted)); border-color: hsl(var(--border)); color: hsl(var(--foreground)); }
            `}</style>
        </>
    );
};

type ToolbarButtonProps = {
    active: boolean;
    label: string;
    onClick: () => void;
    children: React.ReactNode;
};

const ToolbarButton = ({ active, label, onClick, children }: ToolbarButtonProps) => (
    <button type="button" aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className={`flex h-7 w-7 items-center justify-center rounded-lg ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}>
        {children}
    </button>
);

export default Editor;
