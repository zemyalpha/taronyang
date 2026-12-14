import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

/**
 * Measures an element's width with a ResizeObserver so the chess board can
 * stay responsive. Falls back to a single measurement (and 0 in jsdom).
 */
export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (typeof ResizeObserver === 'undefined') {
      setWidth(element.getBoundingClientRect().width)
      return
    }
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}
