import { baseApi } from '../../utils/apiBaseQuery';

export const verificationApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getMyVerification: builder.query({
            query: () => ({
                url: "/verifications/me",
                method: "GET",
            }),
            providesTags: ["verification"],
        }),

        uploadVerificationDocument: builder.mutation({
            query: (formData) => ({
                url: "/verifications/me/documents",
                method: "POST",
                body: formData,
            }),
            invalidatesTags: ["verification"],
        }),
    }),
});

export const {
    useGetMyVerificationQuery,
    useUploadVerificationDocumentMutation,
} = verificationApi;
