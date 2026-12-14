import * as yaml from 'js-yaml'
import decodePng from '@jsquash/png/decode'
import decodeJpeg from '@jsquash/jpeg/decode'
import decodeWebp from '@jsquash/webp/decode'
import decodeAvif from '@jsquash/avif/decode'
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

const decodeToData = async (file: File): Promise<ImageData> => {
	const buffer = await file.arrayBuffer()
	const type = file.type.toLowerCase()
	const name = file.name.toLowerCase()

	if (type === 'image/png' || name.endsWith('.png')) return decodePng(buffer)
	if (type === 'image/avif' || name.endsWith('.avif')) {
		const decoded = await decodeAvif(buffer)

		if (!decoded) throw new Error('Failed to decode AVIF image')
		return decoded
	}
	if (type === 'image/webp' || name.endsWith('.webp')) return decodeWebp(buffer)

	return decodeJpeg(buffer)
} 

const cloneData = (img: ImageData) => new ImageData(new Uint8ClampedArray(img.data), img.width, img.height)

export const imageVariants = async (file: File, ogName: string, widths = [400, 800]) => {
	const baseName = ogName.replace(/\.[^.]+$/, '')
	const sourceImageData = await decodeToData(file)

	const variants: { filename: string, buffer: ArrayBuffer }[] = []

	for (const targetWidth of widths) {
		const width = Math.max(1, Math.min(sourceImageData.width, targetWidth))
		const height = Math.max(1, Math.round((sourceImageData.height / sourceImageData.width) * width))
		
		const resized = width === sourceImageData.width ? cloneData(sourceImageData) : await resize(cloneData(sourceImageData), { width, height })

		const webpBuffer= await encodeWebp(cloneData(resized), { quality: 80 })
		const avifBuffer = await encodeAvif(cloneData(resized), { quality: 40 })

		variants.push({ filename: `${baseName}-${targetWidth}.webp`, buffer: webpBuffer }, { filename: `${baseName}-${targetWidth}.avif`, buffer: avifBuffer })
	}

	return variants
}

export const toId = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

export const toName = (text: string): string => text.split('/').pop()!.split('.').shift()!
