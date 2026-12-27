import { baseApi } from '../../utils/apiBaseQuery';

export const categoryApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getAllCategory: builder.query({
            query: (params = {}) => ({
                url: "/categories",
                method: "GET",
                // The API pages by 10; category lists and pickers always need all of them.
                params: { limit: 200, ...params },
            }),
            providesTags: ["category"]
        }),

        requestCategory: builder.mutation({
            query: (data) => ({
                url: "/categories/request",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["categoryRequest"]
        }),

        getMyCategoryRequests: builder.query({
            query: () => ({
                url: "/categories/my-requests",
                method: "GET",
            }),
            providesTags: ["categoryRequest"]
        }),

        updateMyCategoryRequest: builder.mutation({
            query: ({ id, data }) => ({
                url: `/categories/my-requests/${id}`,
                method: "PATCH",
                body: data,
            }),
            invalidatesTags: ["categoryRequest"]
        }),
    }),
});

// Export hooks
export const {
    useGetAllCategoryQuery,
    useRequestCategoryMutation,
    useGetMyCategoryRequestsQuery,
    useUpdateMyCategoryRequestMutation,
} = categoryApi;
