import { useState } from "react"
import { Tag } from "lucide-react"
import { motion, AnimatePresence } from 'motion/react'

const normalize = (string: string) => string.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

const Tags = ({ tags, activeTags, actionLink, searchParams }: { tags: string[], activeTags: string[], actionLink: string, searchParams: string }) => {
	const [show, setShow] = useState(false)
	const [active, setActive] = useState([...activeTags.filter(Boolean)])
	const [search, setSearch] = useState('')

	const normalizedSearch = normalize(search)
	const compactSearch = normalizedSearch.replace(/\s+/g, '')

	const filteredTags = tags.filter(tag => {
		if (!normalizedSearch) return true

		const normalizedTag = normalize(tag)
		const compactTag = normalizedTag.replace(/\s+/g, '')

		return normalizedTag.includes(normalizedSearch) || compactTag.includes(compactSearch)
	})

	return (
		<div className="tagsContainer">
			<button onClick={() => setShow(!show)}><Tag /> Tags</button>
			<AnimatePresence>
				{show &&
					<motion.form action={actionLink} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} className="tagList">
						<input type="search" onChange={e => setSearch(e.currentTarget.value)} value={search} placeholder="Search tags..." />
						{searchParams && <input type="hidden" name="q" id="q" value={searchParams} />}
						<input type="hidden" name="tags" id="tags" value={active.join(',')} />
						<div className="list">
							{filteredTags.length > 0 ?
								filteredTags.map(tag => (
									<div role="button" key={tag} className={`tag ${active.includes(tag) ? 'active' : ''}`} onClick={() => setActive(prev => prev.includes(tag) ? prev.filter(x => x !== tag) : [...prev, tag])}>
										{tag.replaceAll('_', ' ')}
									</div>
								))
							:
								<div className="noResults">No tags match this search.</div>
							}
						</div>
						<button>Apply tags</button>
					</motion.form>
				}
			</AnimatePresence>
		</div>
	)
}

export default Tags
