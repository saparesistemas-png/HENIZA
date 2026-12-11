# OficIA — armazenamento privado de evidências fotográficas

**Data:** 11/12/2026  
**Status:** implementação em branch; ativação operacional depende de configuração de ambiente e teste autenticado.

## Arquitetura

- O navegador mantém a cópia offline em IndexedDB/OPFS.
- A outbox envia a evidência JPEG à API autenticada existente.
- A API confirma que a OS pertence à oficina do usuário e exige PostgreSQL ativo antes de aceitar upload compartilhado.
- A API grava o objeto em bucket privado do Cloudflare R2 por S3 API, sem URL pública.
- A chave do objeto usa hashes de oficina, OS e foto; identificadores brutos não são expostos no caminho do bucket.
- A resposta só contém `fileStored: true` depois da gravação bem-sucedida. Sem configuração, o endpoint responde 503 e a outbox não dá baixa na foto.
- A rota `PHOTO_DOWNLOAD_URL` verifica novamente a oficina/OS e emite URL GET assinada por 120 segundos.

## Variáveis de ambiente

Configurar apenas no ambiente **Preview** da Vercel para começar:

- `R2_ACCOUNT_ID` — identificador da conta Cloudflare.
- `R2_BUCKET_NAME` — bucket privado dedicado às evidências OficIA.
- `R2_ACCESS_KEY_ID` — chave de acesso S3 com permissão mínima necessária.
- `R2_SECRET_ACCESS_KEY` — segredo correspondente.
- `DATABASE_URL` ou uma das variáveis PostgreSQL já aceitas pelo projeto.
- `AUTH_SECRET` — segredo de autenticação já usado pela aplicação.

Nunca colocar valores dessas variáveis no repositório, em commits, issues, Notion ou conversa. Não habilitar domínio público, acesso anônimo ou listagem pública do bucket.

## Limites e comportamento

- Somente JPEG, mínimo 1 KB e máximo 3 MB por imagem.
- Apenas etapas reconhecidas da OS e evidências marcadas como validadas pelo fluxo.
- Upload exige OS persistida no PostgreSQL e pertencente à oficina autenticada.
- URL de leitura expira em 120 segundos (o servidor limita o prazo a 15 minutos); a interface permite solicitar outra URL quando a anterior expira.
- Falha de configuração ou de gravação mantém a foto na fila local para nova tentativa.
- O manifesto sincronizado da OS contém o identificador estável da foto, sem transportar o conteúdo binário.

## Endpoints

- `POST /api/sync`, tipo `PHOTO_UPLOAD`: grava JPEG no R2 privado.
- `POST /api/sync`, tipo `PHOTO_DOWNLOAD_URL`: retorna URL GET temporária para uma foto da OS autorizada.

## O que ainda não está concluído

1. Criar o bucket R2 privado e gerar chave S3 restrita ao bucket.
2. Configurar variáveis apenas no Preview Vercel e testar upload/read com conta autenticada.
3. Testar a tela de consulta da OS, que agora lista e reabre OS sincronizadas e carrega a imagem remota sob demanda por URL assinada. A implementação existe, mas ainda não foi validada com credenciais e objetos reais.
4. Testar isolamento entre duas oficinas, expiração da URL, falhas de rede e reenvio idempotente.
5. Definir política de retenção e exclusão, incluindo exclusão da OS e atendimento à solicitação do titular.
6. Somente depois de testes e autorização específica, repetir configuração no ambiente Production.

## Segurança e publicação

- Bucket deve permanecer privado; nenhum objeto tem URL pública.
- O backend não revela chaves nem caminhos internos.
- O acesso temporário é emitido somente após autenticação e verificação de vínculo OS/oficina.
- Nenhuma variável de ambiente foi criada ou alterada.
- Nenhum bucket foi criado, nenhum banco migrado e nenhum deploy de produção foi executado.
- PR #12 continua em rascunho e empilhada sobre as PRs anteriores.


## Referências oficiais

- [Cloudflare R2 — S3 compatibility](https://developers.cloudflare.com/r2/get-started/s3/)
- [Cloudflare R2 — presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- [Cloudflare R2 — upload objects](https://developers.cloudflare.com/r2/objects/upload-objects/)
