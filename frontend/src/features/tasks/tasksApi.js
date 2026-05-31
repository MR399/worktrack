import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../auth/authApi';

export const tasksApi = createApi({
  reducerPath: 'tasksApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Tasks'],
  endpoints: (builder) => ({
    getProjectTasks: builder.query({
      query: ({ projectId, ...params }) => ({ url: `/projects/${projectId}/tasks`, params }),
      providesTags: (result, error, { projectId }) => [{ type: 'Tasks', id: `project-${projectId}` }],
    }),
    getTaskById: builder.query({
      query: (id) => `/tasks/${id}`,
      providesTags: (result, error, id) => [{ type: 'Tasks', id }],
    }),
    createTask: builder.mutation({
      query: (body) => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: (result, error, { projectId }) => [
        { type: 'Tasks', id: `project-${projectId}` },
      ],
    }),
    updateTask: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/tasks/${id}`, method: 'PUT', body }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Tasks', id }],
    }),
    deleteTask: builder.mutation({
      query: (id) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: () => [{ type: 'Tasks', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetProjectTasksQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
