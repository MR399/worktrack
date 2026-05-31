import { configureStore } from '@reduxjs/toolkit';
import authReducer    from '../features/auth/authSlice';
import uiReducer      from '../features/ui/uiSlice';
import reportsReducer from '../features/reports/reportsSlice';
import { authApi }          from '../features/auth/authApi';
import { usersApi }         from '../features/users/usersApi';
import { projectsApi }      from '../features/projects/projectsApi';
import { tasksApi }         from '../features/tasks/tasksApi';
import { timeEntriesApi }   from '../features/timeEntries/timeEntriesApi';
import { approvalsApi }     from '../features/approvals/approvalsApi';
import { reportsApi }       from '../features/reports/reportsApi';
import { notificationsApi } from '../features/notifications/notificationsApi';
import { auditLogsApi }     from '../features/auditLogs/auditLogsApi';

export const store = configureStore({
  reducer: {
    auth:    authReducer,
    ui:      uiReducer,
    reports: reportsReducer,
    [authApi.reducerPath]:          authApi.reducer,
    [usersApi.reducerPath]:         usersApi.reducer,
    [projectsApi.reducerPath]:      projectsApi.reducer,
    [tasksApi.reducerPath]:         tasksApi.reducer,
    [timeEntriesApi.reducerPath]:   timeEntriesApi.reducer,
    [approvalsApi.reducerPath]:     approvalsApi.reducer,
    [reportsApi.reducerPath]:       reportsApi.reducer,
    [notificationsApi.reducerPath]: notificationsApi.reducer,
    [auditLogsApi.reducerPath]:     auditLogsApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      usersApi.middleware,
      projectsApi.middleware,
      tasksApi.middleware,
      timeEntriesApi.middleware,
      approvalsApi.middleware,
      reportsApi.middleware,
      notificationsApi.middleware,
      auditLogsApi.middleware,
    ),
});

export default store;
