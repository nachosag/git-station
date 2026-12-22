import type { ReactNode } from 'react'

import { THEMES } from '../theme.ts'

export function Band(props: {
  focused: boolean
  query: string
  onInput: (value: string) => void
  onSubmit: () => void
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
        focused={props.focused}
        cursorColor={THEMES.attention}
        value={props.query}
        onInput={props.onInput}
        onSubmit={props.onSubmit}
      />
      {props.query.length > 0 || props.focused ? (
        <text
          flexShrink={0}
          fg={THEMES.muted}>
          cancel: <span fg={THEMES.attention}>esc</span>
        </text>
      ) : null}
    </box>
  )
}
