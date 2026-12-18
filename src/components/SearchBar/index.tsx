import { Search } from "lucide-react"
import { useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"

const SearchBar = () => {
	const [active, setActive] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)

	const handleClick = () => {
		!active ? inputRef.current?.focus() : inputRef.current?.blur()

		setActive(!active)
	}
	
	return (
		<div className="searchBarContainer">
			<button onClick={handleClick}>
				<Search />
			</button>
			<AnimatePresence>
				{active &&
					<motion.form action="/library/search/1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
						<input type="text" placeholder="Search reviews..." name="q" id="q" defaultValue={new URLSearchParams(window.location.search).get('q') ?? ''} ref={inputRef} />
						<input type="hidden" name="tags" id="tags" value={new URLSearchParams(window.location.search).getAll('tags').flatMap(tag => tag.split(',')).join(',') ?? ''} />
						<input type="hidden" name="exTags" id="exTags" value={new URLSearchParams(window.location.search).getAll('exTags').flatMap(tag => tag.split(',')).join(',') ?? ''} />
					</motion.form>
				}
			</AnimatePresence>
		</div>
	)
}

export default SearchBar
