import { baseApi } from '../../utils/apiBaseQuery';

export const settingApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getSettings: builder.query({
            query: () => ({
                url: "/settings",
                method: "GET",
            }),
        }),
    }),
});

export const { useGetSettingsQuery } = settingApi;
