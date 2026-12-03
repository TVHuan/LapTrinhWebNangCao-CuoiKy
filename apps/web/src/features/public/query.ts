export type SearchQuery = Record<string, string | string[] | undefined>;
export function queryString(query: SearchQuery, keys: readonly string[]) {
  const p = new URLSearchParams();
  for (const key of keys) {
    const value = query[key];
    if (value) (Array.isArray(value) ? value : [value]).forEach((v) => p.append(key, v));
  }
  return p.toString();
}
export const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export function cleanQuery(query: SearchQuery): SearchQuery {
  return Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v !== undefined));
}
