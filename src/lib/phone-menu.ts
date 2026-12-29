import { useEffect, type RefObject } from 'react'

type Root = { contains(node: Node | null): boolean }

/**
 * Closes the open phone menu when the keyboard leaves it, so focus never goes on
 * behind the menu. Escape closes it and hands focus back to the button.
 */
export function watchOpenMenu(doc: EventTarget, header: Root, button: { focus(): void }, close: () => void) {
  const onKey = (e: Event) => {
    if ((e as KeyboardEvent).key !== 'Escape') return
    close()
    button.focus()
  }
  const onFocus = (e: Event) => {
    if (!header.contains(e.target as Node | null)) close()
  }
  doc.addEventListener('keydown', onKey)
  doc.addEventListener('focusin', onFocus)
  return () => {
    doc.removeEventListener('keydown', onKey)
    doc.removeEventListener('focusin', onFocus)
  }
}

export function usePhoneMenu(
  open: boolean,
  header: RefObject<HTMLElement | null>,
  button: RefObject<HTMLButtonElement | null>,
  close: () => void,
) {
  useEffect(() => {
    if (!open || !header.current || !button.current) return
    return watchOpenMenu(document, header.current, button.current, close)
  }, [open, header, button, close])
}
