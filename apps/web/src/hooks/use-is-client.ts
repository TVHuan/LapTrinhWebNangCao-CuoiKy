import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** true sau khi hydrate xong trên trình duyệt; false khi render trên server và lúc hydrate. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
