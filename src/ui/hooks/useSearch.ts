import { useState } from 'react'

export type SearchMode = 'navigation' | 'typing'

export function useSearch(props?: {
  query?: string
  onQueryChange?: (value: string) => void
}): {
  mode: SearchMode
  query: string
  setQuery: (value: string) => void
  start: () => void
  confirm: () => void
  clear: () => void
} {
  const [mode, setMode] = useState<SearchMode>('navigation')
  const [innerQuery, setInnerQuery] = useState('')

  const query = props?.query ?? innerQuery

  const setQuery = (value: string): void => {
    if (props?.onQueryChange) props.onQueryChange(value)
    else setInnerQuery(value)
  }

  const start = (): void => {
    setMode('typing')
  }

  const confirm = (): void => {
    setMode('navigation')
  }

  const clear = (): void => {
    setQuery('')
    setMode('navigation')
  }

  return { mode, query, setQuery, start, confirm, clear }
}
