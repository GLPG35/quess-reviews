import { persistentAtom } from "@nanostores/persistent"

export const darkTheme = persistentAtom<'dark' | 'light'>('theme', 'dark')

export const gitToken = persistentAtom<string>('gitToken', '')

export const applyTheme = (theme: 'dark' | 'light') => {
	if (typeof window === 'undefined') return

	const root = document.documentElement
	root.classList.toggle('light', theme === 'light')
}
