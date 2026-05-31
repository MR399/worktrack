import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../auth/authApi';

export const auditLogsApi = createApi({
  reducerPath: 'auditLogsApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['AuditLogs'],
  endpoints: (builder) => ({
    getAuditLogs: builder.query({
      query: (params = {}) => ({
        url: '/audit-logs',
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null)),
      }),
      providesTags: [{ type: 'AuditLogs', id: 'LIST' }],
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditLogsApi;
