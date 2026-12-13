import { readFileSync } from 'node:fs'
import { load } from 'js-yaml'

const newFiles = process.env.NEW_REVIEWS?.split('\n').filter(Boolean) ?? []
if (newFiles.length === 0) process.exit(0)

const subjects = [
	{
		match: [10, 11],
		text: "REJOICE! For The World has been Graced by a Masterpiece!"
	},
	{
		match: [9, 10],
		text: "The World is Ecstatic Today!"
	},
	{
		match: [8, 9],
		text: "The World is Smiling Today!"
	},
	{
		match: [7, 8],
		text: "The World is Satisfied."
	},
	{
		match: [6, 7],
		text: "The World is Intrigued."
	},
	{
		match: [5, 6],
		text: "The World is Indifferent."
	},
	{
		match: [4, 5],
		text: "The World is Left Wanting."
	},
	{
		match: [3, 4],
		text: "The World is Displeased."
	},
	{
		match: [2, 3],
		text: "The World is Frowning Today."
	},
	{
		match: [1, 2],
		text: "The World is Disgusting and Ashamed!"
	}
]

const getSubject = rating => subjects.find(({ match: [min, max] }) => rating >= min && (max === 11 ? rating <= max : rating < max)).text


const toId = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

for (const filePath of newFiles) {
	const raw = readFileSync(filePath, 'utf-8')
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
	if (!match) continue

	const data = load(match[1])
	const h1 = match[2].match(/^#\s+(.+)$/m)?.[1] ?? filePath
	const id = toId(h1)
	const reviewUrl = `https://pseudosophical.space/reviews/${id}`
	const cover = data.cover.replace(/^\[\[|\]\]$/g, '').split('/').pop().replace(/\.[^.]+$/, '')
	const coverURL = `https://pseudosophical.space/covers/${cover}-800.webp`
	const parseComment = data.comment.split(/(\[\[[^\]]+\]\])/g).filter(Boolean).map(segment => {
		const match = segment.match(/^\[\[([^|\]]+)(?:\|([^\]]+))?\]\]$/)
		if (!match) return { type: 'text', value: segment }

		const [, target, alias] = match
		return {
			type: 'link',
			href: `/reviews/${toId(target.trim())}`,
			label: (alias ?? target).trim()
		}
	})

	const createRes = await fetch(`https://api.resend.com/broadcasts`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			segment_id: process.env.RESEND_SEGMENT_ID,
			from: 'Pseudo-Sophical Reviews <reviews@pseudosophical.space>',
			subject: getSubject(data.rating),
			html: `
				<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://w3.org">
				<html dir="ltr" lang="en">
				  <head>
				    <meta content="width=device-width" name="viewport" />
				    <meta content="text/html; charset=UTF-8" http-equiv="Content-Type" />
				    <meta name="x-apple-disable-message-reformatting" />
				    <meta content="IE=edge" http-equiv="X-UA-Compatible" />
				    <meta content="telephone=no,address=no,email=no,date=no,url=no" name="format-detection" />
				    <style>
				      * { font-family: serif; }
				      @media (prefers-color-scheme: dark) { li::marker { color: #c4c4c4; } }
				      @media only screen and (max-width: 620px) {
				        .outer-pad { padding: 20px !important; }
				        .header-title { padding-left: 18px !important; font-size: 22px !important; }
				        .stack-col { display: block !important; width: 100% !important; max-width: 100% !important; padding-left: 0 !important; padding-right: 0 !important; }
				        .cover-img { width: 100% !important; max-width: 240px !important; height: auto !important; }
				      }
				    </style>
				  </head>
				  <body dir="ltr" lang="en" style="background-color:#3B4252;margin:0;padding:0">
				    <table border="0" width="100%" cellpadding="0" cellspacing="0" role="presentation" align="center">
				      <tbody>
				        <tr>
				          <td style="margin:0;padding:0;background-color:#3B4252;color:#D8DEE9">
				            <table
				              align="left"
				              width="100%"
				              border="0"
				              cellpadding="0"
				              cellspacing="0"
				              role="presentation"
				              style="max-width:800px;width:100%;color:#D8DEE9;background-color:#3B4252"
				            >
				              <tbody>
				                <tr>
				                  <td class="outer-pad" style="padding:25px 50px">
				                    <!-- Header -->
				                    <table align="left" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
				                      <tbody>
				                        <tr>
				                          <td style="width:64px;vertical-align:middle">
				                            <img
				                              alt=""
				                              src="https://pseudosophical.space"
				                              style="display:block;outline:none;border:none;height:auto"
				                              width="64"
				                            />
				                          </td>
				                          <td
				                            class="header-title"
				                            style="padding:12px 0 12px 24px;font-size:28px;line-height:1.25;vertical-align:middle"
				                          >
				                            <strong>A New Review Graces The World!</strong>
				                          </td>
				                        </tr>
				                      </tbody>
				                    </table>
		
				                    <div style="height:24px;line-height:24px">&nbsp;</div>
		
				                    <!-- Review Row -->
				                    <table align="left" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
				                      <tbody>
				                        <tr>
				                          <td class="stack-col" style="width:240px;vertical-align:top">
				                            <a href="${reviewUrl}" style="text-decoration:none" target="_blank">
				                              <img
				                                class="cover-img"
				                                alt=""
				                                src="${coverURL}"
				                                style="display:block;outline:none;border:none;height:auto;border-radius:3px"
				                                width="240"
				                              />
				                            </a>
				                          </td>
				                          <td
				                            class="stack-col"
				                            style="padding:8px 0 16px 32px;vertical-align:top"
				                          >
				                            <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.3">
				                              <a
				                                href="${reviewUrl}"
				                                rel="noopener noreferrer nofollow"
				                                style="color:#8FBCBB;text-decoration:underline"
				                                target="_blank"
				                              >${h1}</a>
				                            </h1>
				                            <p style="margin:0 0 6px 0;font-size:15px;opacity:0.85">
				                              ${Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(data.date_finished))}
				                            </p>
				                            <p style="margin:0 0 14px 0;font-size:18px">
				                              Rating: <strong>${data.rating} / 11</strong>
				                            </p>
				                            <p style="margin:0 0 16px 0;font-size:17px;line-height:1.5">
				                              “${parseComment.map((part) => part.type === 'link' ? `<a href="https://pseudosophical.space${part.href}" style="color:#8FBCBB;text-decoration:underline">${part.label}</a>` : part.value).join('')}”
				                            </p>
				                            <p style="margin:0;font-size:16px">
				                              Author: ${String(data.author).split(';').map((x) => x.trim()).filter(Boolean).join(' ⸱ ')}
				                            </p>
				                          </td>
				                        </tr>
				                      </tbody>
				                    </table>
		
				                    <div style="height:20px;line-height:20px">&nbsp;</div>
		
				                    <p style="margin:0 0 28px 0;font-size:16px;text-align:left">
				                      Tags: ${data.tags?.join(', ') ?? ''}
				                    </p>
		
				                    <!-- Footer -->
				                    <table align="left" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
				                      <tbody>
				                        <tr>
				                          <td>
				                            <hr style="width:100%;border:none;border-top:1px solid #4C566A;margin:0 0 16px 0" />
				                            <p style="margin:0;font-size:14px;line-height:1.5;color:#D8DEE9">
				                              You are receiving this email because you opted in via my site.<br /><br />
				                              You can
				                              <a
				                                href="{{{RESEND_UNSUBSCRIBE_URL}}}"
				                                rel="noopener noreferrer nofollow"
				                                ses:no-track="true"
				                                style="color:#8FBCBB;text-decoration:underline"
				                                target="_blank"
				                              >unsubscribe from this list</a>.
				                            </p>
				                          </td>
				                        </tr>
				                      </tbody>
				                    </table>
				                  </td>
				                </tr>
				              </tbody>
				            </table>
				          </td>
				        </tr>
				      </tbody>
				    </table>
				  </body>
				</html>
			`,
			send: true
		})
	})

	const broadcast = await createRes.json()
	if (!broadcast.id) throw new Error(`Broadcast failed: ${JSON.stringify(broadcast)}`)
}
