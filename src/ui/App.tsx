import { ScrollBoxRenderable } from '@opentui/core'
import { useKeyboard } from '@opentui/react'
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'

import type { RepoStatus } from '../core/status.ts'

import { THEMES } from '../theme.ts'

export type RepoRow = {
  path: string
  name: string
  status: RepoStatus
}

export function App(props: { results: RepoRow[] }): ReactNode {
  return (
    <box
      alignItems='center'
      height='100%'
      justifyContent='center'
      width='100%'
      backgroundColor={THEMES.backgroundColor}>
      <Panel repos={props.results} />
    </box>
  )
}

function Panel(props: { repos: RepoRow[] }): ReactNode {
  const [selected, setSelected] = useState(0)
  const scrollboxRef = useRef<ScrollBoxRenderable | null>(null)

  useKeyboard((key) => {
    if (key.name === 'j' || key.name === 'down')
      setSelected((prev) => (prev + 1) % props.repos.length)
    if (key.name === 'k' || key.name === 'up')
      setSelected(
        (prev) => (prev - 1 + props.repos.length) % props.repos.length,
      )
  })

  useEffect(() => {
    if (scrollboxRef.current === null) return

    const path = props.repos[selected]?.path

    if (!path) return

    scrollboxRef.current.scrollChildIntoView(path)
  }, [selected, props.repos])

  return (
    <box
      border
      borderColor={THEMES.border}
      backgroundColor={THEMES.surface}
      flexDirection='column'
      height='94%'
      width='92%'>
      <Band />
      <Thead />
      <scrollbox
        flexBasis={0}
        flexGrow={1}
        ref={(sb) => handleScrollbar(sb, scrollboxRef)}>
        {props.repos.map((repo, index) => (
          <Row
            id={repo.path}
            index={index}
            key={repo.path}
            repo={repo}
            isSelected={index === selected}
          />
        ))}
      </scrollbox>
      <HintBar />
    </box>
  )
}

function Band(): ReactNode {
  return (
    <box
      border={['bottom']}
      borderColor={THEMES.border}
      flexDirection='row'
      paddingX={2}>
      <input
        placeholder='search'
        placeholderColor={THEMES.muted}
      />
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

function Thead(): ReactNode {
  return (
    <box
      flexShrink={0}
      flexDirection='row'
      gap={1}
      paddingX={2}
      paddingY={1}>
      <box
        alignItems='center'
        justifyContent='center'
        width={5}>
        <text fg={THEMES.muted}>#</text>
      </box>
      <box
        alignItems='center'
        flexGrow={1}
        justifyContent='center'>
        <text fg={THEMES.muted}>repo / branch</text>
      </box>
      <box
        alignItems='center'
        justifyContent='center'
        width={22}>
        <text fg={THEMES.muted}>dirty / ahead / behind</text>
      </box>
    </box>
  )
}

function Row(props: {
  id: string
  isSelected: boolean
  index: number
  repo: RepoRow
}): ReactNode {
  return (
    <box
      id={props.id}
      border={['bottom']}
      borderColor={THEMES.separator}>
      <box
        backgroundColor={props.isSelected ? THEMES.selection : THEMES.surface}
        width='100%'
        paddingY={1}
        paddingX={2}
        gap={1}
        flexDirection='row'>
        <box
          alignItems='center'
          justifyContent='center'
          width={5}>
          <text fg={THEMES.muted}>
            {String(props.index + 1).padStart(2, '0')}
          </text>
        </box>
        <box
          alignItems='center'
          flexGrow={1}
          justifyContent='center'>
          <text>
            <span fg={THEMES.text}>{props.repo.name}</span>
            <span fg={THEMES.muted}>
              {' '}
              / {props.repo.status.branch ?? 'detached'}
            </span>
          </text>
        </box>
        <box
          alignItems='center'
          justifyContent='center'
          width={22}>
          <SyncCell status={props.repo.status} />
        </box>
      </box>
    </box>
  )
}

function SyncCell(props: { status: RepoStatus }): ReactNode {
  const { dirty, ahead, behind } = props.status

  if (!dirty && !ahead && !behind) return null

  return (
    <text>
      <Segment
        content='✱'
        has={dirty}
      />
      <Sep />
      <Segment
        content={ahead === null ? '' : `↑${ahead}`}
        has={Boolean(ahead)}
      />
      <Sep />
      <Segment
        content={behind === null ? '' : `↓${behind}`}
        has={Boolean(behind)}
      />
    </text>
  )
}

function Segment(props: { content: string; has: boolean }): ReactNode {
  if (props.has) return <span fg={THEMES.attention}>{props.content}</span>
  return <span fg={THEMES.muted}>—</span>
}

function Sep(): ReactNode {
  return <span fg={THEMES.muted}> / </span>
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
