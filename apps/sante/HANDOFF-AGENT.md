# Handoff técnico — SANTÉ

Data da revisão: 21/12/2026  
Repositório: https://github.com/saparesistemas-png/HENIZA  
Branch de trabalho: `sante/mvp-foundation`

## Objetivo para o próximo agente

Assumir o código existente do SANTÉ, auditar o estado real e entregar um ambiente de demonstração utilizável, sem reconstruir do zero e sem afetar o site institucional HENIZA.

**Não considerar o produto pronto para clientes.** O objetivo imediato é obter um preview independente, com painel e agendamento público funcionando de ponta a ponta.

## Regras de segurança e escopo

1. Trabalhar somente na branch `sante/mvp-foundation` ou em uma nova branch derivada dela.
2. Não fazer merge em `main`, não alterar a branch principal e não modificar o projeto Vercel institucional `heniza`.
3. Não alterar DNS nem apontar `sante.heniza.com` sem autorização expressa.
4. Não publicar em produção nem contratar serviços pagos sem autorização.
5. Nunca expor, imprimir ou versionar segredos. Não usar credencial proprietária do banco na aplicação.
6. Antes de qualquer migração, inspecionar schema, migrations já aplicadas e ambiente alvo. Não reaplicar migrations cegamente.
7. Preservar a arquitetura e decisões registradas neste documento e em `apps/sante/README.md`; registrar divergências antes de mudar.

## Estado confirmado no repositório

- Aplicação separada em `apps/sante/`, React 19 + Vite + TypeScript.
- Backend serverless em `apps/sante/api/`, preparado para Vercel.
- Autenticação Better Auth com e-mail/senha, sessão de 14 dias, senha mínima de 12 caracteres e verificação de e-mail obrigatória.
- Cadastro público desativado por padrão; depende de SMTP configurado e testado.
- Banco Neon separado, database `sante`, projeto de desenvolvimento `morning-cake-60685559`.
- Papel da aplicação: `sante_app`; não usar `sante_owner` como credencial de runtime.
- Migrations 001–016 estão no repositório; README informa que foram aplicadas ao branch Neon de desenvolvimento `br-shy-shape-b6sb7m4i`.
- Funcionalidades descritas no README: perfil do estabelecimento, serviços, expediente geral, agenda, criação de atendimento pela equipe, profissionais, bloqueios e cancelamento/remarcação pela equipe.
- Fluxo público: `/agendamento/:slug`; API pública de estabelecimento, disponibilidade e criação de reserva.
- `apps/sante/vercel.json` tem rewrite SPA para links de agendamento.
- CI em `.github/workflows/sante-ci.yml` executa `npm install` e `npm run build` com Node 22.
- Comparação consultada entre `main` e `sante/mvp-foundation`: branch 121 commits à frente e 0 atrás no momento desta revisão. Isso não significa que todos os commits sejam exclusivos do SANTÉ; revisar o diff antes de qualquer merge.

## Limitações que não podem ser escondidas

Segundo o README atual:
- Não há fluxo de convite de equipe.
- Não há recuperação de senha validada de ponta a ponta.
- Não há seletor para alternar estabelecimentos em contas com múltiplos vínculos.
- Expediente individual por profissional ainda não está disponível na interface.
- Cadastro público está bloqueado até SMTP ser configurado e testado.
- Cliente ainda não consegue cancelar ou remarcar sozinho.
- Pagamentos, cobrança de sinal, webhooks e notificações ainda não estão implementados. A regra de sinal é informativa; não há link de pagamento.
- Ainda faltam testes completos de ponta a ponta no navegador com banco e e-mail reais.
- Não há deployment independente confirmado para esta aplicação. Um preview do projeto institucional HENIZA não prova que o SANTÉ foi implantado.

## Primeira missão — entregar um preview real

1. Inspecionar a branch atual, o README, o workflow, o arquivo `.env.example`, todas as migrations e o histórico recente.
2. Confirmar o estado atual do GitHub Actions para o último commit da branch; não confiar apenas no status descrito no README.
3. Executar localmente `npm install` e `npm run build` dentro de `apps/sante`.
4. Validar que as rotas serverless funcionam com `vercel dev`; o comando `npm run dev` inicia somente o Vite e não testa as APIs.
5. Criar um projeto Vercel independente para SANTÉ, com Root Directory `apps/sante`, somente depois de confirmar as configurações e sem alterar o projeto institucional.
6. Configurar somente variáveis de ambiente de desenvolvimento necessárias, usando o papel `sante_app`; manter cadastro público desligado até SMTP ser testado.
7. Implantar preview protegido/de teste, sem domínio de produção e sem DNS.
8. Testar no navegador: login, criação/edição de perfil, serviços, profissionais, expediente, disponibilidade pública, agendamento, agenda, bloqueio, cancelamento e remarcação.
9. Registrar evidências objetivas: URL do preview, SHA implantado, execução do CI, testes realizados, falhas e limitações.
10. Só então apresentar ao proprietário para teste. Não declarar pronto com base apenas em compilação.

## Critérios mínimos para aceitar a entrega

- URL de preview independente abre e carrega sem erro.
- Painel autentica e mantém sessão.
- API funciona no ambiente implantado, não apenas no Vite local.
- Cliente consegue consultar disponibilidade e enviar uma reserva.
- Reserva aparece na agenda do estabelecimento.
- Não há dupla reserva em conflito.
- Perfil e serviços podem ser alterados sem falhas.
- Segredos não aparecem no bundle, logs públicos ou Git.
- O projeto institucional e a branch `main` permanecem inalterados.

## Comandos locais

```bash
cd apps/sante
npm install
npm run build
npx vercel dev
```

Use `.env.example` como referência para criar `.env.local` localmente. Não commitar `.env.local`.

## Recomendação de ferramenta

Como já existe código, banco e histórico, prefira um agente de programação que trabalhe diretamente no repositório e execute comandos/testes:
- Claude Code ou Google Antigravity para assumir o código existente.
- Manus pode ser usado para prototipação ou uma segunda opinião, mas não deve recriar o SANTÉ sem antes auditar e aproveitar o repositório.

O próximo agente deve começar pela auditoria e pelo preview, não por adicionar novas funcionalidades.
