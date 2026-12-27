import { baseApi } from '../../utils/apiBaseQuery';

export const appointmentApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        createAppointment: builder.mutation({
            query: (data) => {
                const { endsAt: _ignored, ...cleanBody } = data || {};
                return {
                    url: "/appointments/create",
                    method: "POST",
                    body: cleanBody,
                };
            },
            invalidatesTags: ["appointments"],
        }),

        updateStatus: builder.mutation({
            query: ({ id, data }) => ({
                url: `/appointments/${id}`,
                method: "PATCH",
                body: data,
            }),
            invalidatesTags: ["appointments", "overview"],
        }),


        getSingleAppointment: builder.query({
            query: (arg) => {
                const id = typeof arg === "object" && arg?.id ? arg.id : arg;
                return {
                    url: `/appointments/single/${id}`,
                    method: "GET",
                };
            },
            providesTags: ["appointments"],
        }),


        getAppointmentEvents: builder.query({
            query: (id) => ({
                url: `/appointments/${id}/events`,
                method: "GET",
            }),
            providesTags: ["appointments"],
        }),

        getMyAppointment: builder.query({
            // The API pages by 10; calendars, counts and customer lists need the full set.
            query: (params) => ({
                url: "/appointments/me",
                method: "GET",
                params: { limit: 200, ...(params || {}) },
            }),
            providesTags: ["appointments"],
        }),

        /** Every booking in the salons the user owns or works the desk for. */
        getSalonAppointments: builder.query({
            query: (params) => ({
                url: "/appointments/salon",
                method: "GET",
                params: { limit: 200, ...(params || {}) },
            }),
            providesTags: ["appointments"],
        }),
    }),
});

// Export hooks
export const {
    useCreateAppointmentMutation,
    useGetMyAppointmentQuery,
    useGetSalonAppointmentsQuery,
    useGetSingleAppointmentQuery,
    useGetAppointmentEventsQuery,
    useUpdateStatusMutation,
} = appointmentApi;
