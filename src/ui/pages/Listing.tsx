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

import type { View } from '../App.tsx'

import { THEMES } from '../../theme.ts'
import { type RepoRow, Row, Thead } from '../components/Table.tsx'

type Modes = 'navigation' | 'typing'

export function Listing(props: {
  repos: RepoRow[]
  renderer: CliRenderer
  onEnter: { setPage: (view: View) => void; setRepo: (repo: RepoRow) => void }
}): ReactNode {
  const [selected, setSelected] = useState(0)
  const scrollboxRef = useRef<ScrollBoxRenderable | null>(null)
  const [mode, setMode] = useState<Modes>('navigation')
  const [query, setQuery] = useState('')
  const filtered = useMemo(
    () =>
      props.repos.filter((r) =>
        r.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, props.repos],
  )

  useKeyboard((key) => {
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
      setSelected((prev) => (prev + 1) % filtered.length)
    if (mode === 'navigation' && key.name === 'return' && filtered[selected]) {
      props.onEnter.setRepo(filtered[selected])
      props.onEnter.setPage('detail')
    }
    if (
      mode === 'navigation' &&
      (key.name === 'k' || key.name === 'up') &&
      filtered.length > 0
    )
      setSelected((prev) => (prev - 1 + filtered.length) % filtered.length)
    if (mode === 'navigation' && (key.name === 'q' || key.name === 'Q'))
      props.renderer.destroy()
  })

  useEffect(() => {
    if (scrollboxRef.current === null) return

    const path = filtered[selected]?.path

    if (!path) return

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
        ref={(sb) => handleScrollbar(sb, scrollboxRef)}>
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
      <HintBar />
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
        onSubmit={() => props.setMode('navigation')}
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

function handleScrollbar(
  sb: ScrollBoxRenderable | null,
  ref: RefObject<null | ScrollBoxRenderable>,
): void {
  if (sb !== null) sb.verticalScrollBar.visible = false
  ref.current = sb
}

function HintBar(): ReactNode {
  return (
    <box
      border={['top']}
      borderColor={THEMES.border}
      flexDirection='row'
      justifyContent='space-between'
      paddingX={2}>
      <text fg={THEMES.muted}>
        move: <span fg={THEMES.attention}>↑↓</span>
      </text>
      <text fg={THEMES.muted}>
        open: <span fg={THEMES.attention}>enter</span>
      </text>
      <text fg={THEMES.muted}>
        search: <span fg={THEMES.attention}>?</span>
      </text>
      <text fg={THEMES.muted}>
        quit: <span fg={THEMES.attention}>q</span>
      </text>
    </box>
  )
}
