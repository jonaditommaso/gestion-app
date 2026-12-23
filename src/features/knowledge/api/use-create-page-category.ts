import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.categories.$post>;
type ResponseType = InferResponseType<typeof client.api.knowledge.categories.$post, 201>;

export const useCreatePageCategory = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.category");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.knowledge.categories.$post({ json });
            if (!response.ok) throw new Error("Failed to create knowledge category");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("created"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-categories"] });
        },
        onError: () => toast.error(t("create-error")),
    });
};
