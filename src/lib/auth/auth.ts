import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import type { Account, DefaultSession, Session, User } from 'next-auth';
import type { JWT } from 'next-auth/jwt';

const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    user: DefaultSession['user'] & {
      id?: string;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
  }
}

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: [
            'openid',
            'email',
            'profile',
            'https://www.googleapis.com/auth/forms.body',
            'https://www.googleapis.com/auth/forms.responses.readonly',
            'https://www.googleapis.com/auth/spreadsheets',
          ].join(' '),
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user }: { user: User }) {
      // Only allow the admin email
      const email = user.email?.toLowerCase().trim();
      console.log('[NEXTAUTH signIn] email:', email, 'adminEmail:', adminEmail);
      return email === adminEmail;
    },
    async jwt({ token, account }: { token: JWT; account?: Account | null }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
      }
      return token;
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      session.accessToken = token.accessToken;
      return session;
    },
  },
  session: {
    strategy: 'jwt' as const,
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax' as const,
        path: '/',
        secure: process.env.NEXTAUTH_URL?.startsWith('https') ?? false,
      },
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: true,
};

// Export the NextAuth handler for use in API routes
export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);