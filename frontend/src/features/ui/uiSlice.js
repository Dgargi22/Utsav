import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  viewport: { showGraph: true, showLabels: true, showAgents: true },
  selection: { type: null, id: null },
  visitor: { accessibleOnly: false, sourceNodeId: null, destinationNodeId: null, routeMode: 'baseline' },
};

const slice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleViewportOption(state, { payload }) { state.viewport[payload] = !state.viewport[payload]; },
    setSelection(state, { payload }) { state.selection = payload ?? { type: null, id: null }; },
    setAccessibleOnly(state, { payload }) { state.visitor.accessibleOnly = payload; },
    setDestination(state, { payload }) { state.visitor.destinationNodeId = payload; },
    setSource(state, { payload }) { state.visitor.sourceNodeId = payload; },
    setVisitorRouteMode(state, { payload }) { state.visitor.routeMode = payload; },
    resetUi(state) { state.selection = initialState.selection; state.visitor = initialState.visitor; },
  },
});
export const { toggleViewportOption, setSelection, setAccessibleOnly, setDestination, setSource, setVisitorRouteMode, resetUi } = slice.actions;
export default slice.reducer;
