import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { loginSchema } from '$lib/validators';
import { AuthGatekeeper, type UserRole } from '$lib/server/auth/gatekeeper';
import { AuditLogService } from '$lib/server/services/audit-log.service';
import { authRateLimiter } from '$lib/server/utils/rate-limiter';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) {
		const redirectToParam = url.searchParams.get('redirectTo');
		const targetPath =
			redirectToParam && redirectToParam.startsWith('/')
				? redirectToParam
				: AuthGatekeeper.getRoleDefaultPath(locals.user.role as UserRole);
		throw redirect(302, targetPath);
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const ipAddress = getClientAddress() || request.headers.get('x-forwarded-for') || '127.0.0.1';
		const rateLimit = authRateLimiter.check(`login_${ipAddress}`, 10, 60000);
		if (!rateLimit.allowed) {
			return fail(429, {
				email: '',
				error: `Terlalu banyak percobaan login. Silakan tunggu ${Math.ceil(rateLimit.resetInMs / 1000)} detik.`
			});
		}

		const formData = await request.formData();
		const email = formData.get('email')?.toString() ?? '';
		const password = formData.get('password')?.toString() ?? '';
		const redirectToParam =
			url.searchParams.get('redirectTo') || formData.get('redirectTo')?.toString();

		const validation = loginSchema.safeParse({ email, password });
		if (!validation.success) {
			const errors = validation.error.flatten().fieldErrors;
			await AuditLogService.logAction({
				actorId: null,
				action: 'LOGIN_FAILED',
				targetEntity: 'user',
				metadata: { email, reason: 'Input tidak valid', ipAddress }
			});
			return fail(400, {
				email,
				error: errors.email?.[0] || errors.password?.[0] || 'Input tidak valid'
			});
		}

		try {
			const { user, cookie } = await AuthGatekeeper.login(
				email,
				password,
				request.headers.get('user-agent')
			);
			cookies.set(cookie.name, cookie.value, { path: '/', ...cookie.attributes });
			await AuditLogService.logAction({
				actorId: user.id,
				action: 'LOGIN',
				targetEntity: 'user',
				targetId: user.id,
				metadata: { email: user.email, role: user.role, ipAddress }
			});

			const targetPath =
				redirectToParam && redirectToParam.startsWith('/')
					? redirectToParam
					: AuthGatekeeper.getRoleDefaultPath(user.role);
			throw redirect(302, targetPath);
		} catch (err: any) {
			if (err?.status === 302 || err?.status === 303 || err?.location) throw err;
			const safeMessages = [
				'Email atau password salah',
				'Akun Anda telah dinonaktifkan. Hubungi administrator.'
			];
			const userMessage = safeMessages.includes(err.message)
				? err.message
				: 'Terjadi kesalahan server. Silakan coba lagi.';
			if (!safeMessages.includes(err.message)) console.error('[login] Unexpected error:', err);
			await AuditLogService.logAction({
				actorId: null,
				action: 'LOGIN_FAILED',
				targetEntity: 'user',
				metadata: { email, reason: err.message, ipAddress }
			});
			return fail(400, { email, error: userMessage });
		}
	}
};
