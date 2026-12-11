import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { imageVariants, parseMdYaml } from 'src/utils'
import { ImageUp } from 'lucide-react'

const NoImage = ({ file, handleImage, i }: { file: { file: File, image: File|null, imageName: string }, handleImage: (e: ChangeEvent<HTMLInputElement, Element>, index: number) => void, i: number }) => {
	const inputRef = useRef<HTMLInputElement>(null)
	
	return (
		<div className='noImage'>
			<div className="uploadImage" onClick={() => inputRef.current && inputRef.current.click()}>
				<ImageUp />
				<span>Upload cover image</span>
			</div>
			<input type="file" hidden ref={inputRef} accept={`.${file.imageName.split('.').pop()}`} onChange={e => handleImage(e, i)} />
		</div>
	)
}

const Upload = () => {
	const [files, setFiles] = useState<{ file: File, image: File | null, imageName: string }[]>([])
	const [token, setToken] = useState('')
	const [loading, setLoading] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)
	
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
			const currentFiles = Array.from(e.dataTransfer.files).map(file => file)

			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.endsWith('.md') && !files.some(y => y.file.name === x.name)).map(async file => {
				const text = await file.text()
				const { data } = parseMdYaml(text)

				if (!data.cover) throw new Error('Invalid .md file!')

				const parseCover = String(data.cover).replace(/^\[\[|\]\]$/g, '')

				const findImage = currentFiles.find(x => x.name === parseCover)

				return {
					file,
					image: findImage ?? null,
					imageName: parseCover
				}
			}))

			setFiles(prev => [...prev, ...parseFiles])
		}
	}

	const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
		if (e.currentTarget.files) {
			const currentFiles = Array.from(e.currentTarget.files).map(file => file)

			const parseFiles = await Promise.all(currentFiles.filter(x => x.name.split('.').pop() === 'md').map(async file => {
				const text = await file.text()
				const { data } = parseMdYaml(text)

				if (!data.cover) throw new Error('Invalid .md file!')

				const parseCover = String(data.cover).replace(/^\[\[|\]\]$/g, '')

				const findImage = currentFiles.find(x => x.name === parseCover)

				return {
					file,
					image: findImage ?? null,
					imageName: parseCover
				}
			}))

			setFiles(prev => [...prev, ...parseFiles])
			if (inputRef.current) inputRef.current.value = ""
		}
	}

	const handleImage = (e: ChangeEvent<HTMLInputElement>, index: number) => {
		if (e.currentTarget.files) {
			const [ currentFile ] = e.currentTarget.files

			const parseFiles = files.map((file, i) => {
				if (i !== index) return file

				return {
					file: file.file,
					image: new File([currentFile], file.imageName, { type: currentFile.type }),
					imageName: file.imageName
				}
			})

			setFiles(parseFiles)
			e.currentTarget.value = ""
		}
	}

	const handleDelete = (index: number) => () => {
		setFiles(prev => prev.filter((_, i) => i !== index))
	}

	const handleDeleteImage = (index: number) => () => {
		setFiles(prev => prev.map((x, i) => i === index ? { file: x.file, image: null, imageName: x.imageName } : x))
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
		if (!files.length || files.some(x => !x.image) || !token.length) return

		setLoading(true)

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
	}
	
	return (
		<div className="upload">
			{loading && <div className='loading'>
				<span className='loader'></span>
			</div>}
			<div className="dropArea" onClick={() => inputRef.current?.click()} onDragEnter={handleDragEnter} onDragLeave={handleMouseLeave} onDragOver={handleDragOver} onDrop={handleDrop}>
				<span>Drag & Drop</span>
				<span>or click to browse</span>
			</div>
			<input type="file" multiple accept='.md,.jpg,.jpeg,.png,.avif,.webp' hidden onChange={handleFiles} ref={inputRef} />
			<div className="fileList">
				{files && files.map((file, i) => {
					return (
						<div className="file" key={file.file.name + i}>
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
					)
				})}
			</div>
			<div className="actions">
				<input type="text" value={token} onInput={e => setToken(e.currentTarget.value)} placeholder='Github Token' />
				<button disabled={files.length < 1 || files.some(x => !x.image) || token.length < 1} onClick={handleUpload}>Upload</button>
			</div>
		</div>
	)
}

export default Upload
