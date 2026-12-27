import { baseApi } from '../../utils/apiBaseQuery';

export const staffApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        // Pending salon invitations for the logged-in user's verified email
        getMyInvitations: builder.query({
            query: () => ({
                url: "/staff/my-invitations",
                method: "GET",
            }),
            providesTags: ["invitation"],
        }),

        respondToInvitation: builder.mutation({
            query: ({ id, action }) => ({
                url: `/staff/my-invitations/${id}`,
                method: "PATCH",
                body: { action },
            }),
            invalidatesTags: ["invitation", "onboarding", "profile"],
        }),

        acceptInviteByToken: builder.mutation({
            query: (data) => ({
                url: "/staff/accept-invite",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["invitation", "onboarding", "profile"],
        }),
    }),
});

export const {
    useGetMyInvitationsQuery,
    useRespondToInvitationMutation,
    useAcceptInviteByTokenMutation,
} = staffApi;
