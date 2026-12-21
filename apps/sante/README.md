# SANTÉ — base inicial do agendamento

Aplicação independente em `apps/sante`, isolada do site institucional HENIZA.

## Rodar localmente

```bash
cd apps/sante
npm install
npm run dev
```

## Estado desta entrega

- Interface mobile-first em React + Vite.
- Agenda e catálogo de serviços com dados demonstrativos.
- Projeto PostgreSQL próprio criado no Neon: `sante-heniza-dev` (região São Paulo).
- Banco `sante` criado e migrations 001 a 005 aplicadas.
- 15 tabelas confirmadas, todas com RLS habilitado, incluindo estabelecimentos, usuários, profissionais, serviços, clientes, horários, bloqueios, agendamentos, pagamentos, auditoria, webhooks e controle de tentativas.
- RLS habilitado nas tabelas multiempresa; execução pública da função de agendamento revogada.
- Função `create_public_appointment` criada para validar profissional, serviço, expediente, bloqueios e colisões antes de gravar o agendamento.

## Migrations

1. `database/001_initial_schema.sql` — entidades centrais, pagamentos, isolamento por estabelecimento e trava contra sobreposição.
2. `database/002_scheduling_and_audit.sql` — horários, bloqueios, expiração de reservas, idempotência, webhooks e auditoria.
3. `database/003_public_booking_function.sql` — função transacional de criação pública de agendamento.
4. `database/004_public_booking_rate_limit.sql` — limite de tentativas por IP com hash, sem guardar IP em texto puro.
5. `database/005_expire_pending_reservations.sql` — expiração de reservas pendentes antes de liberar o horário.
6. `database/006_professional_service_rules.sql` — validação de vínculo opcional entre profissional e serviço.
4. `database/004_public_booking_rate_limit.sql` — limite de tentativas por IP com hash, sem guardar IP em texto puro.
5. `database/005_expire_pending_reservations.sql` — expiração de reservas pendentes antes de liberar o horário.

## Ainda não está pronto para clientes

- A tela ainda usa dados locais demonstrativos; não está ligada ao banco.
- Autenticação e API administrativa ainda precisam ser implementadas. A API pública inicial não substitui a gestão autenticada.
- API pública inicial em `api/public/`: consulta de perfil, consulta de disponibilidade em intervalos de 15 minutos e criação de agendamento. A disponibilidade respeita expediente, bloqueios, reservas existentes e vínculos profissional/serviço.
- A API usa `DATABASE_URL` somente no servidor; configurar essa variável como segredo no ambiente Vercel antes de executar endpoints.
- A rota de criação tem validação de entrada, campo-isca e limite de oito tentativas por IP por hora (hash SHA-256).
- Autenticação e API administrativa ainda precisam ser implementadas; a API pública inicial não substitui a gestão autenticada.
- Build automatizado não foi executado neste ambiente.

## Segurança e produção

- Nunca colocar credenciais do Neon no frontend.
- O backend deve validar identidade e vínculo com o estabelecimento e definir `app.tenant_id` por transação; não aceitar esse valor diretamente do navegador.
- Não publicar nem apontar `sante.heniza.com` para este app até concluir autenticação, API, testes e revisão de segurança.
- Nenhuma alteração foi feita na branch principal, no projeto Vercel institucional ou no DNS.
