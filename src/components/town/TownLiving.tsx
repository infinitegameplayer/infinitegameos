'use client'

// The living part of the page: the question, the drawing, the card.
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react'
import posthog from 'posthog-js'
import { VIA_TAG, type AnswerRefusal, type AnswerRequest, type AnswerResponse, type PublicPlace, type TownView } from '@/lib/town/contract'
import { DOOR } from '@/lib/town/door'
import { withArticle } from '@/lib/town/label'
import type { Lots } from './art-kit'
import { parseHeld, readHeld, watchHeld, writeHeld } from './held'
import TownCard from './TownCard'
import TownScene from './TownScene'

const REFUSALS: Record<AnswerRefusal, string> = {
  closed: "The town's gates are closed for now. Come back another day.",
  empty: 'Write a sentence first. Even a tiny one is enough.',
  long: "That's a bit long for one door. Could you trim it to a sentence?",
  visitor: 'A lot of places have opened from your connection today. Come back tomorrow and there will be room.',
  full: 'The town has all the new places it can hold today. Come back tomorrow.',
  unavailable: "We couldn't open your place just now. Your words are still here, so try again in a moment.",
}

const noWatch = () => () => {}

export default function TownLiving({ lots, neighbor, cardId }: { lots: Lots; neighbor?: PublicPlace | null; cardId?: string }) {
  const hydrated = useSyncExternalStore(noWatch, () => true, () => false)
  const held = parseHeld(useSyncExternalStore(watchHeld, readHeld, () => null))
  const [view, setView] = useState<TownView | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [refused, setRefused] = useState<AnswerRefusal | null>(null)
  const [justPlaced, setJustPlaced] = useState(false)
  const [removed, setRemoved] = useState<string | null>(null)
  const [care, setCare] = useState(false)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  // A place opened a moment ago can be missing from a copy of the town that was
  // read just before it.
  const openedHere = useRef(false)

  // Visits here are not recorded. A recording could hold the sentence on its way
  // out, or show that the care note appeared. Pages on this site load in place,
  // so one that began elsewhere is stopped here too.
  useEffect(() => {
    try {
      if (posthog.__loaded) posthog.stopSessionRecording()
    } catch {
      // Analytics never stands between a visitor and the page.
    }
  }, [])

  const heldId = held?.id
  useEffect(() => {
    if (!hydrated) return
    let live = true
    fetch(heldId ? `/api/town?beside=${heldId}` : '/api/town')
      .then((res) => (res.ok ? (res.json() as Promise<TownView>) : null))
      .then((town) => {
        if (!live || !town || !Array.isArray(town.places)) return
        // Taken out of the town some other way, such as by a note to us.
        if (heldId && town.beside?.live === false && readHeld()?.includes(heldId) && !openedHere.current) writeHeld(null)
        setView(town)
      })
      // Without the town the page still reads whole and the question still works.
      .catch(() => {})
    return () => {
      live = false
    }
  }, [hydrated, heldId])

  useEffect(() => {
    if (justPlaced) resultRef.current?.focus()
  }, [justPlaced])

  useEffect(() => {
    if (removed) fieldRef.current?.focus()
  }, [removed])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (sending) return
    if (!text.trim()) {
      setRefused('empty')
      return
    }
    setSending(true)
    setRefused(null)
    try {
      const via = new URLSearchParams(window.location.search).get('via')
      const body: AnswerRequest = {
        text,
        // From the address, so the card still counts when its place can't be shown.
        ...(cardId ? { parent: cardId } : {}),
        ...(via && VIA_TAG.test(via) ? { via } : {}),
      }
      const res = await fetch('/api/town', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const answer = (await res.json()) as AnswerResponse
      if (answer.ok) {
        openedHere.current = true
        writeHeld({ ...answer.place, secret: answer.secret })
        setText('')
        setCare(answer.care === true)
        setRemoved(null)
        setJustPlaced(true)
      } else {
        setRefused(answer.why in REFUSALS ? answer.why : 'unavailable')
      }
    } catch {
      setRefused('unavailable')
    } finally {
      setSending(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  const places = view?.places ?? []
  // Someone opening their own card is not their own neighbor.
  const cardNeighbor = neighbor && neighbor.id !== held?.id && neighbor.id !== removed ? neighbor : undefined
  const movedIn = held ? (view?.beside?.nextDoor ?? undefined) : undefined
  const nextDoor = cardNeighbor ?? movedIn
  const others = places.filter((p) => p.id !== held?.id && p.id !== nextDoor?.id && p.id !== removed)
  const listed = [...(held ? [held] : []), ...(nextDoor ? [nextDoor] : []), ...others]
  const closed = !held && (view?.open === false || refused === 'closed')

  return (
    <>
      <div className="town-panel">
        {held ? (
          <div className="town-result">
            <h2 ref={resultRef} tabIndex={-1}>{justPlaced ? 'Your place is open.' : 'Your place is still open.'}</h2>
            <p className="town-label">{withArticle(held.label)}</p>
            {cardNeighbor && <p className="town-note">Next door to {withArticle(cardNeighbor.label)}.</p>}
            {!cardNeighbor && movedIn && <p className="town-note">Your friend moved in next door, with {withArticle(movedIn.label)}.</p>}
            {care && (
              // Never recorded: what brought these words up is this person's alone.
              <p className="town-care ph-no-capture">
                If this morning is a hard one, someone will listen:{' '}
                <a href="https://findahelpline.com" rel="noopener noreferrer">findahelpline.com</a>, or 988 in the US.
              </p>
            )}
          </div>
        ) : (
          <>
            {removed && <p className="town-note" role="status">Your place is gone. The land is open again.</p>}
            {nextDoor && <p className="town-neighbor">A friend saved you this spot, next door to {withArticle(nextDoor.label)}.</p>}
            {closed ? (
              <p className="town-closed" role="status">{REFUSALS.closed}</p>
            ) : (
              // ph-no-capture: nothing typed here belongs in a recording.
              <form className="town-form ph-no-capture" method="post" onSubmit={submit} noValidate>
                <label className="town-sr" htmlFor="town-answer">What do you do first?</label>
                <textarea
                  id="town-answer"
                  ref={fieldRef}
                  rows={2}
                  maxLength={DOOR.maxLength}
                  placeholder="One sentence is plenty"
                  value={text}
                  readOnly={sending}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onKeyDown}
                  aria-describedby="town-refusal"
                  aria-invalid={refused === 'empty' || refused === 'long'}
                />
                <button type="submit" className="town-button" disabled={!hydrated} aria-disabled={sending}>
                  {sending ? 'Opening…' : 'Open my place'}
                </button>
                <p id="town-refusal" className="town-refusal" role="alert">{refused ? REFUSALS[refused] : ''}</p>
              </form>
            )}
            <noscript><p className="town-note">Opening a place needs JavaScript.</p></noscript>
            <p className="town-small">Resting counts. So does &ldquo;I&rsquo;d still open my bakery.&rdquo;</p>
            <p className="town-notice">
              An AI reads your sentence to choose a place. We don&rsquo;t keep your sentence. Your ideas stay yours, and nothing is paid. Please leave out personal details.{' '}
              <a href="/privacy">What we do keep</a>
            </p>
          </>
        )}
      </div>

      <TownScene
        lots={lots}
        standing={{ mine: held ?? undefined, neighbor: nextDoor, open: held ? (nextDoor ? null : 2) : cardId ? 1 : null, others }}
      />

      {held && (
        <TownCard
          key={held.id}
          held={held}
          onRemoved={() => {
            setJustPlaced(false)
            setRemoved(held.id)
            setCare(false)
            openedHere.current = false
            setView((v) => (v ? { ...v, places: v.places.filter((p) => p.id !== held.id) } : v))
          }}
        />
      )}

      {listed.length > 0 && (
        <section className="town-list" aria-labelledby="town-newest">
          <h2 id="town-newest">Newest in town</h2>
          {view && view.total > listed.length && <p className="town-note">{view.total.toLocaleString('en-US')} places so far</p>}
          <ul>
            {listed.map((p) => (
              <li key={p.id}>{withArticle(p.label)}{p.id === held?.id ? ' (yours)' : ''}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
