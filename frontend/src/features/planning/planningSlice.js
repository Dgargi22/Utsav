import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { requestRecommendations } from '../../services/planningApi.js';

export const fetchRecommendations = createAsyncThunk('planning/fetch', async (payload, { rejectWithValue }) => {
  try {
    return await requestRecommendations(payload);
  } catch (e) {
    return rejectWithValue({ code: e.code ?? 'ERROR', message: e.message });
  }
});

const slice = createSlice({
  name: 'planning',
  initialState: { status: 'idle', recommendations: [], source: null, modelId: null, warning: null, error: null },
  reducers: { planningReset(state) { state.status = 'idle'; state.recommendations = []; state.source = null; state.modelId = null; state.warning = null; state.error = null; } },
  extraReducers: (b) => {
    b.addCase(fetchRecommendations.pending, (s) => { s.status = 'loading'; s.warning = null; s.error = null; });
    b.addCase(fetchRecommendations.fulfilled, (s, { payload }) => {
      s.status = 'succeeded';
      s.recommendations = payload.recommendations;
      s.source = payload.source;
      s.modelId = payload.modelId;
      s.warning = payload.warning || null;
    });
    b.addCase(fetchRecommendations.rejected, (s, { payload, error }) => {
      s.status = 'failed';
      s.error = payload ?? { code: 'ERROR', message: error.message };
    });
  },
});
export const { planningReset } = slice.actions;
export default slice.reducer;
