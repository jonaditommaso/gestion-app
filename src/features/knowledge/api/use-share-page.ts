import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.share.$post>;
type ResponseType = InferResponseType<typeof client.api.knowledge.share.$post, 200>;

export const useSharePage = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.share");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.knowledge.share.$post({ json });
            if (!response.ok) throw new Error("Failed to share knowledge page");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("shared"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-members"] });
        },
        onError: () => toast.error(t("share-error")),
    });
};
