import type { CliRenderer, ScrollBoxRenderable } from '@opentui/core'

import { useKeyboard } from '@opentui/react'
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { THEMES } from '../../theme.ts'
import { HintBar } from '../components/HintBar.tsx'
import { type RepoRow, Row, Thead } from '../components/Table.tsx'

type Modes = 'navigation' | 'typing'

export function Listing(props: {
  repos: RepoRow[]
  renderer: CliRenderer
  onEnter: (repo: RepoRow) => Promise<void>
  selected: number
  setSelected: (index: number) => void
  query: string
  setQuery: (value: string) => void
}): ReactNode {
  const [mode, setMode] = useState<Modes>('navigation')
  const { query, selected, setQuery, setSelected } = props

  const scrollboxRef = useRef<ScrollBoxRenderable | null>(null)

  const filtered = useMemo(
    () =>
      props.repos.filter((r) =>
        r.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, props.repos],
  )

  useKeyboard((key) => {
    if (mode === 'navigation' && (key.name === 'c' || key.name === 'C')) {
      if (props.renderer.console.visible) props.renderer.console.hide()
      else props.renderer.console.show()
      return
    }

    if (props.renderer.console.visible) return

    if (mode === 'typing' && key.name === 'escape') {
      setMode('navigation')
      setQuery('')
      setSelected(0)
      return
    }

    if (mode === 'navigation' && query.length > 0 && key.name === 'escape') {
      setQuery('')
      setSelected(0)
    }

    if (mode === 'navigation' && key.name === '?') setMode('typing')

    if (
      mode === 'navigation' &&
      (key.name === 'j' || key.name === 'down') &&
      filtered.length > 0
    )
      setSelected((selected + 1) % filtered.length)

    if (mode === 'navigation' && key.name === 'return' && filtered[selected]) {
      void props.onEnter(filtered[selected])
    }

    if (
      mode === 'navigation' &&
      (key.name === 'k' || key.name === 'up') &&
      filtered.length > 0
    )
      setSelected((selected - 1 + filtered.length) % filtered.length)

    if (mode === 'navigation' && (key.name === 'q' || key.name === 'Q'))
      props.renderer.destroy()
  })

  useEffect(() => {
    if (scrollboxRef.current === null) return

    const path = filtered[selected]?.path

    if (path === undefined || path === '') return

    scrollboxRef.current.scrollChildIntoView(path)
  }, [selected, filtered])

  return (
    <box
      border
      borderColor={THEMES.border}
      backgroundColor={THEMES.surface}
      flexDirection='column'
      height='94%'
      width='92%'>
      <Band
        query={query}
        mode={mode}
        setQuery={setQuery}
        setMode={setMode}
        setSelected={setSelected}
      />
      <Thead />
      <scrollbox
        flexBasis={0}
        flexGrow={1}
        ref={(sb) => {
          handleScrollbar(sb, scrollboxRef)
        }}>
        {filtered.map((r, index) => (
          <Row
            id={r.path}
            index={props.repos.indexOf(r)}
            key={r.path}
            repo={r}
            isSelected={index === selected}
          />
        ))}
      </scrollbox>
      <HintBar
        hints={[
          { action: 'move', key: '↑↓' },
          { action: 'open', key: 'enter' },
          { action: 'search', key: '?' },
          { action: 'console', key: 'c' },
          { action: 'quit', key: 'q' },
        ]}
      />
    </box>
  )
}

function Band(props: {
  query: string
  mode: Modes
  setQuery: (value: string) => void
  setMode: (mode: Modes) => void
  setSelected: (index: number) => void
}): ReactNode {
  return (
    <box
      justifyContent='space-between'
      border={['bottom']}
      borderColor={THEMES.border}
      flexDirection='row'
      paddingX={2}>
      <input
        textColor={THEMES.attention}
        flexGrow={1}
        placeholder='search'
        placeholderColor={THEMES.muted}
        focused={props.mode === 'typing'}
        cursorColor={THEMES.attention}
        value={props.query}
        onInput={(value) => {
          props.setSelected(0)
          props.setQuery(value)
        }}
        onSubmit={() => {
          props.setMode('navigation')
        }}
      />
      {props.query.length > 0 || props.mode === 'typing' ? (
        <text
          flexShrink={0}
          fg={THEMES.muted}>
          cancel: <span fg={THEMES.attention}>esc</span>
        </text>
      ) : null}
    </box>
  )
}

export function handleScrollbar(
  sb: ScrollBoxRenderable | null,
  ref: RefObject<null | ScrollBoxRenderable>,
): void {
  if (sb !== null) sb.verticalScrollBar.visible = false
  ref.current = sb
}
