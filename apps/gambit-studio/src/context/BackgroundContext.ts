import { createContext, useContext } from 'react'
import { DEFAULT_DARK_BG } from '../lib/gradient'

export interface BackgroundContextValue {
  backgroundCss: string
  setBackgroundCss: (css: string) => void
}

export const BackgroundContext = createContext<BackgroundContextValue>({
  backgroundCss: DEFAULT_DARK_BG,
  setBackgroundCss: () => undefined,
})

export function useBackground(): BackgroundContextValue {
  return useContext(BackgroundContext)
}
