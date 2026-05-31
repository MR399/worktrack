import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../auth/authApi';

export const approvalsApi = createApi({
  reducerPath: 'approvalsApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Approvals'],
  endpoints: (builder) => ({
    getPendingApprovals: builder.query({
      query: (params = {}) => ({ url: '/approvals/pending', params }),
      providesTags: [{ type: 'Approvals', id: 'PENDING' }],
    }),
    approveEntry: builder.mutation({
      query: (id) => ({ url: `/approvals/${id}/approve`, method: 'POST' }),
      invalidatesTags: [{ type: 'Approvals', id: 'PENDING' }],
    }),
    rejectEntry: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/approvals/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: [{ type: 'Approvals', id: 'PENDING' }],
    }),
    bulkApprove: builder.mutation({
      query: (ids) => ({ url: '/approvals/bulk-approve', method: 'POST', body: { ids } }),
      invalidatesTags: [{ type: 'Approvals', id: 'PENDING' }],
    }),
  }),
});

export const {
  useGetPendingApprovalsQuery,
  useApproveEntryMutation,
  useRejectEntryMutation,
  useBulkApproveMutation,
} = approvalsApi;
