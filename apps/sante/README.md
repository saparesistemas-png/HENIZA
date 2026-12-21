# SANTÉ — primeira base de agendamento

Aplicação independente em `apps/sante`, isolada do site institucional HENIZA.

## Rodar localmente

```bash
cd apps/sante
npm install
npm run dev
```

## Estado desta entrega

- Interface mobile-first em React + Vite.
- Alternância entre Agenda e Serviços.
- Inclusão de agendamento na memória da tela para demonstração.
- Validação visual simples contra horário duplicado.
- Dados demonstrativos; não usar para operação real.

## Próxima etapa técnica

1. Criar e configurar projeto/banco SANTÉ no Neon.
2. Aplicar migração PostgreSQL com isolamento por estabelecimento.
3. Criar API de disponibilidade e criação transacional de agendamentos.
4. Ligar a interface à API e substituir os dados fictícios.
5. Adicionar autenticação e permissões antes de qualquer piloto com clientes.

Nenhum domínio, projeto Vercel, banco existente ou configuração de produção foi alterado.