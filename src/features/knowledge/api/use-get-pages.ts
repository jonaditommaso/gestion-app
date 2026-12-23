import { useQuery } from "@tanstack/react-query";
import { client } from "@/lib/rpc";
import { useAppContext } from "@/context/AppContext";

export const useGetPages = () => {
    const { isDemo, isLoadingTeamContext, teamContext } = useAppContext();

    return useQuery({
        queryKey: ["knowledge-pages", teamContext?.org.appwriteTeamId],
        queryFn: async () => {
            const response = await client.api.knowledge.pages.$get();
            if (!response.ok) throw new Error("Failed to fetch knowledge pages");
            const { data } = await response.json();
            return data;
        },
        enabled: !isDemo && !isLoadingTeamContext && !!teamContext,
    });
};
