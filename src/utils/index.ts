import * as yaml from 'js-yaml'
import { join } from 'node:path'
import { imageSizeFromFile } from 'image-size/fromFile'
import resize from '@jsquash/resize'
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

export const getCover = async (cover: string) => {
	const fileName = cover.split('/').pop()
	const filePath = join(process.cwd(), `public/covers`, fileName as string)
	const { width, height } = await imageSizeFromFile(filePath)

	return {
		src: `/covers/${fileName}`,
		width,
		height
	}
}

export const imageVariants = async (file: File, ogName: string, widths = [400, 800]) => {
	const baseName = ogName.replace(/\.[^.]+$/, '')
	const bitmap = await createImageBitmap(file)

	const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
	const ctx = canvas.getContext('2d')!
	ctx.drawImage(bitmap, 0, 0)

	const sourceImageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
	bitmap.close()

	const targetWidths = widths.filter(w => w <= sourceImageData.width)

	if (targetWidths.length === 0) targetWidths.push(sourceImageData.width)

	const variants: { filename: string, buffer: ArrayBuffer }[] = []

	for (const width of targetWidths) {
		const height = Math.round((sourceImageData.height / sourceImageData.width) * width)

		const resized = width === sourceImageData.width ? sourceImageData : await resize(sourceImageData, { width, height })

		const [webpBuffer, avifBuffer] = await Promise.all([
			encodeWebp(resized, { quality: 80 }),
			encodeAvif(resized, { quality: 40 })
		])

		variants.push(
			{ filename: `${baseName}-${width}.webp`, buffer: webpBuffer },
			{ filename: `${baseName}-${width}.avif`, buffer: avifBuffer }
		)
	}

	return variants
}
