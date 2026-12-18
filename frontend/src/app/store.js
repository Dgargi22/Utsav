import { configureStore } from '@reduxjs/toolkit';
import festival from '../features/festival/festivalSlice.js';
import simulation from '../features/simulation/simulationSlice.js';
import ui from '../features/ui/uiSlice.js';
import analytics from '../features/analytics/analyticsSlice.js';
import planning from '../features/planning/planningSlice.js';

export const store = configureStore({ reducer: { festival, simulation, ui, analytics, planning } });
