import type { ReactNode } from 'react'

import { type CliRenderer, RGBA, type ScrollBoxRenderable } from '@opentui/core'
import { useKeyboard } from '@opentui/react'
import { useRef } from 'react'

import type { FileEntry } from '../../core/files.ts'

import {
  type Action,
  ACTIONS,
  CATEGORIES,
  type Category,
  type FileGroup,
} from '../actions.ts'
import { Band } from '../components/Band.tsx'
import { HintBar } from '../components/HintBar.tsx'
import { THEMES } from '../theme.ts'
import { handleScrollbar } from './Listing.tsx'

export function Panel(props: {
  renderer: CliRenderer
  onClose: () => void
  groups: readonly FileGroup[]
  file: FileEntry | null
  group: FileGroup | null
}): ReactNode {
  const scrollRef = useRef<ScrollBoxRenderable | null>(null)

  useKeyboard((key) => {
    if (props.renderer.console.visible) return

    if (key.name === 'x') props.onClose()
  })

  const categories = CATEGORIES.filter((category) => {
    if (category === 'repo') return true
    if (category === 'file') return props.file !== null
    return props.groups.includes(category)
  })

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
          focused={false}
          query=''
          onInput={() => {}}
          onSubmit={() => {}}
        />
        <scrollbox
          flexBasis={0}
          flexGrow={1}
          ref={(sb) => {
            handleScrollbar(sb, scrollRef)
          }}>
          {categories.map((category, index) => (
            <CategoryRow
              key={category}
              category={category}
              file={props.file}
              isFirst={index === 0}
            />
          ))}
        </scrollbox>
        <HintBar
          hints={[
            { action: 'move', key: '↑↓' },
            { action: 'search', key: '?' },
            { action: 'describe', key: '+' },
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
  file: FileEntry | null
  isFirst: boolean
}): ReactNode {
  const actions = ACTIONS.filter((a) => a.category === props.category)

  return (
    <box
      border={props.isFirst ? [] : ['top']}
      borderColor={THEMES.separator}
      flexDirection='column'
      paddingY={1}>
      {props.category === 'file' && props.file !== null ? (
        <box
          justifyContent='space-between'
          flexDirection='row'
          paddingX={2}>
          <text fg={THEMES.attention}>file:</text>
          <text fg={THEMES.muted}>{props.file.path}</text>
        </box>
      ) : (
        <box paddingX={2}>
          <text fg={THEMES.attention}>{props.category}</text>
        </box>
      )}
      {actions.map((action) => (
        <ActionRow
          key={action.id}
          action={action}
        />
      ))}
    </box>
  )
}

function ActionRow(props: { action: Action }): ReactNode {
  return (
    <box
      justifyContent='space-between'
      flexDirection='row'
      paddingX={2}
      paddingTop={1}>
      <text fg={props.action.danger === true ? THEMES.warning : THEMES.text}>
        {props.action.label}
      </text>
      {props.action.key === undefined ? null : (
        <text fg={THEMES.attention}>{props.action.key}</text>
      )}
    </box>
  )
}
