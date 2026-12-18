import { createSlice } from '@reduxjs/toolkit';

export const EMPTY_IDS = Object.freeze([]);

// Low-frequency control state only. Agent positions live in the engine, never in Redux.
const slice = createSlice({
  name: 'simulation',
  initialState: { status: 'idle', speed: 1, closedEdgeIdsByFestival: {} },
  reducers: {
    setStatus(state, { payload }) { state.status = payload; },
    setSpeed(state, { payload }) { state.speed = payload; },
    toggleEdgeClosed(state, { payload: { festivalId, edgeId } }) {
      const list = state.closedEdgeIdsByFestival[festivalId] ?? [];
      state.closedEdgeIdsByFestival[festivalId] = list.includes(edgeId) ? list.filter((i) => i !== edgeId) : [...list, edgeId];
    },
    resetSimulation(state, { payload: { festivalId } }) {
      state.status = 'idle';
      delete state.closedEdgeIdsByFestival[festivalId];
    },
  },
});
export const { setStatus, setSpeed, toggleEdgeClosed, resetSimulation } = slice.actions;
export const selectClosedEdges = (festivalId) => (s) => s.simulation.closedEdgeIdsByFestival[festivalId] ?? EMPTY_IDS;
export default slice.reducer;
