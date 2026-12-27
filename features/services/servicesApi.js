import { baseApi } from '../../utils/apiBaseQuery';

export const servicesApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        createServices: builder.mutation({
            query: (data) => ({
                url: "/services/create",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["services"]
        }),

        updateServices: builder.mutation({
            query: ({ id, data }) => ({
                url: `/services/${id}`,
                method: "PATCH",
                body: data,
            }),
            invalidatesTags: ["services"]
        }),

        deleteServices: builder.mutation({
            query: ({ id }) => ({
                url: `/services/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["services"]
        }),

        getSingleService: builder.query({
            query: ({ id }) => ({
                url: `/services/single/${id}`,
                method: "GET",
            }),
            providesTags: ["services"]
        }),

        getMyServices: builder.query({
            query: () => ({
                url: "/services/my-services",
                method: "GET",
                // The API pages by 10; the service list and pickers need all of them.
                params: { limit: 100 },
            }),
            providesTags: ["services"]
        }),

        getAllServices: builder.query({
            query: ({ page = 1, categoryId, ...filters } = {}) => {
                // filters: searchTerm, category, subCategory, ageGroup, latitude, longitude, limit
                const params = { page, category: categoryId, ...filters };
                Object.keys(params).forEach((key) => {
                    if (params[key] === undefined || params[key] === null || params[key] === '') delete params[key];
                });
                return {
                    url: "/services/all",
                    method: "GET",
                    params,
                };
            },
            providesTags: ["services"]
        }),

        getAllServiceByProfessionalId: builder.query({
            query: ({ professionalId, page = 1, }) => ({
                url: `/services/all?professionalId=${professionalId}&page=${page}`,
                method: "GET",
            }),
            providesTags: ["services"]
        }),

    }),
});

// Export hooks
export const {
    useCreateServicesMutation,
    useUpdateServicesMutation,
    useDeleteServicesMutation,
    useGetSingleServiceQuery,
    useGetMyServicesQuery,
    useGetAllServicesQuery
} = servicesApi;
