'use client'

import { useState } from 'react'

/** Shows an email as it arrives, at its full height. Nothing in it can run. */
export function EmailFrame({ html, title }: { html: string; title: string }) {
  const [height, setHeight] = useState(600)
  return (
    <iframe
      title={title}
      srcDoc={html}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      onLoad={(e) => {
        // The body, because the page itself is never shorter than the frame around it.
        const body = e.currentTarget.contentDocument?.body
        if (body) setHeight(Math.ceil(body.getBoundingClientRect().height) + 2)
      }}
      style={{ height }}
      className="block w-full rounded-xl border bg-[#f3effc]"
    />
  )
}
