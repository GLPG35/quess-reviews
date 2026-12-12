import { useEffect, useState, type SubmitEvent } from "react"

const Newsletter = () => {
	const [sent, setSent] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [email, setEmail] = useState('')
	
	const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault()

		setError(null)

		fetch('/api/subscribe', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ email })
		}).then(res => {
			if (!res.ok) {
				return res.json().then((json: any) => { throw new Error(json.error) })
			}

			res.json().then(() => {
				setSent(true)
				setEmail('')
			})
		}).catch(err => {
			setError(err.message)
		})
	}

	useEffect(() => {
		if (sent) {
			setTimeout(() => {
				setSent(false)
			}, 2000)
		}
	}, [sent])

	return (
		<>
			{error && <span className="error">{error}</span>}
			{sent && <span className="success">Thank you for joining!</span>}
			<form onSubmit={handleSubmit}>
				<fieldset>
					<input type="email" placeholder="someone@somewhere.com" name="email" id="email" required value={email} onChange={e => setEmail(e.currentTarget.value)} />
					<button>Join!</button>
				</fieldset>
			</form>
		</>
	)
}

export default Newsletter
