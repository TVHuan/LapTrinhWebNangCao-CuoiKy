export type UserRole = 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatar?: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}
