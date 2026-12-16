"use client";

import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";

export type MentionItem = {
    id: string;
    label: string;
    detail: string;
};

export type MentionListHandle = {
    onKeyDown: (props: SuggestionKeyDownProps) => boolean;
};

type MentionListProps = SuggestionProps<MentionItem, MentionNodeAttrs>;

const MentionList = forwardRef<MentionListHandle, MentionListProps>((props, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    useEffect(() => {
        setSelectedIndex(0);
    }, [props.items]);

    const selectItem = (index: number) => {
        const item = props.items[index];
        if (item) props.command({ id: item.id, label: item.label });
    };

    const onKeyDown = ({ event }: SuggestionKeyDownProps) => {
        if (props.items.length === 0) return false;
        if (event.key === "ArrowDown") {
            setSelectedIndex((current) => (current + 1) % props.items.length);
            return true;
        }
        if (event.key === "ArrowUp") {
            setSelectedIndex((current) => (current + props.items.length - 1) % props.items.length);
            return true;
        }
        if (event.key === "Enter") {
            selectItem(selectedIndex);
            return true;
        }
        return false;
    };

    useImperativeHandle(ref, () => ({ onKeyDown }));

    return (
        <div className="relative w-[240px] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_14px_40px_rgba(27,54,39,0.16)]">
            {props.items.map((item, index) => (
                <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => {
                        setSelectedIndex(index);
                        setHoveredIndex(index);
                    }}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => selectItem(index)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left ${index === selectedIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent hover:text-accent-foreground"}`}
                >
                    <span className="min-w-0">
                        <span className="block truncate text-[10px] font-semibold text-foreground">{item.label}</span>
                        <span className="mt-0.5 block text-[9px] text-muted-foreground">{item.detail}</span>
                    </span>
                </button>
            ))}
            {hoveredIndex !== null && props.items[hoveredIndex] && (
                <div className="pointer-events-none absolute left-[calc(100%+8px)] top-0 w-[180px] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg">
                    <p className="text-[10px] font-semibold text-foreground">{props.items[hoveredIndex].label}</p>
                    <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">{props.items[hoveredIndex].detail}</p>
                </div>
            )}
        </div>
    );
});

MentionList.displayName = "MentionList";

export default MentionList;
