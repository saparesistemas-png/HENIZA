import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, Copy, MessageCircle, RefreshCw, Send, Timer, Trophy } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import {
  fetchSuppliers,
  SUPPLIER_TYPE_LABELS,
  type Supplier,
  type SupplierType,
} from '../services/suppliers';

/**
 * Cotação com fornecedores (Financeiro): dispara um link por fornecedor
 * de peças (distribuidora, autopeças, concessionária) e compara preço,
 * prazo e disponibilidade lado a lado. O fornecedor vê só a peça e o
 * veículo — nunca cliente nem placa. Quem envia o link é a pessoa
 * (WhatsApp ou copiar); nada é enviado automaticamente. Os preços
 * escolhidos só preenchem o rascunho do orçamento: quem confere e
 * salva é a pessoa, no botão Salvar orçamento.
 */

type QuoteItem = { description: string; qty: number };
type QuoteResponseItem = {
  price: number;
  availability: 'pronta' | 'prazo' | 'sem';
  leadHours: number;
  brand?: string;
  code?: string;
};
type QuoteInvite = {
  supplierId: string;
  supplierName: string;
  supplierType?: SupplierType;
  respondedAt?: string;
  response?: {
    items: QuoteResponseItem[];
    deliveryFee: number;
    validHours: number;
    notes?: string;
    responderName?: string;
    total: number;
    leadHoursMax: number;
  };
};
type QuoteView = {
  id: string;
  osId: string;
  vehicle: string;
  status: 'aberta' | 'escolhida' | 'encerrada' | 'vencida';
  items: QuoteItem[];
  note?: string;
  invites: QuoteInvite[];
  choices: { itemIndex: number; supplierId: string }[];
  createdAt: string;
  expiresAt: string;
  createdBy: string;
};
type CreatedLink = {
  supplierId: string;
  supplierName: string;
  supplierType?: SupplierType;
  url: string;
  whatsappUrl: string | null;
};

type Props = {
  osId: string;
  vehicle: string;
  draftItems: { description: string; kind: string; qty: number; unitPrice: number }[];
  onApplyPrices: (prices: Record<string, number>) => void;
  setSuccessToast: (m: string | null) => void;
};

const STATUS_LABEL: Record<QuoteView['status'], string> = {
  aberta: 'Aberta — aguardando respostas',
  escolhida: 'Preços escolhidos',
  encerrada: 'Encerrada',
  vencida: 'Vencida',
};

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function leadLabel(hours: number): string {
  if (!hours || hours <= 0) return 'pronta entrega';
  if (hours < 24) return `${hours}h`;
  const days = hours / 24;
  const text = Number.isInteger(days) ? String(days) : days.toFixed(1).replace('.', ',');
  return `${text}d`;
}

function timeLabel(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function dateTimeLabel(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

function typeLabel(t?: SupplierType): string | null {
  return t ? SUPPLIER_TYPE_LABELS[t] || null : null;
}

/** Resposta completa: todos os itens com preço e disponibilidade. */
function isComplete(quote: QuoteView, invite: QuoteInvite): boolean {
  if (!invite.response) return false;
  return quote.items.every((_, idx) => {
    const r = invite.response!.items[idx];
    return Boolean(r) && r.availability !== 'sem' && r.price > 0;
  });
}

type QuotesResponse = {
  ok: boolean;
  quote?: QuoteView;
  links?: CreatedLink[];
  error?: string;
};

async function postQuotes(body: Record<string, unknown>): Promise<QuotesResponse> {
  const res = await fetch('/api/quotes', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as QuotesResponse | null;
  if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para falar com a cotação agora.');
  return json;
}

export default function SupplierQuotesPanel({
  osId, vehicle, draftItems, onApplyPrices, setSuccessToast,
}: Props) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [links, setLinks] = useState<CreatedLink[] | null>(null);
  const [quotes, setQuotes] = useState<QuoteView[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyQuoteId, setBusyQuoteId] = useState('');
  // Escolha manual por cotação/item; sem escolha manual vale a gravada
  // no servidor, e sem gravada vale o menor preço.
  const [overrides, setOverrides] = useState<Record<string, Record<number, string>>>({});
  const toastRef = useRef(setSuccessToast);
  toastRef.current = setSuccessToast;

  const quoteItems = useMemo(
    () =>
      draftItems
        .filter((i) => i.kind === 'peca' && i.description.trim())
        // Descrição como está no rascunho: é a chave para preencher o preço de volta.
        .map((i) => ({ description: i.description, qty: i.qty || 1 })),
    [draftItems]
  );

  useEffect(() => {
    let alive = true;
    void fetchSuppliers('parts').then((list) => {
      if (!alive) return;
      const active = list.filter((s) => s.active);
      setSuppliers(active);
      setSelectedIds(active.map((s) => s.id));
      setLoadingSuppliers(false);
    });
    return () => { alive = false; };
  }, []);

  const loadQuotes = useCallback(
    async (showError: boolean) => {
      try {
        const res = await fetch(`/api/quotes?osId=${encodeURIComponent(osId)}`, {
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não consegui carregar as cotações.');
        const list = (Array.isArray(json.quotes) ? json.quotes : []) as QuoteView[];
        list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setQuotes(list);
        setUpdatedAt(new Date());
      } catch (e) {
        if (showError) {
          toastRef.current(e instanceof Error ? e.message : 'Não consegui carregar as cotações.');
        }
      }
    },
    [osId]
  );

  useEffect(() => {
    void loadQuotes(true);
  }, [loadQuotes]);

  const hasOpenQuote = quotes.some((q) => q.status === 'aberta');
  useEffect(() => {
    if (!hasOpenQuote) return;
    const timer = window.setInterval(() => void loadQuotes(false), 15_000);
    return () => window.clearInterval(timer);
  }, [hasOpenQuote, loadQuotes]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await loadQuotes(true);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleSupplier = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const createQuote = async () => {
    setCreating(true);
    try {
      const json = await postQuotes({
        action: 'create',
        osId,
        supplierIds: selectedIds,
        items: quoteItems,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setLinks(Array.isArray(json.links) ? json.links : []);
      if (json.quote) {
        setQuotes((prev) => [json.quote as QuoteView, ...prev.filter((q) => q.id !== json.quote.id)]);
        setUpdatedAt(new Date());
      } else {
        void loadQuotes(false);
      }
      setSuccessToast('Cotação criada. Manda o link para cada fornecedor — quem envia é você.');
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para disparar a cotação.');
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (url: string, name: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setSuccessToast(`Link de ${name} copiado. Cola onde for mandar.`);
    } catch {
      setSuccessToast('Não consegui copiar. Segura o dedo no link para copiar na mão.');
    }
  };

  /** Opções com preço para um item, da mais barata para a mais cara. */
  const optionsFor = (quote: QuoteView, itemIndex: number) =>
    quote.invites
      .flatMap((invite) => {
        const r = invite.response?.items[itemIndex];
        if (!r || r.availability === 'sem' || !(r.price > 0)) return [];
        return [{ invite, responseItem: r }];
      })
      .sort((a, b) => a.responseItem.price - b.responseItem.price);

  const chosenSupplierId = (quote: QuoteView, itemIndex: number): string | null => {
    const options = optionsFor(quote, itemIndex);
    if (!options.length) return null;
    const manual = overrides[quote.id]?.[itemIndex];
    if (manual && options.some((o) => o.invite.supplierId === manual)) return manual;
    const saved = quote.choices?.find((c) => c.itemIndex === itemIndex)?.supplierId;
    if (saved && options.some((o) => o.invite.supplierId === saved)) return saved;
    return options[0].invite.supplierId;
  };

  const applyChoices = async (quote: QuoteView) => {
    const choices: { itemIndex: number; supplierId: string }[] = [];
    const prices: Record<string, number> = {};
    quote.items.forEach((item, itemIndex) => {
      const supplierId = chosenSupplierId(quote, itemIndex);
      if (!supplierId) return;
      const option = optionsFor(quote, itemIndex).find((o) => o.invite.supplierId === supplierId);
      if (!option) return;
      choices.push({ itemIndex, supplierId });
      prices[item.description] = option.responseItem.price;
    });
    if (!choices.length) {
      setSuccessToast('Nenhum fornecedor respondeu com preço ainda.');
      return;
    }
    setBusyQuoteId(quote.id);
    try {
      const json = await postQuotes({ action: 'choose', quoteId: quote.id, choices });
      if (json.quote) {
        setQuotes((prev) => prev.map((q) => (q.id === quote.id ? (json.quote as QuoteView) : q)));
      }
      onApplyPrices(prices);
      setSuccessToast(
        choices.length === quote.items.length
          ? 'Preços da cotação aplicados no rascunho. Confere e salva o orçamento.'
          : `Preços aplicados em ${choices.length} de ${quote.items.length} itens (o resto ninguém cotou). Confere e salva o orçamento.`
      );
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para gravar a escolha.');
    } finally {
      setBusyQuoteId('');
    }
  };

  const closeQuote = async (quote: QuoteView) => {
    setBusyQuoteId(quote.id);
    try {
      const json = await postQuotes({ action: 'close', quoteId: quote.id });
      if (json.quote) {
        setQuotes((prev) => prev.map((q) => (q.id === quote.id ? (json.quote as QuoteView) : q)));
      } else {
        void loadQuotes(false);
      }
      setSuccessToast('Cotação encerrada. Os links param de aceitar resposta.');
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu para encerrar a cotação.');
    } finally {
      setBusyQuoteId('');
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-4">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-sm font-black text-white">
          <ClipboardList className="h-4 w-4 text-tech-destaque" />
          Cotação com fornecedores
        </h3>
        <p className="text-xs leading-relaxed text-slate-400">
          Manda um link para a distribuidora, autopeças ou concessionária responder preço,
          prazo e disponibilidade de cada peça{vehicle ? ` do ${vehicle}` : ''}. O fornecedor
          vê só a peça e o veículo — nunca o cliente nem a placa. Prazo conta na decisão:
          aguardando peça trava a Execução.
        </p>
      </div>

      {/* Nova cotação */}
      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-wide text-slate-300">
          1 · Quem vai cotar
        </p>
        {loadingSuppliers ? (
          <p className="text-sm text-slate-400">Carregando fornecedores de peças…</p>
        ) : suppliers.length === 0 ? (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
            Nenhum fornecedor de peças ativo. Cadastra primeiro em Fornecedores (peças) —
            distribuidora, autopeças ou concessionária, com o WhatsApp de cada um.
          </p>
        ) : (
          <div className="space-y-2">
            {suppliers.map((supplier) => {
              const checked = selectedIds.includes(supplier.id);
              const label = typeLabel(supplier.supplierType);
              return (
                <label
                  key={supplier.id}
                  className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${
                    checked
                      ? 'border-tech-destaque/60 bg-tech-destaque/10'
                      : 'border-tech-borda bg-tech-fundo'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSupplier(supplier.id)}
                    className="h-5 w-5 shrink-0 accent-emerald-500"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold text-white">
                      {supplier.name}
                      {label && (
                        <span className="ml-2 rounded-full border border-tech-destaque/40 bg-tech-destaque/10 px-2 py-0.5 text-[10px] font-black uppercase text-tech-destaque">
                          {label}
                        </span>
                      )}
                    </span>
                    {(supplier.categories.length > 0 || supplier.city) && (
                      <span className="block break-words text-xs text-slate-400">
                        {[supplier.categories.join(' · '), supplier.city].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        <p className="text-xs font-black uppercase tracking-wide text-slate-300">
          2 · Peças cotadas
        </p>
        {quoteItems.length === 0 ? (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
            Nenhuma peça no orçamento ainda. Adiciona um item do tipo Peça aqui em cima,
            com a descrição, e ela entra na cotação.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {quoteItems.map((item, i) => (
              <li
                key={`${item.description}-${i}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2.5 text-sm text-slate-100"
              >
                <span className="min-w-0 break-words">{item.description}</span>
                <span className="shrink-0 font-black text-tech-destaque">{item.qty}×</span>
              </li>
            ))}
          </ul>
        )}

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Observação para os fornecedores (opcional, sem cliente nem placa)"
          className="w-full rounded-xl border border-tech-borda bg-tech-fundo px-3.5 py-3 text-base text-white placeholder:text-slate-600 focus:border-tech-destaque focus:outline-none sm:text-sm"
        />

        <button
          type="button"
          disabled={creating || selectedIds.length === 0 || quoteItems.length === 0}
          onClick={() => void createQuote()}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {creating ? 'Gerando links…' : 'Disparar cotação'}
        </button>
        {(selectedIds.length === 0 || quoteItems.length === 0) && !loadingSuppliers && (
          <p className="text-xs text-slate-500">
            Marca pelo menos um fornecedor e uma peça para disparar.
          </p>
        )}

        {links && links.length > 0 && (
          <div className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <p className="text-sm font-black text-emerald-100">
              Links gerados — manda um para cada fornecedor:
            </p>
            {links.map((link) => {
              const label = typeLabel(link.supplierType);
              return (
                <div key={link.supplierId} className="space-y-2 rounded-xl border border-tech-borda bg-tech-fundo p-3">
                  <p className="break-words text-sm font-bold text-white">
                    {link.supplierName}
                    {label && <span className="ml-2 text-xs font-bold text-tech-destaque">{label}</span>}
                  </p>
                  <p className="break-all text-xs text-slate-400">{link.url}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {link.whatsappUrl && (
                      <a
                        href={link.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-black text-tech-fundo"
                      >
                        <MessageCircle className="h-4 w-4" /> Mandar no WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void copyLink(link.url, link.supplierName)}
                      className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-4 py-2.5 text-sm font-black text-slate-100"
                    >
                      <Copy className="h-4 w-4" /> Copiar link
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cotações desta OS */}
      <div className="space-y-3 border-t border-tech-borda pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-black uppercase tracking-wide text-slate-300">
            Cotações deste carro
          </p>
          <span className="text-xs text-slate-500">
            {updatedAt
              ? `atualizado às ${updatedAt.toLocaleTimeString('pt-BR')}`
              : 'carregando…'}
            {hasOpenQuote ? ' · atualiza sozinho a cada 15s' : ''}
          </span>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void refresh()}
            className="ml-auto flex min-h-[48px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2 text-xs font-black text-slate-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Atualizar
          </button>
        </div>

        {quotes.length === 0 ? (
          <p className="text-sm text-slate-400">
            Nenhuma cotação ainda para este carro. Dispara a primeira aqui em cima.
          </p>
        ) : (
          quotes.map((quote) => {
            const complete = quote.invites.filter((inv) => isComplete(quote, inv));
            const minTotal = complete.length
              ? Math.min(...complete.map((inv) => inv.response!.total))
              : null;
            const minLead = complete.length
              ? Math.min(...complete.map((inv) => inv.response!.leadHoursMax))
              : null;
            const anyPriced = quote.items.some((_, idx) => optionsFor(quote, idx).length > 0);
            const busy = busyQuoteId === quote.id;
            return (
              <article
                key={quote.id}
                className="space-y-3 rounded-2xl border border-tech-borda bg-tech-fundo/60 p-3"
              >
                <div className="space-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-black text-white">
                    {STATUS_LABEL[quote.status]}
                    <span className="text-xs font-bold text-slate-400">
                      {quote.items.length} {quote.items.length === 1 ? 'peça' : 'peças'} ·{' '}
                      {quote.invites.length}{' '}
                      {quote.invites.length === 1 ? 'fornecedor' : 'fornecedores'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Criada {dateTimeLabel(quote.createdAt)}
                    {quote.createdBy ? ` por ${quote.createdBy}` : ''}
                    {quote.expiresAt ? ` · vale até ${dateTimeLabel(quote.expiresAt)}` : ''}
                  </p>
                  {quote.note && (
                    <p className="break-words text-xs text-slate-400">Observação: {quote.note}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {quote.invites.map((invite) => {
                    const label = typeLabel(invite.supplierType);
                    const response = invite.response;
                    const chosenCount = quote.items.filter(
                      (_, idx) => chosenSupplierId(quote, idx) === invite.supplierId
                    ).length;
                    return (
                      <div
                        key={invite.supplierId}
                        className="min-w-0 space-y-2 rounded-xl border border-tech-borda bg-tech-cartao p-3"
                      >
                        <p className="break-words text-sm font-black text-white">
                          {invite.supplierName}
                          {label && (
                            <span className="ml-2 rounded-full border border-tech-destaque/40 bg-tech-destaque/10 px-2 py-0.5 text-[10px] font-black uppercase text-tech-destaque">
                              {label}
                            </span>
                          )}
                        </p>
                        {!response ? (
                          <p className="text-sm font-bold text-amber-300">
                            Aguardando resposta…
                          </p>
                        ) : (
                          <>
                            <p className="text-xs text-slate-400">
                              Respondeu
                              {invite.respondedAt ? ` às ${timeLabel(invite.respondedAt)}` : ''}
                              {response.responderName ? ` · ${response.responderName}` : ''}
                              {response.validHours
                                ? ` · preço vale ${response.validHours}h`
                                : ''}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {minTotal !== null && response.total === minTotal && isComplete(quote, invite) && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-emerald-500/15 px-2 py-1 text-[11px] font-black text-emerald-200">
                                  <Trophy className="h-3.5 w-3.5" /> menor total
                                </span>
                              )}
                              {minLead !== null && response.leadHoursMax === minLead && isComplete(quote, invite) && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/50 bg-sky-500/15 px-2 py-1 text-[11px] font-black text-sky-200">
                                  <Timer className="h-3.5 w-3.5" /> menor prazo
                                </span>
                              )}
                              {chosenCount > 0 && (
                                <span className="inline-flex items-center rounded-full border border-tech-destaque/50 bg-tech-destaque/10 px-2 py-1 text-[11px] font-black text-tech-destaque">
                                  escolhido em {chosenCount}{' '}
                                  {chosenCount === 1 ? 'item' : 'itens'}
                                </span>
                              )}
                            </div>
                            <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-slate-200">
                              <span className="text-lg font-black text-white">
                                {brl(response.total)}
                              </span>
                              <span className="font-bold text-sky-300">
                                prazo máx.: {leadLabel(response.leadHoursMax)}
                              </span>
                              <span className="text-slate-400">
                                frete: {response.deliveryFee > 0 ? brl(response.deliveryFee) : 'grátis'}
                              </span>
                            </p>
                            <ul className="space-y-1.5">
                              {quote.items.map((item, idx) => {
                                const r = response.items[idx];
                                return (
                                  <li
                                    key={`${item.description}-${idx}`}
                                    className="rounded-lg border border-tech-borda bg-tech-fundo px-2.5 py-2 text-xs"
                                  >
                                    <span className="block break-words font-bold text-slate-100">
                                      {item.qty}× {item.description}
                                    </span>
                                    {!r || r.availability === 'sem' ? (
                                      <span className="font-bold text-red-300">sem a peça</span>
                                    ) : (
                                      <span className="text-slate-300">
                                        <b className="text-white">{brl(r.price)}</b>
                                        {' · '}
                                        {r.availability === 'pronta'
                                          ? 'pronta entrega'
                                          : `prazo ${leadLabel(r.leadHours)}`}
                                        {r.brand ? ` · ${r.brand}` : ''}
                                        {r.code ? ` · cód. ${r.code}` : ''}
                                      </span>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                            {response.notes && (
                              <p className="break-words text-xs text-slate-400">
                                “{response.notes}”
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {anyPriced && (quote.status === 'aberta' || quote.status === 'escolhida') && (
                  <div className="space-y-3">
                    <p className="text-xs font-black uppercase tracking-wide text-slate-300">
                      Escolhe o fornecedor de cada peça
                    </p>
                    {quote.items.map((item, itemIndex) => {
                      const options = optionsFor(quote, itemIndex);
                      const chosen = chosenSupplierId(quote, itemIndex);
                      return (
                        <div key={`${item.description}-${itemIndex}`} className="space-y-1.5">
                          <p className="break-words text-sm font-bold text-slate-100">
                            {item.qty}× {item.description}
                          </p>
                          {options.length === 0 ? (
                            <p className="text-xs font-bold text-amber-300">
                              Ninguém cotou esta peça ainda.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {options.map(({ invite, responseItem }) => {
                                const active = chosen === invite.supplierId;
                                return (
                                  <button
                                    key={invite.supplierId}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setOverrides((prev) => ({
                                        ...prev,
                                        [quote.id]: {
                                          ...(prev[quote.id] || {}),
                                          [itemIndex]: invite.supplierId,
                                        },
                                      }))
                                    }
                                    className={`min-h-[48px] min-w-0 rounded-xl border px-3 py-2 text-left ${
                                      active
                                        ? 'border-tech-destaque bg-tech-destaque/15'
                                        : 'border-tech-borda bg-tech-cartao'
                                    }`}
                                  >
                                    <span className="block break-words text-sm font-black text-white">
                                      {active ? '● ' : '○ '}
                                      {invite.supplierName} — {brl(responseItem.price)}
                                    </span>
                                    <span className="block text-xs text-slate-400">
                                      {responseItem.availability === 'pronta'
                                        ? 'pronta entrega'
                                        : `prazo ${leadLabel(responseItem.leadHours)}`}
                                      {responseItem.brand ? ` · ${responseItem.brand}` : ''}
                                      {responseItem.code ? ` · cód. ${responseItem.code}` : ''}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void applyChoices(quote)}
                      className="min-h-[52px] w-full rounded-xl bg-tech-destaque px-4 py-3 text-sm font-black text-tech-fundo disabled:opacity-50"
                    >
                      {busy ? 'Gravando escolha…' : 'Usar preços escolhidos no orçamento'}
                    </button>
                    <p className="text-xs text-slate-500">
                      Preenche o rascunho aqui em cima — confere e salva o orçamento você.
                    </p>
                  </div>
                )}

                {quote.status === 'aberta' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void closeQuote(quote)}
                    className="min-h-[48px] w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-black text-red-200 disabled:opacity-50"
                  >
                    Encerrar cotação
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
