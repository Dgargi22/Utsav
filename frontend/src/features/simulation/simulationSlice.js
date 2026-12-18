import { createSlice } from '@reduxjs/toolkit';

export const EMPTY_IDS = Object.freeze([]);

// Low-frequency control state only. Agent positions live in the engine, never in Redux.
const slice = createSlice({
  name: 'simulation',
  initialState: {
    status: 'idle', speed: 1, visitorCount: 100, routingMode: 'baseline', scenario: 'none',
    closedEdgeIdsByFestival: {},
  },
  reducers: {
    setStatus(state, { payload }) { state.status = payload; },
    setSpeed(state, { payload }) { state.speed = payload; },
    setVisitorCount(state, { payload }) { state.visitorCount = Math.min(200, Math.max(50, payload)); },
    setRoutingMode(state, { payload }) { state.routingMode = payload === 'congestion' ? 'congestion' : 'baseline'; },
    setScenario(state, { payload }) { state.scenario = payload; },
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
export const { setStatus, setSpeed, setVisitorCount, setRoutingMode, setScenario, toggleEdgeClosed, resetSimulation } = slice.actions;
export const selectClosedEdges = (festivalId) => (s) => s.simulation.closedEdgeIdsByFestival[festivalId] ?? EMPTY_IDS;
export default slice.reducer;
