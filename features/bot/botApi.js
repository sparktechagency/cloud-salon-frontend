import { baseApi } from '../../utils/apiBaseQuery';


export const botApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        TextChatInquiry: builder.mutation({
            query: (credentials) => ({
                url: "/bot/chat",
                method: "POST",
                body: credentials,
            }),
        }),


        TextChatSelectSlot: builder.mutation({
            query: (credentials) => ({
                url: "/bot/chat",
                method: "POST",
                body: credentials,
            }),
        }),

        TextChatProvideEmail: builder.mutation({
            query: (credentials) => ({
                url: "/bot/chat",
                method: "POST",
                body: credentials,
            }),
        }),


        VoiceInput: builder.mutation({
            query: (credentials) => ({
                url: "/bot/chat",
                method: "POST",
                body: credentials,
            }),
        }),

        getConversationHistory: builder.query({
            query: (sessionId) => ({
                url: `/bot/history/${sessionId}`,
                method: "GET",
            }),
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
