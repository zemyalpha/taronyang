import { useRef, useState } from 'react'

interface CopyButtonProps {
  value: string
  label?: string
  copiedLabel?: string
  className?: string
}

export default function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied!',
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  async function copy(): Promise<void> {
    let ok = false
    try {
      await navigator.clipboard.writeText(value)
      ok = true
    } catch {
      try {
        const area = document.createElement('textarea')
        area.value = value
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        ok = document.execCommand('copy')
        document.body.removeChild(area)
      } catch {
        ok = false
      }
    }
    if (ok) {
      setCopied(true)
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const base =
    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400'
  const tone = copied
    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
    : 'bg-white/5 text-slate-200 ring-1 ring-white/10 hover:bg-white/10'

  return (
    <button type="button" onClick={() => void copy()} className={className ?? `${base} ${tone}`}>
      {copied ? copiedLabel : label}
    </button>
  )
}
