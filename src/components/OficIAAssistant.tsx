import React, { useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Send, Wrench, X } from 'lucide-react';
import {
  ASSISTANT_OUT_OF_SCOPE,
  findAssistantAnswer,
  looksLikeSystemQuestion,
  suggestedQuestions,
  type AssistantShortcut,
} from '../../api/_lib/assistantKb';
import { authHeaders } from '../services/onlineSession';

type Msg = { from: 'user' | 'assistant'; text: string; shortcut?: AssistantShortcut | null };

type Props = {
  /** Setor/papel de quem está logado (recepcao…gestor, plataforma, universidade). */
  sector: string;
  /** Tela/setor sendo visto agora, para contexto da resposta. */
  viewSector?: string;
  platformAdmin?: boolean;
  /** Token da sessão atual (AVA usa o dele); padrão: sessão do OficIA. */
  token?: string | null;
  onGoSector?: (sector: string) => void;
  onOpenPanel?: () => void;
};

/**
 * Assistente OficIA — o oficial que tira dúvidas do sistema.
 * Botão flutuante nas telas logadas; base local responde na hora e
 * pergunta aberta vai ao servidor (só logado), nunca executa ação.
 */
export default function OficIAAssistant({ sector, viewSector, platformAdmin, token, onGoSector, onOpenPanel }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: 'assistant',
      text: 'Sou o Assistente OficIA, o oficial do sistema. Pergunte da operação — setores, prova da peça, link do cliente, recepção, Universidade — que eu mostro onde clicar.',
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const suggestions = suggestedQuestions(sector, platformAdmin);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, open, busy]);

  const runShortcut = (action: string) => {
    if (action.startsWith('sector:') && onGoSector) {
      onGoSector(action.slice('sector:'.length));
      setOpen(false);
    } else if (action === 'painel' && onOpenPanel) {
      onOpenPanel();
      setOpen(false);
    } else if (action === 'universidade') {
      window.open('https://universidade.heniza.com', '_blank', 'noopener,noreferrer');
    } else if (action === 'oficia') {
      window.open('https://oficia.heniza.com', '_blank', 'noopener,noreferrer');
    }
  };

  const ask = async (raw: string) => {
    const question = raw.trim();
    if (!question || busy) return;
    setInput('');
    setMsgs((prev) => [...prev, { from: 'user', text: question }]);

    // Base oficial local: instantânea, custo zero, funciona sem chave.
    const local = findAssistantAnswer(question);
    if (local) {
      setMsgs((prev) => [...prev, { from: 'assistant', text: local.answer, shortcut: local.shortcut || null }]);
      return;
    }
    if (!looksLikeSystemQuestion(question)) {
      setMsgs((prev) => [...prev, { from: 'assistant', text: ASSISTANT_OUT_OF_SCOPE }]);
      return;
    }

    setBusy(true);
    try {
      const headers: Record<string, string> = token
        ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
        : authHeaders();
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question, viewSector: viewSector || sector }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'sem resposta');
      setMsgs((prev) => [...prev, { from: 'assistant', text: String(json.answer), shortcut: json.shortcut || null }]);
    } catch {
      setMsgs((prev) => [
        ...prev,
        {
          from: 'assistant',
          text: 'Não consegui responder agora. Tente uma das perguntas rápidas abaixo — elas saem direto da base oficial do sistema.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? 'Fechar Assistente OficIA' : 'Abrir Assistente OficIA — dúvidas do sistema'}
        className="fixed bottom-4 right-4 z-50 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo shadow-[0_8px_30px_rgba(0,255,102,0.35)] transition hover:brightness-110 print:hidden"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircleQuestion className="h-5 w-5" />}
        <span className="hidden sm:inline">Assistente OficIA</span>
        <span className="sm:hidden">Dúvidas</span>
      </button>

      {open && (
        <section
          aria-label="Assistente OficIA — dúvidas do sistema"
          className="fixed bottom-20 right-3 left-3 z-50 mx-auto flex max-h-[72vh] w-auto max-w-md flex-col overflow-hidden rounded-2xl border border-tech-destaque/40 bg-tech-cartao shadow-2xl sm:left-auto sm:right-4 print:hidden"
        >
          <header className="flex items-center gap-2 border-b border-tech-borda bg-tech-fundo px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-tech-destaque/40 text-tech-destaque">
              <Wrench className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-black leading-tight text-white">Assistente OficIA</h2>
              <p className="text-[11px] font-bold uppercase tracking-widest text-tech-destaque">
                Oficial · dúvidas do sistema
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar assistente"
              className="ml-auto rounded-lg border border-tech-borda p-2 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    m.from === 'user'
                      ? 'max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-tech-destaque px-3.5 py-2.5 text-sm font-semibold leading-relaxed text-tech-fundo'
                      : 'max-w-[92%] whitespace-pre-line rounded-2xl rounded-bl-sm border border-tech-borda bg-tech-fundo px-3.5 py-2.5 text-sm leading-relaxed text-slate-100'
                  }
                >
                  {m.text}
                  {m.shortcut && (
                    <button
                      type="button"
                      onClick={() => runShortcut(m.shortcut!.action)}
                      className="mt-2.5 block min-h-[40px] rounded-lg border border-tech-destaque/50 px-3 py-2 text-xs font-black text-tech-destaque transition hover:bg-tech-destaque/10"
                    >
                      {m.shortcut.label} →
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-xs font-bold text-slate-400">Conferindo na base oficial…</p>}
          </div>

          <div className="border-t border-tech-borda px-3 pt-2.5">
            <div className="flex gap-1.5 overflow-x-auto pb-2" aria-label="Perguntas rápidas">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => void ask(q)}
                  className="shrink-0 rounded-full border border-tech-borda bg-tech-fundo px-3 py-2 text-[11px] font-bold text-slate-200 transition hover:border-tech-destaque/50 hover:text-tech-destaque disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2 pb-3"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={600}
                placeholder="Dúvida do sistema… ex.: como mando o link pro cliente?"
                aria-label="Sua dúvida do sistema"
                className="min-h-[48px] flex-1 rounded-xl border border-tech-borda bg-tech-fundo px-3.5 text-sm text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Enviar dúvida"
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-tech-destaque px-4 text-sm font-black text-tech-fundo disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
