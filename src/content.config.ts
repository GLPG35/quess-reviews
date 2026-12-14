import { defineCollection } from "astro:content"
import { z } from "astro/zod"
import { glob } from "astro/loaders"
import { readFileSync } from 'node:fs'
import { join } from "node:path"
import { toId } from "./utils"
import { reviewSchema, seriesSchema } from "./schemas/review"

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
	loader: glob({
		pattern: '**/*.md',
		base: './src/content/series',
		generateId: ({ entry, base }) => {
			const fileContent = readFileSync(new URL(entry, base), 'utf-8')
			const h1Match = fileContent.match(/^#\s+(.+)$/m)
			const rawTitle = h1Match ? h1Match[1] : String(entry.replace(/\.md$/i, ''))

			return toId(rawTitle)
		}
	}),
	schema: seriesSchema
})

export const collections = { reviews, series }
