import { X } from "lucide-react"
import { useState, type PropsWithChildren } from "react"
import { motion, AnimatePresence } from "framer-motion"

const Menu = ({ children }: PropsWithChildren) => {
	const [show, setShow] = useState(false)
	
	return (
		<div className="submenu">
			<div className="icon" onClick={() => setShow(true)}>
				{children}
			</div>
			<AnimatePresence>
				{show &&
					<motion.nav initial={{ x: '-110%' }} animate={{ x: 0 }} exit={{ x: '-110%' }} transition={{ ease: [0.65, 0.05, 0.36, 1], duration: 0.3 }}>
						<button onClick={() => setShow(false)}>
							<X />
						</button>
						<a href="/">Home</a>
						<a href="/library/1">Library</a>
						<a href="/series">Series</a>
						<a href="/scale">Review Scale</a>
						<a href="/contact">Contact Me</a>
					</motion.nav>
				}
			</AnimatePresence>
		</div>
	)
}

export default Menu
