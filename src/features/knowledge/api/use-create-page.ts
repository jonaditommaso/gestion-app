import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { client } from "@/lib/rpc";

type RequestType = InferRequestType<typeof client.api.knowledge.pages.$post>;
type ResponseType = InferResponseType<typeof client.api.knowledge.pages.$post, 201>;

export const useCreatePage = () => {
    const queryClient = useQueryClient();
    const t = useTranslations("landing.docs.knowledge.api");

    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.knowledge.pages.$post({ json });
            if (!response.ok) throw new Error("Failed to create knowledge page");
            return response.json();
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["knowledge-pages"] });
        },
        onError: () => toast.error(t("create-error")),
    });
};
