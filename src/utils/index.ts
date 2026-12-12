import * as yaml from 'js-yaml'
import encodeWebp from '@jsquash/webp/encode'
import encodeAvif from '@jsquash/avif/encode'

interface MdYaml {
	OLID?: string
	author?: string
	class?: string
	comment?: string
	cover?: string
	date_finished?: string
	date_started?: string
	id?: string
	length_p?: number
	origin?: string
	rating?: number
	tags?: string[]
}

interface ParsedMdYaml {
	data: MdYaml,
	content: string
}

export const parseMdYaml = (text: string): ParsedMdYaml => {
	const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)

	if (!match) return { data: {}, content: text }

	const data = yaml.load(match[1]) as MdYaml || {}
	const content = match[2]

	return { data, content }
}

export const imageVariants = async (file: File, ogName: string, widths = [400, 800]) => {
	const baseName = ogName.replace(/\.[^.]+$/, '')
	const bitmap = await createImageBitmap(file)

	const variants: { filename: string, buffer: ArrayBuffer }[] = []

	for (const targetWidth of widths) {
		const width = (Math.min(bitmap.width, targetWidth))
		const height = Math.round((bitmap.height / bitmap.width) * width)
		
		const canvas = new OffscreenCanvas(width, height)
		const ctx = canvas.getContext('2d')!
		ctx.imageSmoothingEnabled = true
		ctx.imageSmoothingQuality = 'high'
		ctx.drawImage(bitmap, 0, 0, width, height)
	
		const webpBuffer = await encodeWebp(ctx.getImageData(0, 0, width, height), { quality: 80 })
		const avifBuffer = await encodeAvif(ctx.getImageData(0, 0, width, height), { quality: 40 })

		variants.push(
			{ filename: `${baseName}-${targetWidth}.webp`, buffer: webpBuffer },
			{ filename: `${baseName}-${targetWidth}.avif`, buffer: avifBuffer }
		)
	}

	bitmap.close()
	return variants
}

export const toId = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
