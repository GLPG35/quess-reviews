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

const getSubject = rating => subjects.find(({ match: [min, max] }) => rating >= min && (max === 11 ? rating <= max : rating < max))?.text ?? "A New Review Graces The World!"
const toId = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

const sleep = ms => new Promise(res => setTimeout(res, ms))

for (const filePath of newFiles) {
	try {
		const raw = readFileSync(filePath, 'utf-8')
		const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
		if (!match) continue
	
		const data = load(match[1])
		const h1 = match[2].match(/^#\s+(.+)$/m)?.[1] ?? filePath
		const id = toId(h1)
		const reviewUrl = `https://pseudosophical.space/reviews/${id}`
		const rawCover = Array.isArray(data.cover) ? String(data.cover.flat(Infinity)[0] ?? '') : String(data.cover ?? '')
		const cover = rawCover.replace(/^\[\[|\]\]$/g, '').split('/').pop().replace(/\.[^.]+$/, '')
		const coverURL = `https://pseudosophical.space/covers/${cover}-800.webp`
		const parseComment = String(data.comment ?? '').split(/(\[\[[^\]]+\]\])/g).filter(Boolean).map(segment => {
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
					<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
					<html dir="ltr" lang="en">
					  <head>
					    <meta content="width=device-width" name="viewport" />
					    <meta content="text/html; charset=UTF-8" http-equiv="Content-Type" />
					    <meta name="x-apple-disable-message-reformatting" />
					    <meta content="IE=edge" http-equiv="X-UA-Compatible" />
					    <meta name="x-apple-disable-message-reformatting" />
					    <meta content="telephone=no,address=no,email=no,date=no,url=no" name="format-detection" />
					    <style>
					      @media (prefers-color-scheme: dark){li::marker{color:#c4c4c4}}
					    </style>
					    <style>
					      * {
					            font-family: serif;
					      }
					    </style>
					  </head>
					  <body
					    dir="ltr"
					    lang="en"
					    style="background-color:#3B4252;margin:0;padding-top:0;padding-bottom:0;padding-right:0;padding-left:0"
					  >
					    <!--$--><!--html--><!--head--><!--body-->
					    <table border="0" width="100%" cellpadding="0" cellspacing="0" role="presentation" align="center">
					      <tbody>
					        <tr>
					          <td
					            dir="ltr"
					            lang="en"
					            style="margin:0px;padding-top:0px;padding-right:0px;padding-bottom:0px;padding-left:0px;background-color:#3B4252;color:#D8DEE9"
					          >
					            <table
					              align="left"
					              width="100%"
					              border="0"
					              cellpadding="0"
					              cellspacing="0"
					              role="presentation"
					              style="max-width:800px;align:left;width:100%;border-radius:0px;color:#D8DEE9;background-color:#3B4252"
					            >
					              <tbody>
					                <tr style="width:100%">
					                  <td style="padding-top:25px;padding-right:50px;padding-bottom:25px;padding-left:50px">
					                    <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
					                      <tbody style="width:100%">
					                        <tr style="width:100%">
					                          <td data-id="__react-email-column" style="width:80px;box-sizing:border-box;flex:none">
					                            <p style="margin:0;padding:0"><br /></p>
					                            <table
					                              align="center"
					                              width="100%"
					                              border="0"
					                              cellpadding="0"
					                              cellspacing="0"
					                              role="presentation"
					                            >
					                              <tbody style="width:100%">
					                                <tr style="width:100%">
					                                  <td align="left" data-id="__react-email-column">
					                                    <img
					                                      alt=""
					                                      src="https://pseudosophical.space/icon.png"
					                                      style="display:block;outline:none;border:none;text-decoration:none;height:auto"
					                                      width="80"
					                                    />
					                                  </td>
					                                </tr>
					                              </tbody>
					                            </table>
					                          </td>
					                          <td
					                            data-id="__react-email-column"
					                            style="padding-top:28px;padding-right:0px;padding-bottom:28px;padding-left:35px;font-size:31px;line-height:129%;margin-top:0px;margin-right:0px;margin-bottom:0px;margin-left:0px;width:90%;box-sizing:border-box;flex:none"
					                          >
					                            <p style="margin:0;padding:0;line-height:129%;text-align:left">
					                              <strong>A New Review Graces The World!</strong>
					                            </p>
					                          </td>
					                        </tr>
					                      </tbody>
					                    </table>
					                    <p style="margin:0;padding:0;line-height:140%"><br /></p>
					                    <table align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation">
					                      <tbody style="width:100%">
					                        <tr style="width:100%">
					                          <td data-id="__react-email-column">
					                            <p style="margin:0;padding:0"><br /></p>
					                            <a
					                              href="${reviewUrl}"
					                              style="color:#067df7;text-decoration-line:none"
					                              target="_blank"
					                              ><img
					                                alt=""
					                                src="${coverURL}"
					                                style="display:block;outline:none;border:none;text-decoration:none;height:auto;border-radius:3px"
					                                width="300"
					                            /></a>
					                          </td>
					                          <td
					                            data-id="__react-email-column"
					                            style="padding-top:20px;padding-right:33px;padding-bottom:20px;padding-left:33px"
					                          >
					                            <h1 style="margin:0;padding:0">
					                              <a
					                                href="${reviewUrl}"
					                                rel="noopener noreferrer nofollow"
					                                style="color:#8FBCBB;text-decoration-line:none;text-decoration:underline"
					                                target="_blank"
					                                >${h1}</a
					                              >
					                            </h1>
					                            <p style="margin:0;padding:0"><br /></p>
					                            <p style="margin:0;padding:0">${Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(data.date_finished))}</p>
					                            <p style="margin:0;padding:0;font-size:18px">Rating: ${data.rating} / 11</p>
					                            <p style="margin:0;padding:0;font-size:18px"><br /></p>
					                            <p style="margin:0;padding:0;font-size:18px">
					                              “${parseComment.map((part) => part.type === 'link' ? `<a href="https://pseudosophical.space${part.href}" style="color:#8FBCBB;text-decoration:underline">${part.label}</a>` : part.value).join('')}”
					                            </p>
					                            <p style="margin:0;padding:0"><br /></p>
					                            <p style="margin:0;padding:0">Author: ${String(data.author).split(';').map(x => x.trim()).filter(Boolean).join(' ⸱ ')}</p>
					                          </td>
					                        </tr>
					                      </tbody>
					                    </table>
					                    <p style="margin:0;padding:0"><br /></p>
					                    <p
					                      style="margin:0;padding:0;font-size:18px;padding-top:0px;padding-right:0px;padding-bottom:0px;padding-left:0px;text-align:left"
					                    >
					                      Tags: ${data.tags.join(', ')}
					                    </p>
					                    <p style="margin:0;padding:0"><br /></p>
					                    <div style="margin:0;padding:0">
					                      <p style="margin:0;padding:0"><br /></p>
					                      <p style="margin:0;padding:0"><br /></p>
					                    </div>
					                    <table
					                      align="center"
					                      width="100%"
					                      border="0"
					                      cellpadding="0"
					                      cellspacing="0"
					                      role="presentation"
					                      class="node-footer"
					                    >
					                      <tbody>
					                        <tr>
					                          <td>
					                            <hr
					                              class="divider"
					                              style="width:100%;border:none;border-color:transparent;border-top:1px solid #eaeaea"
					                            />
					                            <p style="margin:0;padding:0"><br /></p>
					                            <p style="margin:0;padding:0">
					                              You are receiving this email because you opted in via my site.<br /><br />You can
					                              <a
					                                href="{{{RESEND_UNSUBSCRIBE_URL}}}"
					                                rel="noopener noreferrer nofollow"
					                                ses:no-track="true"
					                                style="color:#8FBCBB;text-decoration-line:none;text-decoration:underline"
					                                target="_blank"
					                                >unsubscribe from this list</a
					                              >.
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
					    <!--/$-->
					  </body>
				</html>
				`,
				send: true
			})
		})
	
		const broadcast = await createRes.json()
		if (!createRes.ok || !broadcast.id) {
			console.error(`Broadcast failed for ${filePath}:`, broadcast)
			continue
		}

		console.log(`Sent broadcast ${broadcast.id} for ${filePath}`)
		await sleep(1500)
	} catch (err) {
		console.error(`Error processing ${filePath}:`, err)
	}
}
