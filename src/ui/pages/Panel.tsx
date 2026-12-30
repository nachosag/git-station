import { type CliRenderer, RGBA, type ScrollBoxRenderable } from '@opentui/core'
import { useKeyboard } from '@opentui/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import type { FileEntry } from '../../core/files.ts'

import {
  type Action,
  type ActionID,
  ACTIONS,
  CATEGORIES,
  type Category,
  type FileGroup,
} from '../actions.ts'
import { Band } from '../components/Band.tsx'
import { HintBar } from '../components/HintBar.tsx'
import { useSearch } from '../hooks/useSearch.ts'
import { THEMES } from '../theme.ts'
import { handleScrollbar } from './Listing.tsx'

export function Panel(props: {
  renderer: CliRenderer
  groups: readonly FileGroup[]
  file: FileEntry | null
  group: FileGroup | null
  onClose: () => void
  onAction: (id: ActionID | undefined) => void
}): ReactNode {
  const scrollRef = useRef<ScrollBoxRenderable | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [armedId, setArmedId] = useState<string | null>(null)
  const [showDescription, setShowDescription] = useState(false)
  const search = useSearch()

  const categories = CATEGORIES.filter((category) => {
    if (category === 'repo') return true
    if (category === 'file') return props.file !== null
    return props.groups.includes(category)
  })

  const q = search.query.trim().toLowerCase()
  const visibles = categories.flatMap((category) =>
    ACTIONS.filter(
      (a) =>
        a.category === category &&
        (q === '' || a.label.toLowerCase().includes(q)) &&
        (a.when === undefined ||
          (a.when === 'staged') === (props.group === 'staged')),
    ),
  )
  const visibleCategories = categories.filter((category) =>
    visibles.some((a) => a.category === category),
  )
  const effective = visibles.find((a) => a.id === selected) ?? visibles[0]

  const clearSearch = (): void => {
    search.clear()
    setSelected(null)
  }

  useKeyboard((key) => {
    if (search.mode !== 'typing') {
      if (key.name === 'c' && key.sequence === 'c') {
        if (armedId !== null) setArmedId(null)
        if (props.renderer.console.visible) props.renderer.console.hide()
        else props.renderer.console.show()
        return
      }
      if (armedId !== null && key.name !== 'return') setArmedId(null)
    }

    if (props.renderer.console.visible) return

    if (search.mode === 'typing') {
      if (key.name === 'escape') clearSearch()
      return
    }

    if (key.name === 'return') {
      if (effective === undefined) return
      if (effective.danger === true && armedId !== effective.id) {
        setArmedId(effective.id)
        return
      }
      setArmedId(null)
      props.onAction(effective.id)
      return
    }

    if (key.name === 'x') {
      props.onClose()
      return
    }

    if (key.name === '?') {
      search.start()
      return
    }

    if (key.name === 'escape' && search.query.length > 0) {
      clearSearch()
      return
    }

    if (key.name === '+') {
      setShowDescription((value) => !value)
      return
    }

    const down = key.name === 'down' || key.name === 'j'
    const up = key.name === 'up' || key.name === 'k'

    if (!down && !up) return
    if (effective === undefined) return

    const i = visibles.indexOf(effective)
    const step = down ? 1 : -1
    const next = visibles[(i + step + visibles.length) % visibles.length]

    if (next !== undefined) setSelected(next.id)
  })

  useEffect(() => {
    const scroll = scrollRef.current
    if (effective === undefined || scroll === null) return

    const first = visibles.find((a) => a.category === effective.category)
    if (first?.id === effective.id) {
      scroll.scrollChildIntoView(`cat:${effective.category}`)
    }
    scroll.scrollChildIntoView(effective.id)
  }, [effective, visibles])

  return (
    <box
      backgroundColor={RGBA.fromHex('#16161ea6')}
      position='absolute'
      zIndex={1}
      height='100%'
      width='100%'
      alignItems='center'
      justifyContent='center'>
      <box
        justifyContent='space-between'
        flexDirection='column'
        backgroundColor={THEMES.surface}
        borderColor={THEMES.border}
        border
        height='86%'
        width='62%'>
        <Band
          focused={search.mode === 'typing'}
          query={search.query}
          onInput={(value) => {
            search.setQuery(value)
            setSelected(null)
          }}
          onSubmit={() => {
            search.confirm()
          }}
        />
        <scrollbox
          flexBasis={0}
          flexGrow={1}
          ref={(sb) => {
            handleScrollbar(sb, scrollRef)
          }}>
          {visibleCategories.map((category, index) => (
            <CategoryRow
              key={category}
              category={category}
              actions={visibles.filter((a) => a.category === category)}
              selectedId={effective?.id}
              armedId={armedId}
              file={props.file}
              isFirst={index === 0}
              showDesc={showDescription}
            />
          ))}
        </scrollbox>
        <HintBar
          hints={[
            { action: 'move', key: '↑↓' },
            { action: 'search', key: '?' },
            { action: showDescription ? 'hide' : 'describe', key: '+' },
            { action: 'run', key: 'enter' },
            { action: 'console', key: 'c' },
            { action: 'close', key: 'x' },
          ]}
        />
      </box>
    </box>
  )
}

function CategoryRow(props: {
  category: Category
  actions: readonly Action[]
  selectedId: string | undefined
  armedId: string | null
  file: FileEntry | null
  isFirst: boolean
  showDesc: boolean
}): ReactNode {
  return (
    <box
      id={`cat:${props.category}`}
      border={props.isFirst ? [] : ['top']}
      borderColor={THEMES.separator}
      flexDirection='column'
      paddingTop={1}>
      {props.category === 'file' && props.file !== null ? (
        <box
          justifyContent='space-between'
          flexDirection='row'
          paddingX={2}
          paddingBottom={1}>
          <text fg={THEMES.attention}>file:</text>
          <text fg={THEMES.muted}>{props.file.path}</text>
        </box>
      ) : (
        <box
          paddingX={2}
          paddingBottom={1}>
          <text fg={THEMES.attention}>{props.category}</text>
        </box>
      )}
      {props.actions.map((action) => (
        <ActionRow
          key={action.id}
          action={action}
          isSelected={props.selectedId === action.id}
          armed={props.armedId === action.id}
          showDesc={props.showDesc}
        />
      ))}
    </box>
  )
}

function ActionRow(props: {
  action: Action
  isSelected: boolean
  armed: boolean
  showDesc: boolean
}): ReactNode {
  const danger = props.action.danger === true || props.armed
  const label = (
    <text fg={danger ? THEMES.warning : THEMES.text}>
      {props.armed ? 'press enter to confirm' : props.action.label}
    </text>
  )
  const key =
    props.action.key === undefined ? null : (
      <text fg={THEMES.attention}>{props.action.key}</text>
    )
  const background = props.isSelected ? THEMES.selection : THEMES.surface

  if (!props.showDesc || props.action.desc === undefined) {
    return (
      <box
        id={props.action.id}
        backgroundColor={background}
        justifyContent='space-between'
        flexDirection='row'
        paddingX={2}
        paddingY={1}>
        {label}
        {key}
      </box>
    )
  }

  return (
    <box
      id={props.action.id}
      backgroundColor={background}
      flexDirection='column'
      paddingX={2}
      paddingY={1}>
      <box
        justifyContent='space-between'
        flexDirection='row'>
        {label}
        {key}
      </box>
      <text fg={THEMES.muted}>{props.action.desc}</text>
    </box>
  )
}
