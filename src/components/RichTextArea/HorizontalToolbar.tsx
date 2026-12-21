"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Separator } from "@/components/ui/separator";
import TextFormatting from "./TextFormatting";
import ListActions from "./ListActions";
import MediaActions from "./MediaActions";
import LinkDialog from "./LinkDialog";
import MentionDialog from "./MentionDialog";
import DriveFileButton from "./DriveFileButton";

type HorizontalToolbarProps = {
    editorId: string;
    memberOptions?: { id: string; name: string }[];
    onImageUpload?: (file: File) => Promise<string>;
};

const HorizontalToolbar = ({
    editorId,
    memberOptions = [],
    onImageUpload,
}: HorizontalToolbarProps) => {
    const [activeFormats, setActiveFormats] = useState({
        bold: false,
        italic: false,
        underline: false,
        code: false,
    });
    const [currentColor, setCurrentColor] = useState("default");

    const getEditor = (): HTMLDivElement | null =>
        document.querySelector<HTMLDivElement>(`[data-rich-text-editor="${editorId}"]`);

    const notifyEditor = () => {
        getEditor()?.dispatchEvent(new Event("input", { bubbles: true }));
    };

    const checkActiveFormats = () => {
        const selection = window.getSelection();
        let isCode = false;
        let detectedColor = "default";

        if (selection && selection.rangeCount > 0) {
            let node = selection.anchorNode;
            while (node && node !== getEditor()) {
                if (node.nodeName === "CODE") isCode = true;
                if (node instanceof HTMLElement) {
                    if (node.nodeName === "FONT" && node.hasAttribute("color")) {
                        detectedColor = node.getAttribute("color")?.toLowerCase() ?? "default";
                    } else if (node.style.color) {
                        detectedColor = node.style.color.startsWith("#")
                            ? node.style.color.toLowerCase()
                            : detectedColor;
                    }
                }
                node = node.parentNode;
            }
        }

        setCurrentColor(detectedColor);
        setActiveFormats({
            bold: document.queryCommandState("bold"),
            italic: document.queryCommandState("italic"),
            underline: document.queryCommandState("underline"),
            code: isCode,
        });
    };

    useEffect(() => {
        document.addEventListener("selectionchange", checkActiveFormats);
        return () => document.removeEventListener("selectionchange", checkActiveFormats);
    }, []);

    const applyFormat = (command: string, value?: string) => {
        const editor = getEditor();
        editor?.focus();
        window.setTimeout(() => {
            document.execCommand(command, false, value);
            notifyEditor();
            checkActiveFormats();
        }, 0);
    };

    const handleLink = (url: string, text?: string, savedRange?: Range) => {
        const selection = window.getSelection();
        if (!selection) return;
        let range = savedRange ?? (selection.rangeCount > 0 ? selection.getRangeAt(0) : null);
        if (!range) return;

        selection.removeAllRanges();
        selection.addRange(range);
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = text || (!range.collapsed ? range.toString() : url);
        if (!range.collapsed) range.deleteContents();
        range.insertNode(link);

        const space = document.createTextNode("\u00A0");
        link.parentNode?.insertBefore(space, link.nextSibling);
        const nextRange = document.createRange();
        nextRange.setStart(space, 1);
        nextRange.setEnd(space, 1);
        selection.removeAllRanges();
        selection.addRange(nextRange);
        notifyEditor();
        getEditor()?.focus();
    };

    const insertMention = (member: { id: string; name: string }, savedRange?: Range) => {
        const selection = window.getSelection();
        if (!selection) return;
        const range = savedRange ?? (selection.rangeCount > 0 ? selection.getRangeAt(0) : null);
        if (!range) return;

        selection.removeAllRanges();
        selection.addRange(range);
        range.deleteContents();
        const mention = document.createElement("span");
        mention.setAttribute("data-mention-id", member.id);
        mention.setAttribute("data-mention-name", member.name);
        mention.setAttribute("contenteditable", "false");
        mention.className = "inline-flex items-center rounded-sm bg-primary/10 px-1 py-0.5 text-primary";
        mention.textContent = `@${member.name}`;
        range.insertNode(mention);

        const space = document.createTextNode("\u00A0");
        mention.parentNode?.insertBefore(space, mention.nextSibling);
        const nextRange = document.createRange();
        nextRange.setStart(space, 1);
        nextRange.setEnd(space, 1);
        selection.removeAllRanges();
        selection.addRange(nextRange);
        notifyEditor();
    };

    const insertImage = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || !file.type.startsWith("image/")) return;

        let imageUrl: string;
        if (onImageUpload) {
            imageUrl = await onImageUpload(file);
        } else {
            imageUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(reader.error);
                reader.readAsDataURL(file);
            });
        }

        const editor = getEditor();
        if (!editor) return;
        editor?.focus();
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0
            ? selection.getRangeAt(0)
            : (() => {
                const endRange = document.createRange();
                endRange.selectNodeContents(editor);
                endRange.collapse(false);
                return endRange;
            })();
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = "";
        image.style.maxWidth = "100%";
        image.style.height = "auto";
        image.style.borderRadius = "8px";
        image.style.margin = "8px 0";
        image.style.display = "block";
        range.insertNode(image);
        notifyEditor();
    };

    const insertDivider = () => applyFormat("insertHorizontalRule");
    const insertChecklist = () => {
        const editor = getEditor();
        if (!editor) return;
        editor.focus();
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0
            ? selection.getRangeAt(0)
            : (() => {
                const endRange = document.createRange();
                endRange.selectNodeContents(editor);
                endRange.collapse(false);
                return endRange;
            })();

        const checklist = document.createElement("div");
        checklist.setAttribute("data-knowledge-checklist", "true");
        const item = document.createElement("label");
        item.setAttribute("data-knowledge-checklist-item", "true");
        item.className = "flex items-center gap-2 py-1";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "size-4 shrink-0 accent-primary";
        const text = document.createElement("span");
        text.textContent = "\u00A0";
        item.append(checkbox, text);
        checklist.appendChild(item);
        range.insertNode(checklist);
        notifyEditor();

        const cursorRange = document.createRange();
        cursorRange.setStart(text, 0);
        cursorRange.setEnd(text, 1);
        selection?.removeAllRanges();
        selection?.addRange(cursorRange);
    };
    const handleImage = () => document.getElementById(`${editorId}-image-input`)?.click();

    return (
        <div className="flex items-center gap-0.5 overflow-x-auto">
            <input
                id={`${editorId}-image-input`}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={insertImage}
            />
            <TextFormatting
                onBold={() => applyFormat("bold")}
                onItalic={() => applyFormat("italic")}
                onCode={() => applyFormat("formatBlock", "pre")}
                onColorSelect={(color) => applyFormat("foreColor", color)}
                currentColor={currentColor}
                isActive={activeFormats}
            />
            <Separator orientation="vertical" className="mx-1 h-7" />
            <ListActions
                onBulletList={() => applyFormat("insertUnorderedList")}
                onOrderedList={() => applyFormat("insertOrderedList")}
                onChecklist={insertChecklist}
            />
            <Separator orientation="vertical" className="mx-1 h-7" />
            <MediaActions
                linkComponent={<LinkDialog onInsertLink={handleLink} />}
                mentionComponent={<MentionDialog memberOptions={memberOptions} onInsertMention={insertMention} />}
                driveComponent={<DriveFileButton onInsert={() => undefined} />}
                onImage={handleImage}
                onDivider={insertDivider}
            />
        </div>
    );
};

export default HorizontalToolbar;
