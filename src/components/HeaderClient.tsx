'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Check, Edit2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

function readUsername(): string {
  if (typeof window === 'undefined') return ''
  try {
    const v = localStorage.getItem('username')
    return v ? String(v) : ''
  } catch {
    return ''
  }
}

function writeUsername(name: string) {
  try {
    localStorage.setItem('username', name)
    window.dispatchEvent(new Event('username:changed'))
  } catch {
    // ignore
  }
}

export default function HeaderClient() {
  const [username, setUsername] = useState<string>('')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setUsername(readUsername())
    const handler = () => setUsername(readUsername())
    window.addEventListener('username:changed', handler)
    window.addEventListener('storage', handler)
    return () => {
      window.removeEventListener('username:changed', handler)
      window.removeEventListener('storage', handler)
    }
  }, [])

  const startEdit = () => {
    setDraft(username)
    setEditing(true)
  }

  const save = () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    writeUsername(trimmed)
    setUsername(trimmed)
    setEditing(false)
  }

  const cancel = () => {
    setEditing(false)
  }

  if (!username && !editing) return null

  return (
    <div className="flex items-center gap-2">
      {editing ? (
        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Seu nome"
            className="h-9 w-40"
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={save}
            title="Salvar"
            className="cursor-pointer"
          >
            <Check className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={cancel}
            title="Cancelar"
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700 dark:text-gray-200">
            Olá, <strong>{username}</strong>
          </span>
          <Button
            size="icon"
            variant="ghost"
            onClick={startEdit}
            title="Editar nome"
            className="cursor-pointer"
          >
            <Edit2 className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
