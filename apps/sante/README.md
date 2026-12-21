# SANTÉ — base inicial do agendamento

Aplicação independente em `apps/sante`, isolada do site institucional HENIZA.

## Rodar localmente

```bash
cd apps/sante
npm install
npm run dev
```

Para executar interface e rotas API juntas, configure o arquivo `.env.local` com base em `.env.example` e rode `npx vercel dev` na pasta `apps/sante`. `npm run dev` inicia somente o Vite e não executa as rotas serverless. Nunca use prefixo `VITE_` para credenciais.

## Estado desta entrega

- Interface mobile-first em React + Vite. O fluxo público e o painel autenticado consomem a API server-side; o painel mostra agenda, serviços e cadastro inicial do estabelecimento.
- Projeto Neon separado: `sante-heniza-dev`, região AWS São Paulo.
- Banco `sante`, branch `main`, projeto `morning-cake-60685559`.
- 15 tabelas operacionais com RLS habilitado e quatro tabelas de autenticação Better Auth, acessíveis somente pelo backend.
- Papel `sante_app` criado com `rolbypassrls=false`; acesso sem tenant foi testado e não enxerga estabelecimentos.
- Função SQL `create_public_appointment` valida profissional, serviço, expediente, bloqueios, reservas vencidas e colisões.
- Funções SQL `get_public_establishment`, `get_public_availability`, `create_public_appointment`, `create_public_appointment_result` e `consume_public_booking_attempt` são SECURITY DEFINER com execução restrita ao papel `sante_app`.
- Testes no banco confirmaram bloqueio de reservas sobrepostas e liberação de reserva pendente expirada.

## Migrations aplicadas

1. `database/001_initial_schema.sql` — entidades centrais, pagamentos, isolamento por estabelecimento e trava contra sobreposição.
2. `database/002_scheduling_and_audit.sql` — horários, bloqueios, expiração, idempotência, webhooks e auditoria.
3. `database/003_public_booking_function.sql` — primeira versão da criação transacional de agendamentos.
4. `database/004_public_booking_rate_limit.sql` — limite de tentativas por IP, sem armazenar IP em texto puro.
5. `database/005_expire_pending_reservations.sql` — expiração de reservas pendentes antes de liberar o horário.
6. `database/006_professional_service_rules.sql` — validação de vínculo opcional entre profissional e serviço.
7. `database/007_public_read_functions.sql` — encapsula consultas públicas em funções restritas, sem exigir BYPASSRLS da API.
8. `database/008_public_booking_result.sql` — retorna o resultado da reserva sem liberar SELECT direto nas tabelas.
9. `database/009_auth_and_dashboard.sql` — tabelas Better Auth, provisionamento de usuário, criação de estabelecimento, painel e cadastro de serviços.
10. `database/010_hours_and_staff_bookings.sql` — expediente semanal e atendimento criado pela equipe.
11. `database/011_establishment_profile.sql` — edição do perfil do negócio e do profissional; apresentação pública atualizada.
12. `database/012_service_editing.sql` — edição de serviços sem alterar o histórico dos atendimentos.
13. `database/013_blocked_periods.sql` — criação, consulta e remoção de bloqueios, com proteção contra conflito com atendimentos existentes.
14. `database/014_appointment_management.sql` — cancelamento e remarcação pela equipe, com autorização por estabelecimento, validação de expediente/bloqueios/conflitos e auditoria.\n15. `database/015_professional_reschedule_hours.sql` — corrige a remarcação para respeitar o expediente específico do profissional, com fallback para o expediente geral quando não há grade individual.\n16. `database/016_professional_management.sql` — consulta e gerencia profissionais, associa serviços e faz com que novos serviços sejam associados a todos os profissionais ativos por padrão.

O arquivo `vercel.json` contém a regra SPA para abrir diretamente links `/agendamento/:slug`. Ao criar o projeto Vercel independente, o diretório raiz deve ser `apps/sante`; o projeto institucional `heniza` não deve ser reaproveitado nem ter seu diretório raiz alterado.

## Autenticação e API administrativa

- Better Auth com e-mail/senha, senha mínima de 12 caracteres, sessão de 14 dias, verificação de e-mail obrigatória e limitação de tentativas.
- Cadastro público fica desativado por padrão. Só é habilitado quando `SANTE_PUBLIC_SIGNUP_ENABLED=true` e SMTP + remetente estão configurados; sem e-mail verificado, o login não é liberado.
- `POST /api/auth/*` — endpoints Better Auth.
- `GET /api/dashboard?date=YYYY-MM-DD` — dados do estabelecimento, agenda e serviços da sessão autenticada.
- `POST /api/admin/establishments` — cria o estabelecimento e o vínculo de proprietário.
- `POST /api/admin/services` e `PUT /api/admin/services` — cadastra e edita serviços, com validação de permissão no banco.
- `GET/POST /api/admin/business-hours` — consulta e atualiza expediente semanal.
- `POST /api/admin/appointments` — cria atendimento pela equipe após validar vínculo, expediente e disponibilidade.
- `PATCH /api/admin/appointments` — cancela ou remarca atendimento pendente/confirmado pela equipe; exige vínculo owner/admin/recepção e registra auditoria.\n- `GET/POST/PUT /api/admin/professionals` — consulta, cadastra, edita, ativa/desativa profissionais e associa serviços; somente owner/admin podem alterar a equipe.
- `GET/POST /api/admin/profile` — consulta e edita perfil do estabelecimento e do profissional principal.
- `GET/POST/DELETE /api/admin/blocked-periods` — gerencia bloqueios gerais ou por profissional, validando permissão e conflitos com atendimentos.
- Rotas administrativas validam sessão e origem da requisição; o navegador nunca envia o identificador do usuário autenticado.

## API pública inicial

- `GET /api/public/establishments/:slug` — perfil público, serviços, profissionais e horários.
- `GET /api/public/availability?slug=...&serviceId=...&professionalId=...&date=YYYY-MM-DD` — horários livres em intervalos de 15 minutos, respeitando expediente, bloqueios, reservas e vínculos profissional/serviço.
- `POST /api/public/bookings` — valida os dados e cria a reserva no banco.
- A rota de criação inclui limite de oito tentativas por IP por hora e campo-isca simples.
- A credencial `DATABASE_URL` deve usar o papel `sante_app` (sem SUPERUSER e sem BYPASSRLS), somente no servidor, como segredo no projeto Vercel. Não usar a credencial proprietária `sante_owner` na API.

## Ainda não está pronto para clientes

- Ainda não há fluxo de convite de equipe, recuperação de senha na interface ou troca de estabelecimento para usuários com múltiplos vínculos.\n- A tela Equipe já permite cadastrar/editar/desativar profissionais e selecionar serviços. A edição de expediente individual por profissional ainda não está disponível na interface; até lá, a disponibilidade usa o expediente geral quando não houver grade individual cadastrada.
- O cadastro público permanece desativado até inserir e testar credenciais SMTP no ambiente privado.
- O painel já permite criar e remover bloqueios gerais ou por profissional e cancelar/remarcar atendimentos pendentes ou confirmados. Ainda faltam edição de múltiplos profissionais, exclusão/arquivamento de serviços e autoatendimento do cliente para cancelar/remarcar.
- Integração de pagamento não foi feita. Quando há exigência de sinal, a página mostra a regra e a reserva fica pendente por 15 minutos, mas ainda não é criado link de pagamento.
- Webhooks de pagamento e notificações ainda precisam ser implementados; cancelamento/remarcação pela equipe já estão no painel, mas o autoatendimento do cliente continua pendente.
- O CI anterior falhou por tipagem do retorno do Neon; a camada compartilhada `getSql()` foi tipada explicitamente. A execução SANTÉ CI #41 aprovou type-check e build no commit de código `43b77ae`; a execução #42 também concluiu com sucesso após a atualização documental.\n- A migration 015 foi aplicada ao branch de desenvolvimento Neon `br-shy-shape-b6sb7m4i`. Teste transacional com dados temporários validou: expediente individual, remarcação válida preservando duração, conflito com outro atendimento, período bloqueado, cancelamento e auditoria; os dados de teste foram removidos ao final.

## Segurança e produção

- Nunca colocar credenciais do Neon no frontend. Não usar `sante_owner` como credencial da aplicação.
- O backend deve validar identidade e vínculo com o estabelecimento e definir `app.tenant_id` por transação; nunca aceitar esse valor diretamente do navegador.
- A API pública usa apenas funções SQL parametrizadas e explicitamente concedidas a `sante_app`; execução para PUBLIC foi revogada. O papel proprietário `sante_owner` não deve ser usado pela aplicação. O papel `sante_app` foi verificado com `rolbypassrls=false`; uma consulta direta sem tenant não enxerga estabelecimentos.
- Não publicar nem apontar `sante.heniza.com` para este app até concluir autenticação, pagamentos, testes e revisão de segurança.
- Nenhuma alteração foi feita na branch principal, no projeto Vercel institucional ou no DNS. O preview automático observado pertence ao projeto institucional `heniza` e não é um deployment da aplicação em `apps/sante`.


## CI

A workflow `.github/workflows/sante-ci.yml` executa `npm install` e `npm run build` a cada alteração desta branch. O build precisa concluir com sucesso no GitHub Actions antes de criar o preview independente.
