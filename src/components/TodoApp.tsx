'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabaseClient'
import { ptBR } from 'date-fns/locale'
import {
  CalendarDays,
  Check,
  Edit2,
  ExternalLink,
  Globe,
  Info,
  Instagram,
  LayoutDashboard,
  Mail,
  MessageCircle,
  MessageSquareMore,
  Trash,
  Undo2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Empresa } from './Variables'

type Task = {
  text: string
  done: boolean
}

type View = 'dashboard' | 'calendar' | 'chat' | 'info'
type ChatRow = {
  id: string | number
  name: string
  message: string
  created_at: string
}

export default function TodoApp() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState<string>('')
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [currentView, setCurrentView] = useState<View>('dashboard')
  const [chatInput, setChatInput] = useState('')
  const [chatLog, setChatLog] = useState<
    Array<{ name: string; text: string; ts: number }>
  >([])
  // Estado apenas para a aba Calendário (visual, sem vínculo com tarefas)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  // Evita sobrescrever o localStorage com [] antes da carga inicial
  const [hydrated, setHydrated] = useState(false)
  // Dedup das mensagens: evita duplicar a mensagem otimista quando o evento realtime chegar
  const dedupRef = useRef<Set<string>>(new Set())
  // Ref para manter o scroll do chat sempre no final
  const chatScrollRef = useRef<HTMLDivElement | null>(null)
  // Sentinel no fim da lista para scrollIntoView
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('tasks')
      const parsed: unknown = raw ? JSON.parse(raw) : []
      const normalized: Task[] = Array.isArray(parsed)
        ? parsed
            .map((t) => {
              const obj = t as Record<string, unknown>
              const text = typeof obj.text === 'string' ? obj.text : ''
              const done = typeof obj.done === 'boolean' ? obj.done : false
              return { text, done }
            })
            .filter((t) => t.text.trim().length > 0)
        : []
      setTasks(normalized)
    } catch {
      setTasks([])
    }
    setHydrated(true)
  }, [])

  // Mantém o scroll do chat sempre no final quando novas mensagens chegam
  useEffect(() => {
    if (currentView !== 'chat') return
    // Tenta rolar até o sentinel; fallback para scrollTop
    requestAnimationFrame(() => {
      if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ block: 'end' })
      } else if (chatScrollRef.current) {
        const el = chatScrollRef.current
        el.scrollTop = el.scrollHeight
      }
    })
  }, [chatLog, currentView])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('tasks', JSON.stringify(tasks))
    } catch {
      // ignore write errors
    }
  }, [tasks, hydrated])

  // Chat SSE subscription
  // Chat Supabase Realtime subscription + initial load
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data, error } = await supabase
        .from('penduloTodo')
        .select('id, name, message, created_at')
        .order('created_at', { ascending: true })
        .limit(200)
      if (!mounted) return
      if (!error && Array.isArray(data)) {
        setChatLog(
          (data as ChatRow[]).map((r) => ({
            name: r.name,
            text: r.message,
            ts: new Date(r.created_at).getTime(),
          }))
        )
      }
    })()

    const channel = supabase
      .channel('room:penduloTodo')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'penduloTodo',
        },
        (payload: { new: ChatRow }) => {
          const r = payload.new
          const key = `${r.name ?? 'Anon'}|${r.message ?? ''}`
          // Se já adicionamos de forma otimista, ignore o eco do realtime
          if (dedupRef.current.has(key)) {
            dedupRef.current.delete(key)
            return
          }
          setChatLog((prev) => [
            ...prev,
            {
              name: r.name ?? 'Anon',
              text: r.message ?? '',
              ts: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
            },
          ])
        }
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  }, [])

  const addTask = () => {
    if (!newTask.trim()) return
    if (editingIndex !== null) {
      const updatedTasks = [...tasks]
      const idx = editingIndex
      updatedTasks[idx] = {
        ...updatedTasks[idx],
        text: newTask,
      }
      setTasks(updatedTasks)
      setEditingIndex(null)
    } else {
      setTasks([...tasks, { text: newTask, done: false }])
    }
    setNewTask('')
  }

  const toggleTask = (index: number) => {
    setTasks((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], done: !updated[index].done }
      return updated
    })
  }

  const deleteTask = (index: number) => {
    setTasks((prev) => prev.filter((_, i) => i !== index))
  }

  const editTask = (index: number) => {
    const t = tasks[index]
    if (!t) return
    setNewTask(t.text)
    setEditingIndex(index)
  }

  const renderDashboard = () => {
    // Preserve original indices so actions (toggle/delete/edit) target the correct task
    const todoTasks = tasks
      .map((t, idx) => ({ task: t, idx }))
      .filter((x) => !x.task.done)
    const completedTasks = tasks
      .map((t, idx) => ({ task: t, idx }))
      .filter((x) => x.task.done)

    return (
      <div className="size-full flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Header Section - Fixed */}
        <div className="flex-shrink-0">
          <h1 className="text-3xl font-extrabold mb-2">Lista de Tarefas</h1>

          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Adicionar nova tarefa..."
              value={newTask}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setNewTask(e.target.value)
              }
              className="flex-1"
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  addTask()
                }
              }}
            />
            <Button
              onClick={addTask}
              className="bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 cursor-pointer"
            >
              {editingIndex !== null ? 'Salvar' : '+ Adicionar'}
            </Button>
          </div>

          {/* Removido: definição de prazo/calendário no Dashboard */}
        </div>

        {/* Tasks Section - Scrollable container; lists stack naturally */}
        <div className="tabled flex-1 flex flex-col min-h-0 gap-4 overflow-y-auto scrolldisable">
          {/* Todo Tasks */}
          <div className="flex-none">
            <h2 className="text-lg font-semibold mb-2">A fazer</h2>
            <div className="pr-2">
              {todoTasks.map(({ task, idx }) => (
                <Card
                  key={idx}
                  className="mb-3 rounded-2xl shadow-lg border-l-4 border-purple-400 py-2"
                >
                  <CardContent className="flex justify-between items-center px-4 py-0">
                    <div>
                      <p className="font-medium text-gray-800 dark:text-gray-100">
                        {task.text}
                      </p>
                      {/* Sem prazo */}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleTask(idx)}
                        className="text-green-600 cursor-pointer hover:bg-green-200/10"
                        title="Marcar como concluída"
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => editTask(idx)}
                        className="text-yellow-600 cursor-pointer hover:bg-yellow-200/10"
                        title="Editar tarefa"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteTask(idx)}
                        className="text-red-600 cursor-pointer hover:bg-red-400/10"
                        title="Excluir tarefa"
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {todoTasks.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  Nenhuma tarefa pendente
                </p>
              )}
            </div>
          </div>

          {/* Completed Tasks */}
          <div className="flex-none pb-64">
            <h2 className="text-lg font-semibold mb-2">Concluídas</h2>
            <div className="pr-2">
              {completedTasks.map(({ task, idx }) => (
                <Card
                  key={idx}
                  className="mb-3 rounded-2xl opacity-80 bg-gradient-to-r from-white/60 to-gray-50 dark:from-black/50 dark:to-gray-900 py-2"
                >
                  <CardContent className="flex justify-between items-center px-4 py-0">
                    <div>
                      <p className="line-through text-gray-600 dark:text-gray-400">
                        {task.text}
                      </p>
                      {/* Sem prazo */}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleTask(idx)}
                        className="text-blue-600 cursor-pointer hover:bg-blue-400/10"
                        title="Voltar para A fazer"
                      >
                        <Undo2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteTask(idx)}
                        className="text-red-600 cursor-pointer hover:bg-red-400/10"
                        title="Excluir"
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {completedTasks.length === 0 && (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  Nenhuma tarefa concluída
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderChat = () => {
    const username =
      typeof window !== 'undefined'
        ? (localStorage.getItem('username') || '').trim()
        : ''

    const send = async () => {
      const text = chatInput.trim()
      if (!text || !username) return
      try {
        // Otimista: adiciona na UI imediatamente e registra a chave
        const key = `${username}|${text}`
        dedupRef.current.add(key)
        setChatLog((prev) => [
          ...prev,
          { name: username, text, ts: Date.now() },
        ])
        setChatInput('')

        const { error } = await supabase
          .from('penduloTodo')
          .insert({ name: username, message: text })
        if (error) throw error
        // Sucesso: quando o realtime chegar, será deduplicado pela chave
      } catch {
        // Falha: desfaz a mensagem otimista e limpa a chave
        const key = `${username}|${text}`
        if (dedupRef.current.has(key)) dedupRef.current.delete(key)
        setChatLog((prev) => {
          for (let i = prev.length - 1; i >= 0; i--) {
            if (prev[i].name === username && prev[i].text === text) {
              const copy = [...prev]
              copy.splice(i, 1)
              return copy
            }
          }
          return prev
        })
      }
    }

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold flex-shrink-0">Chat</h1>
        <div
          ref={chatScrollRef}
          className="border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-black/40 max-h-64 overflow-y-scroll scrolldisableChat rounded-2xl p-3"
        >
          {chatLog.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma mensagem ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {chatLog.map((m, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-xs text-gray-500 min-w-20">
                    {new Date(m.ts).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <p>
                    <span className="font-semibold">{m.name}:</span> {m.text}
                  </p>
                </li>
              ))}
              <div ref={chatEndRef} />
            </ul>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0 sticky bottom-0 z-20 bg-white/70 dark:bg-black/60 backdrop-blur border-t border-gray-200 dark:border-gray-800 pt-2 pb-2">
          <Input
            placeholder={
              username
                ? 'Escreva uma mensagem…'
                : 'Defina seu nome no topo para enviar mensagens'
            }
            value={chatInput}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setChatInput(e.target.value)
            }
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (username && chatInput.trim()) {
                  // chama a mesma função de envio
                  void (async () => await send())()
                }
              }
            }}
            disabled={!username}
          />
          <Button
            onClick={send}
            disabled={!username || !chatInput.trim()}
            className="bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 cursor-pointer"
          >
            Enviar
          </Button>
        </div>
      </div>
    )
  }

  const renderCalendar = () => {
    const hoje = new Date()
    const hojeTexto = hoje.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })

    return (
      <div className="w-full mb-2">
        <h1 className="text-3xl font-extrabold mb-4">Calendário</h1>
        <div className="w-full max-w-3xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendário amplo e interativo */}
          <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-black/40 backdrop-blur shadow-sm p-2">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d?: Date) => setSelectedDate(d)}
              locale={ptBR}
              numberOfMonths={2}
              className="w-full rounded-2xl [--cell-size:--spacing(7)]"
              classNames={{
                // Aplica o mesmo gradiente do botão "+ Adicionar" no dia de hoje
                // Estiliza o botão filho do dia atual
                today:
                  '[&>button]:bg-gradient-to-r [&>button]:from-purple-500 [&>button]:to-blue-500 [&>button]:text-white [&>button]:hover:from-purple-600 [&>button]:hover:to-blue-600 [&>button]:rounded-md [&>button]:transition-colors',
              }}
              formatters={{
                // Texto simples no cabeçalho (sem selects)
                formatCaption: (date) =>
                  date.toLocaleDateString('pt-BR', {
                    month: 'long',
                    year: 'numeric',
                  }),
                formatMonthDropdown: (date) =>
                  date.toLocaleString('pt-BR', { month: 'long' }),
              }}
            />
          </div>

          {/* Painel lateral: apenas "Hoje é <data>" */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-black/40 backdrop-blur shadow-sm p-5">
            <p className="text-xl font-semibold">Hoje é {hojeTexto}</p>
          </div>
        </div>
      </div>
    )
  }

  const renderInfo = () => {
    return (
      <div className="w-full mb-2">
        <h1 className="text-3xl font-extrabold mb-4">Informações</h1>
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Termos + Créditos (inline com tooltip) */}
          <div className="relative z-[70] flex items-center gap-6 w-full">
            {/* Termos de Uso */}
            <div className="overflow-visible group">
              <div className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-help">
                <Info className="w-4 h-4 text-blue-600" />
                <span>Termos de uso de imagem / logos</span>
              </div>
              <div className="absolute left-0 top-full mt-2 w-full bg-white/95 dark:bg-gray-800/95 rounded-lg shadow-lg p-4 opacity-0 invisible pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 group-hover:visible transition-all duration-200 z-[9999]">
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  A logo utilizada neste aplicativo está sujeita aos nossos
                  termos de uso. Para questões sobre direitos autorais, remoção
                  da imagem ou para não aceitar os termos de uso, entre em
                  contato conosco através do email:
                </p>
                <a
                  href="mailto:contato@pendulocompany.com.br"
                  className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline text-sm"
                >
                  <Mail className="w-4 h-4" />
                  contato@pendulocompany.com.br
                </a>
              </div>
            </div>

            {/* Créditos */}
            <div className="overflow-visible group">
              <div className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-help">
                <Info className="w-4 h-4 text-purple-600" />
                <span>Créditos</span>
              </div>
              <div className="absolute left-0 top-full mt-2 w-full bg-white/95 dark:bg-gray-800/95 rounded-lg shadow-lg p-4 opacity-0 invisible pointer-events-none group-hover:pointer-events-auto group-hover:opacity-100 group-hover:visible transition-all duration-200 z-[9999]">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  © {new Date().getFullYear()} Pêndulo & Co. Todos os direitos
                  reservados.
                  <br />
                  Aplicativo desenvolvido por Pêndulo & Co. para {Empresa()}.
                </p>
              </div>
            </div>
          </div>

          {/* Contatos e Redes Sociais */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-black/40 backdrop-blur shadow-sm p-5">
            <h2 className="text-xl font-semibold mb-3 text-gray-800 dark:text-gray-100">
              Entre em Contato
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <a
                href="https://instagram.com/co.pendulo"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Instagram className="w-5 h-5 text-pink-600" />
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    Instagram
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    @co.pendulo
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 ml-auto" />
              </a>

              <a
                href="mailto:contato@pendulocompany.com.br"
                className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Mail className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    Email
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    contato@pendulocompany.com.br
                  </p>
                </div>
              </a>

              <a
                href="https://pendulocompany.com.br"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Globe className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    Website
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    pendulocompany.com.br
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 ml-auto" />
              </a>

              <a
                href="https://wa.me/77988716707"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-100">
                    WhatsApp
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    (77) 98871-6707
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 ml-auto" />
              </a>
            </div>
          </div>

          {/* Créditos removidos (agora inline ao lado de Termos) */}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full backdrop-blur-md text-foreground overflow-hidden">
      <div className="w-full md:w-4/5 max-w-[1200px] mx-auto h-full flex flex-col min-h-0 overflow-hidden pt-2 px-2">
        {/* Navigation */}
        <div className="flex gap-2 mb-2 flex-shrink-0 items-center">
          <Button
            variant={currentView === 'dashboard' ? 'outline' : 'default'}
            onClick={() => setCurrentView('dashboard')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Button>
          <Button
            variant={currentView === 'calendar' ? 'outline' : 'default'}
            onClick={() => setCurrentView('calendar')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <CalendarDays className="w-4 h-4" />
            Calendário
          </Button>
          <Button
            variant={currentView === 'chat' ? 'outline' : 'default'}
            onClick={() => setCurrentView('chat')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <MessageSquareMore className="w-4 h-4" />
            Chat
          </Button>
          <div className="flex-1" />
          <Button
            variant={currentView === 'info' ? 'outline' : 'default'}
            onClick={() => setCurrentView('info')}
            className="flex items-center gap-2 cursor-pointer"
            title="Informações"
          >
            <Info className="w-4 h-4" />
            Info
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {currentView === 'dashboard'
            ? renderDashboard()
            : currentView === 'calendar'
            ? renderCalendar()
            : currentView === 'chat'
            ? renderChat()
            : renderInfo()}
        </div>
      </div>
    </div>
  )
}
