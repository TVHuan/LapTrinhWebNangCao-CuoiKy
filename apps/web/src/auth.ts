import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { loginSchema, type AuthResponse, type AuthUser } from '@ltwnc/shared';
import { apiData, apiVoid } from '@/lib/api/server';
import { ApiRequestError } from '@/lib/api/errors';

class BackendSignInError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

const refreshing = new Map<string, Promise<AuthResponse>>();
async function refresh(refreshToken: string) {
  let pending = refreshing.get(refreshToken);
  if (!pending) {
    pending = apiData<AuthResponse>('/auth/refresh', { method: 'POST', body: { refreshToken } });
    refreshing.set(refreshToken, pending);
    void pending
      .finally(() => {
        setTimeout(() => refreshing.delete(refreshToken), 5000);
      })
      .catch(() => {});
  }
  return pending;
}
export const {
  auth,
  handlers,
  signIn,
  signOut,
  unstable_update: updateSession,
} = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: '/vi/login', error: '/vi/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        try {
          const result = await apiData<AuthResponse>('/auth/login', {
            method: 'POST',
            body: parsed.data,
          });
          return { ...result.user, backend: result };
        } catch (error) {
          if (error instanceof ApiRequestError && error.statusCode === 401) return null;
          throw new BackendSignInError(
            error instanceof ApiRequestError && error.statusCode === 429
              ? 'rate_limited'
              : error instanceof ApiRequestError && error.statusCode === 403
                ? 'account_locked'
                : 'service_unavailable',
          );
        }
      },
    }),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google] : []),
  ],
  callbacks: {
    async jwt({ token, user, account, trigger, session }) {
      if (account?.provider === 'google') {
        if (!account.id_token) return { ...token, error: 'SessionExpired' };
        token.backend = await apiData<AuthResponse>('/auth/oauth/google', {
          method: 'POST',
          body: { idToken: account.id_token },
        });
      } else if (user?.backend) token.backend = user.backend;
      // updateSession is server-only; do not accept replacement tokens from /api/auth/session POST.
      if (trigger === 'update' && session?.backend) token.backend = session.backend as AuthResponse;
      if (!token.backend) return token;
      if (!(Date.parse(token.backend.accessTokenExpiresAt) > Date.now() + 60000)) {
        try {
          token.backend = await refresh(token.backend.refreshToken);
          delete token.error;
        } catch {
          token.error = 'SessionExpired';
        }
      }
      // Only server actions can update the session. Merge display fields after refresh
      // so an in-flight token refresh cannot restore the previous name/avatar.
      if (trigger === 'update' && session?.user && !token.error) {
        const profile = session.user as Partial<
          Pick<AuthUser, 'name' | 'preferredLocale' | 'avatarUrl'>
        >;
        token.backend = {
          ...token.backend,
          user: {
            ...token.backend.user,
            ...(profile.name !== undefined && { name: profile.name }),
            ...(profile.preferredLocale !== undefined && {
              preferredLocale: profile.preferredLocale,
            }),
            ...(profile.avatarUrl !== undefined && { avatarUrl: profile.avatarUrl }),
          },
        };
      }
      return token;
    },
    async session({ session, token }) {
      if (token.backend) {
        session.user = { ...session.user, ...token.backend.user };
        session.backend = token.backend;
      }
      session.error = token.error;
      return session;
    },
  },
  events: {
    async signOut(message) {
      if ('token' in message && message.token?.backend) {
        const b = message.token.backend;
        await apiVoid('/auth/logout', {
          method: 'POST',
          token: b.accessToken,
          body: { refreshToken: b.refreshToken },
        }).catch(() => {});
      }
    },
  },
});
