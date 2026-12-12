import { useEffect, useState } from 'react'
import { normalizeServerUrl } from '../api/config'
import { Sheet } from '../components/Sheet'
import { Button, Field, Muted } from '../components/ui'

// Server chosen in the sheet, shared between login and register until the next sign-in saves it.
let chosen: string | null = null
const listeners = new Set<(url: string | null) => void>()

export function setChosenServer(url: string) {
  chosen = url
  listeners.forEach((l) => l(url))
}

/** The server picked in the gear sheet (or null if untouched, meaning "use the saved one"). */
export function useChosenServer(): string | null {
  const [value, setValue] = useState(chosen)
  useEffect(() => {
    listeners.add(setValue)
    return () => {
      listeners.delete(setValue)
    }
  }, [])
  return value
}

export function ServerSettingsSheet({
  visible,
  onClose,
  value,
  onSave,
}: {
  visible: boolean
  onClose: () => void
  value: string
  onSave: (url: string) => void
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Máy chủ">
      {visible ? <ServerForm value={value} onClose={onClose} onSave={onSave} /> : null}
    </Sheet>
  )
}

// Mounted only while the sheet is open, so the draft restarts from the current value each time.
function ServerForm({ value, onClose, onSave }: { value: string; onClose: () => void; onSave: (url: string) => void }) {
  const [draft, setDraft] = useState(value)
  return (
    <>
      <Muted>Địa chỉ máy chủ HUSTgo. Chỉ thay đổi khi được hướng dẫn.</Muted>
      <Field
        label="Địa chỉ máy chủ"
        value={draft}
        onChangeText={setDraft}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="http://localhost:8080"
      />
      <Button
        title="Lưu"
        onPress={() => {
          onSave(normalizeServerUrl(draft))
          onClose()
        }}
      />
    </>
  )
}
