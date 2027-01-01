import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

export class ApiAuthError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string
	) {
		super(message);
		this.name = 'ApiAuthError';
	}
}

function allowedOrigin(): string | null {
	return env.API_CORS_ORIGIN || process.env.API_CORS_ORIGIN || null;
}

export function corsHeaders(event: RequestEvent): Record<string, string> {
	const headers: Record<string, string> = {
		'Cache-Control': 'no-store',
		Vary: 'Origin'
	};
	const origin = event.request.headers.get('origin');
	const allowed = allowedOrigin();
	if (origin && (allowed === '*' || allowed === origin)) {
		headers['Access-Control-Allow-Origin'] = origin;
		headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
		headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
	}
	return headers;
}

export function withCors(event: RequestEvent, response: Response): Response {
	const headers = new Headers(response.headers);
	for (const [key, value] of Object.entries(corsHeaders(event))) headers.set(key, value);
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

export function apiError(status: number, code: string, message: string): Response {
	return json({ error: { code, message } }, { status });
}

function getStatus(err: unknown): number {
	const status = (err as { status?: unknown }).status;
	return typeof status === 'number' ? status : 500;
}

export function apiRoute(
	handler: (event: RequestEvent) => Promise<Response>
): (event: RequestEvent) => Promise<Response> {
	return async (event) => {
		if (event.request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: corsHeaders(event) });
		}

		try {
			const response = await handler(event);
			return withCors(event, response);
		} catch (err) {
			if (err instanceof ApiAuthError) {
				return withCors(event, apiError(err.status, err.code, err.message));
			}

			const status = getStatus(err);
			if (status >= 500) console.error('[api] unhandled error:', err);

			const code =
				status === 400
					? 'VALIDATION_ERROR'
					: status === 403
						? 'FORBIDDEN'
						: status === 404
							? 'NOT_FOUND'
							: status === 429
								? 'TOO_MANY_REQUESTS'
								: 'INTERNAL_ERROR';

			return withCors(
				event,
				apiError(
					status,
					code,
					status === 500 ? 'Terjadi kesalahan server.' : 'Permintaan tidak dapat diproses.'
				)
			);
		}
	};
}

export const apiOptions = (event: RequestEvent): Response => {
	if (event.request.method !== 'OPTIONS') {
		return new Response(null, { status: 405, headers: corsHeaders(event) });
	}
	return new Response(null, { status: 204, headers: corsHeaders(event) });
};
