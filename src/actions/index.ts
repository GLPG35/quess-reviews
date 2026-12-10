import { defineAction, ActionError } from "astro:actions"
import { z } from "astro/zod"
import { env } from 'cloudflare:workers'

export const server = {
	sendSuggestion: defineAction({
		accept: 'form',
		input: z.object({
			name: z.string().trim().max(100).nullish().transform(value => value || undefined),
			email: z.preprocess(value => typeof value === 'string' && value.trim() === '' ? null : value, z.email('Please enter a valid email address').nullish().transform(value => value || undefined)),
			message: z.string().trim().min(40, 'Please enter at least 40 characters')
		}),
		handler: async ({ name, email, message }) => {
			const senderName = name || 'Anon'
			const senderEmail = email || undefined

			return env.SUGGESTION_EMAIL.send({
				to: env.PERSONAL_EMAIL,
				from: {
					name: 'Pseudo-Sophical Suggestions',
					email: 'suggestions@pseudosophical.space'
				},
				replyTo: senderEmail,
				subject: `New suggestion from ${senderName}!`,
				text: message
			}).then(({ messageId }) => {
				return { sent: true, messageId }
			}).catch(err => {
				console.error(err)

				throw new ActionError({
					code: 'INTERNAL_SERVER_ERROR',
					message: 'Failed to send suggestion. Try again.'
				})
			})
		}
	})
}
