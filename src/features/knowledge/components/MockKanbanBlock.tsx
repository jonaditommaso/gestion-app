"use client";

import { useTranslations } from "next-intl";

const MockKanbanBlock = () => {
    const t = useTranslations("landing.docs.knowledge");
    const lanes = [
        { title: t("status.todo"), item: t("editor.kanban.research") },
        { title: t("status.doing"), item: t("editor.kanban.kickoff") },
        { title: t("status.done"), item: t("editor.kanban.brief") },
    ];

    return (
        <div className="my-5 overflow-hidden rounded-xl border border-[#e3e9e1] bg-[#fafbf9] p-3">
            <div className="mb-3 flex items-center justify-between">
                <p className="text-[10px] font-semibold text-[#59685d]">{t("editor.kanban.title")}</p>
                <span className="rounded-full bg-[#edf3eb] px-2 py-1 text-[9px] text-[#6f8372]">{t("editor.kanban.project")}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {lanes.map((lane) => (
                    <div key={lane.title} className="min-w-0 rounded-lg bg-[#f0f3ee] p-2">
                        <p className="mb-2 text-[9px] font-semibold text-[#7c897d]">{lane.title}</p>
                        <div className="rounded-md border border-[#e3e8e1] bg-white p-2 text-[9px] leading-relaxed text-[#68776b]">{lane.item}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MockKanbanBlock;
