import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.pages[":pageId"]["archive"]["$post"]>;
type ResponseType = InferResponseType<typeof client.api.knowledge.pages[":pageId"]["archive"]["$post"], 200>;

export const useArchivePage = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.api");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.knowledge.pages[":pageId"].archive.$post({ param });
            if (!response.ok) throw new Error("Failed to archive knowledge page");
            return response.json();
        },
        onSuccess: () => {
            toast.success(t("archived"));
            void queryClient.invalidateQueries({ queryKey: ["knowledge-pages"] });
        },
        onError: () => toast.error(t("archive-error")),
    });
};
