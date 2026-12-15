import type { APIRoute } from "astro"
import { env } from 'cloudflare:workers'

export const prerender = false

export const POST: APIRoute = async ({ request, redirect }) => {
	const contentType = request.headers.get('content-type') || ''
	const isJson = contentType.includes('application/json')
	let email = ''

	if (isJson) {
		const body: any = await request.json().catch(() => ({}))
		email = typeof body?.email === 'string' ? body.email : ''
	} else {
		const formData = await request.formData().catch(() => null)
		const raw = formData?.get('email')
		email = typeof raw === 'string' ? raw : ''
	}

	const referer = request.headers.get('referer')
	const returnUrl = referer ? new URL(referer) : new URL('/', request.url)
	const respond = (status: number, payload: Record<string, unknown>, queryStatus: string) => {
		if (isJson) return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } })

		returnUrl.searchParams.set('subscribe', queryStatus)
		return redirect(returnUrl.pathname + returnUrl.search, 303)
	}
	
	const cleanEmail = email.trim().toLowerCase()
	if (!cleanEmail || !cleanEmail.includes('@')) return respond(400, { error: 'Invalid email address' }, 'nvalid')

	const headers = {
		Authorization: `Bearer ${env.RESEND_API_KEY}`,
		'Content-Type': 'application/json'
	}

	const res = await fetch(`https://api.resend.com/contacts`, {
		method: 'POST',
		headers,
		body: JSON.stringify({
			email: cleanEmail,
			unsubscribed: false,
			segments: [
				{ id: env.RESEND_SEGMENT_ID }
			]
		})
	})

	if (!res.ok) {
		const errorBody = await res.json().catch(() => ({}))
		const message = ((errorBody as Error)?.message || '').toLowerCase()

		if (res.status === 409 || message.includes('already exists')) {
			const segRes = await fetch(`https://api.resend.com/contacts/${encodeURIComponent(cleanEmail)}/segments/${env.RESEND_SEGMENT_ID}`, {
				method: 'POST',
				headers
			})

			if (!segRes.ok) {
				console.error(await segRes.text())

				return respond(segRes.status, { error: 'Failed to add existing contact to segment' }, 'error')
			}

			return respond(200, { ok: true, alreadySubscribed: true }, 'success')
		}
		
		return respond(res.status, { error: 'Failed to subscribe' }, 'error')
	}

	return respond(200, { ok: true }, 'success')
}
