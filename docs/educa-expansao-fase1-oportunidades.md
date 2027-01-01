# EDUCA HENIZA — Expansão Fase 1: Banco Integrado de Oportunidades
Data: 2027-01-01 | Autorização: Tael ("Pode seguir"), opções gratuitas fora da Vercel se não coubesse.

## Decisão de infraestrutura
Coube sem custo novo: mesma função `api/misc.ts` (nenhuma função Vercel nova),
mesmo Postgres/Neon já usado pelo banco de desejo, nenhum DNS alterado.
Projeto novo pesado continua fora da Vercel; esta fase é fundação leve.

## O que entrou
- Modelo único: `heniza_educa_waitlist` evoluiu (migração aditiva, sem apagar
  registro) com tipo, país/região, idioma, etapa sinal→oportunidade,
  evidência, confiança, privacidade, competências (tags), motivo e autor
  da triagem. Trilha em `heniza_opportunity_audit`.
- Competências como tags reutilizáveis por tema (`api/_lib/opportunityBank.ts`),
  editáveis na triagem.
- Triagem humana no Portal administrador (`#oportunidades`), com cartão na
  Central de Aprovações. Recusar ou aprovar formação/oportunidade exige motivo.
  Nada libera venda sozinho; curso só com revisor real e decisão do Tael.
- Portas de entrada na fachada da EDUCA roteando para catálogo, banco de
  desejo, cadastro de revisor e segmento gestor — sem promessa de emprego.

## Fora desta fase (de propósito)
Portal empresarial com vagas, motor semântico/IA, internacionalização
es/en da EDUCA: só com demanda real registrada, evidência e revisor.
Sinal não é demanda comprovada; volume sozinho não aprova curso.
