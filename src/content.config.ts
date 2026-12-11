import { defineCollection } from "astro:content"
import { z } from "astro/zod"
import { file, glob } from "astro/loaders"
import { readFileSync } from 'node:fs'
import { imageSize } from 'image-size'
import { join } from "node:path"

const reviews = defineCollection({
	loader: glob({
		pattern: '**/*.md',
		base: './src/content/reviews',
		generateId: ({ entry, base }) => {
			const fileContent = readFileSync(new URL(entry, base), 'utf-8')
			const h1Match = fileContent.match(/^#\s+(.+)$/m)
			const rawTitle = h1Match ? h1Match[1] : String(entry.replace(/\.md$/i, ''))

			return rawTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
		}
	}),
	schema: z.object({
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
		comment: z.string(),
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
})

const series = defineCollection({
	loader: {
		name: 'series-loader',
		load: async ({ store, parseData, watcher }) => {
			const filePath = join(process.cwd(), 'src/content/series.json')
			const sync = async () => {
				const items = JSON.parse(readFileSync(filePath, 'utf-8'))
				store.clear()

				for (const item of items) {
					const id = item.id.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

					const data = await parseData({ id, data: item })
					store.set({ id, data })
				}
			}

			await sync()
			watcher?.on('change', (changedPath) => {
				if (changedPath === filePath) sync()
			})
		}
	},
	schema: z.object({
		id: z.string(),
		cleanId: z.string(),
		name: z.string(),
		author: z.array(z.string()),
		cover: z.string().transform(filename => `/covers/series/${filename}`),
		description: z.string()
	})
})

export const collections = { reviews, series }
