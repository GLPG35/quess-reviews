import { defineCollection } from "astro:content"
import { z } from "astro/zod"
import { glob } from "astro/loaders"
import { readFileSync } from 'node:fs'
import { join } from "node:path"
import { toId } from "./utils"
import { reviewSchema } from "./schemas/review"

const reviews = defineCollection({
	loader: glob({
		pattern: '**/*.md',
		base: './src/content/reviews',
		generateId: ({ entry, base }) => {
			const fileContent = readFileSync(new URL(entry, base), 'utf-8')
			const h1Match = fileContent.match(/^#\s+(.+)$/m)
			const rawTitle = h1Match ? h1Match[1] : String(entry.replace(/\.md$/i, ''))

			return toId(rawTitle)
		}
	}),
	schema: reviewSchema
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
					const id = toId(item.id)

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
