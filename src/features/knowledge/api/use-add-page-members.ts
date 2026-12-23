import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.members.$post>;
type ResponseType = InferResponseType<typeof client.api.knowledge.members.$post, 201>;

export const useAddPageMembers = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.members");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.knowledge.members.$post({ json });
            if (!response.ok) throw new Error("Failed to add knowledge members");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("added"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-members"] });
        },
        onError: () => toast.error(t("add-error")),
    });
};
