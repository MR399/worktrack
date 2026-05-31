import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../auth/authApi';

export const timeEntriesApi = createApi({
  reducerPath: 'timeEntriesApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['TimeEntries'],
  endpoints: (builder) => ({
    getTimeEntries: builder.query({
      query: (params = {}) => ({ url: '/time-entries', params }),
      providesTags: (result) =>
        result?.data?.entries
          ? [
              ...result.data.entries.map(({ id }) => ({ type: 'TimeEntries', id })),
              { type: 'TimeEntries', id: 'LIST' },
            ]
          : [{ type: 'TimeEntries', id: 'LIST' }],
    }),
    getTimeEntryById: builder.query({
      query: (id) => `/time-entries/${id}`,
      providesTags: (result, error, id) => [{ type: 'TimeEntries', id }],
    }),
    createTimeEntry: builder.mutation({
      query: (body) => ({ url: '/time-entries', method: 'POST', body }),
      invalidatesTags: [{ type: 'TimeEntries', id: 'LIST' }],
    }),
    updateTimeEntry: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/time-entries/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'TimeEntries', id },
        { type: 'TimeEntries', id: 'LIST' },
      ],
    }),
    deleteTimeEntry: builder.mutation({
      query: (id) => ({ url: `/time-entries/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'TimeEntries', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetTimeEntriesQuery,
  useGetTimeEntryByIdQuery,
  useCreateTimeEntryMutation,
  useUpdateTimeEntryMutation,
  useDeleteTimeEntryMutation,
} = timeEntriesApi;
