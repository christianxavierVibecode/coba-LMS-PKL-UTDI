import { Lucia } from 'lucia';
import { DrizzlePostgreSQLAdapter } from '@lucia-auth/adapter-drizzle';
import { dev } from '$app/environment';
import { db } from '../db';
import { sessions, users } from '../db/schema';

const adapter = new DrizzlePostgreSQLAdapter(db, sessions as any, users as any);

export const lucia = new Lucia(adapter, {
	sessionCookie: {
		attributes: {
			secure: !dev
		}
	},
	getUserAttributes: (attributes: any) => {
		return {
			email: attributes.email,
			nama: attributes.nama,
			role: attributes.role as 'ADMIN' | 'MENTOR' | 'SISWA',
			schoolId: attributes.schoolId ?? null,
			nim: attributes.nim ?? null,
			isActive: attributes.isActive,
			mustChangePassword: attributes.mustChangePassword ?? false
		};
	},
	getSessionAttributes: () => ({})
});

declare module 'lucia' {
	interface Register {
		Lucia: typeof lucia;
		DatabaseUserAttributes: {
			email: string;
			nama: string;
			role: 'ADMIN' | 'MENTOR' | 'SISWA';
			schoolId: string | null;
			nim: string | null;
			isActive: boolean;
			mustChangePassword: boolean;
		};
	}
}

export const SESSION_DURATION_SEC = 7 * 24 * 60 * 60;

export function isMobileUserAgent(userAgent: string | null): boolean {
	if (!userAgent) return false;
	return /mobile|android|iphone|ipad|ipod|blackberry|windows phone/i.test(userAgent);
}
