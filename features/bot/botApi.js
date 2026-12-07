import { baseApi } from '../../utils/apiBaseQuery';

const unwrapResponse = (response) => response?.data ?? response;

export const botApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        TextChatInquiry: builder.mutation({
            query: (credentials) => ({
                url: "/bots/chat",
                method: "POST",
                body: credentials,
            }),
            transformResponse: unwrapResponse,
        }),


        TextChatSelectSlot: builder.mutation({
            query: (credentials) => ({
                url: "/bots/chat",
                method: "POST",
                body: credentials,
            }),
            transformResponse: unwrapResponse,
        }),

        TextChatProvideEmail: builder.mutation({
            query: (credentials) => ({
                url: "/bots/chat",
                method: "POST",
                body: credentials,
            }),
            transformResponse: unwrapResponse,
        }),


        VoiceInput: builder.mutation({
            query: (credentials) => ({
                url: "/bots/chat/voice",
                method: "POST",
                body: credentials,
            }),
            transformResponse: unwrapResponse,
        }),

        getConversationHistory: builder.query({
            query: (sessionId) => ({
                url: `/bots/chat/history/${sessionId}`,
                method: "GET",
            }),
            transformResponse: unwrapResponse,
        }),


    }),
});

// Export hooks
export const {
    useTextChatInquiryMutation,
    useTextChatSelectSlotMutation,
    useTextChatProvideEmailMutation,
    useVoiceInputMutation,
    useGetConversationHistoryQuery,
} = botApi;
