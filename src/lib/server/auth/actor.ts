import { error } from '@sveltejs/kit';
import type { Actor, UserRole } from '../services/track.service';

export function requireActor(locals: App.Locals): Actor {
	if (!locals.user) throw error(401, 'Silakan masuk terlebih dahulu');
	return {
		id: locals.user.id,
		role: locals.user.role as UserRole,
		schoolId: locals.user.schoolId ?? null
	};
}

export function requireRole(locals: App.Locals, roles: UserRole[]): Actor {
	const actor = requireActor(locals);
	if (!roles.includes(actor.role)) throw error(403, 'Akses ditolak');
	return actor;
}

export function serviceFail(err: any) {
	const status = typeof err?.status === 'number' ? err.status : 400;
	const message = err?.message || 'Terjadi kesalahan';
	return { status, message };
}
