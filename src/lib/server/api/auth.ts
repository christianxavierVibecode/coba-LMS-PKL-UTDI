import type { RequestEvent } from '@sveltejs/kit';
import { verifyAccessToken } from '$lib/server/auth/jwt';
import { AuthService, type ApiUser } from '$lib/server/services/auth.service';
import { ApiAuthError } from './http';

export function publicApiUser(user: ApiUser) {
	return { id: user.id, nama: user.nama, email: user.email, role: user.role };
}

export interface AuthContext {
	user: ApiUser;
	token: string;
	claims: { sub: string; role: string; email: string; nama: string };
}

export async function requireApiUser(
	event: RequestEvent,
	roles: Array<'ADMIN' | 'MENTOR'>
): Promise<AuthContext> {
	const header = event.request.headers.get('authorization');
	if (!header || !header.startsWith('Bearer ')) {
		throw new ApiAuthError(401, 'MISSING_TOKEN', 'Token tidak ada.');
	}

	const token = header.slice('Bearer '.length).trim();
	if (!token) throw new ApiAuthError(401, 'MISSING_TOKEN', 'Token tidak ada.');

	let claims;
	try {
		claims = await verifyAccessToken(token);
	} catch (err) {
		const isExpired =
			err instanceof Error &&
			(err.name === 'JWTExpired' || (err as { code?: string }).code === 'ERR_JWT_EXPIRED');
		if (isExpired) {
			throw new ApiAuthError(401, 'TOKEN_EXPIRED', 'Sesi token telah berakhir.');
		}
		if (err instanceof Error && err.message.includes('JWT_ACCESS_SECRET')) {
			throw new ApiAuthError(500, 'SERVER_MISCONFIGURED', 'Konfigurasi API belum valid.');
		}
		throw new ApiAuthError(401, 'INVALID_TOKEN', 'Token tidak valid.');
	}

	const user = await AuthService.getUserById(claims.sub);
	if (!user || !user.isActive) {
		throw new ApiAuthError(401, 'USER_UNAVAILABLE', 'User tidak tersedia.');
	}

	if (!roles.includes(user.role)) {
		throw new ApiAuthError(403, 'FORBIDDEN_ROLE', 'Akses ditolak.');
	}

	return { user, token, claims: claims as AuthContext['claims'] };
}
