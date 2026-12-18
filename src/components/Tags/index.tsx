import { useState } from "react"
import { Tag } from "lucide-react"
import { motion, AnimatePresence } from 'motion/react'

const normalize = (string: string) => string.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()

const Tags = ({ tags, activeTags, excludeTags, actionLink, searchParams }: { tags: string[], activeTags: string[], excludeTags: string[], actionLink: string, searchParams: string }) => {
	const [show, setShow] = useState(false)
	const [active, setActive] = useState([...activeTags.filter(Boolean)])
	const [exclude, setExclude] = useState<string[]>([...excludeTags].filter(Boolean))
	const [search, setSearch] = useState('')

	const normalizedSearch = normalize(search)
	const compactSearch = normalizedSearch.replace(/\s+/g, '')

	const filteredTags = tags.filter(tag => {
		if (!normalizedSearch) return true

		const normalizedTag = normalize(tag)
		const compactTag = normalizedTag.replace(/\s+/g, '')

		return normalizedTag.includes(normalizedSearch) || compactTag.includes(compactSearch)
	})

	const handleTag = (tag: string) => () => {
		if (active.includes(tag)) {
			setActive(prev => prev.filter(x => x !== tag))
			return setExclude(prev => [...prev, tag])
		}

		if (exclude.includes(tag)) {
			return setExclude(prev => prev.filter(x => x !== tag))
		}
		
		setActive(prev => [...prev, tag])
	}

	return (
		<div className="tagsContainer">
			<button onClick={() => setShow(!show)}><Tag /> Tags</button>
			<AnimatePresence>
				{show &&
					<motion.form action={actionLink} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} className="tagList">
						<input type="search" onChange={e => setSearch(e.currentTarget.value)} value={search} placeholder="Search tags..." />
						{searchParams && <input type="hidden" name="q" id="q" value={searchParams} />}
						<input type="hidden" name="tags" id="tags" value={active.join(',')} />
						{exclude.length > 0 && <input type="hidden" name="exTags" id="exTags" value={exclude.join(',')} />}
						<div className="list">
							{filteredTags.length > 0 ?
								filteredTags.map(tag => (
									<div role="button" key={tag} className={`tag ${active.includes(tag) ? 'active' : ''} ${exclude.includes(tag) ? 'exclude' : ''}`} onClick={handleTag(tag)}>
										{tag.replaceAll('_', ' ')}
									</div>
								))
							:
								<div>No tags match this search.</div>
							}
						</div>
						<span className={`message ${filteredTags.length < 1 ? 'hidden' : ''}`}>Tap twice to exclude a tag!</span>
						<button>Apply tags</button>
					</motion.form>
				}
			</AnimatePresence>
		</div>
	)
}

export default Tags
