import type { ReactNode } from 'react'

import { type CliRenderer, RGBA } from '@opentui/core'
import { useKeyboard } from '@opentui/react'

import { THEMES } from '../../theme.ts'
import { HintBar } from '../components/HintBar.tsx'

export function Panel(props: {
  renderer: CliRenderer
  onClose: () => void
}): ReactNode {
  useKeyboard((key) => {
    if (props.renderer.console.visible) return

    if (key.name === 'escape') props.onClose()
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
        <box
          justifyContent='center'
          alignItems='center'
          flexGrow={1}>
          <text>skill Issue</text>
        </box>
        <HintBar hints={[{ action: 'close', key: 'esc' }]} />
      </box>
    </box>
  )
}
