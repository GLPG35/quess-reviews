import { toId } from "src/utils"
import z from "zod"

export const reviewSchema = z.object({
	id: z.string(),
	tags: z.array(z.string()).default([]),
	origin: z.string(),
	class: z.string().default('review'),
	cover: z.preprocess(value => {
		const raw = Array.isArray(value) ? value.flat(Infinity)[0] : value
		if (typeof raw !== 'string') return raw

		return raw.replace(/^\[\[|\]\]$/g, '').split('/').pop()?.replace(/\.[^.]+$/, '')
	}, z.string()).transform(filename => `/covers/${filename}`),
	author: z.string().transform(value => ({
		raw: value,
		list: value.split(';').map(a => a.trim()).filter(Boolean)
	})),
	comment: z.string().transform(text => 
		text.split(/(\[\[[^\]]+\]\])/g).filter(Boolean).map(segment => {
			const match = segment.match(/^\[\[([^|\]]+)(?:\|([^\]]+))?\]\]$/)
			if (!match) return { type: 'text', value: segment }

			const [, target, alias] = match
			return {
				type: 'link',
				href: `/reviews/${toId(target.trim())}`,
				label: (alias ?? target).trim()
			}
		})
	),
	translator: z.string().transform(value => ({
		raw: value,
		list: value.split(';').map(a => a.trim()).filter(Boolean)
	})).optional(),
	rating: z.number().transform(value => Math.round(value * 100) / 100),
	date_started: z.coerce.date(),
	date_finished: z.coerce.date(),
	series: z.string().optional(),
	series_n: z.number().optional(),
	length_p: z.number().int().optional(),
	length_w: z.number().int().optional(),
	length_c: z.number().int().optional(),
	isbn: z.union([z.string(), z.number()]).transform(String).optional(),
	olid: z.string().optional(),
	language: z.string().trim().toLowerCase().regex(/^[a-z]{3}$/).optional()
})

export const seriesSchema = z.object({
	id: z.string(),
	tags: z.array(z.string()),
	origin: z.string(),
	class: z.string(),
	author: z.string().transform(value => ({
		raw: value,
		list: value.split(';').map(a => a.trim()).filter(Boolean)
	})),
	translator: z.string().transform(value => ({
		raw: value,
		list: value.split(';').map(a => a.trim()).filter(Boolean)
	})).optional()
})
