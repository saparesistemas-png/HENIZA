import React from 'react';
import type { ManagerFormData, WorkshopFormData } from '../services/platform';

/**
 * Campos de oficina e de gestor reaproveitados no cadastro com convite,
 * na criação pelo admin da plataforma e na edição (Minha oficina).
 * Mobile-first: alvo de toque grande e fonte 16px no celular (sem zoom).
 */

export const fieldCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-tech-destaque focus:outline-none';
export const labelCls = 'block text-xs font-bold text-slate-300 mb-1.5';

function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>
        {label}
        {hint && <span className="font-normal text-slate-500"> · {hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const CONSENT_TEXT =
  'Os dados da minha oficina são meus. Autorizo a HENIZA a usar estatísticas anonimizadas dos casos fechados (sem placa, cliente ou nome da oficina) para melhorar o diagnóstico de toda a rede e criar lições na HENIZA EDUCA.';

export function WorkshopFields({
  value,
  onChange,
  idPrefix,
  showAddress = true,
  showConsent = false,
}: {
  value: WorkshopFormData;
  onChange: (patch: Partial<WorkshopFormData>) => void;
  idPrefix: string;
  showAddress?: boolean;
  /** Termo de contribuição anonimizada: cadastro e Minha oficina (gestor). */
  showConsent?: boolean;
}) {
  const set = (key: keyof WorkshopFormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ [key]: e.target.value } as Partial<WorkshopFormData>);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field label="Nome da oficina *" className="sm:col-span-2">
        <input
          id={`${idPrefix}-name`}
          value={value.name}
          onChange={set('name')}
          placeholder="Ex.: Mecânica Silva & Filhos"
          autoComplete="organization"
          className={fieldCls}
        />
      </Field>
      <Field label="CNPJ ou CPF" hint="opcional">
        <input
          value={value.document}
          onChange={set('document')}
          placeholder="00.000.000/0000-00"
          inputMode="numeric"
          className={fieldCls}
        />
      </Field>
      <div className="grid grid-cols-[1fr_84px] gap-3">
        <Field label="Cidade" hint="opcional">
          <input
            value={value.city}
            onChange={set('city')}
            placeholder="Ex.: Caraguatatuba"
            autoComplete="address-level2"
            className={fieldCls}
          />
        </Field>
        <Field label="UF">
          <input
            value={value.state}
            onChange={(e) =>
              onChange({ state: e.target.value.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase() })
            }
            placeholder="SP"
            maxLength={2}
            autoCapitalize="characters"
            autoComplete="address-level1"
            className={`${fieldCls} uppercase text-center`}
          />
        </Field>
      </div>
      {showAddress && (
        <Field label="Endereço" hint="opcional" className="sm:col-span-2">
          <input
            value={value.address}
            onChange={set('address')}
            placeholder="Rua, número, bairro"
            autoComplete="street-address"
            className={fieldCls}
          />
        </Field>
      )}
      <Field label="WhatsApp da oficina" hint="opcional">
        <input
          value={value.whatsapp}
          onChange={set('whatsapp')}
          placeholder="(12) 99999-9999"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          className={fieldCls}
        />
      </Field>
      <Field label="E-mail da oficina" hint="opcional">
        <input
          value={value.email}
          onChange={set('email')}
          placeholder="contato@minhaoficina.com.br"
          type="email"
          inputMode="email"
          autoComplete="email"
          className={fieldCls}
        />
      </Field>
      <Field label="Chave Pix" hint="opcional, p/ receber do cliente">
        <input
          value={value.pixKey}
          onChange={set('pixKey')}
          placeholder="CNPJ, e-mail, telefone ou chave aleatória"
          className={fieldCls}
        />
      </Field>
      <Field label="Recebedor do Pix" hint="nome que o cliente confere no banco">
        <input value={value.pixReceiver} onChange={set('pixReceiver')}
          placeholder="Ex.: Mecânica Silva LTDA" className={fieldCls} />
      </Field>
      <Field label="Teto de aprovação (R$)" hint="acima dele, gestor confere antes de enviar">
        <input value={value.approvalCeiling} onChange={set('approvalCeiling')}
          inputMode="decimal" placeholder="800" className={fieldCls} />
      </Field>
      <Field label="Cor da oficina" hint="identidade nos links do cliente">
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value.color) ? value.color : '#00ff66'}
            onChange={set('color')}
            aria-label="Escolher cor da oficina"
            className="h-12 w-16 shrink-0 cursor-pointer rounded-xl border border-tech-borda bg-tech-fundo p-1"
          />
          <span className="font-mono text-xs uppercase text-slate-400">{value.color || '#00ff66'}</span>
        </div>
      </Field>
      {showConsent && (
        <label
          htmlFor={`${idPrefix}-consent`}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-tech-destaque/30 bg-tech-destaque/5 p-4 sm:col-span-2"
        >
          <input
            id={`${idPrefix}-consent`}
            type="checkbox"
            checked={value.contributeAnonymous}
            onChange={(e) => onChange({ contributeAnonymous: e.target.checked })}
            className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-[#00ff66]"
          />
          <span className="text-sm leading-relaxed text-slate-200">
            {CONSENT_TEXT}
            <span className="mt-1 block text-xs text-slate-400">
              {value.contributeAnonymous
                ? 'Ligado: sua oficina ajuda a rede e aprende com ela. Dá para desligar quando quiser em “Minha oficina”.'
                : 'Desligado: nenhum caso da sua oficina entra nas estatísticas da rede nem na Escola.'}
            </span>
          </span>
        </label>
      )}
    </div>
  );
}

export function ManagerFields({
  value,
  onChange,
  idPrefix,
}: {
  value: ManagerFormData;
  onChange: (patch: Partial<ManagerFormData>) => void;
  idPrefix: string;
}) {
  const set = (key: keyof ManagerFormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ [key]: e.target.value } as Partial<ManagerFormData>);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field label="Nome do gestor *" className="sm:col-span-2">
        <input
          id={`${idPrefix}-manager-name`}
          value={value.name}
          onChange={set('name')}
          placeholder="Quem manda na oficina"
          autoComplete="name"
          className={fieldCls}
        />
      </Field>
      <Field label="E-mail do gestor (login) *" className="sm:col-span-2">
        <input
          value={value.email}
          onChange={set('email')}
          placeholder="gestor@minhaoficina.com.br"
          type="email"
          inputMode="email"
          autoComplete="email"
          className={fieldCls}
        />
      </Field>
      <Field label="Senha do gestor *" hint="mínimo 8 caracteres">
        <input
          value={value.password}
          onChange={set('password')}
          placeholder="••••••••"
          type="password"
          autoComplete="new-password"
          className={fieldCls}
        />
      </Field>
      <Field label="Confirmar senha *">
        <input
          value={value.passwordConfirm}
          onChange={set('passwordConfirm')}
          placeholder="Repita a senha"
          type="password"
          autoComplete="new-password"
          className={fieldCls}
        />
      </Field>
    </div>
  );
}
