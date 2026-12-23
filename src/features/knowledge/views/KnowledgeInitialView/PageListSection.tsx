import { Star } from "lucide-react";
import { KnowledgePage } from "../../mocks/knowledgeData";
import { SectionHeading } from "./SectionHeading";
import { useTranslations } from "next-intl";
import { DocumentIcon, getDocumentType } from "../../documentVisuals";

type PageListSectionProps = {
    title: string;
    pages: KnowledgePage[];
    onSelectPage: (pageId: string) => void;
    onToggleFavorite: (pageId: string) => void;
    emptyMessage?: string;
    showFavoriteIndicator?: boolean;
};

const PageListSection = ({ title, pages, onSelectPage, onToggleFavorite, emptyMessage, showFavoriteIndicator = false }: PageListSectionProps) => {
    const t = useTranslations("landing.docs.knowledge");

    return (
        <section className="min-w-0">
            <SectionHeading title={title} />
            {pages.length > 0 ? (
                <div className="space-y-0.5">
                    {pages.map((page) => (
                        <div key={page.id} className="group flex h-9 min-w-0 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-muted">
                            <button type="button" onClick={() => onSelectPage(page.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                                <DocumentIcon documentType={getDocumentType(page)} />
                                <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-foreground">{page.title}</span>
                            </button>
                            <span className="shrink-0 text-[12px] leading-none text-slate-600 dark:text-slate-300">{t(`times.${page.updated}`)}</span>
                            <button
                                type="button"
                                aria-label={page.favorite ? t("page-actions.unpin") : t("page-actions.pin")}
                                onClick={() => onToggleFavorite(page.id)}
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-opacity hover:bg-muted focus:opacity-100 group-hover:opacity-100 ${showFavoriteIndicator && page.favorite ? "opacity-100" : "opacity-0"} ${page.favorite ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}
                            >
                                <Star className={`h-3 w-3 ${page.favorite ? "fill-current" : ""}`} />
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="px-2 py-3 text-[9px] text-muted-foreground">{emptyMessage ?? t("home.no-pages")}</p>
            )}
        </section>
    );
};

export default PageListSection;