import React, { useEffect, useState } from 'react';

/**
 * Crédito público do revisor (regra do Tael, 2026-12-31).
 * Busca no servidor só créditos de parecer aprovado, com autorização
 * do revisor e publicação da HENIZA. Sem os três, nada renderiza —
 * nem placeholder. Texto vem pronto do servidor:
 * "Revisado por [nome], [formação/profissão][, registro]".
 */
type Credit = { itemId: string; itemTitle: string; credit: string };

export default function ReviewCredits({ itemIds, showTitle = false }: { itemIds: string[]; showTitle?: boolean }) {
  const [credits, setCredits] = useState<Credit[]>([]);
  const key = itemIds.join(',');
  useEffect(() => {
    let alive = true;
    fetch('/api/educa-people', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'review-credits', itemIds: key.split(',').filter(Boolean) }),
    })
      .then((r) => r.json().catch(() => null))
      .then((json) => {
        if (alive && json?.ok && Array.isArray(json.credits)) setCredits(json.credits as Credit[]);
      })
      .catch(() => { /* sem crédito publicado, a página segue igual */ });
    return () => { alive = false; };
  }, [key]);
  if (!credits.length) return null;
  return (
    <div className="mt-4 space-y-1.5" aria-label="Revisão profissional">
      {credits.map((c) => (
        <p key={`${c.itemId}-${c.credit}`} className="text-sm font-bold leading-relaxed text-[#00FF66]">
          ✓ {c.credit}{showTitle ? <span className="font-semibold text-slate-300"> · {c.itemTitle}</span> : null}
        </p>
      ))}
    </div>
  );
}
