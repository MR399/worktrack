import { createSlice } from '@reduxjs/toolkit';

/**
 * Auth state shape:
 * - user: public user object (id, name, email, role, department)
 * - accessToken: stored in memory ONLY — never persisted to localStorage
 * - status: 'idle' | 'loading' | 'succeeded' | 'failed'
 * - error: error message string or null
 *
 * The refresh token is stored in localStorage for persistence across page reloads.
 * On app boot, main.jsx reads it and dispatches a silent refresh.
 */
const initialState = {
  user: null,
  accessToken: null,
  status: 'idle',
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /**
     * Called after successful login or token refresh.
     * Stores the user and accessToken in memory.
     * Caller is responsible for persisting refreshToken to localStorage.
     */
    setCredentials(state, action) {
      const { user, accessToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.status = 'succeeded';
      state.error = null;
    },

    /**
     * Called on logout or when refresh fails.
     * Clears all in-memory auth state.
     */
    clearCredentials(state) {
      state.user = null;
      state.accessToken = null;
      state.status = 'idle';
      state.error = null;
      // Remove the persisted refresh token
      localStorage.removeItem('refreshToken');
    },

    setAuthStatus(state, action) {
      state.status = action.payload;
    },

    setAuthError(state, action) {
      state.error = action.payload;
      state.status = 'failed';
    },
  },
});

export const { setCredentials, clearCredentials, setAuthStatus, setAuthError } = authSlice.actions;

// Selectors
export const selectCurrentUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectAuthStatus = (state) => state.auth.status;
export const selectIsAuthenticated = (state) => !!state.auth.accessToken;

export default authSlice.reducer;
