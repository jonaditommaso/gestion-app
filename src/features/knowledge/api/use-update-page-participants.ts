import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

export const useUpdatePageParticipants = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.participants");

    const add = useMutation({
        mutationFn: async ({ pageId, participants }: {
            pageId: string;
            participants: Array<{ memberId: string; name: string }>;
        }) => {
            const response = await client.api.knowledge.pages[":pageId"].participants.$post({
                param: { pageId },
                json: { participants },
            });
            if (!response.ok) throw new Error("Failed to add page participants");
            return response.json();
        },
        onSuccess: (_data, variables) => {
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-participants"] });
            toast.success(t("added"));
        },
        onError: () => toast.error(t("add-error")),
    });

    const remove = useMutation({
        mutationFn: async ({ pageId, participantId }: { pageId: string; participantId: string }) => {
            const response = await client.api.knowledge.pages[":pageId"].participants[":participantId"].$delete({
                param: { pageId, participantId },
            });
            if (!response.ok) throw new Error("Failed to remove page participant");
            return response.json();
        },
        onSuccess: (_data, variables) => {
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-participants"] });
        },
        onError: () => toast.error(t("remove-error")),
    });

    const assign = useMutation({
        mutationFn: async (pageId: string) => {
            const response = await client.api.knowledge.pages[":pageId"].participants.assign.$post({
                param: { pageId },
            });
            if (!response.ok) throw new Error("Failed to assign page participants");
            return response.json();
        },
        onSuccess: () => toast.success(t("assigned")),
        onError: () => toast.error(t("assign-error")),
    });

    return { add, remove, assign };
};
