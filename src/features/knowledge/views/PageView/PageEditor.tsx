"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { EditorBlock, KnowledgePage } from "../../mocks/knowledgeData";
import Editor from "./Editor";
import MeetingParticipants from "../../components/MeetingParticipants";

type PageEditorProps = {
    page: KnowledgePage;
    isLoading: boolean;
    onTitleChange: (title: string) => void;
    onBlocksChange: (blocks: EditorBlock[]) => void;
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
        <article className="mx-auto w-full max-w-[760px] px-6 pb-24 pt-12 sm:px-10 sm:pt-16">
            <div className="mb-8">
                <input
                    aria-label={t("editor.title-label")}
                    value={page.title}
                    onChange={(event) => onTitleChange(event.target.value)}
                    className="w-full border-0 bg-transparent p-0 text-[36px] font-semibold leading-tight tracking-[-0.045em] text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
                />
            </div>
            {page.documentType === "meeting" && <MeetingParticipants page={page} />}
            <Editor key={page.id} page={page} onBlocksChange={onBlocksChange} />
        </article>
    );
};

export default PageEditor;
