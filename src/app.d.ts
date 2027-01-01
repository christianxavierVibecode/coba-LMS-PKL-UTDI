import type { User, Session } from 'lucia';

declare global {
	namespace App {
		interface Locals {
			user: User | null;
			session: Session | null;
		}
	}
}

declare module 'lucia' {
	interface Register {
		Lucia: typeof import('./lib/server/auth/lucia').lucia;
		DatabaseUserAttributes: DatabaseUserAttributes;
	}
}

interface DatabaseUserAttributes {
	email: string;
	nama: string;
	role: 'ADMIN' | 'MENTOR' | 'SISWA';
	schoolId: string | null;
	nim: string | null;
	isActive: boolean;
	mustChangePassword: boolean;
}

export {};
