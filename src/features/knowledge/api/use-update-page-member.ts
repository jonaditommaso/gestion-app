import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.members[":memberId"]["$patch"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.members[":memberId"]["$patch"], 200>;

export const useUpdatePageMember = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.members");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json, param }) => {
            const response = await client.api.knowledge.members[":memberId"]["$patch"]({ json, param });
            if (!response.ok) throw new Error("Failed to update knowledge member");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("role-updated"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-members"] });
        },
        onError: () => toast.error(t("role-update-error")),
    });
};
