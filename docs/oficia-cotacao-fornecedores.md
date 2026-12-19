# Cotação com fornecedores — desenho (OficIA)

Aprovado pelo Tael em 2026-12-19. Objetivo: cotar peças com vários
fornecedores (distribuidora, autopeças, concessionária) sem sair da OS,
comparando **preço e prazo** lado a lado — porque peça que demora trava
a Execução (status "aguardando peça"), então o mais barato nem sempre é
o melhor para o carro que está no elevador.

Regra de ouro da casa vale aqui inteira: **o agente propõe, a pessoa
escolhe**. Nada é comprado, enviado ou cobrado sozinho.

## Fase 1 — cotação por link (esta entrega)

Sem API de terceiro e **sem raspagem** de site de fornecedor.

1. No Financeiro (papéis gestor/orcamento), a pessoa abre a OS, escolhe
   as peças (descrição + quantidade, até 20) e os fornecedores de peças
   já cadastrados (ativos, `kind='parts'`, com tipo: distribuidora,
   autopeças, concessionária ou outro).
2. O servidor cria a cotação e **um link público por fornecedor**
   (`/api/quotes?t=TOKEN`, token de 32 bytes). No banco fica só o hash
   sha256 do token; o link em claro aparece uma única vez, na criação.
3. Quem envia é a pessoa: a tela oferece o botão de WhatsApp com o
   texto pronto (link `wa.me` com a mensagem montada) quando o
   fornecedor tem WhatsApp válido no cadastro. A OficIA não dispara
   mensagem por conta própria.
4. O fornecedor abre o link no celular, sem login e sem instalar nada,
   e responde por peça: preço unitário, disponibilidade (pronta
   entrega / sob encomenda / não tenho), prazo em horas, marca e código
   da peça; mais taxa de entrega, validade da proposta em horas, nome
   de quem respondeu e observações (condições, garantia, pagamento).
5. O total e o maior prazo são **calculados no servidor** (soma
   preço × quantidade dos itens disponíveis + entrega), nunca aceitos
   prontos do formulário.
6. Enquanto a cotação estiver aberta, o fornecedor pode reabrir o link,
   ver a própria resposta pré-preenchida e corrigir.

### Validade e estados

- A cotação vale **72h** a partir da criação. Depois disso o link
  responde "cotação vencida" (410) e o status vira `vencida`
  (derivado na leitura, sem job de expiração).
- Estados: `aberta` → `escolhida` (a pessoa gravou a escolha de pelo
  menos uma peça) ou `encerrada` (a pessoa fechou). Link de cotação
  escolhida/encerrada/vencida não aceita resposta nova.
- A **validade da proposta** de cada fornecedor é separada: ele declara
  por quantas horas o preço vale. Proposta vencida na hora de decidir
  deve ser reconfirmada com o fornecedor antes de virar pedido — a tela
  de comparação (Fase 2) sinaliza isso.
- Token inválido responde 404 honesto, sem dizer se a cotação existe.
  POST público tem limite de ritmo por IP (30 em 15 min).

### Privacidade

- O fornecedor vê **só peça + veículo** (marca/modelo/ano vindos da OS).
  Placa, nome do cliente, telefone e a observação interna da cotação
  **nunca** são gravados na cotação nem mostrados na página pública.
- Cada fornecedor tem o seu token: um não vê a resposta do outro, nem
  sabe quem mais foi cotado.
- A cotação é isolada por oficina (`workshopId`), como todo o resto.

## Fase 2 — comparação e decisão no Financeiro

- Tela de comparação por OS: por peça, cada resposta com preço, marca,
  código, prazo e validade da proposta; total por fornecedor e prazo
  maior em destaque. Prazo entra na decisão ao lado do preço, com o
  impacto visível: escolher a peça de 48h pode travar a Execução e
  estourar o prometido ao cliente — a tela mostra isso, a pessoa decide.
- O FIN pode **propor** a combinação (ex.: mais barato que entrega hoje
  vs. economia de esperar), sempre devolvendo para
  Aprovar/Ajustar/Recusar. Ele nunca escolhe, compra ou cobra sozinho.
- A escolha é gravada por peça (`choose`), podendo misturar
  fornecedores. O preço escolhido entra no **rascunho** do orçamento
  como item de peça — e quem salva o orçamento é a pessoa, no fluxo
  normal (Orçamento → Aprovação do cliente). Cotação não pula etapa.
- Peça escolhida sem estoque imediato alimenta o "aguardando peça" da
  OS com o prazo prometido pelo fornecedor, para a oficina cobrar a
  entrega e avisar o cliente com fato, não com chute.

## Fase 3 — API de fornecedor (só com autorização escrita)

- Integração automática (preço/estoque/pedido via API) **somente** com
  autorização escrita do fornecedor/distribuidora para uso da API
  oficial dele, registrada neste repo (mesma regra do Opinautos em
  `docs/opinautos-fonte.md`).
- **Nunca raspagem**: sem autorização, nada de consultar site, catálogo
  ou portal de fornecedor de forma automatizada, nem guardar/cachear
  preço extraído. Sem API autorizada, o caminho continua sendo o link
  da Fase 1, que o próprio fornecedor responde.
- Mesmo com API, a decisão continua humana: preço consultado vira
  proposta na comparação, não pedido automático.

## Métricas futuras (quando houver volume real)

- Tempo médio de resposta por fornecedor e taxa de resposta por tipo
  (distribuidora × autopeças × concessionária).
- Economia obtida: diferença entre a proposta mais cara e a escolhida,
  e entre a primeira resposta e a escolhida.
- Prazo prometido × prazo real de entrega (alimenta a PredicIA: qual
  fornecedor atrasa, em que linha de peça).
- Propostas vencidas na decisão e cotações sem nenhuma resposta
  (sinal de cadastro de fornecedor desatualizado).
- Tudo agregado e sem dado de cliente; métrica só vira número exibido
  quando tiver base real — sem inventar estatística.

## Arquivos desta fase

- `api/_lib/quoteStore.ts` — store (Postgres `heniza_supplier_quotes`
  com payload JSONB, memória de reserva), token só como hash.
- `api/_lib/quoteHandler.ts` — API autenticada + página pública.
- `api/_lib/supplierStore.ts` — `supplierType` opcional no cadastro.
- Rota `/api/quotes` via `api/misc.ts` (`r=quotes`) e `vercel.json`.
