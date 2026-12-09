# Arquitetura funcional do OficIA — decisão de produto

**Data:** 09/12/2026  
**Status:** proposta de implementação aprovada para desenvolvimento em branch  
**Base:** `saparesistemas-png/HENIZA`, branch-base `main`, commit `58e96f0481a7e1bb627def4c224fb2fee33fb240`.

## 1. Princípio central

O OficIA é uma única plataforma operacional inteligente para oficinas de diferentes portes. Os setores existem como áreas funcionais do mesmo sistema; a quantidade de funcionários não determina quais recursos podem ser utilizados.

**Princípio do produto:** a oficina define o tamanho da equipe. A inteligência do OficIA assume a complexidade da operação.

A IA prepara, organiza, confere e distribui informações entre setores. Pessoas continuam responsáveis por validar diagnósticos, aprovar decisões técnicas, autorizar compromissos financeiros, compras, pagamentos e emissões fiscais.

## 2. Áreas funcionais

1. Recepção — clientes, veículos, agenda, entrada, fotos e abertura da Ordem de Serviço.
2. Mecânico — diagnóstico, testes, evidências, serviços, peças e conclusão técnica.
3. Estoque e peças — catálogo, aplicação, disponibilidade, reserva, compras, fornecedores e garantias.
4. Financeiro — orçamento, aprovação, contas a pagar/receber, pagamentos e documentos fiscais.
5. Gestão — fila operacional, prazos, produtividade, custos, margem e indicadores calculados de dados reais.
6. Administração — usuários, permissões, oficina/filiais, configurações, integrações, auditoria e backup.
7. Comunidade Técnica — discussões, casos técnicos, dicas, capacitação e mercado automotivo.

## 3. Perfis adaptáveis por porte

- Pequena: recepção e mecânico; IA prepara informações e tarefas dos demais setores.
- Média: equipe dividida entre recepção, mecânicos, estoque e financeiro; IA integra e reduz retrabalho.
- Grande: departamentos especializados, gestores e administração; IA coordena fluxos e pendências.

Uma pessoa pode acumular mais de uma função. As permissões são atribuídas por usuário e oficina, sem exigir contas separadas para cada setor.

## 4. Ordem de Serviço como núcleo

Cada atendimento possui uma OS única e rastreável, que conecta:

Cliente → veículo → entrada → diagnóstico → peças → orçamento → aprovação → execução → conferência → pagamento/documentos → entrega.

A informação deve ser registrada uma vez e reutilizada pelos setores autorizados. Cada alteração importante registra autor, data, origem e validação.

## 5. Central de Inteligência Operacional

A IA deve:
- Receber eventos da OS e dos módulos.
- Extrair e estruturar informações de texto, voz, fotos e documentos quando suportado.
- Preparar listas de peças, orçamentos, tarefas, alertas e indicadores.
- Identificar campos ausentes, conflitos e dados sem fonte.
- Encaminhar pendências para a pessoa responsável.
- Distinguir sugestão, dado observado, informação confirmada e ação executada.
- Registrar a origem e o nível de confiança das informações.

A IA não deve inventar dados do veículo, compatibilidade de peças, resultados de testes, diagnósticos, preços, pagamentos ou status fiscais. O mecânico valida conclusões técnicas. Compras, pagamentos, envio ao cliente e emissão fiscal obedecem às permissões e confirmações configuradas.

## 6. Integração TrindIA

- OficIA: operação e coordenação dos fluxos.
- OricIA: conhecimento técnico aprovado e documentação.
- PredicIA: análise estatística de histórico e tendências observadas, sem probabilidades não calibradas.
- Gestão: fornecedores, planos de ação, custos e indicadores.

## 7. Comunidade Técnica OficIA

A comunidade é uma área integrada, mas separada dos registros privados das oficinas.

MVP previsto:
- Publicar dúvidas, experiências e casos técnicos.
- Categorias por sistema, marca/modelo e assunto.
- Respostas, comentários, busca e marcação de solução útil.
- Perfil profissional e sinalização de profissional verificado, sem alegar certificação não comprovada.
- Moderação, denúncia e regras de convivência.
- Proteção contra publicação de placas, dados de clientes, documentos, contatos e outras informações pessoais.
- Consentimento explícito antes de reutilizar conteúdo público na base da OricIA.

Conteúdo comunitário é experiência compartilhada, não documentação oficial. A OricIA só poderá incorporar material após curadoria, verificação de fonte e registro de proveniência. Informações perigosas, procedimentos de alto risco e instruções de intervenção em sistemas de alta tensão exigem tratamento restritivo e encaminhamento a profissionais habilitados e documentação oficial.

## 8. Segurança e arquitetura de dados

- Login único e sessão compartilhada entre áreas.
- Controle de acesso por oficina, usuário, função e ação.
- Isolamento obrigatório entre oficinas na API e no banco.
- Dados financeiros e administrativos protegidos por permissões.
- Auditoria de alterações e ações sensíveis.
- Persistência multiusuário no servidor; armazenamento local é cache/offline, não fonte de verdade compartilhada.
- Sincronização idempotente, tratamento de conflitos e backup.
- Não usar fallback em memória como persistência de produção.
- Nenhuma credencial, segredo ou dado de cliente em código, logs públicos ou documentos.

## 9. Situação técnica observada na base em 09/12/2026

Já existem no repositório:
- Aplicação React/Vite com autenticação local e tentativa de sessão online.
- OficIA, OricIA, PredicIA e Gestão no workspace.
- Fluxo de OS e importação do pacote de recepção.
- Serviço e endpoint de feed em tempo real (`api/feed.ts`, `src/services/realtimeFeed.ts`, `src/components/RealtimeFeedPanel.tsx`).
- Camada Postgres opcional.

Pendências antes de considerar a operação multiusuário pronta:
- O feed atual usa fallback em memória quando Postgres não está configurado.
- A leitura do feed precisa aplicar isolamento de oficina no servidor; não se deve expor eventos de outras oficinas.
- A autenticação local e os perfis atuais não constituem, por si só, um sistema completo de autorização multi-tenant.
- O servidor local de desenvolvimento ainda precisa mapear as rotas que forem adicionadas.
- Gestão tem partes locais e ainda não deve ser anunciada como sincronizada entre dispositivos.
- A consulta por placa tem cobertura limitada; não prometer preenchimento universal.
- PDF de orçamento não é nota fiscal autorizada.

## 10. Sequência de implementação

### Fase A — fundação operacional
1. Auditar autenticação, sessão online, banco e sincronização.
2. Definir modelo de oficina, usuário, função e permissões.
3. Criar navegação central de setores sem duplicar autenticação.
4. Ligar os setores à mesma OS e criar painel de pendências da IA.
5. Proteger APIs e dados com isolamento por oficina.

### Fase B — comunidade segura
1. Corrigir isolamento, persistência e autenticação do feed.
2. Separar eventos operacionais privados de publicações comunitárias.
3. Criar API persistente para publicações, respostas, reações e denúncias.
4. Criar interface mobile-first de comunidade e busca.
5. Implementar moderação, privacidade e fluxo de curadoria da OricIA.

### Fase C — automação e crescimento
1. Automatizar preparação de estoque, orçamento e tarefas a partir da OS.
2. Adicionar entrada por voz e evidências multimodais com validação.
3. Aprovação de orçamento por link e acompanhamento do cliente.
4. Pós-venda, lembretes e recuperação de orçamentos.
5. Indicadores financeiros e operacionais baseados em dados persistidos.
6. Integração fiscal oficial conforme credenciamento e requisitos de cada oficina.

## 11. Critérios de aceite

- Uma pequena oficina consegue usar recepção e mecânico sem configurar seis equipes.
- Os demais setores recebem dados preparados pela IA sem redigitação.
- Uma sessão permite navegar entre setores; permissões são aplicadas no servidor, não apenas escondendo botões.
- Uma OS mantém histórico, autorias e estados coerentes em todos os setores.
- Uma oficina nunca consegue consultar dados privados de outra.
- Comunidade permite compartilhar experiências sem expor dados de clientes ou OS privadas.
- Nenhuma sugestão de IA aparece como fato confirmado sem fonte e validação.
- Recursos indisponíveis ou ainda não implementados são identificados como pendentes, sem simular sucesso.

## 12. Escopo desta branch

Esta branch registra a arquitetura e os critérios para implementação incremental. Não altera produção, DNS, domínios, banco, variáveis de ambiente ou credenciais. Nenhuma funcionalidade é considerada concluída apenas por estar descrita neste documento.


## 13. Hardening aplicado nesta etapa — 09/12/2026

- A assinatura JWT/HMAC não aceita mais segredo padrão, segredo derivado da chave Gemini ou fallback de demonstração. O login online exige `AUTH_SECRET` ou `HENIZA_AUTH_SECRET` com pelo menos 32 caracteres; sem isso, falha de forma fechada.
- O carregamento de usuários remotos não cria mais administrador padrão com senha conhecida. O administrador remoto só é carregado quando `HENIZA_ADMIN_EMAIL` e `HENIZA_ADMIN_PASSWORD` estão configurados; usuários adicionais vêm de `HENIZA_USERS_JSON`.
- A validação de assinatura usa comparação de tempo constante e valida estrutura, emissão e expiração do token.
- O endpoint de login não expõe mais mensagem interna de erro e retorna indisponibilidade quando a autenticação não está configurada.
- A API de conhecimento exige sessão válida. Usuários comuns consultam somente conteúdo aprovado e podem submeter conteúdo pendente; revisão e inclusão de fontes ficam restritas a administradores autenticados. A autoria vem do token, não do corpo enviado pelo navegador.
- Os endpoints de IA de chat e diagnóstico exigem sessão online válida.
- O logout limpa também a sessão/token online. O atalho com credenciais administrativas e o acesso rápido de demonstração foram removidos da interface.
- Os endpoints de orçamento, histórico e estoque que ainda eram respostas simuladas passaram a retornar HTTP 501 com indicação explícita de que nada foi gravado.

### Pendências de segurança antes de operação real

1. Confirmar configuração segura das variáveis de ambiente no projeto Vercel sem expor seus valores; especialmente `AUTH_SECRET`, `HENIZA_ADMIN_EMAIL`, `HENIZA_ADMIN_PASSWORD` e usuários remotos.
2. Substituir usuários em variáveis de ambiente por cadastro/aprovação persistidos em banco, com senha usando KDF apropriada (Argon2id/scrypt/PBKDF2), recuperação e revogação de sessão.
3. Implementar rate limiting persistente e proteção contra tentativas repetidas no login.
4. Completar RBAC no servidor para todas as APIs e retirar dependência de papéis armazenados no navegador.
5. Migrar solicitações de cadastro e painel administrativo atualmente locais para API/banco; não considerar o painel local uma administração multiusuário.
6. Validar isolamento multi-tenant em cada consulta e mutação de dados; feed em memória segue apenas fallback temporário, não persistência de produção.
7. Executar testes de integração com duas oficinas e usuários de papéis diferentes, incluindo tentativas de acesso cruzado.
8. CI concluído com sucesso no GitHub Actions run 48256111212 (type check e production build). O preview Vercel continua bloqueado por build-rate-limit; não foi feito upgrade.

**Status:** hardening inicial aplicado somente na branch desta PR. Não há merge, deploy de produção, alteração de domínio, banco ou variáveis de ambiente. A plataforma ainda não deve ser anunciada como multiusuário pronta.


### Complemento de isolamento e APIs — 09/12/2026

- A sincronização de OS agora exige token online em GET e POST. Usuários comuns só consultam e gravam na oficina vinculada ao token; administradores podem filtrar uma oficina ou consultar a visão global.
- O armazenamento de OS ganhou `workshop_id`, migração aditiva e índices por oficina. Registros antigos sem oficina atribuída ficam invisíveis para usuários comuns até classificação administrativa.
- A gravação impede que uma OS existente de outra oficina seja sobrescrita. Conflitos de propriedade retornam resposta genérica sem devolver o snapshot de outra oficina.
- A contagem e a listagem de OS respeitam o filtro de oficina. A deduplicação de sincronização inclui a oficina e só é marcada após gravação bem-sucedida.
- A API de OCR exige sessão online, restringe o tipo de imagem a PNG/JPEG/WebP e limita o tamanho do payload.
- Pedidos de aprovação exigem sessão online para criação, listagem e consulta por ID; listagem e consulta são filtradas por oficina. O acesso público de cliente permanece somente pelo token de aprovação, que agora é gerado criptograficamente com 256 bits.
- A página pública de aprovação passou a escapar corretamente caracteres HTML para impedir injeção de conteúdo. A decisão pelo link continua sendo uma capacidade pública intencional, protegida pelo token secreto e prazo de expiração.
- O cliente de diagnóstico agora envia o token online para a API protegida; o fluxo offline continua usando sua prévia local e fila de sincronização.
- Rotas públicas restantes (`/api/nhtsa`, `/api/obd`, consulta veicular e status) são consultas de referência sem acesso a OS privadas. Continuam pendentes rate limiting e auditoria operacional das integrações externas.

**Limites remanescentes:** o feed e a fila de idempotência ainda usam fallback em memória quando apropriado; o banco Postgres precisa estar configurado para persistência multi-instância. Hash de senha SHA-256 legado, cadastro local, administração local e rate limiting persistente ainda precisam ser substituídos antes da operação real.


## 24. Contas online persistentes e permissões por perfil — 09/12/2026

### Implementação na PR #9

- Cadastro online grava solicitações no PostgreSQL; não usa mais localStorage como fonte de verdade para novos cadastros.
- Login consulta contas persistidas e só emite sessão para contas aprovadas.
- Senhas de novas contas são derivadas com scrypt e salt aleatório; comparações usam tempo constante.
- Administrador inicial é provisionado a partir das variáveis existentes HENIZA_ADMIN_EMAIL / HENIZA_ADMIN_PASSWORD, mas a senha é gravada somente como hash scrypt no banco.
- Painel de gestão de acessos lista solicitações do servidor e permite aprovar, recusar, suspender e remover contas. Na aprovação, o administrador escolhe Técnico Especialista ou Operador de Oficina.
- O token assinado contém permissões calculadas no servidor. APIs de diagnóstico, OCR, OricIA/base técnica, feed operacional, sincronização de OS e aprovações verificam permissões no backend.
- Sessões novas duram uma hora. A suspensão de uma conta não revoga imediatamente tokens já emitidos; a validade residual máxima é de uma hora.
- Login tem rate limit persistente no PostgreSQL: até sete tentativas por combinação de IP e e-mail em janela de 15 minutos; o identificador persistido é hash SHA-256, não IP/e-mail em claro.
- Quatro handlers de autenticação foram consolidados em `api/auth.ts` com rewrites explícitos, mantendo o total de funções serverless de primeiro nível dentro do limite do plano atual.

### Migração de banco — não executada

Arquivo: `migrations/20261209_auth_accounts.sql`.

- Cria `heniza_users`, índice único por e-mail normalizado, índice de oficina/status e `heniza_auth_attempts`.
- A aplicação apenas verifica a presença dessas tabelas; não executa DDL automaticamente.
- **A migração ainda não foi aplicada ao banco.** Até aplicação autorizada, cadastro e login online falham de forma segura; a produção atual não foi alterada.
- Não foi feito backfill de contas locais antigas: senhas salvas em navegadores não são importadas para o servidor. O administrador inicial é criado no primeiro login após a migração, se as variáveis de produção estiverem válidas.

### Limites e testes restantes

- As permissões por perfil são uma primeira matriz operacional, não um RBAC configurável por usuário/setor. Técnico recebe diagnóstico e contribuição técnica; Operador recebe acesso operacional e de abertura de OS; Administrador tem acesso global.
- A interface ainda precisa oferecer administração granular de permissões e transferência controlada de usuários entre oficinas.
- A revogação imediata de sessões requer versão de sessão/token ou consulta persistente de status em cada API protegida.
- Não foi realizado teste integrado com duas oficinas reais nem teste autenticado em browser.
- Não aplicar a migração, mesclar a PR ou publicar até concluir CI e revisar o plano de migração e bootstrap administrativo.

**Estado de segurança:** nenhuma senha foi lida ou exibida; nenhum segredo foi alterado; nenhum SQL foi executado no banco.

- Cadastro também exige AUTH_SECRET válido; ambientes Preview/Development sem segredo não conseguem gravar solicitações, mesmo que tenham variáveis de banco configuradas. Isso evita que um preview sem autenticação escreva na base compartilhada.

- Validação GitHub Actions run 48284098717: type check e production build concluídos com sucesso para o último commit de código; commits posteriores foram somente documentação.
- Preview Vercel permanece indisponível por build-rate-limit. A PR continua em rascunho e sem merge.
