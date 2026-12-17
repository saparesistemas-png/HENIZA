# Certificado HENIZA EDUCA

Certificado de conclusão de curso livre, emitido pelo fluxo que já existia:
lições concluídas + prova final aprovada com nota mínima 60
(`issueCertificates` em `api/_lib/courseCatalog.ts`). Nada muda em
progresso, prova ou códigos já emitidos.

## O que sai no certificado

- Visual de diploma aprovado pelo Natan: fundo verde tecnológico sem robô
  (`/certificado-fundo.svg`), H do logo no nome HENIZA EDUCA com letras
  grandes, traços dourados, ramos nas laterais e selo inferior, sem
  logo/medalhao no topo, layout preenchendo a página A4 paisagem
- Nome do aluno, curso, trilha do curso, carga ONLINE certificada e
  data de conclusão. Fase 0 da auditoria dos doutores (17/12/2026):
  no curso Oficina são 16,7h online certificadas + até 28,9h de
  prática guiada evidenciada e autoavaliada, não supervisionada,
  declarada à parte no certificado e na conferência — prática não
  entra na carga certificada (Fases 1-3, 57 lições/18 seções)
- Categoria honesta: curso livre de aperfeiçoamento em método e
  processo de oficina (não formação completa de mecânico)
- Códigos novos nascem com prefixo EDU-; códigos legados UNI- já
  emitidos continuam verificáveis, com a carga registrada na emissão
  deles (emissões futuras usam a carga honesta nova)
- Código de verificação e conferência pública em
  `educa.heniza.com/?certificado=<código>`
- Botões no AVA: imprimir, baixar PDF e compartilhar (arquivo PDF no
  celular; sem suporte a compartilhar arquivo, copia o link público)
- Rodapé honesto: curso livre de aperfeiçoamento profissional; a HENIZA
  EDUCA não é universidade formal, não emite diploma e não tem
  reconhecimento do MEC

## Quem assina (configurável)

Sem configuração, assina a casa: "HENIZA EDUCA · Responsável pela
formação" — nenhum nome ou cargo é inventado.

Para assinar com nome e cargo, definir na Vercel (projeto `heniza`,
Production) e redeployar:

- `VITE_EDUCA_CERT_SIGNER_NAME` — nome de quem assina
- `VITE_EDUCA_CERT_SIGNER_ROLE` — cargo/função

A decisão de quem assina é do Natan.
