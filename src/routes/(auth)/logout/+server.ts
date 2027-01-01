import { redirect, type Cookies, type RequestHandler } from '@sveltejs/kit';
import { AuthGatekeeper } from '$lib/server/auth/gatekeeper';
import { AuditLogService } from '$lib/server/services/audit-log.service';

async function handleLogout(locals: App.Locals, cookies: Cookies): Promise<Response> {
	if (locals.session && locals.user) {
		await AuditLogService.logAction({
			actorId: locals.user.id,
			actorName: locals.user.nama,
			actorEmail: locals.user.email,
			action: 'LOGOUT',
			targetEntity: 'user',
			targetId: locals.user.id
		});
		const blankCookie = await AuthGatekeeper.logout(locals.session.id);
		cookies.set(blankCookie.name, blankCookie.value, { path: '/', ...blankCookie.attributes });
	}
	throw redirect(302, '/login');
}

export const POST: RequestHandler = ({ locals, cookies }) => handleLogout(locals, cookies);
export const GET: RequestHandler = ({ locals, cookies }) => handleLogout(locals, cookies);
