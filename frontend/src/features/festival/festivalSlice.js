import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'festival',
  initialState: { selectedFestivalId: null },
  reducers: {
    festivalSelected(state, { payload }) { state.selectedFestivalId = payload; },
    festivalCleared(state) { state.selectedFestivalId = null; },
  },
});
export const { festivalSelected, festivalCleared } = slice.actions;
export default slice.reducer;
