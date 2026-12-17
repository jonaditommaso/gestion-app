import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/rpc";
import { useAppContext } from "@/context/AppContext";

export const useGetPageMembers = () => {
    const { isDemo, isLoadingTeamContext, teamContext } = useAppContext();

    return useQuery({
        queryKey: ["knowledge-page-members", teamContext?.org.appwriteTeamId],
        queryFn: async () => {
            const response = await client.api.knowledge.members.$get();
            if (!response.ok) throw new Error("Failed to fetch knowledge members");
            const { data } = await response.json();
            return data;
        },
        enabled: !isDemo && !isLoadingTeamContext && !!teamContext,
    });
};
