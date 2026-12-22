import {
  Bot,
  Cloud,
  HardDrive,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  QUICK_PROMPTS,
  buildWorkspaceContext,
  getLocalAssistantReply,
} from '../lib/assistantKnowledge'
import { supabase } from '../lib/supabase'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  source?: 'gemini' | 'local'
}

const ROUTE_CHIPS = [
  { match: '/clientes', label: 'Ir a CRM' },
  { match: '/proyectos', label: 'Ir a Proyectos' },
  { match: '/finanzas', label: 'Ir a Finanzas' },
  { match: '/equipo', label: 'Ir a Equipo' },
  { match: '/configuracion', label: 'Ir a Configuración' },
]

function renderFormattedText(text: string) {
  const lines = text.split('\n')
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    return (
      <div key={i} className={line.trim() === '' ? 'h-1.5' : ''}>
        {parts.map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={j} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            )
          }
          return <span key={j}>{part}</span>
        })}
      </div>
    )
  })
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    '¡Hola! Soy el asistente de **ImpulsaAdm**. Solo respondo preguntas sobre esta plataforma (módulos, uso y datos de tu agencia). ¿En qué te ayudo?',
  source: 'local',
}

export function AssistantChatbot() {
  const { data, mode, user } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, open, loading])

  const sendMessage = async (textRaw?: string) => {
    const text = (textRaw ?? input).trim()
    if (!text || loading) return

    const userMsg: ChatMessage = {
      id: `u-${crypto.randomUUID()}`,
      role: 'user',
      content: text,
    }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')
    setLoading(true)

    try {
      // Use Gemini via secure Supabase Edge Function when authenticated in Cloud mode
      if (mode === 'cloud' && user && supabase) {
        const workspaceContext = buildWorkspaceContext(data, mode)
        const { data: fnData, error } = await supabase.functions.invoke('assistant-chat', {
          body: {
            messages: nextHistory
              .filter((m) => m.id !== 'welcome')
              .map((m) => ({ role: m.role, content: m.content })),
            workspaceContext,
            currentPath: location.pathname,
          },
        })

        if (!error && fnData?.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${crypto.randomUUID()}`,
              role: 'assistant',
              content: fnData.reply,
              source: 'gemini',
            },
          ])
          return
        }

        // Friendly fallback if secret isn't saved yet in Supabase
        const fallback = getLocalAssistantReply(text, data)
        const note = error
          ? '\n\n*(Nota: Gemini aún no respondió en la Edge Function. Verifica que el secreto GEMINI_API_KEY esté guardado en Supabase.)*'
          : ''
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${crypto.randomUUID()}`,
            role: 'assistant',
            content: `${fallback}${note}`,
            source: 'local',
          },
        ])
        return
      }

      // Demo local mode fallback (strictly scoped to ImpulsaAdm)
      const reply = getLocalAssistantReply(text, data)
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${crypto.randomUUID()}`,
          role: 'assistant',
          content: reply,
          source: 'local',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="no-print fixed right-5 bottom-5 z-40">
      {/* Chat Panel */}
      {open && (
        <div className="mb-3 flex h-[540px] max-h-[calc(100vh-110px)] w-[calc(100vw-2.5rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/30 ring-1 ring-indigo-400/40">
                <Bot className="h-5 w-5 text-indigo-200" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold leading-tight">
                  Asistente ImpulsaAdm
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-300">
                  {mode === 'cloud' && user ? (
                    <>
                      <Cloud className="h-3 w-3 text-emerald-400" />
                      <span>Gemini 3.5 Flash Lite</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-3 w-3 text-amber-400" />
                      <span>Modo local · inicia sesión para Gemini</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="Limpiar conversación"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Cerrar"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => {
              const suggestedRoutes =
                msg.role === 'assistant'
                  ? ROUTE_CHIPS.filter((r) => msg.content.includes(r.match))
                  : []

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-indigo-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                  </div>

                  {suggestedRoutes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {suggestedRoutes.map((chip) => (
                        <button
                          key={chip.match}
                          type="button"
                          onClick={() => {
                            navigate(chip.match)
                            setOpen(false)
                          }}
                          className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                        >
                          {chip.label} →
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.id !== 'welcome' && (
                    <span className="mt-1 px-1 text-[10px] text-slate-400">
                      {msg.source === 'gemini' ? 'Respondido por Gemini AI' : 'Respuesta local'}
                    </span>
                  )}
                </div>
              )
            })}

            {loading && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-indigo-500" />
                  <span>Pensando...</span>
                </div>
              </div>
            )}

            {/* Quick suggestions when chat is fresh */}
            {messages.length === 1 && (
              <div className="space-y-1.5 pt-2">
                <p className="px-1 text-[11px] font-semibold text-slate-500">
                  Preguntas sugeridas:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta algo sobre ImpulsaAdm..."
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-40"
              aria-label="Enviar mensaje"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-indigo-900/30 transition hover:scale-[1.03] hover:from-indigo-500 hover:to-violet-500"
          aria-label="Abrir asistente de ImpulsaAdm"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              <span className="hidden sm:inline">Asistente</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
