import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api } from '@/lib/api/axios';
import { getErrorMessage } from '@/lib/api/api-error';

import type { AuthResponse, LoginCredentials } from '@/types/auth';

interface AuthState {
  user: AuthResponse['user'] | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

export const login = createAsyncThunk<AuthResponse, LoginCredentials, { rejectValue: string }>(
  'auth/login',
  async (credentials, thunkAPI) => {
    try {
      const response = await api.post<AuthResponse>('/auth/login', credentials);

      // Backend phải thiết lập refresh cookie an toàn.
      // Frontend chỉ tạo cookie đánh dấu trạng thái UI.
      await fetch('/api/session', {
        method: 'POST',
      });

      return response.data;
    } catch (error: unknown) {
      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  },
);

export const refreshSession = createAsyncThunk<AuthResponse, void, { rejectValue: string }>(
  'auth/refresh',
  async (_, thunkAPI) => {
    try {
      const response = await api.post<AuthResponse>('/auth/refresh');

      await fetch('/api/session', {
        method: 'POST',
      });

      return response.data;
    } catch (error: unknown) {
      await fetch('/api/session', {
        method: 'DELETE',
      });

      return thunkAPI.rejectWithValue(getErrorMessage(error));
    }
  },
);

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    await fetch('/api/session', {
      method: 'DELETE',
    });
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? 'Đăng nhập thất bại';
      })

      // Refresh
      .addCase(refreshSession.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(refreshSession.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(refreshSession.rejected, (state) => {
        state.isLoading = false;
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
      })

      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isLoading = false;
      });
  },
});

export const { clearAuthError } = authSlice.actions;

export default authSlice.reducer;
