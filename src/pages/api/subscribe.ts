import type { APIRoute } from "astro"
import { env } from 'cloudflare:workers'

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
	const { email } = await request.json()

	if (!email || typeof email !== 'string' || !email.includes('@')) {
		return new Response(JSON.stringify({ error: 'Invalid email address' }), { status: 400 })
	}

	const headers = {
		Authorization: `Bearer ${env.RESEND_API_KEY}`,
		'Content-Type': 'application/json'
	}

	const res = await fetch(`https://api.resend.com/contacts`, {
		method: 'POST',
		headers,
		body: JSON.stringify({
			email: email.trim().toLowerCase(),
			unsubscribed: false,
			segments: [
				{ id: env.RESEND_SEGMENT_ID }
			]
		})
	})

	if (!res.ok) {
		const errorBody = await res.json().catch(() => {})
		const message = ((errorBody as Error)?.message || '').toLowerCase()

		if (res.status === 409 || message.includes('already exists')) {
			const segRes = await fetch(`https://api.resend.com/contacts/${email.trim().toLowerCase()}/segments/${env.RESEND_SEGMENT_ID}`, {
				method: 'POST',
				headers,
			})

			if (!segRes.ok) {
				console.error(await segRes.text())

				return new Response(JSON.stringify({ error: 'Failed to add existing contact to segment' }), { status: segRes.status })
			}

			return new Response(JSON.stringify({ ok: true, alreadySubscribed: true }), { status: 200 })
		}
		
		return new Response(JSON.stringify({ error: 'Failed to subscribe' }), { status: res.status })
	}

	return new Response(JSON.stringify({ ok: true }), { status: 200 })
}
