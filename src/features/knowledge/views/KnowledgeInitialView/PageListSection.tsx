import { Star } from "lucide-react";
import { KnowledgePage } from "../../mocks/knowledgeData";
import { SectionHeading } from "./SectionHeading";
import { useTranslations } from "next-intl";
import CategoryMark from "../../components/CategoryMark";

type PageListSectionProps = {
    title: string;
    pages: KnowledgePage[];
    onSelectPage: (pageId: string) => void;
    onToggleFavorite: (pageId: string) => void;
    emptyMessage?: string;
};

const PageListSection = ({ title, pages, onSelectPage, onToggleFavorite, emptyMessage }: PageListSectionProps) => {
    const t = useTranslations("landing.docs.knowledge");

    return (
        <section className="min-w-0">
            <SectionHeading title={title} />
            {pages.length > 0 ? (
                <div className="space-y-0.5">
                    {pages.map((page) => (
                        <div key={page.id} className="group flex h-9 min-w-0 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-[#f1f5ef]">
                            <button type="button" onClick={() => onSelectPage(page.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                                <CategoryMark category={page.category} label="" chip />
                                <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-[#526258] group-hover:text-[#31563c]">{page.title}</span>
                            </button>
                            <span className="shrink-0 text-[8px] text-[#9aa49c]">{t(`times.${page.updated}`)}</span>
                            <button
                                type="button"
                                aria-label={page.favorite ? t("page-actions.unpin") : t("page-actions.pin")}
                                onClick={() => onToggleFavorite(page.id)}
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-0 transition-opacity hover:bg-[#e7eee5] focus:opacity-100 group-hover:opacity-100 ${page.favorite ? "text-[#5f7d62]" : "text-[#9aa49c]"}`}
                            >
                                <Star className={`h-3 w-3 ${page.favorite ? "fill-current" : ""}`} />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="px-2 py-3 text-[9px] text-[#89948b]">{emptyMessage ?? t("home.no-pages")}</p>
            )}
        </section>
    );
};

export default PageListSection;