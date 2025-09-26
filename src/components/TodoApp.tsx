'use client'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ptBR } from 'date-fns/locale'
import {
  CalendarDays,
  Check,
  Edit2,
  LayoutDashboard,
  Trash,
} from 'lucide-react'
import { useEffect, useState } from 'react'

type Task = {
  text: string
  done: boolean
}

type View = 'dashboard' | 'calendar'

export default function TodoApp() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState<string>('')
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [currentView, setCurrentView] = useState<View>('dashboard')
  // Estado apenas para a aba Calendário (visual, sem vínculo com tarefas)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  // Evita sobrescrever o localStorage com [] antes da carga inicial
  const [hydrated, setHydrated] = useState(false)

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

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('tasks', JSON.stringify(tasks))
    } catch {
      // ignore write errors
    }
  }, [tasks, hydrated])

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
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteTask(idx)}
                      className="text-red-600 cursor-pointer hover:bg-red-400/10"
                    >
                      <Trash className="w-4 h-4" />
                    </Button>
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
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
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

  return (
    <div className="w-full h-full backdrop-blur-md text-foreground overflow-hidden">
      <div className="w-full md:w-4/5 max-w-[1200px] mx-auto h-full flex flex-col min-h-0 overflow-hidden pt-2 px-2">
        {/* Navigation */}
        <div className="flex gap-2 mb-2 flex-shrink-0">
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
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {currentView === 'dashboard' ? renderDashboard() : renderCalendar()}
        </div>
      </div>
    </div>
  )
}
