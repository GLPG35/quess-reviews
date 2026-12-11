import { Sun, Moon } from "lucide-react"
import { useStore } from '@nanostores/react'
import { darkTheme, applyTheme } from "src/store"
import { useEffect } from "react"
import { motion, AnimatePresence } from "motion/react"

const ThemeSwitcher = () => {
	const theme = useStore(darkTheme)

	useEffect(() => {
		applyTheme(theme)
	}, [theme])
	
	return (
		<button className="themeSwitcher" onClick={() => darkTheme.set(theme === 'dark' ? 'light' : 'dark')}>
			<AnimatePresence mode="popLayout">
				{theme === 'dark' ?
					<motion.div initial={{ rotate: -360, scale: 0 }} animate={{ scale: 1, rotate: 0 }} exit={{ rotate: 360, scale: 0 }} className="themeIcon" key='dark'>
						<Moon />
					</motion.div>
				:
					<motion.div initial={{ rotate: 360, scale: 0 }} animate={{ scale: 1, rotate: 0 }} exit={{ rotate: -360, scale: 0 }} className="themeIcon" key='light'>
						<Sun />
					</motion.div>
				}
			</AnimatePresence>
		</button>
	)
}

export default ThemeSwitcher
