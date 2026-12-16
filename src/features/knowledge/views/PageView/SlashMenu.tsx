"use client";

import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import { useTranslations } from "next-intl";

export type SlashItem = {
    id: string;
    label: string;
    description: string;
};

export type SlashMenuHandle = {
    onKeyDown: (props: SuggestionKeyDownProps) => boolean;
};

type SlashMenuProps = SuggestionProps<SlashItem, SlashItem>;

const SlashMenu = forwardRef<SlashMenuHandle, SlashMenuProps>((props, ref) => {
    const t = useTranslations("landing.docs.knowledge");
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
        setSelectedIndex(0);
    }, [props.items]);

    const selectItem = (index: number) => {
        const item = props.items[index];
        if (item) props.command(item);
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
        <div className="w-[260px] overflow-hidden rounded-xl border border-[#dde5db] bg-white p-1.5 shadow-[0_14px_40px_rgba(27,54,39,0.16)]">
            {props.items.length > 0 ? props.items.map((item, index) => (
                <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => selectItem(index)}
                    className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left ${index === selectedIndex ? "bg-[#edf4eb]" : "hover:bg-[#f6f8f5]"}`}
                >
                    <span className="min-w-0">
                        <span className="block text-[10px] font-semibold text-[#405246]">{item.label}</span>
                        <span className="mt-0.5 block text-[9px] text-[#8b968d]">{item.description}</span>
                    </span>
                </button>
            )) : (
                <p className="px-3 py-4 text-center text-[10px] text-[#89948b]">{t("editor.no-command")}</p>
            )}
        </div>
    );
});

SlashMenu.displayName = "SlashMenu";

export default SlashMenu;
