# Política de retenção e exclusão de evidências — OficIA

**Data:** 2026-12-11  
**Status:** Especificação para revisão; não habilita exclusão automática nem altera dados existentes.

## 1. Objetivo e escopo

Proteger fotografias e metadados de evidências associados às Ordens de Serviço (OS), mantendo acesso restrito à oficina proprietária, trilha de auditoria e recuperação operacional quando houver falhas.

Aplica-se às fotografias armazenadas no bucket privado R2 e às referências/manifestos persistidos no PostgreSQL. Não define por si só prazo legal de guarda de documentos fiscais, contratos ou outros registros da OS.

## 2. Regras obrigatórias

1. **Privacidade por padrão:** bucket privado, sem ACL pública, sem URL permanente pública. A leitura ocorre por URL assinada de curta duração, após autenticação e autorização.
2. **Isolamento por oficina:** toda operação deve validar a oficina autenticada, a OS pertencente a ela e a evidência declarada no manifesto da OS. IDs enviados pelo cliente nunca são prova de propriedade.
3. **Sem exclusão implícita:** encerrar, entregar ou arquivar uma OS não apaga automaticamente fotografias.
4. **Sem prazo inventado:** o prazo de retenção deve ser definido pelo responsável da oficina, considerando contratos e obrigações aplicáveis. Até essa definição, não ativar TTL ou rotina automática de remoção.
5. **Preservação de auditoria:** registrar solicitante, oficina, OS, evidência, motivo, instante da solicitação, aprovação, resultado e identificador da operação. Não registrar URLs assinadas nem credenciais.
6. **Idempotência:** repetir uma solicitação não pode apagar objetos diferentes nem produzir estados inconsistentes.
7. **Falha segura:** se o storage não confirmar a remoção, manter a operação pendente e não declarar a evidência excluída.
8. **Preservação legal:** evidências sob disputa, investigação, garantia, solicitação de autoridade ou obrigação de guarda devem receber bloqueio de exclusão (legal hold), quando aplicável.
9. **Backups:** a remoção do objeto ativo não significa remoção imediata de cópias de backup. A política de backup e o prazo de expiração dessas cópias devem ser documentados separadamente.

## 3. Fluxo recomendado de exclusão

A exclusão deve ser um fluxo explícito e auditável, nunca um efeito colateral de editar o manifesto:

1. Usuário autenticado com permissão específica solicita exclusão e informa motivo.
2. Backend revalida oficina, OS, foto no manifesto e permissão; usuário comum não pode selecionar outra oficina.
3. Sistema verifica bloqueio legal, retenção obrigatória e existência de outra referência ativa ao mesmo objeto.
4. Solicitação vira estado pendente, com identificador idempotente e trilha de auditoria.
5. Uma segunda confirmação por perfil autorizado (ou política de dupla aprovação definida pela oficina) libera a execução.
6. Worker remove o objeto no R2 usando chave calculada no servidor, nunca uma chave arbitrária enviada pelo navegador.
7. Worker verifica o resultado; apenas então marca a referência como excluída e registra o resultado.
8. Falhas permanecem em fila de retry com limite, alerta e possibilidade de reconciliação. Não apagar metadados de auditoria.
9. O manifesto da OS recebe referência/tombstone de evidência removida, sem reutilizar o mesmo photoId para outra imagem.

## 4. Estados propostos

- active: evidência disponível e autorizada.
- deletion_requested: solicitação registrada; arquivo continua preservado.
- deletion_approved: aprovação concluída; aguarda worker.
- deletion_pending: remoção em processamento ou aguardando retry.
- deleted: remoção confirmada no storage; metadado mínimo de auditoria permanece.
- deletion_failed: falha após política de retry; requer reconciliação.
- legal_hold: exclusão bloqueada por obrigação ou disputa.

O estado deleted não deve ser definido apenas porque o endpoint recebeu a solicitação ou porque o objeto não apareceu em uma consulta eventual.

## 5. Retenção — decisão ainda necessária

Não definir dias de retenção por padrão no código. Antes de automatizar, o responsável pela oficina deve aprovar:
- prazo padrão por tipo de evidência/OS;
- eventos que iniciam a contagem (por exemplo, encerramento da OS);
- exceções por garantia, disputa, contrato ou obrigação legal;
- perfis que podem solicitar e aprovar exclusão;
- prazo de retenção dos logs e backups;
- processo para atender solicitações de titulares, quando aplicável.

A configuração futura deve ser explícita por oficina e versionada. Alterar a política não deve apagar retroativamente evidências sem avaliação e aprovação específicas.

## 6. Controles técnicos antes da implementação

- Criar armazenamento durável para pedidos e auditoria de exclusão; não usar apenas memória de função serverless.
- Garantir unicidade/idempotência da operação por oficina, OS e photoId.
- Criar worker/reconciliador para retry, verificação de existência e objetos órfãos.
- Aplicar menor privilégio à credencial R2; separar permissões de leitura, escrita e exclusão quando possível.
- Não expor endpoint de exclusão até existirem autorização específica, auditoria persistente, dupla confirmação e testes.
- Implementar testes de isolamento multi-oficina, repetição, falha do R2, legal hold, OS inexistente e foto fora do manifesto.
- Definir processo de exportação/recuperação antes de ativar política automática de retenção.

## 7. Critérios de aceite

- Usuário da oficina A não consegue solicitar, aprovar, consultar ou excluir evidência da oficina B.
- Solicitação não remove arquivo.
- Legal hold bloqueia exclusão.
- Retry é idempotente e limitado.
- Estado só muda para deleted após confirmação do storage.
- Auditoria permanece após remoção do objeto.
- Falhas de R2 não resultam em falso sucesso.
- Nenhuma exclusão automática ocorre enquanto o prazo de retenção não estiver aprovado.

## 8. Estado desta entrega

Esta documentação é apenas uma especificação. Nenhum endpoint de exclusão, rotina TTL, worker, alteração de banco, política de bucket ou remoção de objeto foi implementado/ativado nesta etapa. Nenhum prazo de retenção foi escolhido em nome da oficina.


## 9. Preparação de persistência — 2026-12-11

Foi adicionada a migração `migrations/20261211_oficia_photo_deletion_workflow.sql` para preparar duas tabelas duráveis:

- `heniza_photo_deletion_requests`: pedido, oficina, OS, foto, solicitante, motivo, estado, idempotência, aprovação, tentativas e bloqueio legal.
- `heniza_photo_deletion_audit`: eventos de solicitação, aprovação, cancelamento, legal hold e resultado do processamento.

A migração inclui índices por oficina/estado e por evidência, restrições de integridade e não define prazo de retenção.

**Estado:** arquivo SQL versionado na branch/PR, ainda não aplicado a nenhum banco. Não há endpoint de exclusão, worker, TTL, credencial R2 com permissão de exclusão nem operação de remoção ativa. A migração, por si só, não apaga nem altera fotografias existentes.

Commit da migração e hardening do estado legal hold: `ceb28c834a466caca27ae59017f5d4d078740eec`.

## 10. Próximos gates

1. Revisar a migração SQL e aplicar somente em ambiente Preview após autorização específica.
2. Implementar e testar funções de domínio para solicitar, aprovar, cancelar e bloquear por legal hold; manter a exclusão do objeto desativada inicialmente.
3. Implementar worker separado somente após testes de isolamento, idempotência, retry e auditoria.
4. Configurar credencial R2 de menor privilégio; habilitar permissão de exclusão apenas quando o fluxo estiver aprovado.
5. Definir retenção por oficina antes de qualquer TTL ou exclusão automática.


## 11. API de solicitação e aprovação — 11/12/2026

Foi implementado, ainda sem ativação em banco/produção:

- `api/photo-deletion.ts`: endpoint POST autenticado para solicitar, aprovar, cancelar e definir/liberar bloqueio legal.
- `api/_lib/photoDeletionStore.ts`: operações transacionais Postgres com registro de auditoria.
- A solicitação exige permissão `os:write`, OS da própria oficina e foto presente no manifesto persistido.
- Aprovação e gestão de legal hold exigem administrador.
- Cancelamento só pode ser feito pelo solicitante original enquanto o pedido ainda estiver em `deletion_requested`.
- Chave de idempotência é obrigatória, limitada por oficina e vinculada à mesma OS/foto; reutilização para outra evidência gera conflito.
- A API informa explicitamente `physicalDeletion: false`: não chama DeleteObject, não remove arquivos e não altera o manifesto da OS.

**Limites atuais:** o endpoint depende das duas tabelas da migração 2026-12-11, ainda não aplicada. Não há worker de remoção, agendamento, TTL nem credencial R2 com permissão de exclusão. O fluxo deve ser validado em Preview após aplicação autorizada da migração. A exclusão física permanece desativada.

Arquivos: `api/photo-deletion.ts`, `api/_lib/photoDeletionStore.ts`, `migrations/20261211_oficia_photo_deletion_workflow.sql`.


## 12. Hardening e paridade de execução — 11/12/2026

- Adicionado `tests/photoDeletionApi.test.ts` para verificar método HTTP, preflight OPTIONS e rejeição de requisição sem autenticação.
- O servidor local `server.ts` agora expõe a mesma rota `/api/photo-deletion` usada na Vercel.
- A aprovação exige administrador diferente do solicitante original (separação de funções).
- A exclusão física continua desativada.

CI do commit anterior `891d639` concluiu com sucesso: instalação, testes, TypeScript e build. As alterações posteriores (testes da API, rota local e separação de funções) aguardam execução própria de CI e Preview; não considerar validadas até novo resultado.

Nenhuma migração foi aplicada e nenhum dado/foto foi removido.
