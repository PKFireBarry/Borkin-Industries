// The one design every email uses. A template says what the email is about and
// this file draws it, so all of them share the site's felt look. The plain text
// version is written from the same content, so the two always say the same thing.
// The pictures and fonts are in public/email.
import { getBaseAppUrl } from '@/lib/utils'

export const BUSINESS = {
  name: 'Borkin Industries',
  legalName: "BORKIN' INDUSTRIES LLC",
  email: 'borkinindustries@gmail.com',
  phone: '352-340-3659',
}

/** The page's felt color. Sky: requests and messages. Mint: good news. Butter: something to do. Pink: called off. Lilac: the rest. */
export type Tone = 'sky' | 'mint' | 'butter' | 'pink' | 'lilac'
/** One stitched badge per kind of email: public/email/icon-*.png */
export type Icon =
  | 'request' | 'paw' | 'message' | 'update' | 'bell' | 'confirmed' | 'paid'
  | 'receipt' | 'cancelled' | 'card' | 'price' | 'mail' | 'heart'

export type Block =
  | { kind: 'visit'; month: string; day: string; lines: string[] }
  | { kind: 'rows'; rows: Array<{ label: string; value: string; href?: string }> }
  | { kind: 'prices'; title: string; lines: PriceLine[]; total: { label: string; amount: string } }
  | { kind: 'amount'; amount: string; label: string }
  | { kind: 'before'; lines: string[] }
  | { kind: 'quote'; text: string; from: string; sent?: string }
  | { kind: 'steps'; title: string; items: string[] }
  | { kind: 'note'; title: string; text: string }

export interface PriceLine {
  name: string
  detail?: string
  amount: string
  /** Fees and discounts, drawn lighter than the services. */
  quiet?: boolean
}

export interface EmailContent {
  subject: string
  /** The line an inbox shows after the subject. */
  preview: string
  tone: Tone
  icon: Icon
  heading: string
  greeting?: string
  intro: string[]
  /** What goes on the white stitched card. */
  card: Block[]
  action?: { label: string; path: string; note?: string }
  link?: { label: string; path: string }
  /** Below the button. */
  after?: Block[]
  /** Why this person got it, in the footer. */
  reason: string
  /** For our own inbox, so the footer leaves out how to reach us. */
  internal?: boolean
}

export interface Email {
  subject: string
  html: string
  text: string
}

const TONES: Record<Tone, { page: string; felt: string; thread: string; ink: string; night: string }> = {
  sky: { page: '#dcebff', felt: '#a9cbff', thread: '#7fa8ee', ink: '#2f55c8', night: '#1b2550' },
  mint: { page: '#e2f6e8', felt: '#a5dfb8', thread: '#74bf8e', ink: '#1d6d41', night: '#15382c' },
  butter: { page: '#fff4d6', felt: '#ffdc85', thread: '#dcae45', ink: '#875600', night: '#3b2c12' },
  pink: { page: '#ffecf2', felt: '#ffb9cd', thread: '#ee8fac', ink: '#b52257', night: '#421a30' },
  lilac: { page: '#efe8ff', felt: '#cdb9fb', thread: '#b19ae9', ink: '#5b2fc0', night: '#2a1f5a' },
}
const INK = '#2b2159'
const SOFT = '#57507f'
const CARD = '#fffdfb'
const NIGHT = '#2a2060'

// Gmail drops web fonts, so each stack ends in what phones have. Headings are bold
// there; where the real font loads, the styles below set it back to its own weight.
const DISPLAY = `font-family:'Bubblegum Sans','Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif;font-weight:700;`
const BODY = `font-family:'Fredoka','Trebuchet MS',Arial,sans-serif;`

// The demo shows emails inside its own pages, so there everything stays on that site.
const siteUrl = () => (process.env.NEXT_PUBLIC_DEMO === '1' ? '' : getBaseAppUrl().replace(/\/+$/, ''))
export const link = (path: string) => (/^(https?:|mailto:|tel:)/.test(path) ? path : `${siteUrl()}${path}`)
const picture = (name: string) => `${siteUrl()}/email/${name}`

/** People type names, messages and addresses. None of it may turn into markup. */
export const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const h = (value: string) => escapeHtml(value).replace(/\r?\n/g, '<br>')

export const firstName = (name?: string) => (name || '').trim().split(/\s+/)[0] || 'there'

const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"'
const stitchLine = (t: Tone) =>
  `<table ${table} width="100%"><tr><td class="b-line" style="border-top:2px dashed ${TONES[t].thread};font-size:0;line-height:0;padding:0 0 18px;">&nbsp;</td></tr></table>`
const smallTitle = (text: string) =>
  `<p class="b-d b-ink" style="margin:0 0 10px;${DISPLAY}font-size:21px;line-height:1.2;color:${INK};">${h(text)}</p>`

function block(b: Block, tone: Tone): { html: string; text: string } {
  const c = TONES[tone]
  switch (b.kind) {
    case 'visit':
      return {
        html: `<table ${table} width="100%"><tr>
<td width="66" valign="top" style="width:66px;"><table ${table} width="66" style="width:66px;border-collapse:separate;background-color:${c.felt};border-radius:16px;border-bottom:3px solid ${c.thread};"><tr><td align="center" class="b-keep" style="padding:7px 0 3px;${BODY}font-size:13px;font-weight:600;line-height:1;letter-spacing:.08em;color:${INK};">${h(b.month)}</td></tr><tr><td align="center" style="padding:0 6px 6px;"><table ${table} width="100%"><tr><td align="center" class="b-d b-tile b-ink" bgcolor="${CARD}" style="background-color:${CARD};border-radius:11px;padding:5px 0 6px;${DISPLAY}font-size:29px;line-height:1;color:${INK};">${h(b.day)}</td></tr></table></td></tr></table></td>
<td valign="middle" class="b-ink" style="padding-left:16px;${BODY}font-size:17px;line-height:1.45;font-weight:600;color:${INK};">${b.lines.map(h).join('<br>')}</td>
</tr></table>`,
        text: `When: ${b.lines.join(', ')}`,
      }
    case 'rows':
      return {
        html: `<table ${table} width="100%">${b.rows
          .map(
            (r) => `<tr><td valign="top" width="78" class="b-soft" style="width:78px;padding:3px 0;${BODY}font-size:15px;line-height:1.5;color:${SOFT};">${h(r.label)}</td><td valign="top" class="b-ink" style="padding:3px 0 3px 12px;${BODY}font-size:16px;line-height:1.45;font-weight:500;color:${INK};word-break:break-word;">${
              r.href ? `<a href="${escapeHtml(link(r.href))}" class="b-ink" style="color:${INK};text-decoration:underline;">${h(r.value)}</a>` : h(r.value)
            }</td></tr>`
          )
          .join('')}</table>`,
        text: b.rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
      }
    case 'prices':
      return {
        html: `${smallTitle(b.title)}<table ${table} width="100%">${b.lines
          .map(
            (l) => `<tr><td valign="top" class="${l.quiet ? 'b-soft' : 'b-ink'}" style="padding:5px 0;${BODY}font-size:16px;line-height:1.4;color:${l.quiet ? SOFT : INK};">${h(l.name)}${
              l.detail ? `<br><span class="b-soft" style="font-size:14px;color:${SOFT};">${h(l.detail)}</span>` : ''
            }</td><td valign="top" align="right" class="${l.quiet ? 'b-soft' : 'b-ink'}" style="padding:5px 0 5px 14px;${BODY}font-size:16px;line-height:1.4;white-space:nowrap;color:${l.quiet ? SOFT : INK};">${h(l.amount)}</td></tr>`
          )
          .join('')}<tr><td colspan="2" style="padding:7px 0 0;font-size:0;line-height:0;"><div class="b-line" style="border-top:2px dashed ${c.thread};">&nbsp;</div></td></tr><tr><td class="b-ink" style="padding:9px 0 0;${BODY}font-size:17px;font-weight:600;line-height:1.3;color:${INK};">${h(b.total.label)}</td><td align="right" class="b-d b-ink" style="padding:9px 0 0 14px;${DISPLAY}font-size:27px;line-height:1.2;white-space:nowrap;color:${INK};">${h(b.total.amount)}</td></tr></table>`,
        text: `${b.title.toUpperCase()}\n${b.lines.map((l) => `- ${l.name}${l.detail ? ` (${l.detail})` : ''}: ${l.amount}`).join('\n')}\n${b.total.label}: ${b.total.amount}`,
      }
    case 'amount':
      return {
        html: `<p class="b-d b-ink" style="margin:0;text-align:center;${DISPLAY}font-size:54px;line-height:1.05;color:${INK};">${h(b.amount)}</p><p class="b-soft" style="margin:4px 0 0;text-align:center;${BODY}font-size:15px;line-height:1.4;color:${SOFT};">${h(b.label)}</p>`,
        text: `${b.label}: ${b.amount}`,
      }
    case 'before':
      return {
        html: `<p class="b-soft" style="margin:0;${BODY}font-size:15px;line-height:1.5;color:${SOFT};">Before<br><span style="text-decoration:line-through;">${b.lines.map(h).join('<br>')}</span></p>`,
        text: `Before: ${b.lines.join(', ')}`,
      }
    case 'quote':
      return {
        html: `<p class="b-ink" style="margin:0;${BODY}font-size:18px;line-height:1.55;color:${INK};word-break:break-word;">${h(b.text)}</p><p class="b-soft" style="margin:14px 0 0;${BODY}font-size:15px;line-height:1.4;color:${SOFT};"><strong class="b-tone" style="font-weight:600;color:${c.ink};">${h(b.from)}</strong>${b.sent ? `<br>${h(b.sent)}` : ''}</p>`,
        text: `"${b.text}"\n${b.from}${b.sent ? `, ${b.sent}` : ''}`,
      }
    case 'steps':
      return {
        html: `${smallTitle(b.title)}<table ${table} width="100%">${b.items
          .map(
            (item, i) => `<tr><td width="30" valign="top" style="width:30px;padding:0 0 11px;"><table ${table} width="30"><tr><td align="center" width="30" height="30" class="b-d b-keep" bgcolor="${c.felt}" style="width:30px;height:30px;background-color:${c.felt};border-radius:15px;${DISPLAY}font-size:17px;line-height:30px;color:${INK};">${i + 1}</td></tr></table></td><td valign="top" class="b-ink" style="padding:3px 0 11px 13px;${BODY}font-size:16px;line-height:1.5;color:${INK};">${h(item)}</td></tr>`
          )
          .join('')}</table>`,
        text: `${b.title.toUpperCase()}\n${b.items.map((item, i) => `${i + 1}. ${item}`).join('\n')}`,
      }
    case 'note':
      return {
        html: `${smallTitle(b.title)}<p class="b-soft" style="margin:0;${BODY}font-size:16px;line-height:1.55;color:${SOFT};">${h(b.text)}</p>`,
        text: `${b.title.toUpperCase()}\n${b.text}`,
      }
  }
}

/** A white felt card with a running stitch just inside its edge. */
const feltCard = (inner: string, tone: Tone) =>
  `<table ${table} width="100%" class="b-card" bgcolor="${CARD}" style="border-collapse:separate;background-color:${CARD};background-image:url('${picture('fibers.png')}');background-size:256px 256px;border-radius:28px;border-bottom:4px solid ${TONES[tone].felt};"><tr><td style="padding:8px;"><table ${table} width="100%"><tr><td class="b-stitch b-pad" style="border:2px dashed ${TONES[tone].thread};border-radius:21px;padding:22px 24px;">${inner}</td></tr></table></td></tr></table>`

const button = (label: string, url: string) =>
  `<table ${table} align="center" class="b-btn" style="border-collapse:separate;background-color:#5b3bd9;border-radius:18px;border-bottom:5px solid #4527a5;" bgcolor="#5b3bd9"><tr><td style="padding:5px;"><table ${table} width="100%"><tr><td align="center" style="border:2px dashed #b9a6f5;border-radius:13px;mso-padding-alt:14px 26px;"><a href="${escapeHtml(url)}" target="_blank" style="display:block;padding:14px 26px;${BODY}font-size:18px;font-weight:600;line-height:1.25;color:#ffffff;text-decoration:none;"><span style="color:#ffffff;">${h(label)}</span></a></td></tr></table></td></tr></table>`

const styles = (tone: Tone) => `
@font-face{font-family:'Bubblegum Sans';font-style:normal;font-weight:400;font-display:swap;src:url('${picture('bubblegum.woff2')}') format('woff2');}
@font-face{font-family:'Fredoka';font-style:normal;font-weight:400 700;font-display:swap;src:url('${picture('fredoka.woff2')}') format('woff2');}
body{margin:0;padding:0;width:100%;-webkit-text-size-adjust:100%;text-size-adjust:100%;}
table{border-spacing:0;}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;}
@media (max-width:620px){
.b-out{padding:0!important;}
.b-sheet,.b-top{border-radius:0!important;}
.b-side{padding-left:14px!important;padding-right:14px!important;}
.b-pad{padding:19px 17px!important;}
.b-h1{font-size:33px!important;}
.b-btn{width:100%!important;}
}
[data-ogsc] .b-ink{color:#fbf8ff!important;}
[data-ogsc] .b-soft{color:#cfc6ee!important;}
[data-ogsb] .b-sheet{background-color:${TONES[tone].night}!important;}
[data-ogsb] .b-card,[data-ogsb] .b-tile{background-color:#2d2459!important;}
`

// Only for apps that follow the phone's light or dark setting themselves, like Apple
// Mail. Gmail ignores this and recolors the plain version, which is built to survive it.
const richStyles = (tone: Tone) => `
@media (prefers-color-scheme:light),(prefers-color-scheme:dark){
.b-d{font-weight:400!important;}
.b-btn{background-image:linear-gradient(90deg,#5650ec,#9440e4)!important;}
}
@media (prefers-color-scheme:dark){
.b-out{background-color:#120c2c!important;}
.b-sheet{background-color:${TONES[tone].night}!important;}
.b-card,.b-tile{background-color:#2d2459!important;}
.b-ink{color:#fbf8ff!important;}
.b-soft{color:#cfc6ee!important;}
.b-tone{color:${TONES[tone].felt}!important;}
.b-keep{color:${INK}!important;}
.b-sheet,.b-card{background-image:none!important;}
.b-line,.b-stitch{border-color:${TONES[tone].thread}!important;}
}
`

const joined = (lines: string[]) => lines.filter(Boolean).join('\n\n')

export function buildEmail(content: EmailContent): Email {
  const { tone, action, card, after = [] } = content
  const c = TONES[tone]
  const main = card.map((b) => block(b, tone))
  const below = after.map((b) => block(b, tone))
  const paragraph = (text: string) =>
    `<p class="b-ink" style="margin:0 0 14px;${BODY}font-size:17px;line-height:1.55;color:${INK};">${h(text)}</p>`

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<title>${h(content.subject)}</title>
<style>${styles(tone)}</style>
<style>${richStyles(tone)}</style>
</head>
<body style="margin:0;padding:0;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${h(content.preview)}${'&#847;&zwnj;&nbsp;'.repeat(60)}</div>
<table ${table} width="100%"><tr><td align="center" class="b-out" bgcolor="#f3effc" style="background-color:#f3effc;padding:24px 12px;">
<!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table ${table} width="100%" class="b-sheet" bgcolor="${c.page}" style="max-width:600px;border-collapse:separate;background-color:${c.page};background-image:url('${picture('fibers.png')}');background-size:256px 256px;border-radius:30px;">
<tr><td align="center" style="padding:0;"><a href="${escapeHtml(link('/'))}" target="_blank" style="text-decoration:none;"><img src="${picture('header.png')}" width="600" alt="${BUSINESS.name}" class="b-d b-top b-ink" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:30px 30px 0 0;${DISPLAY}font-size:34px;line-height:2.4;text-align:center;color:${INK};"></a></td></tr>
<tr><td class="b-side" align="center" style="padding:14px 34px 0;">
<img src="${picture(`icon-${content.icon}.png`)}" width="72" alt="" style="display:block;width:72px;height:auto;border:0;margin:0 auto 12px;">
<h1 class="b-d b-ink b-h1" style="margin:0;${DISPLAY}font-size:40px;line-height:1.08;color:${INK};text-align:center;">${h(content.heading)}</h1>
<img src="${picture(`yarn-${tone}.png`)}" width="230" alt="" style="display:block;width:230px;height:auto;border:0;margin:8px auto 0;">
</td></tr>
<tr><td class="b-side" style="padding:20px 34px 8px;">${content.greeting ? paragraph(content.greeting) : ''}${content.intro.map(paragraph).join('')}</td></tr>
${main.length ? `<tr><td class="b-side" style="padding:4px 26px 24px;">${feltCard(main.map((b) => b.html).join(`<div style="height:18px;line-height:18px;font-size:0;">&nbsp;</div>${stitchLine(tone)}`), tone)}</td></tr>` : ''}
${
  action
    ? `<tr><td class="b-side" align="center" style="padding:0 34px ${content.link ? 14 : 28}px;">${button(action.label, link(action.path))}${
        action.note ? `<p class="b-soft" style="margin:12px 0 0;${BODY}font-size:15px;line-height:1.45;color:${SOFT};text-align:center;">${h(action.note)}</p>` : ''
      }</td></tr>`
    : ''
}
${content.link ? `<tr><td class="b-side" align="center" style="padding:0 34px 28px;"><a href="${escapeHtml(link(content.link.path))}" target="_blank" class="b-ink" style="${BODY}font-size:16px;font-weight:600;line-height:2.2;color:${INK};text-decoration:underline;">${h(content.link.label)}</a></td></tr>` : ''}
${below.map((b) => `<tr><td class="b-side" style="padding:0 34px 26px;">${b.html}</td></tr>`).join('')}
<tr><td class="b-side" style="padding:0 26px 26px;"><table ${table} width="100%" bgcolor="${NIGHT}" style="border-collapse:separate;background-color:${NIGHT};border-radius:28px;"><tr><td style="padding:8px;"><table ${table} width="100%"><tr><td class="b-pad" align="center" style="border:2px dashed #5d4fa8;border-radius:21px;padding:22px 24px;">
${content.internal ? '' : `<p class="b-d" style="margin:0 0 4px;${DISPLAY}font-size:22px;line-height:1.2;color:#fffdfb;">Questions? We're here.</p>
<p style="margin:0 0 14px;${BODY}font-size:16px;line-height:1.7;color:#e6defd;"><a href="mailto:${BUSINESS.email}" style="color:#e6defd;text-decoration:underline;">${BUSINESS.email}</a><br><a href="tel:+1${BUSINESS.phone.replace(/\D/g, '')}" style="color:#e6defd;text-decoration:underline;">${BUSINESS.phone}</a></p>`}
<p style="margin:0;${BODY}font-size:13px;line-height:1.6;color:#b7acdf;">${h(content.reason)}<br>${h(BUSINESS.legalName)} &nbsp;&bull;&nbsp; <a href="${escapeHtml(link('/terms'))}" target="_blank" style="color:#b7acdf;text-decoration:underline;">Terms</a></p>
</td></tr></table></td></tr></table></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`

  const text = `${joined([
    content.heading.toUpperCase(),
    content.greeting || '',
    ...content.intro,
    ...main.map((b) => b.text),
    action ? `${action.label}: ${link(action.path)}${action.note ? `\n${action.note}` : ''}` : '',
    content.link ? `${content.link.label}: ${link(content.link.path)}` : '',
    ...below.map((b) => b.text),
    content.internal ? '' : `Questions? Email ${BUSINESS.email} or call ${BUSINESS.phone}.`,
    `--\n${content.reason}\n${BUSINESS.legalName}\nTerms: ${link('/terms')}`,
  ])}\n`

  // A line break in a subject would end the header.
  return { subject: content.subject.replace(/[\r\n]+/g, ' ').trim(), html, text }
}
