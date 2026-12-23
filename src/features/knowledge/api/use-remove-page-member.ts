import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.members[":memberId"]["$delete"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.members[":memberId"]["$delete"], 200>;

export const useRemovePageMember = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.members");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.knowledge.members[":memberId"]["$delete"]({ param });
            if (!response.ok) throw new Error("Failed to remove knowledge member");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("removed"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-members"] });
        },
        onError: () => toast.error(t("remove-error")),
    });
};
