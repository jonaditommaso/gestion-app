import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.categories[":categoryId"]["$patch"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.categories[":categoryId"]["$patch"], 200>;

export const useUpdatePageCategory = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.category");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json, param }) => {
            const response = await client.api.knowledge.categories[":categoryId"]["$patch"]({ json, param });
            if (!response.ok) throw new Error("Failed to update knowledge category");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("updated"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-categories"] });
        },
        onError: () => toast.error(t("update-error")),
    });
};
