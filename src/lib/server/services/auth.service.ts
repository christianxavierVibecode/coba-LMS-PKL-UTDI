import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';
import {
	issueAccessToken,
	verifyAccessToken,
	type AccessTokenClaims,
	type ApiRole
} from '$lib/server/auth/jwt';

export interface ApiUser {
	id: string;
	email: string;
	nama: string;
	role: ApiRole;
	isActive: boolean;
	mustChangePassword: boolean;
}

type UserRow = {
	id: string;
	email: string;
	nama: string;
	role: ApiRole;
	isActive: boolean;
	mustChangePassword: boolean;
	passwordHash: string | null;
};

function toApiUser(user: UserRow): ApiUser {
	return {
		id: user.id,
		email: user.email,
		nama: user.nama,
		role: user.role,
		isActive: user.isActive,
		mustChangePassword: user.mustChangePassword
	};
}

export const AuthService = {
	async authenticate(
		email: string,
		password: string
	): Promise<{ user: ApiUser | null; reason: 'invalid' | 'inactive' | null }> {
		const [user] = await db
			.select({
				id: users.id,
				email: users.email,
				nama: users.nama,
				role: users.role,
				isActive: users.isActive,
				mustChangePassword: users.mustChangePassword,
				passwordHash: users.passwordHash
			})
			.from(users)
			.where(eq(users.email, email.trim().toLowerCase()))
			.limit(1);

		if (!user?.passwordHash) return { user: null, reason: 'invalid' };
		if (!user.isActive) return { user: null, reason: 'inactive' };

		const valid = await bcrypt.compare(password, user.passwordHash);
		if (!valid) return { user: null, reason: 'invalid' };

		return { user: toApiUser(user), reason: null };
	},

	async verifyCredentials(email: string, password: string): Promise<ApiUser | null> {
		const result = await this.authenticate(email, password);
		return result.user;
	},

	async login(email: string, password: string) {
		const user = await this.verifyCredentials(email, password);
		if (!user) return null;
		const issued = await issueAccessToken(user);
		return { user, token: issued.token, expiresIn: issued.expiresIn, expiresAt: issued.expiresAt };
	},

	async getUserById(id: string): Promise<ApiUser | null> {
		const [user] = await db
			.select({
				id: users.id,
				email: users.email,
				nama: users.nama,
				role: users.role,
				isActive: users.isActive,
				mustChangePassword: users.mustChangePassword,
				passwordHash: users.passwordHash
			})
			.from(users)
			.where(eq(users.id, id))
			.limit(1);
		return user ? toApiUser(user) : null;
	},

	async getAuthContext(
		token: string
	): Promise<{ user: ApiUser; claims: AccessTokenClaims } | null> {
		const claims = await verifyAccessToken(token);
		const user = await this.getUserById(claims.sub);
		if (!user || !user.isActive) return null;
		return { user, claims };
	}
};
