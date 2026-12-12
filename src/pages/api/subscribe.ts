import type { APIRoute } from "astro"
import { env } from 'cloudflare:workers'

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
	const { email } = await request.json()

	if (!email || typeof email !== 'string' || !email.includes('@')) {
		return new Response(JSON.stringify({ error: 'Invalid email address' }), { status: 400 })
	}

	const res = await fetch(`https://api.resend.com/contacts`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${env.RESEND_API_KEY}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			email: email.trim().toLowerCase(),
			unsubscribed: false,
			segments: [
				{ id: env.RESEND_SEGMENT_ID }
			]
		})
	})

	if (!res.ok) {
		const details = await res.text()
		console.error(details)
		
		return new Response(JSON.stringify({ error: 'Failed to subscribe' }), { status: res.status })
	}

	return new Response(JSON.stringify({ ok: true }), { status: 200 })
}
