import { createSlice } from '@reduxjs/toolkit';

const startOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
};

const todayIso = () => new Date().toISOString().split('T')[0];

const initialFilters = {
  startDate: startOfMonth(),
  endDate: todayIso(),
  projectIds: [],
  employeeIds: [],
  granularity: 'day',
};

const reportsSlice = createSlice({
  name: 'reports',
  initialState: { filters: initialFilters },
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = { ...initialFilters, startDate: startOfMonth(), endDate: todayIso() };
    },
  },
});

export const { setFilters, resetFilters } = reportsSlice.actions;
export const selectFilters = (state) => state.reports.filters;
export default reportsSlice.reducer;
