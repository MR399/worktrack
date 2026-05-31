import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../auth/authApi';

export const reportsApi = createApi({
  reducerPath: 'reportsApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Reports'],
  // 5-minute cache for report queries
  keepUnusedDataFor: 300,

  endpoints: (builder) => ({
    getReportSummary: builder.query({
      query: (params) => ({ url: '/reports/summary', params }),
      providesTags: [{ type: 'Reports', id: 'SUMMARY' }],
    }),

    getReportsByProject: builder.query({
      query: (params) => ({ url: '/reports/by-project', params }),
      providesTags: [{ type: 'Reports', id: 'BY_PROJECT' }],
    }),

    getReportsByEmployee: builder.query({
      query: (params) => ({ url: '/reports/by-employee', params }),
      providesTags: [{ type: 'Reports', id: 'BY_EMPLOYEE' }],
    }),

    getReportsByPeriod: builder.query({
      query: (params) => ({ url: '/reports/by-period', params }),
      providesTags: [{ type: 'Reports', id: 'BY_PERIOD' }],
    }),

    // Exports — no caching, always fresh
    getCsvExport: builder.query({
      query: (params) => ({
        url: '/reports/export/csv',
        params,
        responseHandler: (response) => response.text(),
      }),
      keepUnusedDataFor: 0,
    }),

    getPdfExport: builder.query({
      query: (params) => ({
        url: '/reports/export/pdf',
        params,
        responseHandler: (response) => response.blob(),
      }),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const {
  useGetReportSummaryQuery,
  useGetReportsByProjectQuery,
  useGetReportsByEmployeeQuery,
  useGetReportsByPeriodQuery,
  useGetCsvExportQuery,
  useGetPdfExportQuery,
} = reportsApi;
