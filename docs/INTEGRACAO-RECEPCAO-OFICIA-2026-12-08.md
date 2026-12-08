# Integração da recepção OficIA ao ServiceFlow HENIZA

Data: 2026-12-08  
Branch: `trindia/import-oficia-reception-2026-12-08`

## Entrega

- Adicionado `src/services/receptionImport.ts`, importador do envelope versionado `heniza-service-flow/1`.
- O painel `ServiceFlowPanel` agora oferece **Importar OS da recepção OficIA (.json)** quando não há uma OS ativa no painel.
- O importador valida versão, campos obrigatórios, etapa inicial, quilometragem, data e estrutura de observações.
- O ID da OS é preservado. Duplicidade local é rejeitada.
- Cliente, telefone, ano, combustível e condição de entrada são preservados em `stages.entrada.meta`; queixa fica em `stages.entrada.notes`.
- A OS entra em `entrada`, sem fotos. As exigências de evidência fotográfica e validação do ServiceFlow continuam ativas.

## Persistência

`saveCase` foi tornado assíncrono e agora aguarda `saveCaseLocal` e a gravação das fotos da etapa atual. A importação só retorna sucesso depois de a rotina de persistência terminar. O painel trata falhas de persistência para não deixar rejeições sem tratamento.

## Arquivos

- `src/services/receptionImport.ts`
- `src/components/ServiceFlowPanel.tsx`
- `src/services/serviceFlow.ts`

## Limitações / validação pendente

- A importação ocorre no navegador do HENIZA, selecionando o JSON exportado pela recepção; não há sincronização direta entre domínios nesta entrega.
- A verificação de duplicidade consulta os casos carregados pelo mecanismo legado `loadCases` (localStorage). Uma verificação transacional no IndexedDB deve ser adicionada antes de uso multiusuário.
- O código foi relido após os commits, mas não foi possível executar `npm run lint`, `npm run build` ou testes de navegador neste ambiente. Não declarar build aprovado.
- Nenhuma implantação foi feita. A branch `main` e produção permanecem inalteradas.

## Roteiro de teste antes de merge

1. Exportar pacote HENIZA de um atendimento de demonstração na recepção.
2. Abrir o painel ServiceFlow sem OS ativa e importar o JSON.
3. Conferir ID, placa, marca, modelo, km e queixa.
4. Confirmar cliente/telefone/ano/combustível/condição em `stages.entrada.meta`.
5. Tentar avançar sem fotos: o fluxo deve continuar bloqueado.
6. Importar o mesmo pacote novamente: deve rejeitar duplicidade.
7. Recarregar o navegador e confirmar que a OS foi preservada.
8. Executar lint/build e corrigir eventuais erros antes de abrir PR/merge.
