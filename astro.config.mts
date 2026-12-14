// @ts-check
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import cloudflare from '@astrojs/cloudflare'
import { unified } from '@astrojs/markdown-remark'
import { visit } from 'unist-util-visit'
import type { PhrasingContent } from 'mdast'

const toId = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

// https://astro.build/config
export default defineConfig({
    integrations: [react()],
	adapter: cloudflare({
		imageService: 'cloudflare'
    }),
	markdown: {
		processor: unified({
			remarkPlugins: [
				() => (tree) => {
					visit(tree, 'text', (node, index, parent) => {
						if (!parent || index === undefined || !node.value.includes('![[')) return

						const regex = /!\[\[([^\]]+)\]\]/g
						const parts: PhrasingContent[] = []
						let lastIndex = 0
						let match

						while ((match = regex.exec(node.value)) !== null) {
							if (match.index > lastIndex) parts.push({ type: 'text', value: node.value.slice(lastIndex, match.index) })

							const rawTarget = match[1].split('|')[0].trim()
							const filename = rawTarget.split('/').pop()?.trim()

							parts.push({
								type: 'image',
								url: `/covers/${filename}`,
								alt: filename ?? ''
							})

							lastIndex = regex.lastIndex
						}

						if (parts.length > 0) {
							if (lastIndex < node.value.length) parts.push({ type: 'text', value: node.value.slice(lastIndex) })

							parent.children.splice(index, 1, ...parts)
						}
					}),
					visit(tree, 'text', (node, index, parent) => {
						if (!parent || index === undefined || !node.value.includes('[[')) return
						
						const regex = /\[\[([^\]]+)\]\]/g
						const parts: PhrasingContent[] = []
						let lastIndex = 0
						let match

						while ((match = regex.exec(node.value)) !== null) {
							if (match.index > lastIndex) parts.push({ type: 'text', value: node.value.slice(lastIndex, match.index) })

							const [target, alias] = match[1].split('|').map(s => s.trim())

							parts.push({
								type: 'link',
								url: toId(target).includes('series') ? `/series/${toId(target)}` : `/reviews/${toId(target)}`,
								children: [{ type: 'text', value: alias || target }]
							})

							lastIndex = regex.lastIndex
						}

						if (parts.length > 0) {
							if (lastIndex < node.value.length) parts.push({ type: 'text', value: node.value.slice(lastIndex) })

							parent.children.splice(index, 1, ...parts)
						}
					})
				}
			],
			rehypePlugins: [
				() => (tree) => {
					const start = tree.children.findIndex(x => x.type === 'element' && x.tagName === 'h2' && x.children?.[0]?.type === 'text' && /^reading journey$/i.test(x.children[0].value.trim()))
					if (start === -1) return
					
					const nextH2 = tree.children.findIndex((x, i) => i > start && x.type === 'element' && /^h[1-6]$/.test(x.tagName))
					tree.children.splice(start, nextH2 === -1 ? tree.children.length - start : nextH2 - start)
				}
			]
        })
	},
	image: {
		layout: 'constrained'
	}
})
