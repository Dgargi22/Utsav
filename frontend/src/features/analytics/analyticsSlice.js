import { createSlice } from '@reduxjs/toolkit';

// Run summaries only (small, serializable): { id, festivalId, label: 'baseline'|'optimized', createdAt, metrics: {name: number} }.
// Empty until the simulation engine or the AWS API produces real runs.
const slice = createSlice({
  name: 'analytics',
  initialState: { runs: [] },
  reducers: {
    runsLoaded(state, { payload }) { state.runs = payload; },
    runAdded(state, { payload }) { state.runs.push(payload); },
    runsCleared(state, { payload: festivalId }) { state.runs = state.runs.filter((r) => r.festivalId !== festivalId); },
  },
});
export const { runsLoaded, runAdded, runsCleared } = slice.actions;
export default slice.reducer;
