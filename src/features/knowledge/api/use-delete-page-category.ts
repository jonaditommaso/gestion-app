import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.categories[":categoryId"]["$delete"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.categories[":categoryId"]["$delete"], 200>;

export const useDeletePageCategory = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.category");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.knowledge.categories[":categoryId"]["$delete"]({ param });
            if (!response.ok) throw new Error("Failed to delete knowledge category");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("deleted"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-page-categories"] });
            void queryClient.invalidateQueries({ queryKey: ["knowledge-pages"] });
        },
        onError: () => toast.error(t("delete-error")),
    });
};
