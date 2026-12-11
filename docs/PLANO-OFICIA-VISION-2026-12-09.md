# OficIA Vision — plano técnico e pesquisa inicial

**Data:** 2026-12-09  
**Status:** Checklist de 14 fotos integrado ao fluxo da OS em branch de revisão; OCR já está conectado ao fluxo de evidências, enquanto armazenamento compartilhado e vínculo multi-oficina ainda não foram habilitados.

## Objetivo

Construir uma camada de visão computacional para a operação da oficina, reaproveitando a aplicação HENIZA/OficIA e evitando dependência prematura de serviços pagos.

## MVP implementado nesta branch

- Checklist de 14 fotos padronizadas, integrado diretamente às etapas Entrada e Saída da OS (sem uma vistoria paralela):
  1. Diagonal dianteira esquerda
  2. Diagonal dianteira direita
  3. Diagonal traseira esquerda
  4. Diagonal traseira direita
  5. Bancos dianteiros
  6. Bancos traseiros
  7. Teto interno
  8. Hodômetro
  9. Porta-malas
  10. Estepe
  11. Pneu dianteiro esquerdo
  12. Pneu dianteiro direito
  13. Pneu traseiro esquerdo
  14. Pneu traseiro direito
- As mesmas 14 posições são obrigatórias na entrada e repetidas na saída; cada foto fica registrada na etapa correspondente da OS.
- Captura pela câmera traseira do celular e opção de escolher imagem.
- Redimensionamento e compressão JPEG no navegador.
- Persistência offline-first pelo armazenamento da OS (Dexie/outbox), com sincronização prevista pela API existente; o identificador da OS é a chave do conjunto de evidências.
- Contador de conclusão e pré-visualização.

### Limite conhecido do MVP

As fotos ficam somente no dispositivo e navegador em que foram capturadas. Ainda não há sincronização multiusuário, armazenamento de objetos na nuvem, vínculo com identificador definitivo de OS nem comparação automatizada entre entrada e saída. O aviso de limitação aparece na interface. Não usar como registro compartilhado de produção antes dessas integrações.

## Ferramentas candidatas

| Componente | Candidato | Uso | Observações |
|---|---|---|---|
| OCR geral | PaddleOCR | Ler texto em placas, hodômetro e documentos | Open source Apache-2.0; validar precisão em fotos reais brasileiras antes de produção |
| Reconhecimento de placa | OpenALPR | Detecção/leitura de placas | Licença AGPL-3.0; avaliar obrigações de distribuição e manutenção antes de adoção comercial |
| VIN/chassi | NHTSA vPIC | Decodificar VIN quando conhecido | API pública com cobertura orientada a fabricantes/mercado dos EUA; não substitui fonte nacional |
| Dados veiculares BR | Senatran | Consulta oficial quando houver credenciamento e base legal | Não presumir API pública irrestrita por placa |
| Banco | PostgreSQL existente | OS, metadados, usuários e permissões | Reutilizar infraestrutura atual após auditoria de esquema e isolamento multi-oficina |
| Arquivos | Cloudflare R2 ou storage compatível S3 | Fotografias comprimidas | Avaliar custo, região, política de retenção, URLs assinadas e exclusão por solicitação |
| Testes E2E | Playwright | Fluxos de recepção, captura, OS e permissões | Incorporar em CI |
| CI | GitHub Actions | Typecheck, build e testes | Aproveitar workflow existente |
| NFS-e | Emissor Nacional / APIs oficiais | Nota de serviço | Credenciamento e requisitos fiscais por município/regime |
| NF-e/NFC-e | Provedor homologado ou integração própria | Nota de peças | Não emitir até homologar certificado, autorização e retorno SEFAZ |

## Arquitetura alvo

1. **Captura:** interface móvel solicita a foto específica; registra usuário, oficina, OS, etapa e horário.
2. **Processamento no cliente:** reduzir resolução e remover metadados EXIF desnecessários; manter qualidade suficiente para evidência.
3. **Upload seguro:** enviar para storage privado com URL assinada e limite de tamanho/tipo; nunca tornar fotos públicas.
4. **Metadados:** persistir no PostgreSQL apenas referência do arquivo, hash, dimensões, tamanho, posição, etapa, autoria e timestamps.
5. **OCR:** extrair placa e hodômetro com campo de confiança e imagem de origem; exigir confirmação humana antes de usar dados no cadastro.
6. **Consulta veicular:** consultar fontes autorizadas; registrar fonte, horário, cobertura e campos efetivamente retornados. Não inferir chassi a partir da placa.
7. **Comparação:** parear a mesma posição entre entrada e saída; IA apenas sinaliza diferenças para revisão, não declara dano ou responsabilidade automaticamente.
8. **Auditoria:** trilha de acesso e alteração, segregação por oficina, política de retenção e fluxo de exclusão.

## Segurança e privacidade

- Fotos de veículos podem conter pessoas, documentos, endereços ou outros dados pessoais incidentais. Orientar enquadramento para evitar pessoas e documentos.
- Placa e chassi devem ser tratados como dados identificadores do veículo e protegidos no contexto da OS.
- A API deve validar autenticação, permissão, oficina proprietária da OS e associação do arquivo à OS.
- URLs de armazenamento devem ser privadas e temporárias.
- Não usar fotos para treinar modelos externos sem base legal, transparência e autorização adequada.
- OCR e visão computacional são sugestões; recepção confirma placa e mecânico valida leitura técnica.
- Retenção e exclusão devem seguir política definida pela oficina e obrigações legais.

## Critérios de aceite antes de produção

- Teste em Android e iOS, câmera traseira, galeria, permissões negadas, modo offline e retomada.
- 14/14 fotos por etapa, sem misturar veículos ou ordens diferentes.
- Entrada e saída persistidas e acessíveis somente à oficina autorizada.
- Upload retomável, limites de tamanho e tratamento de falha.
- OCR avaliado em conjunto representativo de fotos, com taxa de erro conhecida; nunca preencher silenciosamente baixa confiança.
- Testes multi-tenant com pelo menos duas oficinas.
- Auditoria de autorização, URLs privadas, backup, retenção e exclusão.
- CI verde e revisão antes de merge/deploy.

## Próxima sequência recomendada

1. Validar checklist no celular e ajustar ergonomia.
2. Definir identificador definitivo da OS e schema de metadados.
3. Selecionar storage privado e implementar upload seguro.
4. Integrar OCR à foto da placa e do hodômetro, reutilizando endpoint autenticado existente.
5. Criar fluxo de consulta veicular com fontes autorizadas e proveniência.
6. Implementar comparação de pares de fotos entrada/saída com revisão humana.
7. Só então habilitar piloto controlado em oficinas.

## Fontes oficiais / projetos

- PaddleOCR: https://github.com/PaddlePaddle/PaddleOCR
- OpenALPR: https://github.com/openalpr/openalpr
- NHTSA vPIC: https://vpic.nhtsa.dot.gov/api/
- Senatran / serviços oficiais: https://www.gov.br/transportes/pt-br/assuntos/transito
- Cloudflare R2: https://developers.cloudflare.com/r2/
- Playwright: https://playwright.dev/
- NFS-e Nacional: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/documentacao-atual

As ferramentas são candidatas pesquisadas, não integrações contratadas nem homologadas. Preços, limites, licenças e condições devem ser confirmados antes da adoção.
