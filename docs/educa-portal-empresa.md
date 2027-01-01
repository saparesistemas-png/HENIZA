# EDUCA HENIZA — Portal empresarial mínimo
Data: 2027-01-01 | Autorização: Tael ("pode seguir"), gratuito, uma plataforma.

## O que entrou
- `educa.heniza.com/empresa`: cadastro gratuito da demanda da empresa
  (formação da equipe, lacuna de treinamento, dificuldade de contratar
  ou problema do negócio), sem login, com consentimento e campo-armadilha.
- Mesmo banco único da Fase 1: registro `employer_demand` em
  `heniza_educa_waitlist` (migração aditiva: organização, segmento,
  cargo, tipo/detalhe da demanda, pessoas envolvidas, moderação).
  Mesma função `api/misc.ts` — nenhuma função Vercel nova, sem custo,
  sem DNS, sem projeto novo.
- **Sem vaga pública**: a demanda nasce privada (`privacy_level=privado`,
  `moderation_status=pending`); não há listagem pública nem contato
  compartilhado. A API pública só grava (POST); ler é só administrador.
- **Verificação/moderação antes da conexão**: no Portal administrador,
  seção "Demandas de empresas" (#empresas) com cartão na Central de
  Aprovações. Decisões: verificar e liberar conexão manual, pedir mais
  informação ou recusar — pedir/recusar exige motivo; tudo vai para
  `heniza_opportunity_audit`. Reenviar a demanda volta para verificação.
- Sem promessa de emprego, candidato ou contratação, na tela, na API e
  na moderação. A triagem de temas do banco de desejo segue separada
  (só `learning_desire`); demanda de empresa é moderada uma a uma.

## Fora de propósito
Vaga pública, busca de candidatos, matching automático, login de
empresa e cobrança: só com demanda real verificada e decisão do Tael.
