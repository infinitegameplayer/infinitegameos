'use client'

// The card to send to one friend, and the quiet way to take a place back.
import Image from 'next/image'
import { useRef, useState } from 'react'
import { cardPath, cardPicture, type RemoveRequest } from '@/lib/town/contract'
import { writeHeld, type Held } from './held'

const SHARE_TEXT = 'I saved you the place next door. What do you do first?'

export default function TownCard({ held, onRemoved }: { held: Held; onRemoved: () => void }) {
  const [note, setNote] = useState('')
  const [link, setLink] = useState('')
  const [noPicture, setNoPicture] = useState(false)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const removeRef = useRef<HTMLButtonElement>(null)

  // This page's own address, so a card made on a preview opens on it.
  const cardUrl = () => window.location.origin + cardPath(held.id)

  async function copy() {
    const url = cardUrl()
    try {
      await navigator.clipboard.writeText(url)
      setNote('Link copied. Paste it anywhere.')
    } catch {
      setLink(url)
      setNote('Copy this link and paste it anywhere.')
    }
  }

  async function share() {
    const url = cardUrl()
    setNote('')
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: SHARE_TEXT, url })
        return
      } catch (err) {
        // Closing the share sheet is a choice, not a failure.
        if (err instanceof Error && err.name === 'AbortError') return
      }
    }
    await copy()
  }

  async function remove() {
    setBusy(true)
    setNote('')
    try {
      const body: RemoveRequest = { secret: held.secret }
      const res = await fetch('/api/town/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      // 404 means the town no longer has it, which is what was asked for.
      if (!res.ok && res.status !== 404) throw new Error('remove failed')
      writeHeld(null)
      onRemoved()
    } catch {
      setNote("We couldn't remove it just now. Try again in a moment.")
      setBusy(false)
    }
  }

  return (
    <section className="town-card" aria-label="Your card">
      {!noPicture && (
        <Image
          className="town-card-picture"
          src={cardPicture(held.kind)}
          alt="Your card, with a drawing of the place you opened."
          width={1200}
          height={630}
          sizes="(max-width: 720px) 100vw, 920px"
          onError={() => setNoPicture(true)}
        />
      )}
      <div className="town-share">
        <button type="button" className="town-button" onClick={share}>Send it to a friend</button>
        <button type="button" className="town-button town-button-plain" onClick={copy}>Copy link</button>
      </div>
      <p className="town-note" role="status">{note}</p>
      {link && <input className="town-link" readOnly value={link} aria-label="Link to your card" onFocus={(e) => e.target.select()} />}
      {asking ? (
        <div className="town-confirm">
          <p>Take your place out of the town? A picture you already shared may stay in other apps for a while.</p>
          <button type="button" className="town-quiet" onClick={remove} disabled={busy} autoFocus>Yes, remove it</button>
          <button type="button" className="town-quiet" onClick={() => { setAsking(false); requestAnimationFrame(() => removeRef.current?.focus()) }} disabled={busy}>Keep it</button>
        </div>
      ) : (
        <button type="button" ref={removeRef} className="town-quiet" onClick={() => setAsking(true)}>Remove my place</button>
      )}
    </section>
  )
}
