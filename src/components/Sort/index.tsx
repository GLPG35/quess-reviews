import { useState, type PropsWithChildren } from "react"
import { ArrowDownUp } from "lucide-react"
import { motion, AnimatePresence } from 'motion/react'

const Sort = ({ children }: PropsWithChildren) => {
	const [show, setShow] = useState(false)
	
	return (
		<div className="sortContainer">
			<button onClick={() => setShow(!show)}><ArrowDownUp /> Sort</button>
			<AnimatePresence>
				{show &&
					<motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} className="sortList">
						{children}
					</motion.div>
				}
			</AnimatePresence>
		</div>
	)
}

export default Sort
