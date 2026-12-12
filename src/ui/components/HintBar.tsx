import type { ReactNode } from 'react'

import { THEMES } from '../../theme.ts'

type Hint = {
  action: string
  key: string
}

export function HintBar(props: { hints: Hint[] }): ReactNode {
  return (
    <box
      border={['top']}
      borderColor={THEMES.border}
      flexDirection='row'
      justifyContent='space-between'
      paddingX={2}>
      {props.hints.map((hint) => (
        <text
          key={hint.action}
          fg={THEMES.muted}>
          {hint.action}: <span fg={THEMES.attention}>{hint.key}</span>
        </text>
      ))}
    </box>
  )
}
