import React, { useEffect, useState } from 'react';
import { PILOTO_HTML } from './EducaInfantilPiloto';
import ReviewCredits from './ReviewCredits';

/**
 * AVA infantil — piloto escondido da HENIZA EDUCA (educa.heniza.com/infantil).
 * Sem link na fachada e sem indexação. Atrás do login de adulto que já
 * existe na EDUCA (mesma sessão do AVA); a criança não tem login e nenhum
 * dado dela é coletado. Protótipo aguardando revisão pedagógica.
 */

const AVA_TOKEN_KEY = 'universidade_ava_token';
const AVA_TOKEN_EXP_KEY = 'universidade_ava_token_exp';
const AVA_USER_KEY = 'universidade_ava_user';

function tokenValido(): boolean {
  try {
    const pares: Array<[string, string]> = [
      [AVA_TOKEN_KEY, AVA_TOKEN_EXP_KEY],
      ['heniza_online_token', 'heniza_online_token_exp'],
    ];
    return pares.some(([k, expK]) => {
      const t = localStorage.getItem(k);
      const exp = Number(localStorage.getItem(expK) || 0);
      return Boolean(t && exp && Date.now() < exp);
    });
  } catch {
    return false;
  }
}

export default function EducaInfantil() {
  const [logado, setLogado] = useState<boolean>(() => tokenValido());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    document.title = 'AVA Infantil — HENIZA EDUCA';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErro('');
    try {
      // Mesmo login de adulto da EDUCA: primeiro a conta da rede,
      // depois a conta de aluno criada a partir do código de acesso.
      let res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      let json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        res = await fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', email: email.trim().toLowerCase(), password }),
        });
        json = await res.json().catch(() => null);
      }
      if (!res.ok || !json?.ok || !json?.token) {
        setErro(json?.error || 'E-mail ou senha inválidos.');
        return;
      }
      try {
        localStorage.setItem(AVA_TOKEN_KEY, json.token);
        localStorage.setItem(
          AVA_TOKEN_EXP_KEY,
          String(json.expiresAt || Date.now() + 12 * 3600 * 1000),
        );
        localStorage.setItem(
          AVA_USER_KEY,
          JSON.stringify({
            name: json.user?.name,
            email: json.user?.email,
            workshopName: json.user?.workshopName || json.user?.workshop,
            sector: json.user?.sector,
          }),
        );
      } catch {
        /* sem storage, entra nesta visita mesmo assim */
      }
      setPassword('');
      setLogado(true);
    } catch {
      setErro('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  if (!logado) {
    return (
      <main
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: 'linear-gradient(180deg,#dff3ff,#eaf7ee)',
          padding: 20,
          fontFamily: 'system-ui, sans-serif',
          color: '#17352a',
        }}
      >
        <form
          onSubmit={entrar}
          style={{
            width: 'min(420px,100%)',
            background: '#fffdf5',
            border: '4px solid #16834a',
            borderRadius: 28,
            padding: '28px 24px',
            boxShadow: '0 10px 0 rgba(23,53,42,.18)',
          }}
        >
          <p style={{ margin: 0, fontWeight: 800, color: '#16834a', letterSpacing: 1 }}>
            EDUCA HENIZA · PILOTO
          </p>
          <h1 style={{ margin: '8px 0 6px', fontSize: 30, lineHeight: 1.15 }}>
            AVA Infantil
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 16, lineHeight: 1.5 }}>
            Área do adulto. Entre com o login que você já tem na EDUCA para a
            criança brincar e aprender. A criança não tem login e nenhum dado
            dela é coletado.
          </p>
          <label style={{ display: 'block', fontWeight: 700, marginBottom: 12 }}>
            E-mail do adulto
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                display: 'block',
                width: '100%',
                marginTop: 6,
                padding: '14px 16px',
                fontSize: 17,
                borderRadius: 14,
                border: '2px solid #b9d8c2',
                boxSizing: 'border-box',
              }}
            />
          </label>
          <label style={{ display: 'block', fontWeight: 700, marginBottom: 16 }}>
            Senha
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                display: 'block',
                width: '100%',
                marginTop: 6,
                padding: '14px 16px',
                fontSize: 17,
                borderRadius: 14,
                border: '2px solid #b9d8c2',
                boxSizing: 'border-box',
              }}
            />
          </label>
          {erro && (
            <p role="alert" style={{ color: '#b3261e', fontWeight: 700, margin: '0 0 14px' }}>
              {erro}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            style={{
              width: '100%',
              padding: '16px',
              fontSize: 19,
              fontWeight: 900,
              color: '#fff',
              background: '#16834a',
              border: 'none',
              borderRadius: 16,
              cursor: busy ? 'wait' : 'pointer',
            }}
          >
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
          <p style={{ margin: '16px 0 0', fontSize: 13, lineHeight: 1.5, color: '#4c6656' }}>
            Protótipo aguardando revisão pedagógica. Piloto escondido, ainda
            não está à venda.
          </p>
          <ReviewCredits itemIds={['infantil-aventuras', 'infantil-psicomotricidade', 'infantil-educacao-fisica', 'infantil-ava']} showTitle />
        </form>
      </main>
    );
  }

  return (
    <iframe
      title="AVA Infantil EDUCA HENIZA"
      srcDoc={PILOTO_HTML}
      style={{
        display: 'block',
        width: '100%',
        height: '100dvh',
        border: 'none',
      }}
    />
  );
}
