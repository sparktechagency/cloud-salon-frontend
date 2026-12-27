import { baseApi } from '../../utils/apiBaseQuery';

export const ageGroupApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getAgeGroups: builder.query({
            query: () => ({
                url: "/age-groups",
                method: "GET",
            }),
            keepUnusedDataFor: 300,
        }),
    }),
});

export const { useGetAgeGroupsQuery } = ageGroupApi;
