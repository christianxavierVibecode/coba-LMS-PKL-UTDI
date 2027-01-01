import { json } from '@sveltejs/kit';
import { issueAccessToken } from '$lib/server/auth/jwt';
import { apiError, apiOptions, apiRoute } from '$lib/server/api/http';
import { AuthService } from '$lib/server/services/auth.service';
import { AuditLogService } from '$lib/server/services/audit-log.service';
import { loginSchema } from '$lib/validators/auth';
import { authRateLimiter } from '$lib/server/utils/rate-limiter';
import { publicApiUser } from '$lib/server/api/auth';

export const POST = apiRoute(async (event) => {
	const ipAddress = (() => {
		try {
			return event.getClientAddress();
		} catch {
			return 'unknown';
		}
	})();

	const limit = authRateLimiter.check(`api_login:${ipAddress}`, 10, 60_000);
	if (!limit.allowed) {
		return apiError(429, 'TOO_MANY_REQUESTS', 'Terlalu banyak percobaan login. Coba lagi nanti.');
	}

	const body = await event.request.json().catch(() => null);
	const parsed = loginSchema.safeParse(body);
	if (!parsed.success) {
		return apiError(
			400,
			'VALIDATION_ERROR',
			parsed.error.issues[0]?.message ?? 'Input tidak valid.'
		);
	}

	const auth = await AuthService.authenticate(parsed.data.email, parsed.data.password);
	if (!auth.user) {
		await AuditLogService.logAction({
			action: 'API_LOGIN_FAILED',
			targetEntity: 'user',
			metadata: {
				email: parsed.data.email,
				ipAddress,
				reason: auth.reason === 'inactive' ? 'inactive' : 'invalid_credentials'
			}
		});
		return apiError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.');
	}

	const issued = await issueAccessToken(auth.user);
	await AuditLogService.logAction({
		actorId: auth.user.id,
		actorName: auth.user.nama,
		actorEmail: auth.user.email,
		action: 'API_LOGIN',
		targetEntity: 'user',
		targetId: auth.user.id,
		metadata: { email: auth.user.email, ipAddress }
	});

	return json({
		accessToken: issued.token,
		tokenType: 'Bearer',
		expiresIn: issued.expiresIn,
		user: publicApiUser(auth.user)
	});
});

export const OPTIONS = apiOptions;
