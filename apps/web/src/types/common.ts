export type Nullable<T> = T | null;

export type LoadingStatus = 'idle' | 'loading' | 'success' | 'error';

export type SelectOption<T = string> = {
  label: string;
  value: T;
};
