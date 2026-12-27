import { baseApi } from '../../utils/apiBaseQuery';

export const onboardingApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getMyOnboarding: builder.query({
            query: () => ({
                url: "/users/me/onboarding",
                method: "GET",
            }),
            // Progress is derived from all of these, so any of them changing refreshes it.
            providesTags: ["onboarding", "profile", "services", "salon", "professional", "chair"],
        }),

        // Returns fresh tokens; store them with startSession().
        changeAccountType: builder.mutation({
            query: (data) => ({
                url: "/users/me/account-type",
                method: "PATCH",
                body: data,
            }),
        }),
    }),
});

export const {
    useGetMyOnboardingQuery,
    useChangeAccountTypeMutation,
} = onboardingApi;
