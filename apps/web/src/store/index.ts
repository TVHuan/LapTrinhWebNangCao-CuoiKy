import { configureStore } from '@reduxjs/toolkit';

import profileDraft from './slices/profile-draft-slice';

export const makeStore = () => {
  return configureStore({
    reducer: {
      profileDraft,
    },
    devTools: process.env.NODE_ENV !== 'production',
  });
};

export type AppStore = ReturnType<typeof makeStore>;

export type RootState = ReturnType<AppStore['getState']>;

export type AppDispatch = AppStore['dispatch'];
