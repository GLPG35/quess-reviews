import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { imageVariants, parseMdYaml } from 'src/utils'
import { ImageUp, ImageOff } from 'lucide-react'
import { useStore } from '@nanostores/react'
import { gitToken } from 'src/store'
import { reviewSchema, seriesSchema } from 'src/schemas/review'
import { TriangleExclamationPoint } from 'lucide-react'
import type { CollectionEntry } from 'astro:content'

const NoImage = ({ file, handleImage, i }: { file: { file: File, image: File|null, imageName: string | null, errors: string[] }, handleImage: (e: ChangeEvent<HTMLInputElement, Element>, index: number) => void, i: number }) => {
	const inputRef = useRef<HTMLInputElement>(null)
	
	return (
		<div className='noImage'>
			<div className="uploadImage" aria-disabled={!file.imageName} onClick={() => inputRef.current && file.imageName && inputRef.current.click()}>
				{file.imageName ?
					<ImageUp />
				:
					<ImageOff />
				}
				<span>{file.imageName ? 'Upload cover image' : 'No linked image'}</span>
			</div>
			{file.imageName && <input type="file" hidden ref={inputRef} accept={`.jpg,.jpeg,.png,.webp,.avif`} onChange={e => handleImage(e, i)} />}
		</div>
	)
}

const Upload = ({ series }: { series: CollectionEntry<'series'>[] }) => {
	const savedToken = useStore(gitToken)
	const [files, setFiles] = useState<{ file: File, image: File | null, imageName: string | null, errors: string[] }[]>([])
	const [files2, setFiles2] = useState<{ file: File, image: File | null, imageName: string | null, errors: string[] }[]>([])
	const [token, setToken] = useState(savedToken)
	const [loading, setLoading] = useState(false)
	const [errors, setErrors] = useState<string[]>([])
	const [section, setSection] = useState<'reviews'|'series'>('reviews')
	const inputRef = useRef<HTMLInputElement>(null)

	const verifyMd = async (file: File, currentFiles: File[]) => {
		const text = await file.text()
		const { data } = parseMdYaml(text)
		if (data.class === 'hub') return null
		
		const parsed = reviewSchema.safeParse(data)
	
		const errors = parsed.success ? [] : parsed.error.issues.map(issue => `${issue.path.join('.') || 'root'}: ${issue.message}`)
		const parseCover = data.cover ? String(data.cover).replace(/^\[\[|\]\]$/g, '').split('.').shift()! : null
		const findImage = currentFiles.find(x => x.name.split('.').shift() === parseCover)

		return {
			file,
			image: findImage ?? null,
			imageName: parseCover,
			errors
		}
	}

	const verifyMd2 = async (file: File, currentFiles: File[]) => {
		const text = await file.text()
		const { data } = parseMdYaml(text)
		if (data.class !== 'hub') return null
		
		const parsed = seriesSchema.safeParse(data)
	
		const errors = parsed.success ? [] : parsed.error.issues.map(issue => `${issue.path.join('.') || 'root'}: ${issue.message}`)
		const findImage = currentFiles.find(x => x.name.includes(data.id!))

		return {
			file,
			image: findImage ?? null,
			imageName: data.id ?? null,
			errors
		}
	}
	
	const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
		e.currentTarget.classList.add('active')
	}

	const handleMouseLeave = (e: DragEvent<HTMLDivElement>) => {
		e.currentTarget.classList.remove('active')
	}

	const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault()
		e.stopPropagation()
	}

	const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault()
		e.currentTarget.classList.remove('active')

		if (e.dataTransfer.files) {
			const currentFiles = Array.from(e.dataTransfer.files)

			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.endsWith('.md') && !files.some(y => y.file.name === x.name)).map(async file => verifyMd(file, currentFiles)))
			const filteredFiles = parseFiles.filter(x => x !== null)

			setFiles(prev => [...prev, ...filteredFiles])
		}
	}

	const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
		if (e.currentTarget.files) {
			const currentFiles = Array.from(e.currentTarget.files)

			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.endsWith('.md')).map(async file => verifyMd(file, currentFiles)))
			const filteredFiles = parseFiles.filter(x => x !== null)
			
			setFiles(prev => [...prev, ...filteredFiles])
			if (inputRef.current) inputRef.current.value = ""
		}
	}

	const handleDrop2 = async (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault()
		e.currentTarget.classList.remove('active')

		if (e.dataTransfer.files) {
			const currentFiles = Array.from(e.dataTransfer.files)
			
			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.endsWith('.md') && !files.some(y => y.file.name === x.name)).map(async file => verifyMd2(file, currentFiles)))
			const filteredFiles = parseFiles.filter(x => x !== null)
			
			setFiles2(prev => [...prev, ...filteredFiles])
		}
	}

	const handleFiles2 = async (e: ChangeEvent<HTMLInputElement>) => {
		if (e.currentTarget.files) {
			const currentFiles = Array.from(e.currentTarget.files)
			
			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.endsWith('.md')).map(async file => verifyMd2(file, currentFiles)))
			const filteredFiles = parseFiles.filter(x => x !== null)

			setFiles2(prev => [...prev, ...filteredFiles])
			if (inputRef.current) inputRef.current.value = ""
		}
	}

	const handleImage = (e: ChangeEvent<HTMLInputElement>, index: number) => {
		if (e.currentTarget.files) {
			const [ currentFile ] = e.currentTarget.files

			const parseFiles = files.map((file, i) => {
				if (i !== index) return file
				if (!file.imageName) throw new Error('Image reference not found!')

				return {
					file: file.file,
					image: new File([currentFile], file.imageName, { type: currentFile.type }),
					imageName: file.imageName,
					errors: file.errors
				}
			})

			setFiles(parseFiles)
			e.currentTarget.value = ""
		}
	}

	const handleImage2 = (e: ChangeEvent<HTMLInputElement>, index: number) => {
		if (e.currentTarget.files) {
			const [ currentFile ] = e.currentTarget.files

			const parseFiles = files2.map((file, i) => {
				if (i !== index) return file
				if (!file.imageName) throw new Error('Image reference not found!')

				return {
					file: file.file,
					image: new File([currentFile], file.imageName, { type: currentFile.type }),
					imageName: file.imageName,
					errors: file.errors
				}
			})

			setFiles2(parseFiles)
			e.currentTarget.value = ""
		}
	}

	const handleDelete = (index: number) => () => {
		setFiles(prev => prev.filter((_, i) => i !== index))
	}

	const handleDelete2 = (index: number) => () => {
		setFiles2(prev => prev.filter((_, i) => i !== index))
	}

	const handleDeleteImage = (index: number) => () => {
		setFiles(prev => prev.map((x, i) => i === index ? { ...x, image: null } : x))
	}

	const handleDeleteImage2 = (index: number) => () => {
		setFiles(prev => prev.map((x, i) => i === index ? { ...x, image: null } : x))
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

	const toBase64 = (buffer: ArrayBuffer) => {
		const bytes = new Uint8Array(buffer)
		let binary = ''

		const chunkSize = 0x8000
		for (let i = 0; i < bytes.length; i += chunkSize) {
			binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
		}

		return btoa(binary)
	}

	const handleUpload = async () => {
		if (!files.length || files.some(x => !x.image || x.errors.length > 0) || !token.length) return

		setLoading(true)
		setErrors([])

		try {
			const refData: any = await gitReq(`/git/ref/heads/main`)
			const latestSha = refData.object.sha
	
			const commitData: any = await gitReq(`/git/commits/${latestSha}`)
			const baseTreeSha = commitData.tree.sha
	
			const mdTreeItems = await Promise.all(
				files.map(async file => ({
					path: `src/content/reviews/${file.file.name}`,
					mode: '100644',
					type: 'blob',
					content: await file.file.text()
				}))
			)
	
			const imageTreeItems = (await Promise.all(
				files.map(async file => {
					if (!file.imageName) throw new Error('Image reference not found!')
					
					const variants = await imageVariants(file.image as File, file.imageName)
	
					return Promise.all(
						variants.map(async variant => {
							const base64 = toBase64(variant.buffer)
							const blob: any = await gitReq(`/git/blobs`, 'POST', {
								content: base64,
								encoding: 'base64'
							})
			
							return {
								path: `public/covers/${variant.filename}`,
								mode: '100644',
								type: 'blob',
								sha: blob.sha
							}
						})
					)
				})
			)).flat()
	
			const newTree: any = await gitReq(`/git/trees`, 'POST', {
				base_tree: baseTreeSha,
				tree: [...mdTreeItems, ...imageTreeItems]
			})
	
			const newCommit: any = await gitReq(`/git/commits`, 'POST', {
				message: 'Add new reviews',
				tree: newTree.sha,
				parents: [latestSha]
			})
	
			await gitReq(`/git/refs/heads/main`, 'PATCH', {
				sha: newCommit.sha
			})
	
			setLoading(false)
			setFiles([])
			gitToken.set(token)
		} catch (err) {
			console.error(err as Error)
			setLoading(false)
			setErrors([(err as Error).message])
		}
	}

	const handleUpload2 = async () => {
		if (!files2.length || files2.some(x => !x.image || x.errors.length > 0) || !token.length) return

		setLoading(true)
		setErrors([])
		
		try {
			const refData: any = await gitReq(`/git/ref/heads/main`)
			const latestSha = refData.object.sha
	
			const commitData: any = await gitReq(`/git/commits/${latestSha}`)
			const baseTreeSha = commitData.tree.sha
	
			const mdTreeItems = await Promise.all(
				files2.map(async file => ({
					path: `src/content/series/${file.file.name}`,
					mode: '100644',
					type: 'blob',
					content: await file.file.text()
				}))
			)
	
			const imageTreeItems = (await Promise.all(
				files2.map(async file => {
					if (!file.imageName) throw new Error('Image reference not found!')
					
					const variants = await imageVariants(file.image as File, file.imageName)
	
					return Promise.all(
						variants.map(async variant => {
							const base64 = toBase64(variant.buffer)
							const blob: any = await gitReq(`/git/blobs`, 'POST', {
								content: base64,
								encoding: 'base64'
							})
			
							return {
								path: `public/covers/series/${variant.filename}`,
								mode: '100644',
								type: 'blob',
								sha: blob.sha
							}
						})
					)
				})
			)).flat()
	
			const newTree: any = await gitReq(`/git/trees`, 'POST', {
				base_tree: baseTreeSha,
				tree: [...mdTreeItems, ...imageTreeItems]
			})
	
			const newCommit: any = await gitReq(`/git/commits`, 'POST', {
				message: 'Add new series',
				tree: newTree.sha,
				parents: [latestSha]
			})
	
			await gitReq(`/git/refs/heads/main`, 'PATCH', {
				sha: newCommit.sha
			})
	
			setLoading(false)
			setFiles2([])
			gitToken.set(token)
		} catch (err) {
			console.error(err as Error)
			setLoading(false)
			setErrors([(err as Error).message])
		}
	}
	
	return (
		<div className="upload">
			{loading && <div className='loading'>
				<span className='loader'></span>
			</div>}
			<div className="sections">
				<button className={section === 'reviews' ? 'active' : ''} onClick={() => setSection('reviews')}>
					Upload Reviews
				</button>
				<button className={section === 'series' ? 'active' : ''} onClick={() => setSection('series')}>
					Upload Series
				</button>
			</div>
			<>
				{section === 'reviews' ?
					<>
						<div className="dropArea" onClick={() => inputRef.current?.click()} onDragEnter={handleDragEnter} onDragLeave={handleMouseLeave} onDragOver={handleDragOver} onDrop={handleDrop}>
							<span>Drag & Drop</span>
							<span>or click to browse</span>
						</div>
						<input type="file" multiple accept='.md,.jpg,.jpeg,.png,.avif,.webp' hidden onChange={handleFiles} ref={inputRef} />
						<div className="fileList">
							{files && files.map((file, i) => {
								return (
									<div className="file" key={file.file.name + i}>
										<div className="wrapper">
											<div className="cover">
												{file.image ?
													<img src={URL.createObjectURL(file.image)} />
												:
													<NoImage {...{file, handleImage, i}} />
												}
											</div>
											<div className="info">
												<div className="fileName">
													{file.file.name}
												</div>
												<div className="buttons">
													{file.image &&
														<button className="remove" onClick={handleDeleteImage(i)}>
															Remove image
														</button>
													}
													<button className="remove" onClick={handleDelete(i)}>
														Remove review
													</button>
												</div>
											</div>
										</div>
										{file.errors.length > 0 &&
											<div className='errorWrapper' style={{ anchorName: `--eror-anchor-${i}` }}>
												<p className='errorMessage'><TriangleExclamationPoint /> Errors found!</p>
												<div className="errors" style={{ positionAnchor: `--eror-anchor-${i}` }}>
													{file.errors.map((error, i) => <p key={error + i}>{error}</p>)}
												</div>
											</div>
										}
									</div>
								)
							})}
						</div>
						<div className="actions">
							<input type="text" value={token} onInput={e => setToken(e.currentTarget.value)} placeholder='Github Token' />
							<button disabled={files.length < 1 || files.some(x => !x.image || x.errors.length > 0) || token.length < 1} onClick={handleUpload}>Upload{files.length > 0 ? ` (${files.length})` : ''}</button>
						</div>
					</>
				:
					<>
						<div className="dropArea imagesOnly" onClick={() => inputRef.current?.click()} onDragEnter={handleDragEnter} onDragLeave={handleMouseLeave} onDragOver={handleDragOver} onDrop={handleDrop2}>
							<span>Drag & Drop</span>
							<span>or click to browse</span>
						</div>
						<input type="file" multiple accept='.md,.jpg,.jpeg,.png,.avif,.webp' hidden onChange={handleFiles2} ref={inputRef} />
						<div className="fileList">
							{files2 && files2.map((file, i) => {
								return (
									<div className="file" key={file.file.name + i}>
										<div className="wrapper">
											<div className="cover">
												{file.image ?
													<img src={URL.createObjectURL(file.image)} />
												:
													<NoImage {...{file, handleImage: handleImage2, i}} />
												}
											</div>
											<div className="info">
												<div className="fileName">
													{file.file.name}
												</div>
												<div className="buttons">
													{file.image &&
														<button className="remove" onClick={handleDeleteImage2(i)}>
															Remove image
														</button>
													}
													<button className="remove" onClick={handleDelete2(i)}>
														Remove series
													</button>
												</div>
											</div>
										</div>
										{file.errors.length > 0 &&
											<div className='errorWrapper' style={{ anchorName: `--eror-anchor-${i}` }}>
												<p className='errorMessage'><TriangleExclamationPoint /> Errors found!</p>
												<div className="errors" style={{ positionAnchor: `--eror-anchor-${i}` }}>
													{file.errors.map((error, i) => <p key={error + i}>{error}</p>)}
												</div>
											</div>
										}
									</div>
								)
							})}
						</div>
						<div className="actions">
							<input type="text" value={token} onInput={e => setToken(e.currentTarget.value)} placeholder='Github Token' />
							<button disabled={files2.length < 1 || files2.some(x => !x.image || x.errors.length > 0) || token.length < 1} onClick={handleUpload2}>Upload{files2.length > 0 ? ` (${files2.length})` : ''}</button>
						</div>
					</>
				}
			</>
		</div>
	)
}

export default Upload
