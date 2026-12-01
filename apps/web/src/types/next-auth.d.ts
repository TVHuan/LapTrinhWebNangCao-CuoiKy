import type { AuthResponse, AuthUser } from '@ltwnc/shared';
import type { DefaultSession } from 'next-auth';
declare module 'next-auth' {
  interface User {
    backend?: AuthResponse;
  }
  interface Session {
    user: DefaultSession['user'] & AuthUser;
    backend?: AuthResponse;
    error?: 'SessionExpired';
  }
}
declare module 'next-auth/jwt' {
  interface JWT {
    backend?: AuthResponse;
    error?: 'SessionExpired';
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    backend?: AuthResponse;
    error?: 'SessionExpired';
  }
}
