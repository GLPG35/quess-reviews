import * as yaml from 'js-yaml'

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
		const width = Math.max(1, Math.min(bitmap.width, targetWidth))
		const height = Math.max(1, Math.round((bitmap.height / bitmap.width) * width))
		
		const canvas = document.createElement('canvas')
		canvas.width = width
		canvas.height = height
		
		const ctx = canvas.getContext('2d')!
		ctx.imageSmoothingEnabled = true
		ctx.imageSmoothingQuality = 'high'
		ctx.drawImage(bitmap, 0, 0, width, height)

		const encode = (type: string, quality: number) => new Promise<Blob>((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(`Failed ${type}`)), type, quality))
	
		const webpBlob = await encode('image/webp', 0.8)
		variants.push({
			filename: `${baseName}-${targetWidth}.webp`,
			buffer: await webpBlob.arrayBuffer()
		})
		
		const avifBlob = await encode('image/avif', 0.5)
		if (avifBlob.type === 'image/avif') {
			variants.push({
				filename: `${baseName}-${targetWidth}.avif`,
				buffer: await avifBlob.arrayBuffer()
			})
		}
	}

	bitmap.close()
	return variants
}

export const toId = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
