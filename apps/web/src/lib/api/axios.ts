import axios from 'axios';
// Public, unauthenticated client transport only. Protected operations use server actions/API helpers.
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  timeout: 15000,
  headers: { Accept: 'application/json' },
});
