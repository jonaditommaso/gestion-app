import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.pages[":pageId"]["$delete"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.pages[":pageId"]["$delete"], 200>;

export const useDeletePage = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.api");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.knowledge.pages[":pageId"]["$delete"]({ param });
            if (!response.ok) throw new Error("Failed to delete knowledge page");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("deleted"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-pages"] });
        },
        onError: () => toast.error(t("delete-error")),
    });
};
