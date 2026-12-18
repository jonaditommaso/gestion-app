import { useQuery } from "@tanstack/react-query";
import { useAppContext } from "@/context/AppContext";
import { client } from "@/lib/rpc";

export const useGetPageParticipants = (pageId: string) => {
    const { isDemo, isLoadingTeamContext, teamContext } = useAppContext();

    return useQuery({
        queryKey: ["knowledge-page-participants", teamContext?.org.appwriteTeamId, pageId],
        queryFn: async () => {
            const response = await client.api.knowledge.pages[":pageId"].participants.$get({
                param: { pageId },
            });
            if (!response.ok) throw new Error("Failed to fetch page participants");
            const { data } = await response.json();
            return data;
        },
        enabled: !isDemo && !isLoadingTeamContext && !!teamContext && !!pageId,
    });
};
