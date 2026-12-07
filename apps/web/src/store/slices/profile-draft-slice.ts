import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
export type ProfileDraft = {
  userId: string;
  version: 1;
  steps: Record<string, unknown>;
  storageError?: boolean;
};
const initialState: ProfileDraft = { userId: '', version: 1, steps: {} };
const slice = createSlice({
  name: 'profileDraft',
  initialState,
  reducers: {
    hydrate: (_state, action: PayloadAction<ProfileDraft>) => action.payload,
    saveStep: (state, action: PayloadAction<{ userId: string; step: string; value: unknown }>) => {
      if (state.userId !== action.payload.userId) {
        state.userId = action.payload.userId;
        state.steps = {};
        state.storageError = false;
      }
      state.steps[action.payload.step] = action.payload.value;
    },
    clearStep: (state, action: PayloadAction<string>) => {
      delete state.steps[action.payload];
    },
    clear: () => initialState,
  },
});
export const { hydrate, saveStep, clearStep, clear } = slice.actions;
export default slice.reducer;
