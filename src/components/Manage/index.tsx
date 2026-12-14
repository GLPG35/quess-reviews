import { useState, type ChangeEvent } from 'react'
import { gitToken } from 'src/store'
import { useStore } from '@nanostores/react'
import type { CollectionEntry } from 'astro:content'
import { toName } from 'src/utils'

const Manage = ({ reviews, series }: { reviews: CollectionEntry<'reviews'>[], series: CollectionEntry<'series'>[] }) => {
	const savedToken = useStore(gitToken)
	const [token, setToken] = useState(savedToken)
	const [loading, setLoading] = useState(false)
	const [errors, setErrors] = useState<string[]>([])
	const [section, setSection] = useState<'reviews'|'series'>('reviews')
	const [search, setSearch] = useState('')
	const [searchLoading, setSearchLoading] = useState(false)
	const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout>()
	const [selectedReviews, setSelectedReviews] = useState<{ id: string, cover: string, filepath: string }[]>([])
	const [selectedSeries, setSelectedSeries] = useState<{ id: string, cover: string, filepath: string }[]>([])
	const [deletedReviews, setDeletedReviews] = useState<string[]>([])
	const [deletedSeries, setDeletedSeries] = useState<string[]>([])

	const normalize = (string: string) => string.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

	const searchFilter = (item: CollectionEntry<'reviews'>) => {
		if (!search.trim()) return item

		const query = normalize(search.trim())
		const matchID = normalize(item.data.id).includes(query)
		const matchName = normalize(toName(item.filePath as string)).includes(query)

		return matchID || matchName
	}

	const searchFilter2 = (item: CollectionEntry<'series'>) => {
		if (!search.trim()) return item

		const query = normalize(search.trim())
		const matchID = normalize(item.id).includes(query)
		const matchName = normalize(toName(item.filePath as string)).includes(query)

		return matchID || matchName
	}

	const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
		const { value } = e.currentTarget

		setSearchLoading(true)
		clearTimeout(searchTimeout)
		setSearchTimeout(setTimeout(() => {
			setSearch(value)
			setSearchLoading(false)
		}, 500))
	}

	const handleSelectReview = (review: CollectionEntry<'reviews'>) => () => {
		setSelectedReviews(prev => prev.some(x => x.id === review.data.id) ? prev.filter(x => x.id !== review.data.id) : [...prev, { id: review.data.id, cover: review.data.cover, filepath: review.filePath as string }])
	}

	const handleSelectSerie = (serie: CollectionEntry<'series'>) => () => {
		setSelectedSeries(prev => prev.some(x => x.id === serie.data.id) ? prev.filter(x => x.id !== serie.data.id) : [...prev, { id: serie.data.id, cover: serie.data.id, filepath: serie.filePath as string }])
	}

	const gitReq = async (endpoint: string, method = 'GET', body: {}|null = null) => {
		const res = await fetch(`https://api.github.com/repos/GLPG35/quess-reviews${endpoint}`, {
			method,
			headers: {
				Authorization: `Bearer ${token}`,
				Accept: 'application/vnd.github+json',
				'X-Github-Api-Version': '2022-11-28',
				...(body ? { 'Content-Type': 'application/json' } : {})
			},
			...(body ? { body: JSON.stringify(body) } : {})
		})

		if (!res.ok) {
			const err: Error = await res.json()
			throw new Error(err.message)
		} 

		return res.json()
	}

	const handleDelete = async () => {
		if (!selectedReviews.length) return

		setLoading(true)

		const deleteTreeItems = selectedReviews.flatMap(review => {
			return [
				{
					path: `src/content/reviews/${review.filepath.split('/').pop()}`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public${review.cover}-400.webp`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public${review.cover}-800.webp`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public${review.cover}-400.avif`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public${review.cover}-800.avif`,
					mode: '100644',
					type: 'blob',
					sha: null
				}
			]
		})

		try {
			const refData: any = await gitReq(`/git/ref/heads/main`)
			const latestSha = refData.object.sha
	
			const commitData: any = await gitReq(`/git/commits/${latestSha}`)
			const baseTreeSha = commitData.tree.sha

			const newTree: any = await gitReq('/git/trees', 'POST', {
				base_tree: baseTreeSha,
				tree: deleteTreeItems
			})

			const newCommit: any = await gitReq('/git/commits', 'POST', {
				message: `Delete ${selectedReviews.length} review${selectedReviews.length > 1 ? 's' : ''}`,
				tree: newTree.sha,
				parents: [latestSha]
			})

			await gitReq('/git/refs/heads/main', 'PATCH', {
				sha: newCommit.sha
			})

			setLoading(false)
			setDeletedReviews(prev => [...prev, ...selectedReviews.map(x => x.id)])
			setSelectedReviews([])
			gitToken.set(token)
		} catch (err) {
			console.error(err as Error)
			setLoading(false)
			setErrors([(err as Error).message])
		}
	}

	const handleDelete2 = async () => {
		if (!selectedSeries.length) return

		setLoading(true)

		const deleteTreeItems = selectedSeries.flatMap(serie => {
			return [
				{
					path: `src/content/series/${serie.filepath.split('/').pop()}`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public/covers/series/${serie.cover}-400.webp`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public/covers/series/${serie.cover}-800.webp`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public/covers/series/${serie.cover}-400.avif`,
					mode: '100644',
					type: 'blob',
					sha: null
				},
				{
					path: `public/covers/series/${serie.cover}-800.avif`,
					mode: '100644',
					type: 'blob',
					sha: null
				}
			]
		})
		
		try {
			const refData: any = await gitReq(`/git/ref/heads/main`)
			const latestSha = refData.object.sha
	
			const commitData: any = await gitReq(`/git/commits/${latestSha}`)
			const baseTreeSha = commitData.tree.sha
	
			const newTree: any = await gitReq(`/git/trees`, 'POST', {
				base_tree: baseTreeSha,
				tree: deleteTreeItems
			})
	
			const newCommit: any = await gitReq(`/git/commits`, 'POST', {
				message: `Delete ${selectedSeries.length} series`,
				tree: newTree.sha,
				parents: [latestSha]
			})
	
			await gitReq(`/git/refs/heads/main`, 'PATCH', {
				sha: newCommit.sha
			})
	
			setLoading(false)
			setDeletedSeries(prev => [...prev, ...selectedSeries.map(x => x.id)])
			setSelectedSeries([])
			gitToken.set(token)
		} catch (err) {
			console.error(err as Error)
			setLoading(false)
			setErrors([(err as Error).message])
		}
	}
	
	return (
		<div className="manage">
			{loading && <div className='loading'><span className='loader'></span></div>}
			<div className="sections">
				<button className={section === 'reviews' ? 'active' : ''} onClick={() => setSection('reviews')}>
					Manage Reviews
				</button>
				<button className={section === 'series' ? 'active' : ''} onClick={() => setSection('series')}>
					Manage Series
				</button>
			</div>
			<div className={`search ${searchLoading ? 'active' : ''}`}>
				<input type="search" onChange={handleSearch} placeholder='Search...' />
			</div>
			<>
				{section === 'reviews' ?
					<div className="reviews">
						{reviews.filter(x => !deletedReviews.includes(x.data.id)).filter(searchFilter).map(review => {
							return <div key={review.id} className={`review ${selectedReviews.some(x => x.id === review.data.id) ? 'active' : ''}`} onClick={handleSelectReview(review)}>
								<div className="cover">
									<picture>
										<source srcSet={`${review.data.cover}-400.avif`} type='image/avif' />
										<img src={`${review.data.cover}-400.webp`} alt="" />
									</picture>
								</div>
								<div className="info">
									<div className="name">
										{(review.filePath as string).split('/').pop()}
									</div>
									<div className="id">
										{review.data.id}
									</div>
								</div>
							</div>
						})}
						<div className='notFound'>Nothing to be found</div>
					</div>
				:
					<div className="series">
						{series.filter(x => !deletedSeries.includes(x.data.id)).filter(searchFilter2).map(serie => {
							return <div key={serie.id} className={`serie ${selectedSeries.some(x => x.id === serie.data.id) ? 'active' : ''}`} onClick={handleSelectSerie(serie)}>
								<div className="cover">
									<picture>
										<source srcSet={`/covers/series/${serie.data.id}-400.avif`} type='image/avif' />
										<img src={`/covers/series/${serie.data.id}-400.webp`} alt="" />
									</picture>
								</div>
								<div className="info">
									<div className="name">
										{toName(serie.filePath!)}
									</div>
									<div className="id">
										{serie.data.id}
									</div>
								</div>
							</div>
						})}
						<div className='notFound'>Nothing to be found</div>
					</div>
				}
			</>
			<div className="actions">
				<input type="text" value={token} onInput={e => setToken(e.currentTarget.value)} placeholder='Github Token' />
				<button disabled={section === 'reviews' ? selectedReviews.length < 1 : selectedSeries.length < 1 } onClick={() => section === 'reviews' ? handleDelete() : handleDelete2()}>Delete</button>
			</div>
		</div>
	)
}

export default Manage
