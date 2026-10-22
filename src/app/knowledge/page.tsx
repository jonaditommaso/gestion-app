import { getCurrentSession } from "@/features/auth/queries";
import KnowledgeView from "@/features/knowledge/KnowledgeView";
import { redirect } from "next/navigation";

const KnowledgePage = async () => {
    const hasSession = await getCurrentSession();
    if (!hasSession) redirect('/');

    return (
        <div className="mt-20 ml-14 h-[calc(100vh-5rem)] overflow-hidden">
            <KnowledgeView />
        </div>
    );
}

export default KnowledgePage;
