'use client';

import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';

import { makeStore } from '@/store';
import { setAccessTokenGetter } from '@/lib/api/axios';

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore);

  useEffect(() => {
    setAccessTokenGetter(() => store.getState().auth.accessToken);
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
