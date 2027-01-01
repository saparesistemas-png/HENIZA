# EDUCA HENIZA — Radar, Lab, Conexões e internacional
Data: 2027-01-01 | Autorização: Tael ("siga então, mas valide o pronto e conexões"), gratuito, uma plataforma integrada.

## Validação do pronto (antes de mexer)
- Produção respondeu 200 (agente Android) em `/`, `/cursos`, `/empresa`,
  `/administrador`, `/aluno` e `/professor`.
- Sem login, `opportunities`, `opportunity-triage`,
  `employer-moderation` e `/api/escola` recusaram com 401.
- Cadastro de empresa inválido recusou com 400, sem gravar.
- Fase 1 (PR #212) e Portal da empresa (PR #213) já estavam na main;
  nada foi duplicado: mesmo monólito, mesma função `api/misc.ts`,
  mesmo Postgres/Neon e mesma tabela `heniza_educa_waitlist`.

## O que entrou
- `educa.heniza.com/oportunidades` (PT/ES/EN, `?lang=`): Radar, Lab,
  Conexões e internacional explicados em linguagem simples, com
  formulário gratuito do Radar e portas para cursos, empresa e
  profissional/revisor. Menu lateral e porta "descobrir oportunidades"
  da fachada apontam para cá; sitemap atualizado.
- **Radar**: sinal público (pesquisa, ocupação, ofício, atividade,
  competência, problema de empresa ou lacuna) grava privado no mesmo
  banco único, com título, descrição, país, região, idioma original,
  competências, evidência e link de fonte opcional, consentimento e
  campo-armadilha. Nasce `signal`, confiança baixa: não é demanda
  comprovada, não vira curso sozinho e não promete emprego.
- **Lab**: lê da triagem humana os temas em `experiment`,
  `validation` ou `training` e mostra no administrador como pilotos.
  Formação só abre com evidência, revisor real e decisão do Tael;
  nada é vendido antes de estar pronto.
- **Conexões**: o servidor cruza, só no administrador, demanda de
  empresa **verificada** com temas do banco de desejo por competência
  em comum (contagem de pessoas, etapa e tags). Tael decide
  **Aprovar / Ajustar / Recusar** (ajustar/recusar exige motivo);
  aprovar só registra conexão manual permitida — nenhum contato é
  enviado sozinho, nenhuma vaga é publicada e não há promessa de
  emprego, candidato ou contratação. Decisão vai para
  `heniza_opportunity_audit`.
- **Internacional**: página em português, espanhol e inglês; cada
  sinal guarda país/região/idioma original e o administrador resume
  por país · idioma. Demanda de um país não é transportada
  automaticamente para outro.
- Migração só aditiva (título, descrição, fonte e campos de conexão);
  nenhum registro apagado ou substituído, nenhuma função Vercel nova,
  sem custo e sem DNS.

## Fora de propósito
Matching automático com contato, vaga pública, busca de candidatos,
IA decidindo contratação, curso criado a partir de sinal e tradução
automática de demanda entre países: só com demanda real verificada,
revisor real e decisão do Tael.
