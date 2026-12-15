# Opinautos como fonte de referência da OficIA/OricIA

Pedido do Natan (2026-12-15): incluir o opinautos.com.br como fonte de aprendizado/consulta da OficIA, para todas as marcas, a partir da página de fusíveis do Hyundai Creta 2026.

## Limite legal verificado

Os Termos de Uso do Opinautos (atualizados em 18/03/2026, consultados em 2026-12-15) proíbem:

- usar software ou agentes automatizados ou scripts para gerar pesquisas, solicitações ou consultas automatizadas ao serviço, ou para extrair, coletar ou minerar dados dele (exceção condicional só para mecanismos de busca públicos, via robots.txt);
- copiar, reproduzir, distribuir, republicar, baixar, exibir ou transmitir qualquer parte do serviço/conteúdo, e explorar comercialmente o serviço ou o conteúdo exibido;
- acessar o serviço para construir site, produto ou serviço similar ou concorrente.

## Como ficou a integração (compatível com os termos)

- Nenhuma consulta automatizada, raspagem, cache de conteúdo ou reprodução do Opinautos.
- `api/_lib/opinautos.ts` só monta o endereço público da página do veículo/tema pelo padrão de URL do próprio site (ex.: `/hyundai/creta/info/fusiveis/2026`, `/{marca}/{modelo}/guias/lubrificacao`, `/{marca}/{modelo}` para manual/informações, `/{marca}/{modelo}/guias`), para qualquer marca/modelo informado ou citado no texto.
- No diagnóstico, a referência entra como primeiro item das fontes do laudo (`networkHits`/`networkSources`), rotulada "referência para consulta manual", com `consulted:false`.
- O prompt da IA recebe aviso explícito: o conteúdo NÃO foi lido; não atribuir valor/especificação/citação ao Opinautos; dado que depende do modelo deve ser conferido na página/manual em vez de inventado.
- No chat do OricIA, idem: referência em `meta.sources` e instrução de indicar a página sem afirmar que leu o conteúdo.

## Para consultar de verdade

Se um dia a HENIZA quiser leitura automática do conteúdo, o caminho é autorização/parceria escrita da REWISE/Opinautos ou fonte licenciada equivalente. Até lá, quem abre a página é o técnico.
