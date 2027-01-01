import { SignJWT, jwtVerify } from 'jose';
import { env } from '$env/dynamic/private';

export type ApiRole = 'ADMIN' | 'MENTOR' | 'SISWA';

export interface AccessTokenClaims {
	sub: string;
	role: ApiRole;
	email: string;
	nama: string;
	iat?: number;
	exp?: number;
	iss?: string;
	aud?: string | string[];
	jti?: string;
}

function secretValue(): string {
	return env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET || '';
}

function issuer(): string {
	return env.JWT_ISSUER || process.env.JWT_ISSUER || 'nesaga-learning';
}

function audience(): string {
	return env.JWT_AUDIENCE || process.env.JWT_AUDIENCE || 'nesaga-api';
}

function ttlSeconds(): number {
	const raw = Number(env.JWT_ACCESS_TTL || process.env.JWT_ACCESS_TTL || 3600);
	return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 3600;
}

function key(): Uint8Array {
	const value = secretValue();
	if (value.length < 32) {
		throw new Error('JWT_ACCESS_SECRET belum diset atau terlalu pendek (minimal 32 karakter)');
	}
	return new TextEncoder().encode(value);
}

export async function issueAccessToken(user: {
	id: string;
	email: string;
	nama: string;
	role: ApiRole;
}): Promise<{ token: string; expiresIn: number; expiresAt: Date }> {
	const expiresIn = ttlSeconds();
	const token = await new SignJWT({
		role: user.role,
		email: user.email,
		nama: user.nama
	})
		.setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
		.setSubject(user.id)
		.setIssuer(issuer())
		.setAudience(audience())
		.setIssuedAt()
		.setExpirationTime(`${expiresIn}s`)
		.sign(key());

	return { token, expiresIn, expiresAt: new Date(Date.now() + expiresIn * 1000) };
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
	const { payload } = await jwtVerify(token, key(), {
		algorithms: ['HS256'],
		issuer: issuer(),
		audience: audience()
	});

	if (
		typeof payload.sub !== 'string' ||
		(payload.role !== 'ADMIN' && payload.role !== 'MENTOR') ||
		typeof payload.email !== 'string' ||
		typeof payload.nama !== 'string'
	) {
		throw new Error('INVALID_TOKEN');
	}

	return payload as unknown as AccessTokenClaims;
}
