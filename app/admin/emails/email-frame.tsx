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
        const page = e.currentTarget.contentDocument?.documentElement
        if (page) setHeight(page.scrollHeight)
      }}
      style={{ height }}
      className="block w-full rounded-xl border bg-[#f3effc]"
    />
  )
}
