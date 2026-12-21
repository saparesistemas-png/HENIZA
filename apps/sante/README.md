# SANTÉ — base inicial do agendamento

Aplicação independente em `apps/sante`, isolada do site institucional HENIZA.

## Rodar localmente

```bash
cd apps/sante
npm install
npm run dev
```

Para executar as rotas API localmente, use o ambiente Vercel (por exemplo, `vercel dev`) e configure `DATABASE_URL` no ambiente do servidor. Consulte `.env.example`. Nunca use prefixo `VITE_` para essa credencial.

## Estado desta entrega

- Interface mobile-first em React + Vite. O fluxo público de agendamento consome a API; o painel administrativo ainda usa dados demonstrativos.
- Projeto Neon separado: `sante-heniza-dev`, região AWS São Paulo.
- Banco `sante`, branch `main`, projeto `morning-cake-60685559`.
- 15 tabelas criadas e verificadas; RLS habilitado em todas.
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

## API pública inicial

- `GET /api/public/establishments/:slug` — perfil público, serviços, profissionais e horários.
- `GET /api/public/availability?slug=...&serviceId=...&professionalId=...&date=YYYY-MM-DD` — horários livres em intervalos de 15 minutos, respeitando expediente, bloqueios, reservas e vínculos profissional/serviço.
- `POST /api/public/bookings` — valida os dados e cria a reserva no banco.
- A rota de criação inclui limite de oito tentativas por IP por hora e campo-isca simples.
- A credencial `DATABASE_URL` deve usar o papel `sante_app` (sem SUPERUSER e sem BYPASSRLS), somente no servidor, como segredo no projeto Vercel. Não usar a credencial proprietária `sante_owner` na API.

## Ainda não está pronto para clientes

- O painel administrativo ainda não está conectado à API nem ao banco; cadastro, agenda e serviços do profissional continuam demonstrativos.
- Autenticação e API administrativa ainda precisam ser implementadas.
- Integração de pagamento não foi feita. Quando há exigência de sinal, a página mostra a regra e a reserva fica pendente por 15 minutos, mas ainda não é criado link de pagamento.
- Webhooks, notificações, cancelamento, remarcação e gestão autenticada ainda precisam ser implementados.
- Build automatizado não foi executado neste ambiente porque a conexão de rede não conseguiu acessar o GitHub para baixar o repositório.

## Segurança e produção

- Nunca colocar credenciais do Neon no frontend. Não usar `sante_owner` como credencial da aplicação.
- O backend deve validar identidade e vínculo com o estabelecimento e definir `app.tenant_id` por transação; nunca aceitar esse valor diretamente do navegador.
- A API pública usa apenas funções SQL parametrizadas e explicitamente concedidas a `sante_app`; execução para PUBLIC foi revogada. O papel proprietário `sante_owner` não deve ser usado pela aplicação. O papel `sante_app` foi verificado com `rolbypassrls=false`; uma consulta direta sem tenant não enxerga estabelecimentos.
- Não publicar nem apontar `sante.heniza.com` para este app até concluir autenticação, pagamentos, testes e revisão de segurança.
- Nenhuma alteração foi feita na branch principal, no projeto Vercel institucional ou no DNS.
