# Certificado HENIZA EDUCA

Certificado de conclusão de curso livre, emitido pelo fluxo que já existia:
lições concluídas + prova final aprovada com nota mínima 60
(`issueCertificates` em `api/_lib/courseCatalog.ts`). Nada muda em
progresso, prova ou códigos já emitidos.

## O que sai no certificado

- H padrão HENIZA (arte enviada pelo Natan, `/icon-512.svg?v=2`)
- Nome do aluno, curso, trilha (Tech · Oficina), carga horária e data
- Código de verificação e conferência pública em
  `educa.heniza.com/?certificado=<código>`
- Botões no AVA: imprimir, baixar PDF e compartilhar (arquivo PDF no
  celular; sem suporte a compartilhar arquivo, copia o link público)
- Rodapé honesto: curso livre de qualificação profissional; a HENIZA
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
