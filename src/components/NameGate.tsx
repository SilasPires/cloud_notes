'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useEffect, useState } from 'react'

type Props = { children: React.ReactNode }

export default function NameGate({ children }: Props) {
  const [username, setUsername] = useState('')
  const [draft, setDraft] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const v = localStorage.getItem('username')
      const name = v ? String(v) : ''
      setUsername(name)
      setDraft(name)
    } catch {
      // ignore
    } finally {
      setReady(true)
    }
  }, [])

  const save = () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    try {
      localStorage.setItem('username', trimmed)
      window.dispatchEvent(new Event('username:changed'))
      setUsername(trimmed)
    } catch {
      // ignore
    }
  }

  if (!ready) {
    return null
  }

  if (!username) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-black/40 backdrop-blur p-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-2">Bem-vindo 👋</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Para começar, informe seu nome.
          </p>
          <div className="flex gap-2">
            <Input
              placeholder="Seu nome"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              onClick={save}
              className="bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 cursor-pointer"
            >
              Continuar
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
