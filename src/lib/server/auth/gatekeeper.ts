import type { RequestEvent } from '@sveltejs/kit';
import { redirect } from '@sveltejs/kit';
import { lucia, isMobileUserAgent, SESSION_DURATION_SEC } from './lucia';
import { db } from '../db';
import { users, sessions } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import type { Cookie } from 'lucia';

export type UserRole = 'ADMIN' | 'MENTOR' | 'SISWA';

export interface AuthUser {
	id: string;
	email: string;
	nama: string;
	role: UserRole;
	schoolId: string | null;
	nim: string | null;
	isActive: boolean;
	mustChangePassword: boolean;
}

export const AuthGatekeeper = {
	getRoleDefaultPath(role: UserRole | string): string {
		switch (role) {
			case 'ADMIN':
				return '/admin/tracks';
			case 'MENTOR':
				return '/mentor/tracks';
			case 'SISWA':
			default:
				return '/siswa/tracks';
		}
	},

	async validateRequest(event: RequestEvent) {
		const sessionId = event.cookies.get(lucia.sessionCookieName);
		if (!sessionId) {
			event.locals.user = null;
			event.locals.session = null;
			return { user: null, session: null };
		}

		const { session, user } = await lucia.validateSession(sessionId);

		if (session && session.fresh) {
			const sessionCookie = lucia.createSessionCookie(session.id);
			event.cookies.set(sessionCookie.name, sessionCookie.value, {
				path: '/',
				...sessionCookie.attributes
			});
		}

		if (!session) {
			const sessionCookie = lucia.createBlankSessionCookie();
			event.cookies.set(sessionCookie.name, sessionCookie.value, {
				path: '/',
				...sessionCookie.attributes
			});
		}

		event.locals.user = user as any;
		event.locals.session = session;
		return { user: user as any as AuthUser | null, session };
	},

	enforceRoutePolicy(user: { role: UserRole; id?: string } | null, urlOrPath: string | URL) {
		const targetUrl =
			typeof urlOrPath === 'string' ? new URL(urlOrPath, 'http://localhost') : urlOrPath;
		const pathname = targetUrl.pathname.toLowerCase();

		const publicRoutes = ['/login', '/logout', '/tracks', '/'];
		if (
			publicRoutes.includes(pathname) ||
			pathname.startsWith('/tracks/') ||
			pathname.startsWith('/uploads/')
		) {
			return;
		}

		const rolePrefixes: Record<UserRole, string> = {
			ADMIN: '/admin',
			MENTOR: '/mentor',
			SISWA: '/siswa'
		};

		const isProtectedArea = Object.values(rolePrefixes).some((prefix) =>
			pathname.startsWith(prefix)
		);
		if (isProtectedArea && !user) {
			const fullTarget = `${targetUrl.pathname}${targetUrl.search}`;
			throw redirect(302, `/login?redirectTo=${encodeURIComponent(fullTarget)}`);
		}

		if (!user) return;

		for (const [roleKey, prefix] of Object.entries(rolePrefixes)) {
			if (pathname.startsWith(prefix) && user.role !== roleKey) {
				throw redirect(302, AuthGatekeeper.getRoleDefaultPath(user.role));
			}
		}
	},

	async login(
		emailInput: string,
		passwordInput: string,
		userAgent: string | null
	): Promise<{ user: AuthUser; cookie: Cookie }> {
		const email = emailInput.trim().toLowerCase();
		const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

		if (!user || !user.passwordHash) {
			throw new Error('Email atau password salah');
		}

		if (!user.isActive) {
			throw new Error('Akun Anda telah dinonaktifkan. Hubungi administrator.');
		}

		if (!user.isActive) {
			throw new Error('Akun Anda telah dinonaktifkan. Hubungi administrator.');
		}

		const validPassword = await bcrypt.compare(passwordInput, user.passwordHash);
		if (!validPassword) {
			throw new Error('Email atau password salah');
		}

		const durationSec = isMobileUserAgent(userAgent) ? 30 * 24 * 60 * 60 : SESSION_DURATION_SEC;
		const expiresAt = new Date(Date.now() + durationSec * 1000);

		const session = await lucia.createSession(String(user.id), {});
		await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, session.id));

		const cookie = lucia.createSessionCookie(session.id);
		cookie.attributes.maxAge = durationSec;
		return { user: user as unknown as AuthUser, cookie };
	},

	async logout(sessionId: string): Promise<Cookie> {
		await lucia.invalidateSession(sessionId);
		return lucia.createBlankSessionCookie();
	}
};
