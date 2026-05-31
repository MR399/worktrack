import { createSlice } from '@reduxjs/toolkit';

let nextToastId = 0;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    toasts: [], // [{ id, message, variant, autoDismiss }]
  },
  reducers: {
    addToast(state, action) {
      state.toasts.push({
        id: nextToastId++,
        variant: 'info',
        autoDismiss: true,
        ...action.payload,
      });
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addToast, removeToast } = uiSlice.actions;
export const selectToasts = (state) => state.ui.toasts;
export default uiSlice.reducer;
