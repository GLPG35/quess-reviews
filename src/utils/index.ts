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
