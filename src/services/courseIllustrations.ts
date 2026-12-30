/**
 * Ilustrações didáticas originais da HENIZA EDUCA.
 *
 * Cada seção recebe uma arte vetorial detalhada gerada em código (sem
 * imagem de terceiro), amarrada por courseId + slug da seção, com três
 * pontos numerados que ensinam o que olhar. A mesma arte aparece no
 * AVA e é rasterizada para entrar embutida na apostila em PDF.
 */

import { CULT_MOTIFS } from './courseIllustrationsCult';
import { MANUAL_MOTIFS } from './courseIllustrationsManual';
import { TECH_MOTIFS } from './courseIllustrationsTech';

export type CourseIllustrationSpec = {
  id: string;
  courseId: string;
  sectionIndex: number;
  sectionSlug: string;
  motif: string;
  title: string;
  caption: string;
  points: [string, string, string];
  family: string;
  /** Arte realista (foto/render 3D) em public/, quando a trilha tem
   *  padrão fotográfico próprio — IA Tech e Cult/Música, aprovadas pelo Tael
   *  em 2026-12-22. Sem image, vale a arte vetorial em código. */
  image?: string;
};

type Entry = [string, string, string, string, string, string];

/**
 * Ilustração por identidade (Onda 0): chave = courseId + slug do título
 * real da seção. Sem fallback por módulo/índice e sem arte genérica:
 * seção sem entrada falha alto (build: scripts/check-educa.ts; runtime:
 * erro nomeando curso e seção) em vez de repetir arte errada.
 * Para registrar: acrescente a entrada com o slug exato da seção e um
 * motivo existente em MOTIFS (ou crie o motivo). Renomear seção no
 * catálogo exige renomear a chave aqui — o check de build aponta.
 */
const ENTRIES: Record<string, Record<string, Entry>> = {
  'diagnostico-automotivo-essencial': {
    'recepcao-e-atendimento-entrada-que-protege': ['approval', 'Entrada registrada protege todo mundo', 'Placa, quilometragem, fotos e relato formam a prova de como o carro chegou.', 'Placa conferida', 'Foto do painel', 'Relato completo'],
    'triagem-e-diagnostico-do-relato-ao-plano-de-teste': ['verify', 'Do relato ao plano de teste', 'A triagem transforma sintoma e condição em testes ordenados, sem desmontar no escuro.', 'Sintoma', 'Condição', 'Teste que prova'],
    'eletrica-base-que-decide-diagnostico': ['circuit', 'Alimentação, massa e queda de tensão', 'O circuito só se prova trabalhando: tensão que some no caminho aponta cabo, conector ou massa.', 'Bateria', 'Queda no caminho', 'Retorno pela massa'],
    'scanner-e-injecao-com-metodo': ['scanner', 'Scanner orienta, medição decide', 'Código e parâmetro ao vivo indicam onde medir; nenhum código condena peça sozinho.', 'Código', 'Parâmetro ao vivo', 'Medição'],
    'freios-diagnostico-do-sistema': ['brakeproof', 'Freio se diagnostica por sintoma e medida', 'Ruído, vibração e pedal contam caminhos diferentes antes de qualquer troca.', 'Sintoma', 'Espessura medida', 'Fluido e vazamento'],
    'freios-servico-bem-feito-e-prova': ['brakeproof', 'Serviço de freio provado na entrega', 'Limpeza, torque, sangria e medição antiga × nova fecham o serviço com prova.', 'Medição antiga', 'Sangria correta', 'Pedal firme'],
    'suspensao-e-direcao-encontrar-o-defeito': ['suspensionproof', 'Ruído reproduzido, folga demonstrada', 'A condição do ruído e a demonstração da folga evitam trocar o conjunto inteiro.', 'Reproduzir ruído', 'Demonstrar folga', 'Comparar lados'],
    'suspensao-e-direcao-troca-e-entrega': ['suspensionproof', 'Troca, geometria e prova de rua', 'Depois da troca, alinhamento, volante centrado e teste registrado fazem parte do serviço.', 'Conjunto avaliado', 'Geometria conferida', 'Teste de rua'],
    'motor-e-cambio-nocoes-essenciais-sem-condenar-no-palpite': ['enginecheck', 'Motor e câmbio: testar antes de abrir', 'Compressão, pressão, fluido e sincronismo separam noção essencial de condenação cara.', 'Compressão', 'Pressão e fluido', 'Limite do teste'],
    'prova-da-peca-condenar-so-com-prova': ['verify', 'Suspeita só vira condenada com prova', 'Medição, foto ou teste descrito sustentam a troca; causa barata vem primeiro.', 'Causa barata', 'Prova registrada', 'Peça etiquetada'],
    'aprovacao-do-cliente-sem-desconfianca': ['approvalproof', 'Cliente aprova vendo a prova', 'Foto, medição, preço separado e destino da peça velha tiram a desconfiança da aprovação.', 'Prova anexada', 'Preço separado', 'Aprovação registrada'],
    'execucao-e-logistica-reversa-servico-e-destino-da-peca-velha': ['project', 'Execução por setores e destino certo', 'Cada setor aciona o próximo e a peça velha segue para devolução, crédito ou descarte correto.', 'Setor responsável', 'Peça rastreada', 'Destino correto'],
    'entrega-pos-venda-e-fechar-o-caso': ['handover', 'Entrega explicada e caso fechado', 'Causa real, garantia e pós-venda registrados alimentam a memória da oficina.', 'Causa real', 'Garantia clara', 'Pós-venda'],
    'video-e-marketing-prova-que-vende': ['audiovideo', 'Vídeo mostra a prova, sem expor o cliente', 'Gancho, medição e resultado em poucos segundos, com consentimento e placa escondida.', 'Consentimento', 'Prova no quadro', 'Chamada clara'],
    'administracao-financas-e-gestao-da-oficina': ['evaluation', 'Gestão com número revisado', 'Preço, caixa, estoque e retorno se leem juntos para a oficina não trabalhar no escuro.', 'Preço com margem', 'Fluxo de caixa', 'Retorno visível'],
    'comercial-e-juridico-garantia-agenda-e-negociacao': ['warranty', 'Garantia, agenda e negociação sem atrito', 'Prazo, garantia e preço combinados por escrito protegem cliente e oficina na hora do aperto.', 'Garantia escrita', 'Agenda realista', 'Negociação registrada'],
    'eletrica-moderna-e-injecao-flex-a-frota-de-hoje': ['flexcan', 'Frota moderna: flex, rede e alta tensão', 'Injeção flex, rede de módulos e híbrido pedem leitura de parâmetro e regra de parada antes da mão.', 'Combustível conferido', 'Rede de módulos', 'Alta tensão: não tocar'],
    'sistemas-e-operacao-freio-completo-motor-cambio-e-equipe': ['project', 'Sistema inteiro, equipe e operação', 'Freio completo, motor, câmbio e equipe funcionam como sistema: setor, prova e entrega encadeados.', 'Sistema completo', 'Equipe por setor', 'Operação encadeada'],
  },
  'musica-cult-da-ideia-ao-lancamento': {
    'da-ideia-a-semente-criar-sem-esperar-inspiracao': ['cena-ideia', 'A ideia se guarda cantando no celular', 'Semente gravada na hora, com caderno ao lado: criar começa registrando, não esperando inspiração.', 'Semente gravada', 'Motivo que volta', 'Caderno de ideias'],
    'melodia-e-harmonia-da-cancao': ['cena-melodia-harmonia', 'Melodia e harmonia conversando no piano', 'Motivo curto sobre a família do tom: a harmonia sustenta a emoção que a melodia desenha.', 'Motivo curto', 'Acorde da casa', 'Baixo que conta'],
    'letra-tema-hook-e-metrica': ['cena-letra', 'Hook escrito, letra que cabe na boca', 'Tema claro, refrão cantável e métrica conferida em voz alta antes de gravar.', 'Hook que gruda', 'Métrica natural', 'Revisão em voz alta'],
    'forma-e-energia-verso-pre-refrao-refrao-e-ponte': ['cena-forma', 'Forma é arquitetura de energia', 'Verso contido, pré que levanta, refrão que entrega e ponte que contrasta.', 'Verso contido', 'Refrão que entrega', 'Ponte de contraste'],
    'arranjo-humanizado-banda-nao-loop': ['cena-arranjo', 'Banda tocando junta, cada um com função', 'Base, harmonia, ritmo e cor em volta da voz: arranjo humano respira e varia.', 'Harmonia e cor', 'Ritmo e energia', 'Cama e textura'],
    'voz-interpretacao-e-gravacao': ['cena-voz', 'Voz perto do microfone, sala tratada', 'Interpretação com intenção, pop filter e retorno no fone: a palavra na frente.', 'Intenção na voz', 'Pop filter', 'Distância certa'],
    'producao-com-ferramenta-dirigir-nao-sortear': ['cena-producao', 'Dirigir a produção com ficha e tomada comparada', 'Ficha escrita, tomadas A/B e correção de uma variável por vez — sem promessa falsa.', 'Tomadas A/B', 'Escuta de referência', 'Ficha de produção'],
    'mix-e-master-acabamento-profissional': ['cena-mix', 'Mix equilibra, master entrega', 'Faders, EQ e loudness conferidos em caixa, fone e celular, sem esmagar a dinâmica.', 'Caixa de referência', 'Equilíbrio da voz', 'Faders com função'],
    'direitos-e-lancamento-sem-promessa-falsa': ['cena-direitos', 'Autoria assinada e crédito claro', 'Obra com dono, créditos completos e lançamento honesto pelos canais reais.', 'Obra registrada', 'Autoria clara', 'Assinatura e créditos'],
    'carreira-produto-preco-e-audiencia': ['cena-carreira', 'Palco pequeno, audiência de verdade', 'Produto claro, preço com conta e constância: carreira se constrói lançamento a lançamento.', 'Artista no palco', 'Produto entregue', 'Audiência que volta'],
  },
  'pintura-art-do-olhar-a-obra': {
    'olhar-e-desenho-ver-antes-de-pintar': ['cena-desenho', 'Ver formas grandes antes do detalhe', 'Contorno, proporção e espaço negativo organizam o desenho antes da tinta.', 'Forma grande', 'Proporção', 'Espaço negativo'],
    'materiais-baratos-e-seguranca-de-verdade': ['cena-materiais', 'Kit barato, segurança séria', 'Papel, tinta e pincel certos funcionam; solvente e pigmento pedem ventilação e descarte.', 'Kit essencial', 'Ventilação', 'Descarte seguro'],
    'cor-teoria-e-mistura-sem-desperdicio': ['cena-cor', 'Cor se mistura com intenção', 'Temperatura, complementares e paleta curta evitam lama e desperdício.', 'Temperatura', 'Complementar', 'Paleta curta'],
    'luz-sombra-e-valor-tonal': ['cena-valor', 'Valor tonal sustenta a pintura', 'Uma luz só cria sombra própria, sombra projetada e reflexo em escala legível.', 'Luz única', 'Escala de valor', 'Reflexo'],
    'composicao-onde-o-olho-entra-e-descansa': ['cena-composicao', 'Composição guia o olho', 'Ponto focal, respiro e ritmo decidem onde o olhar entra e onde descansa.', 'Ponto focal', 'Respiro', 'Ritmo visual'],
    'pincelada-e-textura-a-caligrafia-da-mao': ['cena-pincelada', 'Pincelada é caligrafia da mão', 'Carga, pressão, ângulo e direção criam textura, borda viva e impasto.', 'Carga certa', 'Pressão', 'Direção'],
    'aquarela-agua-transparencia-e-branco-reservado': ['cena-aquarela', 'Aquarela: água sob controle', 'Transparência, reserva do branco e camadas do claro ao escuro pedem planejamento.', 'Branco reservado', 'Água medida', 'Claro ao escuro'],
    'acrilica-camada-rapida-suporte-barato-obra-possivel': ['cena-acrilica', 'Acrílica em camadas rápidas', 'Cobertura, correção por cima e suporte bem preparado tornam a obra possível.', 'Camada seca', 'Correção por cima', 'Suporte preparado'],
    'oleo-nocoes-camadas-e-solvente-com-respeito': ['cena-oleo', 'Óleo com tempo e respeito ao solvente', 'Secagem lenta e gordo sobre magro pedem sessões, limpeza mínima e descarte seguro.', 'Gordo sobre magro', 'Sessões', 'Solvente mínimo'],
    'paisagem-e-natureza-morta-a-academia-do-olhar': ['cena-paisagem', 'Paisagem e natureza-morta por massas', 'Céu, distância e primeiro plano se resolvem em massas antes do detalhe.', 'Massas grandes', 'Distância', 'Primeiro plano'],
    'retrato-e-figura-tecnica-com-consentimento': ['cena-retrato', 'Retrato por massas, com consentimento', 'Proporção geral e luz constroem semelhança sem transformar modelo em objeto.', 'Massas da cabeça', 'Luz na pele', 'Consentimento'],
    'obra-pronta-assinatura-foto-preco-e-direitos': ['cena-obra-pronta', 'Obra pronta tem história e preço', 'Assinatura, ficha, fotografia fiel e direitos acompanham a pintura até a venda.', 'Assinatura', 'Foto fiel', 'Preço e direitos'],
  },
  'fotografia-art-do-olhar-ao-portfolio': {
    'olhar-e-composicao-ver-antes-de-disparar': ['visor-olhar', 'Ver antes de disparar', 'Assunto, ponto de vista, linhas e respiro decidem a foto antes do clique.', 'Assunto claro', 'Ponto de vista', 'Respiro'],
    'luz-direcao-qualidade-e-cor': ['visor-luz', 'Luz tem direção, qualidade e cor', 'Janela, sombra e rebatedor modelam o assunto sem gastar com equipamento.', 'Direção da luz', 'Sombra suave', 'Rebatedor'],
    'celular-e-camera-dominar-a-ferramenta': ['visor-camera', 'Celular e câmera sob seu comando', 'Foco, exposição e arquivo se dominam na ferramenta que você já tem.', 'Foco travado', 'Exposição', 'Arquivo certo'],
    'exposicao-e-foco-controle-fino': ['visor-exposicao', 'Abertura, velocidade e ISO juntos', 'O triângulo da exposição controla luz, movimento e profundidade de campo.', 'Abertura', 'Velocidade', 'ISO'],
    'retrato-direcao-e-consentimento': ['visor-retrato', 'Retrato dirigido sem constranger', 'Conversa, pose simples e consentimento fazem a pessoa aparecer de verdade.', 'Direção leve', 'Olhar natural', 'Consentimento'],
    'rua-e-documental-verdade-com-etica': ['visor-rua', 'Rua e documental com ética', 'Observar, esperar e montar série contam verdade sem explorar quem passa.', 'Observar', 'Esperar o momento', 'Série narrativa'],
    'produto-e-comercial-oficina-e-artesanato': ['visor-produto', 'Foto de produto que prova', 'Luz limpa, cor fiel e detalhe mostram estado da peça e textura do artesanato.', 'Luz limpa', 'Cor fiel', 'Detalhe provado'],
    'edicao-honesta-cor-e-arquivo': ['visor-edicao', 'Edição honesta e arquivo seguro', 'Corrigir sem enganar, organizar e fazer backup protegem cliente e fotógrafo.', 'Cor fiel', 'Backup', 'Sem engano'],
    'narrativa-e-portfolio-selecao-que-vende': ['visor-portfolio', 'Portfólio é seleção, não acúmulo', 'Cortar sem apego e ordenar a série mostra estilo e facilita a venda.', 'Seleção forte', 'Série ordenada', 'Apresentação leve'],
    'direitos-precificacao-e-venda': ['visor-direitos', 'Direito de imagem e preço com conta', 'Licença, contrato simples e entrega combinada evitam conflito depois da foto.', 'Licença clara', 'Contrato simples', 'Entrega combinada'],
  },
  'teoria-musical-cult-do-som-ao-arranjo': {
    'som-e-notas-a-materia-da-musica': ['cena-som', 'Ouvir o som como matéria', 'Altura, timbre, intensidade e duração separados pelo ouvido antes de qualquer símbolo.', 'Fonte do som', 'Ouvido atento', 'Nota que sobe'],
    'ritmo-e-compasso-o-tempo-desenhado': ['cena-ritmo', 'O tempo desenhado no corpo', 'Pulso, compasso e subdivisão sentidos na roda de percussão antes de contar no papel.', 'Tempo forte', 'Subdivisão na mão', 'Metrônomo confere'],
    'intervalos-distancia-que-se-canta': ['cena-intervalo', 'Intervalo é distância que se canta', 'Do dó ao sol e à oitava: a distância medida no piano e reconhecida pela voz.', 'Nota de partida', 'Distância cantada', 'Nota de chegada'],
    'escalas-mapas-de-clima': ['cena-escala', 'Escala é escada de clima', 'Grau a grau, com os passos curtos no lugar certo, até pousar na oitava.', 'Tônica, o chão', 'Passos curtos', 'Oitava, a chegada'],
    'acordes-e-campo-harmonico': ['cena-campo', 'A família de acordes do tom', 'Sete casas, três maiores em destaque: quem mora no tom não harmoniza no chute.', 'Grau I, a casa', 'Grau IV, o caminho', 'Grau V, a tensão'],
    'cadencias-e-funcoes-a-harmonia-anda': ['cena-cadencia', 'A harmonia anda e chega em casa', 'Repouso, caminho e tensão conduzindo a frase até a porta da resolução.', 'Repouso', 'Tensão', 'Resolução'],
    'melodia-contorno-frase-e-motivo': ['cena-melodia-teoria', 'Melodia respira em frases', 'Contorno, motivo, pergunta e resposta e um clímax guardado para o lugar certo.', 'Motivo que fixa', 'Clímax guardado', 'Frase que responde'],
    'leitura-e-partitura-essencial': ['cena-leitura', 'Partitura e cifra são mapa', 'Pauta na estante e cifra no quadro: registrar a ideia e comunicar com a banda.', 'Nota na pauta', 'Cifra completa', 'Instrumento em uso'],
    'ouvido-ditado-e-reconhecimento': ['cena-ditado', 'Ditado com método, camada a camada', 'Pulso, ritmo, graus e baixo ouvidos em camadas e conferidos cantando.', 'Fonte do trecho', 'Ouvido treinado', 'Escrita conferida'],
    'harmonia-brasileira-e-arranjo-no-sonora': ['cena-harmonia-br', 'Harmonia brasileira vira arranjo', 'Samba, bossa, sertanejo, gospel e blues com levada própria e ficha de arranjo.', 'Harmonia no violão', 'Voz protagonista', 'Levada da bateria'],
  },
  'bordado-art-do-risco-a-peca': {
    'materiais-e-preparo-tecido-linha-agulha-e-bastidor': ['bastidor-materiais', 'Tecido tenso, trama e centro marcados', 'Bastidor com tecido de trama regular, meadas e agulha certa; a lupa mostra a trama e o caminho do primeiro ponto.', 'Tecido firme no aro', 'Trama na lupa', 'Meada e agulha certas'],
    'risco-e-desenho-transferencia-e-desenho-original': ['bastidor-risco', 'Risco seu transferido sem manchar', 'Desenho original simples vira linha tracejada no tecido; a lupa mostra o contorno esperando o ponto.', 'Risco no tecido', 'Linha-guia na lupa', 'Desenho original no papel'],
    'pontos-essenciais-i-alinhavo-atras-haste-e-margarida': ['bastidor-pontos1', 'Caule, flor e contorno no bastidor', 'Haste desenha o caule, margarida abre a flor e a lupa amplia o caminho do ponto atrás, voltando ao ponto anterior.', 'Flor em margarida', 'Caminho do ponto atrás', 'Meada da pétala'],
    'pontos-essenciais-ii-cheio-no-frances-festone-e-aplicacao': ['bastidor-pontos2', 'Superfície, relevo e borda em festonê', 'Ponto cheio preenche, nó francês levanta o centro e festonê fecha a borda; a lupa mostra o nó assentado.', 'Flor preenchida', 'Nó francês na lupa', 'Festonê na borda'],
    'bordado-livre-composicao-textura-e-preenchimento': ['bastidor-livre', 'Composição com foco, respiro e textura', 'Motivo principal com respiro ao redor e detalhe pequeno; a lupa compara cheio liso, nó e alinhavo espaçado.', 'Ponto focal', 'Texturas na lupa', 'Detalhe e respiro'],
    'ponto-cruz-grade-contagem-e-avesso': ['bastidor-pontocruz', 'Grade contada, cruzes no mesmo sentido', 'Motivo em X sobre a grade contável, centro marcado; a lupa mostra a mesma perna por cima e o avesso sem travessia.', 'Motivo na grade', 'X e avesso na lupa', 'Meada do motivo'],
    'cor-e-linha-paleta-degrade-e-metragem': ['bastidor-cor', 'Degradê por faixas, paleta curta', 'Pétala que escurece tom a tom com meadas anotadas; a lupa mostra a fileira de transição misturando os fios.', 'Degradê na pétala', 'Transição na lupa', 'Paleta de meadas'],
    'acabamento-avesso-lavagem-bastidor-moldura-e-forro': ['bastidor-acabamento', 'Frente pronta, avesso limpo, margem virada', 'Peça centralizada no bastidor, avesso conferido ao lado e a lupa mostrando a margem franzida atrás do aro.', 'Frente centralizada', 'Margem virada na lupa', 'Avesso conferido'],
    'pecas-vendaveis-e-fotografia-da-peca': ['bastidor-vendavel', 'Peça repetível fotografada com verdade', 'Bastidor pronto diante do celular, sem filtro que mude a cor; a lupa mostra o detalhe que a foto precisa provar.', 'Peça no bastidor', 'Detalhe do ponto na lupa', 'Foto fiel no celular'],
    'precificacao-encomenda-e-direitos': ['bastidor-preco', 'Preço com conta e risco autoral', 'Peça com etiqueta, caderno de motivos próprios e a lupa na ficha onde material, tempo e margem entram na conta.', 'Peça precificada', 'Ficha e conta na lupa', 'Etiqueta e caderno'],
  },
  'croche-art-do-fio-a-peca': {
    'materiais-fios-agulhas-e-tensao': ['croche-materiais', 'Novelo, agulha e amostra medida', 'Rótulo lido, gancho certo e amostra com régua: a tensão decide o tamanho antes da peça existir.', 'Novelo e rótulo', 'Amostra medida', 'Agulha com gancho'],
    'pontos-base-correntinha-baixo-meio-alto-e-alto': ['croche-pontos', 'Altura de cada ponto base', 'Correntinha, baixo, meio alto e alto lado a lado, com o gráfico de símbolos traduzindo cada fileira.', 'Fileiras e alturas', 'Símbolos do gráfico', 'Novelo e fio de trabalho'],
    'leitura-de-receita-e-grafico': ['croche-receita', 'Gráfico legível, carreira marcada', 'Símbolos grandes lidos passo a passo com marcador de carreira, e o square nascendo do desenho.', 'Gráfico com símbolos', 'Square do gráfico', 'Agulha no ponto certo'],
    'aumentos-e-diminuicoes-a-forma': ['croche-forma', 'Aumento abre o disco, diminuição fecha a esfera', 'Aumentos distribuídos mantêm o círculo plano; diminuições fecham a esfera sem buraco.', 'Disco com aumentos', 'Esfera fechando', 'Gráfico da forma'],
    'pecas-planas-quadrado-toalha-e-borda': ['croche-planas', 'Square em carreiras, junção alinhada', 'Quadrado da vovó carreira a carreira, cantos certos e junção que assenta a peça plana.', 'Square principal', 'Square vizinho', 'Junção entre peças'],
    'pecas-circulares-anel-disco-e-tubo': ['croche-circulares', 'Disco plano e tubo que sobe reto', 'Anel mágico e conta de aumentos fazem o disco; parede reta sem aumento vira cesto.', 'Disco plano', 'Boca do tubo', 'Gráfico do círculo'],
    'amigurumi-esfera-enchimento-e-montagem-segura': ['croche-amigurumi', 'Esfera, olhos travados e enchimento na medida', 'Cabeça em ponto baixo espiral, olhos simétricos de segurança e enchimento esperando a montagem firme.', 'Olhos e focinho', 'Enchimento na medida', 'Novelo da peça'],
    'acabamento-arremate-bloqueio-costura-forro-e-ziper': ['croche-acabamento', 'Bloqueio na medida, ponta escondida', 'Square alfinetado na tábua até assentar, agulha de tapeçaria escondendo a ponta e zíper no forro.', 'Peça bloqueada', 'Ponta escondida', 'Zíper e forro'],
    'cor-fio-e-tamanho-troca-metragem-e-escala': ['croche-cor', 'Troca de cor limpa, lote conferido', 'Listras com troca no ponto certo, novelos do mesmo lote e gráfico da sequência de cores.', 'Listras da peça', 'Novelo da próxima cor', 'Troca de cor no ponto'],
    'precificacao-encomenda-e-fotografia-da-peca': ['croche-preco', 'Foto fiel e preço com conta', 'Square fotografado sem filtro que engane, etiqueta com preço que cobre fio, tempo e margem.', 'Peça pronta', 'Foto no celular', 'Etiqueta de preço'],
  },
  'ia-tech-comecando-sem-mito': {
    'o-que-e-ia-sem-mito': ['tela-rede-padrao', 'IA reconhece padrão, não tem vontade', 'Modelo é programa treinado em exemplos, não robô com desejo próprio.', 'Programa', 'Padrão', 'Sem vontade'],
    'como-os-modelos-aprendem': ['tela-treino-tokens', 'Aprender por exemplo tem limite', 'Dados de treino ensinam padrão; prever o próximo pedaço também produz erro confiante.', 'Exemplos', 'Padrão aprendido', 'Erro confiante'],
    'prompts-que-funcionam': ['tela-prompt-estruturado', 'Pedido claro recebe resposta útil', 'Tarefa, contexto, formato e exemplo transformam conversa vaga em trabalho.', 'Tarefa', 'Contexto', 'Formato'],
    'ia-no-trabalho-e-na-oficina': ['tela-oficina-rascunho', 'IA ajuda no expediente, prova manda na oficina', 'Organizar e escrever são seguros; diagnóstico continua hipótese até o teste provar.', 'Organizar', 'Escrever rascunho', 'Provar antes'],
    'texto-e-imagem': ['tela-texto-imagem', 'Texto e imagem com sua voz', 'Descrever bem e conferir detalhe evita entregar autoria e verdade à máquina.', 'Sua voz', 'Descrição clara', 'Detalhe conferido'],
    'audio-e-video': ['tela-audio-legenda', 'Áudio e vídeo também precisam de verdade', 'Transcrição, legenda e roteiro ajudam; rosto e voz falsos exigem cuidado.', 'Transcrição', 'Legenda', 'Cuidado com falso'],
    'dados-privacidade-e-lgpd': ['tela-privacidade-dado', 'Nem tudo pode ser colado numa IA', 'Dado pessoal, segredo e documento de cliente pedem consentimento e minimização.', 'Dado pessoal', 'Consentimento', 'Minimizar'],
    'erros-alucinacao-e-verificacao': ['tela-alucinacao-fonte', 'Alucinação é erro bonito', 'Separar fato, opinião e sugestão e conferir fonte antes de usar.', 'Fato', 'Fonte', 'Teste pequeno'],
    'automacao-agentes-e-ferramentas-gratuitas': ['tela-agente-aprovacao', 'Agente executa etapas, você aprova', 'Automação boa tem escopo, limite, custo visível e botão de parar.', 'Escopo', 'Aprovação humana', 'Limite de custo'],
    'etica-direitos-e-projeto-final': ['tela-projeto-etica', 'Projeto final com ética e direito', 'Autoria, viés e transparência acompanham a entrega feita por você com IA.', 'Autoria', 'Viés vigiado', 'Transparência'],
  },
  'ia-tech-do-prompt-ao-projeto': {
    'prompts-avancados-instrucao-profissional': ['tela-prompt-profissional', 'Prompt profissional tem estrutura', 'Papel, contexto, tarefa, formato e exemplos reduzem chute e retrabalho.', 'Papel e contexto', 'Tarefa e formato', 'Exemplos'],
    'avaliacao-qualidade-com-regua': ['tela-rubrica-notas', 'Qualidade se mede com régua', 'Critério, rubrica e casos de teste mostram se a nova versão melhorou mesmo.', 'Critério', 'Casos de teste', 'Comparação honesta'],
    'dados-a-materia-prima-da-resposta': ['tela-dados-limpeza', 'Dado ruim produz resposta ruim', 'Limpeza, atualidade, consentimento e viés decidem a matéria-prima da IA.', 'Limpeza', 'Atualidade', 'Consentimento'],
    'rag-e-bases-de-conhecimento': ['tela-rag-fonte', 'RAG responde com fonte buscada', 'Documento vira pedaço indexado; busca semântica traz trecho para responder citando.', 'Pedaços', 'Busca semântica', 'Fonte citada'],
    'agentes-e-ferramentas': ['tela-agente-ferramentas', 'Agente planeja, age, observa e corrige', 'Ferramenta sem escopo vira risco; aprovação humana e parada fazem parte do desenho.', 'Plano', 'Ferramenta', 'Parada segura'],
    'automacao-com-apis-sem-expor-segredo': ['tela-api-payload', 'API sem expor segredo', 'Requisição, JSON, autenticação, fila e repetição segura sustentam automação confiável.', 'Requisição', 'Segredo protegido', 'Erro tratado'],
    'modelos-abertos-e-fechados': ['tela-modelos-comparacao', 'Aberto ou fechado é decisão de projeto', 'Controle, privacidade, custo, idioma e latência mudam a escolha por tarefa.', 'Controle', 'Custo', 'Idioma e latência'],
    'custo-limites-e-gpu': ['tela-custo-tokens', 'A conta da IA aparece no token e na GPU', 'Cache, limite, VRAM e quantização evitam comprar errado e gastar sem ver.', 'Token', 'Cache', 'VRAM'],
    'seguranca-lgpd-e-guardrails': ['tela-guardrail-filtro', 'Guardrail protege entrada, saída e ação', 'LGPD, injeção de prompt e validação mantêm o sistema sob controle.', 'Finalidade', 'Filtro de entrada', 'Saída validada'],
    'projeto-aplicado-escopo-teste-e-entrega': ['tela-projeto-entrega', 'Projeto aplicado entrega e continua vivo', 'Escopo honesto, protótipo, teste, custo medido e manutenção fecham o ciclo.', 'Escopo', 'Teste', 'Manutenção'],
  },
  'ia-tech-arquitetura-e-governanca': {
    'arquitetura-de-sistemas-de-ia': ['tela-arquitetura-camadas', 'Sistema de IA é maior que o modelo', 'Camadas, contratos, estado, filas e idempotência sustentam uso real.', 'Camadas', 'Contratos', 'Filas e estado'],
    'avaliacao-e-observabilidade': ['tela-evals-trace', 'Eval e observabilidade enxergam regressão', 'Conjunto de casos, traces, métricas e custo por tarefa mostram piora silenciosa.', 'Casos', 'Traces', 'Custo por tarefa'],
    'fine-tuning-e-lora-nocoes-e-criterio': ['tela-lora-adapter', 'Ajustar modelo só quando compensa', 'LoRA muda comportamento; prompt, RAG ou regra muitas vezes resolvem antes.', 'Adapter', 'Critério', 'Alternativa simples'],
    'rag-avancado': ['tela-rag-avancado', 'RAG avançado busca, filtra e reordena', 'Metadados, busca híbrida e reranking entregam fonte melhor para responder.', 'Metadados', 'Busca híbrida', 'Reranking'],
    'agentes-multi-etapa': ['tela-multiagente-estado', 'Agentes orquestrados com limite', 'Planejamento, ferramentas, estado e recuperação de falha precisam de fronteira clara.', 'Orquestrador', 'Estado', 'Recuperação'],
    'guardrails-seguranca-e-red-team-defensivo': ['tela-redteam-defesa', 'Guardrail e red team defensivo', 'Testar ataque autorizado revela buraco antes do usuário mal-intencionado.', 'Entrada filtrada', 'Ação limitada', 'Teste autorizado'],
    'mlops-custo-e-gpu': ['tela-mlops-versoes', 'MLOps versiona, implanta e volta atrás', 'Rollback, latência, GPU e custo fazem parte da arquitetura, não do improviso.', 'Versão', 'Rollback', 'Dimensionamento'],
    'dados-sinteticos-e-direitos': ['tela-sintetico-proveniencia', 'Dado sintético com proveniência', 'Utilidade, licença, privacidade e marcação clara evitam contaminar a base real.', 'Marcado sintético', 'Licença', 'Proveniência'],
    'produto-de-ia': ['tela-produto-confianca', 'Produto de IA precisa de confiança', 'Métrica de valor, experiência honesta, preço e suporte sustentam adoção.', 'Valor medido', 'Confiança', 'Suporte'],
    'governanca-risco-e-projeto-final': ['tela-governanca-mapa', 'Governança transforma risco em responsabilidade', 'Risco mapeado, dono definido e projeto final arquitetural fecham a escada.', 'Risco', 'Responsável', 'Projeto final'],
  },
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': {
    'o-portao-chegada-acessibilidade-e-recepcao': ['clinicgate', 'Do portão à espera, sem barreira e sem exposição', 'Caminho sinalizado, acesso livre e recepção discreta abrem a jornada da clínica.', 'Acesso livre', 'Recepção discreta', 'Espera acolhedora'],
    'agenda-o-coracao-operacional-da-clinica': ['clinicagenda', 'Agenda com tempo real de limpeza e registro', 'Vaga que inclui preparo, troca e margem não atrasa nem atropela a segurança.', 'Tempo real', 'Limpeza na grade', 'Margem de imprevisto'],
    'triagem-anamnese-e-consentimento': ['clinictriage', 'Anamnese e consentimento antes de tocar', 'Perguntar, registrar e explicar risco e alternativa decidem se pode atender.', 'Anamnese completa', 'Sinal de alerta', 'Consentimento entendido'],
    'prontuario-lgpd-e-fotos': ['clinicrecord', 'Prontuário completo, foto protegida', 'Lote, parâmetro e evolução registrados; imagem clínica fora da rede social.', 'Registro na hora', 'Foto com autorização', 'Acesso controlado'],
    'avaliacao-e-plano-sem-promessa-de-resultado': ['clinicplan', 'Plano por etapas, sem promessa de resultado', 'Objetivo, custo, intervalo e critério de parada alinham expectativa com verdade.', 'Avaliação honesta', 'Etapas e custo', 'Reavaliação'],
    'salas-e-fluxo-limpo-sujo': ['clinicflow', 'Sala com fluxo limpo e sujo separados', 'Material limpo protegido, usado saindo sem cruzar e resíduo no lugar certo.', 'Área limpa', 'Caminho do usado', 'Resíduo identificado'],
    'biosseguranca-e-epi': ['clinicbio', 'Mãos higienizadas e EPI pelo risco', 'Barreira certa para cada tarefa, trocada a cada cliente sem passear pela clínica.', 'Higiene das mãos', 'EPI pelo risco', 'Descarte correto'],
    'limpeza-desinfeccao-e-esterilizacao': ['clinicsterile', 'Do instrumental sujo ao pacote estéril provado', 'Limpeza, embalagem, indicador e registro fecham o ciclo sem atalho.', 'Limpeza primeiro', 'Indicador no pacote', 'Registro do ciclo'],
    'estoque-validade-e-rastreabilidade': ['clinicstock', 'Estoque com validade, lote e rastreio', 'Receber conferindo, girar pelo vencimento e responder qual lote foi usado em quem.', 'Validade conferida', 'Giro do estoque', 'Lote rastreável'],
    'equipamentos-manutencao-e-calibracao': ['clinicdevice', 'Equipamento mantido, calibrado e com dono', 'Manual, manutenção preventiva e interdição de defeito protegem a dose certa.', 'Manual e inventário', 'Calibração em dia', 'Defeito interditado'],
    'equipe-escopos-e-responsabilidade-tecnica': ['clinicteam', 'Equipe dentro do escopo, responsabilidade presente', 'Quem pode fazer o quê, com formação conferida e supervisão de verdade.', 'Matriz de escopos', 'Responsável técnico', 'Competência observada'],
    'precificacao-caixa-e-contratos': ['clinicmoney', 'Preço com conta aberta e contrato claro', 'Custo completo, margem sobre o preço e pacote com saldo registrado.', 'Custo completo', 'Margem certa', 'Contrato sem letra miúda'],
    'marketing-etico-e-antes-e-depois': ['clinicmarketing', 'Marketing ético, antes-e-depois autorizado', 'Processo e limite divulgados sem promessa, imagem só com autorização específica.', 'Sem promessa', 'Imagem autorizada', 'Comparação honesta'],
    'intercorrencias-emergencia-e-notificacao': ['clinicemergency', 'Intercorrência reconhecida cedo e conduzida', 'Interromper, proteger, acionar, registrar e acompanhar até resolver.', 'Parar e proteger', 'Emergência acionada', 'Registro e acompanhamento'],
    'pos-atendimento-e-retorno': ['clinicafter', 'Pós-atendimento que continua em casa', 'Orientação escrita, sinais de alerta e retorno programado pelo plano.', 'Orientação escrita', 'Sinal de alerta', 'Retorno e reavaliação'],
    'residuos-de-saude-do-recipiente-a-coleta': ['clinicwaste', 'Resíduo segregado do recipiente à coleta', 'Perfurocortante rígido, químico fora do ralo e coleta com comprovante: o lixo sério.', 'Segregar na origem', 'Recipiente rígido', 'Coleta comprovada'],
    'licencas-vigilancia-e-normas': ['cliniclicense', 'Licença vigente conferida na fonte oficial', 'Mapa de licenças, calendário de renovação e fiscalização recebida sem pânico.', 'Mapa de licenças', 'Validade em dia', 'Fonte oficial'],
    'indicadores-e-auditoria-interna': ['clinicindicators', 'Indicadores e auditoria fecham o ciclo', 'Segurança, agenda, retorno e caixa revisados; correção por risco, do portão ao lixo.', 'Painel revisado', 'Auditoria com evidência', 'Correção por risco'],
    'financeiro-tributario-com-numero-anexo-preco-e-equilibrio': ['clinicfinance', 'Anexo, preço e ponto de equilíbrio', 'Regime tributário conferido na fonte, preço que cobre custo completo e equilíbrio que mostra quantos atendimentos pagam o mês.', 'Anexo conferido', 'Preço com custo completo', 'Equilíbrio do mês'],
    'protocolos-de-vida-perfurocortante-intercorrencia-e-kit': ['clinicprotocol', 'Protocolo de vida: perfurocortante e kit pronto', 'Acidente com perfurocortante, intercorrência e kit de emergência têm passo escrito, dono e revisão — antes de acontecer.', 'Passo escrito', 'Kit conferido', 'Dono do protocolo'],
    'quando-nao-vender-fontes-e-limites-do-curso': ['clinicnosell', 'Quando não vender também é gestão', 'Contraindicação, expectativa impossível e limite do curso pedem recusa honesta, fonte citada e encaminhamento certo.', 'Recusa honesta', 'Fonte citada', 'Limite respeitado'],
  },
  'violao-cult-da-madeira-ao-som': {
    'a-madeira-que-canta': ['violao-01', 'O tampo é a voz do violão', 'Madeiras do tampo, fundo e laterais decidem projeção, brilho e resposta antes da primeira nota.', 'Tampo que vibra', 'Fundo e laterais', 'Maciço ou laminado'],
    'anatomia-do-violao': ['violao-02', 'Da cabeça ao cavalete', 'Cada peça tem papel no som: conhecer o mapa evita regulagem errada e diagnóstico no palpite.', 'Escala e trastes', 'Boca e tampo', 'Cavalete e rastilho'],
    'nylon-ou-aco': ['violao-03', 'Nylon e aço são dois violões', 'Estrutura, tensão e som diferentes: encordoar errado empena o instrumento.', 'Estrutura certa', 'Tensão certa', 'Som de cada um'],
    'encordoamentos': ['violao-04', 'Material e calibre na mão', 'Nylon, carbono e aço mudam timbre, tensão e cansaço: escolha pelo violão e pelo repertório.', 'Material do jogo', 'Calibre e tensão', 'Escolha com critério'],
    'trocar-as-cordas': ['violao-05', 'Trocar sem medo, uma por vez', 'Troca segura mantém a tensão do braço e assenta a corda nova sem desafinar a cada minuto.', 'Uma corda por vez', 'Assentar e afinar', 'Corda morta'],
    'afinacao-viva': ['violao-06', 'Afinação que o curso escuta', 'Diapasão, harmônicos e laboratório corda a corda: ouvido relativo se treina ouvindo.', 'Diapasão e ouvido', 'Harmônicos', 'Corda a corda'],
    'manutencao-e-guarda': ['violao-07', 'Guardar bem é tocar melhor', 'Limpeza, umidade e ação certa preservam o som; trastejo persistente é hora do luthier.', 'Umidade sob controle', 'Ação e trastejo', 'Hora do luthier'],
    'postura-e-mao-que-nao-doi': ['violao-08', 'Postura que não dói', 'Apoio firme sem travar o corpo e mão perto do traste com a força certa.', 'Apoio do violão', 'Mão perto do traste', 'Força sem apertar'],
    'primeiros-acordes-sonoros': ['violao-09', 'Acorde que soa inteiro', 'Em, Am, C, G e D ouvidos corda por corda e trocados sem parar o pulso.', 'Corda por corda', 'Troca sem parar', 'Pulso contínuo'],
    'ritmos-brasileiros': ['violao-10', 'A mão direita brasileira', 'Samba, bossa, baião, xote, sertanejo e MPB sem endurecer o pulso.', 'Samba e bossa', 'Baião e xote', 'Levada que respira'],
    'pestana-sem-trauma-e-dedilhado': ['violao-11', 'Pestana sem trauma', 'F e Bm com força progressiva e dedilhado de MPB com dedos independentes.', 'Pestana progressiva', 'Dedos independentes', 'Dedilhado que respira'],
    'sua-primeira-musica-inteira-som-seu': ['violao-12', 'Sua primeira música inteira', 'Cifra, ouvido e gravação com critério fecham o curso tocando de verdade.', 'Cifra e ouvido', 'Gravação honesta', 'Próximo passo'],
  },
  'cavaquinho-cult-da-madeira-a-roda': {
    'a-madeira-que-estala': ['cavaco-01', 'Madeira que corta a roda', 'Tampo de pinho ou cedro, fundo e laterais: o brilho que atravessa a roda nasce aqui.', 'Tampo brilhante', 'Fundo e laterais', 'Maciço ou laminado'],
    'anatomia-do-cavaquinho': ['cavaco-02', 'Mapa do cavaquinho', 'Cabeça, escala, boca e cavalete — e por que cavaco não é ukulele nem banjo.', 'Tarraxas e pestana', 'Escala e trastes', 'Boca e cavalete'],
    'afinacao-d-g-b-d': ['cavaco-03', 'Sol nas cordas soltas', 'D-G-B-D forma Sol maior aberto; a alternativa do choro muda o desenho com critério.', 'Ré-Sol-Si-Ré', 'Sol aberto', 'Alternativa do choro'],
    'encordoamentos': ['cavaco-04', 'Aço certo para a roda', 'Calibre, tensão e revestimento decidem brilho, conforto e vida útil das cordas.', 'Calibre e tensão', 'Revestimento', 'Escolha pela roda'],
    'trocar-as-cordas': ['cavaco-05', 'Trocar sem arrebentar', 'Troca segura sem marcar o instrumento e corda nova assentada antes da roda.', 'Troca segura', 'Assentar corda nova', 'Corda morta'],
    'afinacao-viva-manutencao': ['cavaco-06', 'Afinar e cuidar do cavaco', 'Laboratório corda a corda, limpeza, umidade e a hora certa do luthier.', 'Afinar corda a corda', 'Limpeza e umidade', 'Ação e trastejo'],
    'postura-palheta-e-pulso-solto': ['cavaco-07', 'Palheta curta, pulso solto', 'Postura sem travar ombro e movimento baixo-cima que nunca para.', 'Segurar sem travar', 'Palheta curta', 'Pulso contínuo'],
    'primeiros-acordes-sonoros': ['cavaco-08', 'A primeira roda', 'G, Em, C e D7 soando inteiros e trocados sem parar a mão direita.', 'Sol aberto', 'Troca sem parar', 'Mão direita viva'],
    'palhetada-que-nao-para': ['cavaco-09', 'Palhetada é percussão', 'Acento, abafado e antecipação no teleco-teco com pulso mensurável.', 'Acento certo', 'Abafado e antecipação', 'Metrônomo progressivo'],
    'levadas-de-samba-e-pagode': ['cavaco-10', 'Levadas que sustentam a roda', 'Samba de roda, partido alto, pagode e samba-rock lidos na grade de semicolcheias.', 'Samba de roda', 'Partido alto', 'Grade de acentos'],
    'harmonia-do-samba': ['cavaco-11', 'Harmonia por função', 'Campo harmônico, II-V-I e inversões no braço, transpondo sem decoreba de shape.', 'Campo harmônico', 'II-V-I na roda', 'Transpor com ouvido'],
    'sua-primeira-roda-inteira': ['cavaco-12', 'Sua primeira roda inteira', 'Cifra, levada de ouvido e gravação com critério para entrar na roda de verdade.', 'Levada de ouvido', 'Entrar na roda', 'Próximos caminhos'],
  },
  'piano-cult-da-madeira-ao-som': {
    'a-madeira-que-canta': ['piano-01', 'Tampo, quadro e cordas sob tensão', 'Madeira, feltro e metal trabalhando juntos: é daí que nasce o timbre do piano.', 'Tampo harmônico', 'Quadro de ferro', 'Cordas sob tensão'],
    'anatomia-do-piano': ['piano-02', 'A máquina de tocar', 'Teclas, martelos, abafadores e pedais: o caminho completo do dedo ao som.', 'Martelos e abafadores', 'Pedais com função', 'Caminho do som'],
    'acustico-digital-ou-teclado': ['piano-03', 'Acústico, digital ou teclado', '88 teclas, ação de martelo e custo total: critério de compra sem arrependimento.', 'Ação pesada', 'Espaço e som', 'Custo de verdade'],
    'afinacao-e-manutencao': ['piano-04', 'Manutenção sem mito', 'Umidade, afinação periódica e o que nunca fazer sozinho no piano acústico.', 'Umidade sob controle', 'Quando afinar', 'Hora do técnico'],
    'postura-e-toque': ['piano-05', 'Toque sem bater', 'Banqueta, pulso que respira e peso do braço para dinâmica de verdade.', 'Banqueta e distância', 'Pulso solto', 'Peso do braço'],
    'o-teclado-inteiro': ['piano-06', 'O mapa das teclas pretas', 'Oitavas e grupos de duas e três pretas: encontrar qualquer nota sem olhar.', 'Grupos de pretas', 'Oitavas', 'Saltos sem olhar'],
    'acordes-sonoros': ['piano-07', 'Tríades que soam', 'Acordes maiores e menores, inversões e mão esquerda por função.', 'Cor da tríade', 'Inversões suaves', 'Baixo por função'],
    'pauta-sem-medo': ['piano-08', 'Pauta ouvindo primeiro', 'Clave de sol e de fá lidas pelo som antes do nome, sem pânico na vertical.', 'Clave de sol', 'Clave de fá', 'Leitura na vertical'],
    'duas-maos-sem-travar': ['piano-09', 'Duas mãos sem travar', 'Separar, alternar, segurar-e-mover e juntar devagar com pulso firme.', 'Separar e alternar', 'Segurar-e-mover', 'Juntar devagar'],
    'ritmos-brasileiros': ['piano-10', 'Brasil no piano', 'Samba, bossa, baião, xote e valsa com mão esquerda que dança.', 'Samba e bossa', 'Baião e xote', 'Valsa que gira'],
    'harmonia-viva': ['piano-11', 'Harmonia viva no teclado', 'Campo harmônico, II-V-I e rearmonização simples com critério e ouvido.', 'Campo harmônico', 'II-V-I', 'Rearmonizar com ouvido'],
    'primeira-musica-inteira': ['piano-12', 'Primeira música inteira', 'Repertório brasileiro do começo ao fim, gravado e avaliado com critério.', 'Música inteira', 'Gravação honesta', 'Apresentar sem medo'],
  },
  'viola-caipira-cult-da-madeira-ao-som': {
    'a-madeira-que-canta': ['viola-01', 'A viola que chora e corta', 'História, madeiras, tampo e cinco pares: por que a viola tem essa voz.', 'Madeiras nobres', 'Tampo e caixa', 'Cinco pares'],
    'anatomia-e-mapa-da-viola': ['viola-02', 'Mapa da viola caipira', 'Cabeça, tarraxas, escala, boca e cavalete — e os nomes tradicionais dos pares.', 'Dez tarraxas', 'Escala e trastes', 'Nomes dos pares'],
    'as-afinacoes-do-brasil': ['viola-03', 'Todas as afinações num curso só', 'Cebolão, rio abaixo, boiadeira, natural e paraguaçu ouvidas e escolhidas com critério.', 'Cebolão Ré e Mi', 'Rio abaixo e boiadeira', 'Migrar sem zerar'],
    'encordoamentos-e-tensao': ['viola-04', 'Tensão por afinação', 'Calibre certo para cada afinação: corda que estoura é escolha errada, não azar.', 'Calibre por afinação', 'Tensão e voz', 'Jogo certo'],
    'trocar-as-dez-cordas': ['viola-05', 'Dez cordas sem medo', 'Troca par a par, assentamento paciente e par morto reconhecido pelo ouvido.', 'Par a par', 'Assentar dez cordas', 'Par morto'],
    'afinacao-viva': ['viola-06', 'O curso escuta corda a corda', 'Afinação viva na afinação escolhida, manutenção, umidade e hora do luthier.', 'Uníssono e oitavado', 'Corda a corda', 'Guarda e umidade'],
    'postura-mao-direita-e-dedeira': ['viola-07', 'Dedeira que faz o par cantar', 'Postura solta e ataque de dedeira ou unha que acorda os cinco pares.', 'Postura sem travar', 'Dedeira e unha', 'Ataque limpo'],
    'primeiros-acordes-sonoros': ['viola-08', 'Função antes do shape', 'Acordes abertos entendidos por função em cada afinação, trocados sem parar.', 'Tônica aberta', 'Baixo que conta', 'Troca sem parar'],
    'ritmos-da-viola': ['viola-09', 'Ritmos da moda', 'Guarânia, moda, pagode de viola e cururu sustentando a história cantada.', 'Guarânia e moda', 'Pagode de viola', 'Cururu de roda'],
    'ponteado-que-conversa': ['viola-10', 'Ponteado que conversa', 'Contracanto, hammer-on e pull-off: a viola respondendo à voz.', 'Ponteio e resposta', 'Contracanto', 'Fraseado sem atropelar'],
    'harmonia-da-moda': ['viola-11', 'Harmonia da moda', 'Mapa harmônico vivo no braço e transposição para a sua voz migrando de afinação.', 'Mapa vivo', 'Campo harmônico', 'Transpor pra voz'],
    'primeira-moda-inteira': ['viola-12', 'Primeira moda inteira', 'Moda montada do começo ao fim, gravada e apresentada na roda com critério.', 'Moda inteira', 'Gravação honesta', 'Roda de verdade'],
  },
};

const FAMILY: Record<string, string> = {
  'diagnostico-automotivo-essencial': 'oficina',
  'mecanica-eletrica-oficia': 'oficina',
  'gestao-operacao-oficia': 'oficina',
  'musica-cult-da-ideia-ao-lancamento': 'musica',
  'teoria-musical-cult-do-som-ao-arranjo': 'teoria',
  'pintura-art-do-olhar-a-obra': 'pintura',
  'fotografia-art-do-olhar-ao-portfolio': 'foto',
  'bordado-art-do-risco-a-peca': 'bordado',
  'croche-art-do-fio-a-peca': 'croche',
  'gestao-clinicas-estetica-sante-do-portao-ao-lixo': 'sante',
  'violao-cult-da-madeira-ao-som': 'violao',
  'cavaquinho-cult-da-madeira-a-roda': 'cavaco',
  'piano-cult-da-madeira-ao-som': 'piano',
  'viola-caipira-cult-da-madeira-ao-som': 'viola',
};

export const sectionSlug = (sectionTitle: string): string =>
  sectionTitle.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Trilha Mecânica e Elétrica: mesmas seções técnicas do curso completo,
// mesma arte por identidade da seção.
ENTRIES['mecanica-eletrica-oficia'] = Object.fromEntries(
  ['triagem-e-diagnostico-do-relato-ao-plano-de-teste','eletrica-base-que-decide-diagnostico','scanner-e-injecao-com-metodo','freios-diagnostico-do-sistema','freios-servico-bem-feito-e-prova','suspensao-e-direcao-encontrar-o-defeito','suspensao-e-direcao-troca-e-entrega','motor-e-cambio-nocoes-essenciais-sem-condenar-no-palpite','prova-da-peca-condenar-so-com-prova','eletrica-moderna-e-injecao-flex-a-frota-de-hoje','sistemas-e-operacao-freio-completo-motor-cambio-e-equipe']
    .map((slug) => [slug, ENTRIES['diagnostico-automotivo-essencial'][slug]]),
);

// Trilha Gestão sem a parte técnica: mesmas seções de recepção, aprovação,
// execução, entrega, vídeo, finanças e comercial do curso completo, mesma
// arte por identidade da seção. Sem isto, o AVA do administrador (que vê
// todos os cursos) quebrava na tela de erro ao montar a lista.
ENTRIES['gestao-operacao-oficia'] = Object.fromEntries(
  ['recepcao-e-atendimento-entrada-que-protege','aprovacao-do-cliente-sem-desconfianca','execucao-e-logistica-reversa-servico-e-destino-da-peca-velha','entrega-pos-venda-e-fechar-o-caso','video-e-marketing-prova-que-vende','administracao-financas-e-gestao-da-oficina','comercial-e-juridico-garantia-agenda-e-negociacao']
    .map((slug) => [slug, ENTRIES['diagnostico-automotivo-essencial'][slug]]),
);

export function illustrationForSection(
  courseId: string, sectionTitle: string, sectionIndex: number,
): CourseIllustrationSpec {
  const slug = sectionSlug(sectionTitle);
  const entry = ENTRIES[courseId]?.[slug];
  if (!entry) {
    throw new Error(
      `Ilustração não registrada para a seção "${sectionTitle}" (${courseId} · ${slug}). `
      + 'Registre a entrada em courseIllustrations.ts — arte errada repetida não é opção.',
    );
  }
  const family = FAMILY[courseId] || (courseId.startsWith('ia-') ? 'ia' : 'educa');
  return {
    id: `ilustracao-${courseId}-${slug}`,
    courseId, sectionIndex, sectionSlug: slug, motif: entry[0], title: entry[1], caption: entry[2],
    points: [entry[3], entry[4], entry[5]], family,
    // IA Tech e Cult/Música têm identidade própria realista/render 3D
    // (não seguem o padrão de oficina do OficIA): arte fotográfica por
    // seção. Cult = "O H é o instrumento" (aprovado pelo Tael 2026-12-22).
    ...(family === 'ia' ? { image: `/cursos/ia/${entry[0]}.svg` } : {}),
    ...(['musica', 'teoria', 'violao', 'cavaco', 'piano', 'viola'].includes(family)
      ? { image: `/cursos/cult/${entry[0]}.svg` } : {}),
  };
}

/** Identidades registradas (para o check de build conferir cobertura). */
export const illustrationSectionSlugs = (courseId: string): string[] =>
  Object.keys(ENTRIES[courseId] || {});
export const illustrationCourseIds = (): string[] => Object.keys(ENTRIES);

type Palette = {
  bg1: string; bg2: string; accent: string; accent2: string;
  gold: string; cream: string; ink: string; panel: string;
};

const PALETTES: Record<string, Palette> = {
  oficina: { bg1: '#07130c', bg2: '#10251a', accent: '#00e065', accent2: '#00c2ff', gold: '#ffc53d', cream: '#f4fff6', ink: '#07130c', panel: '#0d2016' },
  musica: { bg1: '#1d0724', bg2: '#3b0f45', accent: '#f05bd6', accent2: '#8b5cf6', gold: '#ffd166', cream: '#fff7ff', ink: '#24082e', panel: '#2b1038' },
  teoria: { bg1: '#120a2e', bg2: '#25145c', accent: '#a78bfa', accent2: '#22d3ee', gold: '#ffd166', cream: '#f7f3ff', ink: '#170b38', panel: '#1d1145' },
  pintura: { bg1: '#241106', bg2: '#4a2410', accent: '#fb923c', accent2: '#2dd4bf', gold: '#fde68a', cream: '#fff8ec', ink: '#2b1608', panel: '#351b0d' },
  foto: { bg1: '#07131f', bg2: '#12314a', accent: '#38bdf8', accent2: '#f59e0b', gold: '#fde68a', cream: '#f4fbff', ink: '#081826', panel: '#0d2438' },
  bordado: { bg1: '#2a0f1d', bg2: '#4c1d35', accent: '#fb7185', accent2: '#34d399', gold: '#fde68a', cream: '#fff7f2', ink: '#35101f', panel: '#3b1729' },
  croche: { bg1: '#211006', bg2: '#47220f', accent: '#fb923c', accent2: '#2dd4bf', gold: '#fde68a', cream: '#fff8ec', ink: '#2b1608', panel: '#351b0d' },
  ia: { bg1: '#04140f', bg2: '#0b2b24', accent: '#00e065', accent2: '#00c2ff', gold: '#c4b5fd', cream: '#f2fff8', ink: '#04140f', panel: '#0a211b' },
  violao: { bg1: '#140b04', bg2: '#2e1a08', accent: '#00e065', accent2: '#22d3ee', gold: '#ffc53d', cream: '#fff7e8', ink: '#140b04', panel: '#241204' },
  cavaco: { bg1: '#1d0724', bg2: '#3b0f45', accent: '#f05bd6', accent2: '#00e065', gold: '#ffd166', cream: '#fff7ff', ink: '#24082e', panel: '#2b1038' },
  piano: { bg1: '#0a0618', bg2: '#1c1038', accent: '#22d3ee', accent2: '#f05bd6', gold: '#ffd166', cream: '#f7f3ff', ink: '#120a2e', panel: '#170b38' },
  viola: { bg1: '#170d03', bg2: '#33200a', accent: '#00e065', accent2: '#22d3ee', gold: '#ffb03a', cream: '#fff4e0', ink: '#170d03', panel: '#281806' },
  sante: { bg1: '#04211d', bg2: '#0a3d36', accent: '#2dd4bf', accent2: '#f472b6', gold: '#fde68a', cream: '#f0fdfa', ink: '#04211d', panel: '#08302a' },
  educa: { bg1: '#07130c', bg2: '#17301f', accent: '#00e065', accent2: '#ffd166', gold: '#ffd166', cream: '#f7fff8', ink: '#07130c', panel: '#0d2016' },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v: number) => Math.round(v * 10) / 10;

function rr(x: number, y: number, w: number, h: number, r: number, fill: string, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" ${extra}/>`;
}
function circ(cx: number, cy: number, r: number, fill: string, extra = '') {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
}
function ell(cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') {
  return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
}
function line(x1: number, y1: number, x2: number, y2: number, stroke: string, w = 4, extra = '') {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${n(w)}" stroke-linecap="round" ${extra}/>`;
}
function path(d: string, fill: string, extra = '') {
  return `<path d="${d}" fill="${fill}" ${extra}/>`;
}
function strokePath(d: string, stroke: string, w = 5, extra = '') {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}
function text(x: number, y: number, s: string, size = 20, fill = '#fff', weight = 700, anchor = 'middle') {
  return `<text x="${n(x)}" y="${n(y)}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
}
function note(x: number, y: number, s: number, fill: string, flip = false) {
  const dir = flip ? -1 : 1;
  return `<g>${ell(x, y, 24 * s, 16 * s, fill, `transform="rotate(-18 ${n(x)} ${n(y)})"`)}`
    + line(x + 21 * s * dir, y - 4 * s, x + 21 * s * dir, y - 92 * s, fill, 7 * s)
    + path(`M ${n(x + 21 * s * dir)} ${n(y - 92 * s)} C ${n(x + 58 * s * dir)} ${n(y - 82 * s)} ${n(x + 58 * s * dir)} ${n(y - 48 * s)} ${n(x + 24 * s * dir)} ${n(y - 38 * s)} C ${n(x + 42 * s * dir)} ${n(y - 58 * s)} ${n(x + 40 * s * dir)} ${n(y - 72 * s)} ${n(x + 21 * s * dir)} ${n(y - 76 * s)} Z`, fill)
    + ell(x - 7 * s, y - 5 * s, 8 * s, 4 * s, '#ffffff', 'opacity=".55"') + '</g>';
}
function staff(y: number, p: Palette, x1 = 120, x2 = 840) {
  return [0, 1, 2, 3, 4].map((i) => line(x1, y + i * 18, x2, y + i * 18, p.cream, 2, 'opacity=".48"')).join('');
}
function waveform(x: number, y: number, w: number, h: number, p: Palette, bars = 28) {
  let out = '';
  for (let i = 0; i < bars; i++) {
    const t = i / (bars - 1);
    const bh = h * (0.22 + 0.78 * Math.abs(Math.sin(t * 9.5) * Math.cos(t * 4.2)));
    out += rr(x + t * w, y - bh / 2, Math.max(4, w / bars * 0.48), bh, 4, i % 5 === 0 ? p.gold : p.accent, 'opacity=".92"');
  }
  return out;
}
function panel(x: number, y: number, w: number, h: number, p: Palette, fill = '') {
  return rr(x + 10, y + 14, w, h, 28, '#000000', 'opacity=".28"')
    + rr(x, y, w, h, 28, fill || p.panel, `stroke="${p.accent}" stroke-opacity=".45" stroke-width="2"`);
}
function documentArt(x: number, y: number, w: number, h: number, p: Palette, title: string) {
  let lines = '';
  for (let i = 0; i < 6; i++) lines += rr(x + 34, y + 92 + i * 34, w - 68 - (i % 3) * 34, 11, 6, i === 1 ? p.accent : p.cream, `opacity="${i === 1 ? '.9' : '.34'}"`);
  return panel(x, y, w, h, p, p.cream)
    + path(`M ${x + w - 58} ${y} L ${x + w} ${y + 58} L ${x + w - 58} ${y + 58} Z`, p.accent, 'opacity=".8"')
    + text(x + 34, y + 52, title, 25, p.ink, 900, 'start') + lines;
}
function phone(x: number, y: number, w: number, h: number, p: Palette) {
  return rr(x + 8, y + 12, w, h, 34, '#000', 'opacity=".3"')
    + rr(x, y, w, h, 34, '#101820', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="3"`)
    + rr(x + 14, y + 18, w - 28, h - 48, 22, p.panel)
    + circ(x + w / 2, y + h - 15, 5, p.cream, 'opacity=".7"');
}
function shield(cx: number, cy: number, s: number, p: Palette, symbol = 'check') {
  const d = `M ${cx} ${cy - 105 * s} C ${cx + 48 * s} ${cy - 82 * s} ${cx + 82 * s} ${cy - 76 * s} ${cx + 96 * s} ${cy - 78 * s} L ${cx + 88 * s} ${cy + 28 * s} C ${cx + 80 * s} ${cy + 82 * s} ${cx + 42 * s} ${cy + 108 * s} ${cx} ${cy + 122 * s} C ${cx - 42 * s} ${cy + 108 * s} ${cx - 80 * s} ${cy + 82 * s} ${cx - 88 * s} ${cy + 28 * s} L ${cx - 96 * s} ${cy - 78 * s} C ${cx - 82 * s} ${cy - 76 * s} ${cx - 48 * s} ${cy - 82 * s} ${cx} ${cy - 105 * s} Z`;
  const inner = symbol === 'lock'
    ? rr(cx - 34 * s, cy - 8 * s, 68 * s, 58 * s, 12 * s, p.cream)
      + strokePath(`M ${cx - 25 * s} ${cy - 8 * s} V ${cy - 34 * s} A ${25 * s} ${25 * s} 0 0 1 ${cx + 25 * s} ${cy - 34 * s} V ${cy - 8 * s}`, p.cream, 11 * s)
      + circ(cx, cy + 20 * s, 8 * s, p.ink)
    : strokePath(`M ${cx - 42 * s} ${cy + 2 * s} L ${cx - 12 * s} ${cy + 34 * s} L ${cx + 48 * s} ${cy - 38 * s}`, p.cream, 15 * s);
  return path(d, p.accent, 'opacity=".94"') + path(d, 'none', `stroke="${p.cream}" stroke-opacity=".65" stroke-width="${4 * s}" transform="translate(0 0) scale(.92) translate(${cx * 0.087} ${cy * 0.087})"`) + inner;
}
function magnifier(cx: number, cy: number, r: number, p: Palette) {
  return circ(cx, cy, r, '#ffffff', 'opacity=".16"')
    + circ(cx, cy, r, 'none', `stroke="${p.gold}" stroke-width="14"`)
    + line(cx + r * 0.72, cy + r * 0.72, cx + r * 1.45, cy + r * 1.45, p.gold, 24)
    + strokePath(`M ${cx - r * 0.45} ${cy - r * 0.48} A ${r * 0.72} ${r * 0.72} 0 0 1 ${cx + r * 0.25} ${cy - r * 0.68}`, '#fff', 8, 'opacity=".75"');
}
function flower(cx: number, cy: number, s: number, petal: string, center: string) {
  let out = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    out += ell(cx + Math.cos(a) * 42 * s, cy + Math.sin(a) * 42 * s, 34 * s, 20 * s, petal,
      `transform="rotate(${n(a * 180 / Math.PI)} ${n(cx + Math.cos(a) * 42 * s)} ${n(cy + Math.sin(a) * 42 * s)})" opacity=".94"`);
  }
  return out + circ(cx, cy, 27 * s, center) + circ(cx - 8 * s, cy - 8 * s, 7 * s, '#fff', 'opacity=".55"');
}
function leaf(x: number, y: number, s: number, fill: string, rot = -35) {
  return path(`M ${x} ${y} C ${x + 55 * s} ${y - 48 * s} ${x + 105 * s} ${y - 42 * s} ${x + 128 * s} ${y} C ${x + 88 * s} ${y + 42 * s} ${x + 38 * s} ${y + 42 * s} ${x} ${y} Z`, fill,
    `transform="rotate(${rot} ${x} ${y})" opacity=".94"`)
    + strokePath(`M ${x + 8 * s} ${y} C ${x + 48 * s} ${y - 10 * s} ${x + 88 * s} ${y - 8 * s} ${x + 120 * s} ${y}`, '#ffffff', 3 * s,
      `transform="rotate(${rot} ${x} ${y})" opacity=".5"`);
}
function yarnBall(cx: number, cy: number, r: number, fill: string, lineColor: string) {
  let out = circ(cx + 7, cy + 10, r, '#000', 'opacity=".25"') + circ(cx, cy, r, fill);
  for (let i = -3; i <= 3; i++) {
    out += strokePath(`M ${cx - r * 0.92} ${cy + i * r * 0.24} C ${cx - r * 0.3} ${cy + i * r * 0.24 - r * 0.34} ${cx + r * 0.35} ${cy + i * r * 0.24 + r * 0.34} ${cx + r * 0.92} ${cy + i * r * 0.2}`, lineColor, Math.max(3, r * 0.055), 'opacity=".62"');
    out += strokePath(`M ${cx + i * r * 0.24} ${cy - r * 0.92} C ${cx + i * r * 0.24 - r * 0.3} ${cy - r * 0.25} ${cx + i * r * 0.24 + r * 0.3} ${cy + r * 0.35} ${cx + i * r * 0.2} ${cy + r * 0.92}`, lineColor, Math.max(2.5, r * 0.045), 'opacity=".42"');
  }
  return out + ell(cx - r * 0.34, cy - r * 0.42, r * 0.28, r * 0.14, '#fff', 'opacity=".34"');
}
function skein(x: number, y: number, w: number, h: number, fill: string, lineColor: string, rot = 0) {
  let lines = '';
  for (let i = 0; i < 9; i++) lines += line(x + 12 + i * (w - 24) / 8, y + 12, x + 12 + i * (w - 24) / 8, y + h - 12, lineColor, 3, 'opacity=".5"');
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">`
    + rr(x + 7, y + 10, w, h, 34, '#000', 'opacity=".25"') + rr(x, y, w, h, 34, fill) + lines
    + rr(x + 8, y + h * 0.38, w - 16, h * 0.24, 10, '#fff8ec', 'opacity=".94"')
    + circ(x + w / 2, y + h / 2, 15, lineColor) + '</g>';
}
function brush(x: number, y: number, s: number, p: Palette, rot = 38, paint = '') {
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + rr(x - 13 * s, y - 190 * s, 26 * s, 190 * s, 12 * s, '#b7793f')
    + rr(x - 18 * s, y - 8 * s, 36 * s, 48 * s, 7 * s, '#d7dee8')
    + path(`M ${x - 18 * s} ${y + 40 * s} C ${x - 24 * s} ${y + 92 * s} ${x - 8 * s} ${y + 128 * s} ${x} ${y + 150 * s} C ${x + 10 * s} ${y + 126 * s} ${x + 24 * s} ${y + 90 * s} ${x + 18 * s} ${y + 40 * s} Z`, paint || p.accent)
    + strokePath(`M ${x - 8 * s} ${y + 48 * s} C ${x - 10 * s} ${y + 88 * s} ${x - 4 * s} ${y + 116 * s} ${x} ${y + 138 * s}`, '#fff', 4 * s, 'opacity=".45"')
    + '</g>';
}
function tube(x: number, y: number, s: number, fill: string, label: string, rot = -12) {
  return `<g transform="rotate(${rot} ${x} ${y})">`
    + rr(x - 42 * s, y - 88 * s, 84 * s, 176 * s, 18 * s, '#f8fafc')
    + path(`M ${x - 42 * s} ${y + 88 * s} L ${x + 42 * s} ${y + 88 * s} L ${x + 28 * s} ${y + 122 * s} L ${x - 28 * s} ${y + 122 * s} Z`, fill)
    + rr(x - 24 * s, y - 122 * s, 48 * s, 38 * s, 8 * s, fill)
    + rr(x - 42 * s, y - 42 * s, 84 * s, 72 * s, 4 * s, fill, 'opacity=".92"')
    + text(x, y + 3 * s, label, 24 * s, '#fff', 900)
    + line(x - 28 * s, y - 72 * s, x + 28 * s, y - 72 * s, '#94a3b8', 5 * s, 'opacity=".55"')
    + '</g>';
}
function cameraArt(cx: number, cy: number, s: number, p: Palette) {
  return rr(cx - 210 * s + 10, cy - 118 * s + 14, 420 * s, 236 * s, 38 * s, '#000', 'opacity=".3"')
    + rr(cx - 210 * s, cy - 118 * s, 420 * s, 236 * s, 38 * s, '#17212b', `stroke="${p.cream}" stroke-opacity=".5" stroke-width="${3 * s}"`)
    + rr(cx - 72 * s, cy - 158 * s, 144 * s, 52 * s, 20 * s, '#17212b')
    + circ(cx - 150 * s, cy - 82 * s, 24 * s, p.gold) + circ(cx + 150 * s, cy - 82 * s, 30 * s, '#334155')
    + circ(cx, cy + 8 * s, 104 * s, '#0b1220', `stroke="${p.accent}" stroke-width="${10 * s}"`)
    + circ(cx, cy + 8 * s, 78 * s, '#12314a') + circ(cx, cy + 8 * s, 48 * s, '#07131f')
    + ell(cx - 28 * s, cy - 22 * s, 28 * s, 16 * s, '#bae6fd', 'opacity=".8"')
    + circ(cx + 24 * s, cy + 34 * s, 13 * s, p.accent2, 'opacity=".8"')
    + rr(cx - 184 * s, cy + 72 * s, 74 * s, 22 * s, 11 * s, p.accent)
    + rr(cx + 116 * s, cy + 72 * s, 68 * s, 22 * s, 11 * s, p.cream, 'opacity=".75"');
}
function checklist(x: number, y: number, w: number, p: Palette, items: string[]) {
  let out = panel(x, y, w, 72 + items.length * 52, p, p.cream)
    + rr(x + w / 2 - 52, y - 16, 104, 34, 14, p.accent);
  items.forEach((item, i) => {
    const yy = y + 58 + i * 52;
    out += circ(x + 42, yy - 8, 17, p.accent)
      + strokePath(`M ${x + 33} ${yy - 8} L ${x + 40} ${yy - 1} L ${x + 53} ${yy - 17}`, '#fff', 5)
      + text(x + 72, yy, item, 21, p.ink, 800, 'start');
  });
  return out;
}
function network(cx: number, cy: number, p: Palette, scale = 1) {
  const cols = [-230, -78, 78, 230];
  const rows = [[-105, 0, 105], [-145, -48, 48, 145], [-105, 0, 105], [-70, 70]];
  let links = ''; let nodes = '';
  cols.forEach((dx, ci) => {
    rows[ci].forEach((dy, ri) => {
      if (ci < cols.length - 1) rows[ci + 1].forEach((dy2) => {
        links += line(cx + dx * scale, cy + dy * scale, cx + cols[ci + 1] * scale, cy + dy2 * scale,
          (ri + ci) % 3 === 0 ? p.accent2 : p.accent, 3 * scale, 'opacity=".42"');
      });
      const r = (ci === 1 || ci === 2 ? 27 : 23) * scale;
      nodes += circ(cx + dx * scale, cy + dy * scale, r + 9 * scale, p.accent, 'opacity=".16"')
        + circ(cx + dx * scale, cy + dy * scale, r, ci % 2 ? p.accent2 : p.accent, `stroke="${p.cream}" stroke-opacity=".75" stroke-width="${3 * scale}"`)
        + circ(cx + dx * scale - r * 0.3, cy + dy * scale - r * 0.35, r * 0.24, '#fff', 'opacity=".75"');
    });
  });
  return links + nodes;
}
function chart(x: number, y: number, w: number, h: number, p: Palette) {
  let grid = '';
  for (let i = 0; i <= 4; i++) grid += line(x, y + i * h / 4, x + w, y + i * h / 4, p.cream, 1.5, 'opacity=".18"');
  const pts: Array<[number, number]> = [[0, .78], [.18, .62], [.36, .7], [.54, .42], [.72, .5], [.88, .24], [1, .32]];
  const d = pts.map(([a, b], i) => `${i ? 'L' : 'M'} ${n(x + a * w)} ${n(y + b * h)}`).join(' ');
  return grid + path(`${d} L ${x + w} ${y + h} L ${x} ${y + h} Z`, p.accent, 'opacity=".18"')
    + strokePath(d, p.accent, 7)
    + pts.map(([a, b]) => circ(x + a * w, y + b * h, 8, p.gold, `stroke="${p.cream}" stroke-width="3"`)).join('');
}

/** Cavalete com tela: gramática de cena da Pintura (Onda 2). A tela
 *  ocupa x 262–698, y 92–428; `inner` desenha a técnica dentro dela. */
function easel(p: Palette, inner: string) {
  return ell(480, 492, 300, 26, '#000', 'opacity=".3"')
    + line(480, 55, 330, 495, '#7c4a21', 17) + line(480, 55, 630, 495, '#7c4a21', 17)
    + line(480, 55, 480, 495, '#96602e', 13)
    + rr(238, 68, 484, 384, 14, '#8a5632')
    + inner
    + rr(228, 440, 504, 26, 10, '#7c4a21')
    + circ(480, 55, 17, p.gold);
}
/** Visor sobre a cena: gramática de cena da Fotografia (Onda 2).
 *  Cena x 110–850, y 65–470; terços, cantos e HUD com números reais. */
function viewfinder(p: Palette, inner: string, hud: string) {
  const corner = (x: number, y: number, dx: number, dy: number) =>
    strokePath(`M ${x + dx * 64} ${y} L ${x} ${y} L ${x} ${y + dy * 64}`, p.accent, 11);
  return inner
    + [357, 603].map((x) => line(x, 65, x, 470, '#ffffff', 3, 'stroke-dasharray="10 10" opacity=".55"')).join('')
    + [200, 335].map((y) => line(110, y, 850, y, '#ffffff', 3, 'stroke-dasharray="10 10" opacity=".55"')).join('')
    + corner(96, 51, 1, 1) + corner(864, 51, -1, 1) + corner(96, 484, 1, -1) + corner(864, 484, -1, -1)
    + rr(128, 82, 30 + hud.length * 15, 42, 21, '#0f172a', 'opacity=".88"')
    + circ(152, 103, 8, '#ef4444')
    + text(172, 112, hud, 23, '#ffffff', 900, 'start');
}
function colorWheel(cx: number, cy: number, r: number) {
  const cols = ['#ef4444', '#f97316', '#facc15', '#a3e635', '#22c55e', '#14b8a6',
    '#06b6d4', '#2563eb', '#4f46e5', '#9333ea', '#db2777', '#e11d48'];
  let out = circ(cx, cy, r + 8, '#fff8ec');
  cols.forEach((c, i) => {
    const a0 = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2;
    out += path(`M ${n(cx + Math.cos(a0) * r * 0.42)} ${n(cy + Math.sin(a0) * r * 0.42)}`
      + ` L ${n(cx + Math.cos(a0) * r)} ${n(cy + Math.sin(a0) * r)}`
      + ` A ${r} ${r} 0 0 1 ${n(cx + Math.cos(a1) * r)} ${n(cy + Math.sin(a1) * r)}`
      + ` L ${n(cx + Math.cos(a1) * r * 0.42)} ${n(cy + Math.sin(a1) * r * 0.42)}`
      + ` A ${n(r * 0.42)} ${n(r * 0.42)} 0 0 0 ${n(cx + Math.cos(a0) * r * 0.42)} ${n(cy + Math.sin(a0) * r * 0.42)} Z`, c);
  });
  return out + circ(cx, cy, r * 0.4, '#6b4a2f') + circ(cx, cy, r * 0.4, 'none', 'stroke="#fff8ec" stroke-width="4"');
}
function paletteArt(cx: number, cy: number, p: Palette) {
  const blobs: Array<[number, number, string]> = [[-58, -34, '#ef4444'], [-8, -52, '#facc15'],
    [44, -38, '#2563eb'], [62, 8, '#22c55e'], [22, 42, '#9333ea'], [-42, 34, '#ffffff']];
  return ell(cx + 8, cy + 12, 108, 76, '#000', 'opacity=".28"')
    + ell(cx, cy, 108, 76, '#c9a06c')
    + ell(cx - 62, cy + 18, 20, 15, p.panel)
    + blobs.map(([dx, dy, c]) => ell(cx + dx, cy + dy, 25, 17, c)
      + ell(cx + dx - 7, cy + dy - 5, 8, 5, '#ffffff', 'opacity=".55"')).join('');
}
function bottle(x: number, y: number, p: Palette) {
  return ell(x, y + 185, 78, 16, '#000', 'opacity=".3"')
    + path(`M ${x - 18} ${y - 120} L ${x + 18} ${y - 120} L ${x + 24} ${y - 40} C ${x + 62} ${y + 10} ${x + 66} ${y + 90} ${x + 58} ${y + 175} L ${x - 58} ${y + 175} C ${x - 66} ${y + 90} ${x - 62} ${y + 10} ${x - 24} ${y - 40} Z`, p.accent2, 'opacity=".92"')
    + rr(x - 20, y - 138, 40, 22, 6, '#7c4a21')
    + path(`M ${x - 34} ${y - 20} C ${x - 48} ${y + 50} ${x - 46} ${y + 115} ${x - 38} ${y + 160}`, 'none',
      'stroke="#ffffff" stroke-width="11" stroke-linecap="round" opacity=".55"')
    + ell(x, y + 95, 40, 52, '#ffffff', 'opacity=".22"');
}
function database(cx: number, cy: number, s: number, p: Palette) {
  return [0, 1, 2].map((i) => {
    const y = cy - 95 * s + i * 78 * s;
    return path(`M ${cx - 105 * s} ${y} L ${cx - 105 * s} ${y + 62 * s} A ${105 * s} ${34 * s} 0 0 0 ${cx + 105 * s} ${y + 62 * s} L ${cx + 105 * s} ${y} Z`,
      i === 1 ? p.accent2 : p.accent, 'opacity=".94"')
      + ell(cx, y, 105 * s, 34 * s, p.cream, 'opacity=".92"')
      + circ(cx + 68 * s, y + 42 * s, 9 * s, '#ffffff', 'opacity=".9"');
  }).join('');
}

type MotifResult = { svg: string; points: Array<[number, number]> };
type MotifFn = (p: Palette) => MotifResult;
const R = (svg: string, points: Array<[number, number]> = [[250, 215], [480, 165], [710, 245]]): MotifResult => ({ svg, points });

const MOTIFS: Record<string, MotifFn> = {
  // Cult (Onda 1): artes de cena em courseIllustrationsCult.ts.
  ...(CULT_MOTIFS as Record<string, MotifFn>),
  // Art manual (Onda 3): bastidor+lupa e peça+gráfico em courseIllustrationsManual.ts.
  ...(MANUAL_MOTIFS as Record<string, MotifFn>),
  // Tech IA (Onda 4): telas/fluxos com exemplo concreto.
  ...(TECH_MOTIFS as Record<string, MotifFn>),
  wave: (p) => R(
    circ(205, 285, 112, '#111827') + circ(205, 285, 86, '#1f2937') + circ(205, 285, 34, p.accent)
    + [58, 70, 82].map((r) => circ(205, 285, r, 'none', `stroke="${p.cream}" stroke-opacity=".22" stroke-width="3"`)).join('')
    + staff(178, p, 360, 850) + note(455, 255, 1, p.gold) + note(590, 232, 0.9, p.accent) + note(720, 262, 1.05, p.cream)
    + waveform(365, 390, 470, 120, p, 34),
    [[205, 285], [590, 205], [610, 390]]),
  rhythm: (p) => R(
    path('M 480 92 L 610 438 L 350 438 Z', '#3b2416') + path('M 480 128 L 578 408 L 382 408 Z', '#6b3f22')
    + line(480, 408, 585, 170, p.gold, 9) + circ(585, 170, 24, p.accent, `stroke="${p.cream}" stroke-width="4"`)
    + [0, 1, 2, 3].map((i) => circ(205 + i * 62, 150 + (i % 2) * 28, i === 0 ? 27 : 20, i === 0 ? p.gold : p.accent)).join('')
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rr(650 + (i % 4) * 52, 150 + Math.floor(i / 4) * 72, 38, 48, 10, i % 3 === 0 ? p.gold : p.panel, `stroke="${p.accent}" stroke-width="2"`)).join('')
    + ell(480, 455, 230, 28, '#000', 'opacity=".3"') + text(480, 478, '1   2   3   4', 28, p.cream, 900),
    [[205, 150], [480, 270], [730, 205]]),
  harmony: (p) => R(
    panel(145, 300, 670, 150, p, '#f8fafc')
    + Array.from({ length: 14 }, (_, i) => line(145 + i * 670 / 14, 300, 145 + i * 670 / 14, 450, '#cbd5e1', 2)).join('')
    + [1, 2, 4, 5, 6, 8, 9, 11, 12].map((i) => rr(145 + i * 670 / 14 - 15, 300, 30, 92, 6, '#111827')).join('')
    + [300, 480, 660].map((x, i) => circ(x, 205 - i * 28, 62, [p.accent, p.gold, p.accent2][i], 'opacity=".94"')
      + text(x, 218 - i * 28, ['I', 'IV', 'V'][i], 34, p.ink, 900)).join('')
    + strokePath('M 300 205 C 390 120 570 120 660 150', p.cream, 5, 'stroke-dasharray="10 10" opacity=".7"'),
    [[300, 205], [480, 177], [660, 150]]),
  melody: (p) => R(
    staff(205, p, 105, 855)
    + strokePath('M 130 360 C 250 220 330 390 455 255 C 565 140 650 330 835 190', p.gold, 8, 'opacity=".9"')
    + note(205, 318, 0.95, p.accent) + note(370, 338, 0.9, p.cream) + note(535, 205, 1, p.gold) + note(720, 270, 0.95, p.accent2)
    + strokePath('M 170 150 A 150 70 0 0 1 455 150', p.cream, 4, 'opacity=".65"')
    + strokePath('M 490 150 A 150 70 0 0 1 800 150', p.accent, 4, 'opacity=".8"')
    + text(312, 128, 'pergunta', 22, p.cream, 800) + text(645, 128, 'resposta', 22, p.accent, 800),
    [[205, 318], [535, 205], [720, 270]]),
  lyric: (p) => R(
    documentArt(245, 82, 390, 390, p, 'REFRÃO')
    + rr(282, 150, 250, 48, 24, p.accent) + text(407, 183, 'hook que gruda', 25, '#fff', 900)
    + [0, 1, 2, 3].map((i) => rr(282, 232 + i * 48, 300 - i * 28, 14, 7, p.ink, 'opacity=".28"')).join('')
    + path('M 650 360 L 800 150 L 845 185 L 705 410 L 625 435 Z', p.gold)
    + path('M 625 435 L 705 410 L 660 390 Z', p.ink)
    + circ(755, 150, 58, p.accent2, 'opacity=".9"') + text(755, 163, '♪', 54, '#fff', 900),
    [[407, 174], [430, 300], [755, 150]]),
  band: (p) => R(
    ell(480, 455, 330, 34, '#000', 'opacity=".3"')
    + circ(480, 330, 112, '#f8fafc', `stroke="${p.accent}" stroke-width="12"`) + circ(480, 330, 48, p.panel)
    + circ(335, 250, 72, p.gold, `stroke="${p.cream}" stroke-width="6"`) + circ(630, 245, 82, p.accent2, `stroke="${p.cream}" stroke-width="6"`)
    + ell(205, 180, 105, 24, p.gold, 'transform="rotate(-12 205 180)"') + ell(760, 175, 112, 25, p.gold, 'transform="rotate(10 760 175)"')
    + line(335, 250, 250, 430, p.cream, 7) + line(630, 245, 715, 430, p.cream, 7)
    + path('M 150 430 C 105 350 175 300 225 350 C 270 300 335 360 300 438 C 255 490 185 485 150 430 Z', '#8b4a2b')
    + circ(225, 395, 38, '#2b1608') + line(270, 350, 390, 205, '#d6a15f', 18)
    + panel(650, 350, 190, 82, p, '#f8fafc')
    + Array.from({ length: 10 }, (_, i) => rr(662 + i * 17, 360, 11, 54, 3, i % 3 ? '#111827' : p.accent)).join('')
    + waveform(350, 125, 260, 70, p, 20),
    [[170, 455], [590, 420], [820, 365]]),
  studio: (p) => R(
    panel(150, 95, 660, 330, p, '#0b1220')
    + rr(180, 130, 600, 54, 14, p.accent, 'opacity=".22"') + waveform(205, 157, 500, 42, p, 34)
    + [0, 1, 2, 3].map((i) => rr(180, 205 + i * 48, 600, 34, 10, i % 2 ? '#172554' : '#12314a')
      + rr(205 + i * 58, 213 + i * 48, 330 - i * 42, 18, 9, [p.accent, p.gold, p.accent2, p.cream][i], 'opacity=".9"')).join('')
    + circ(205, 455, 58, '#111827', `stroke="${p.accent}" stroke-width="8"`) + circ(205, 455, 24, p.accent)
    + circ(755, 455, 58, '#111827', `stroke="${p.accent}" stroke-width="8"`) + circ(755, 455, 24, p.accent)
    + strokePath('M 355 455 A 125 95 0 0 1 605 455', p.cream, 14)
    + rr(330, 430, 52, 82, 24, p.accent) + rr(578, 430, 52, 82, 24, p.accent),
    [[480, 157], [480, 285], [480, 455]]),
  voice: (p) => R(
    ell(480, 465, 260, 30, '#000', 'opacity=".3"')
    + rr(438, 235, 84, 190, 42, '#17212b', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="3"`)
    + circ(480, 175, 88, '#334155', `stroke="${p.accent}" stroke-width="8"`)
    + [0, 1, 2, 3, 4].map((i) => strokePath(`M ${405 + i * 8} ${125 + i * 24} A 82 82 0 0 1 ${555 - i * 8} ${125 + i * 24}`, p.cream, 4, 'opacity=".55"')).join('')
    + circ(650, 205, 92, 'none', `stroke="${p.gold}" stroke-width="10" opacity=".9"`)
    + line(585, 270, 520, 360, p.gold, 10)
    + waveform(130, 250, 210, 150, p, 18) + waveform(700, 385, 150, 90, p, 14)
    + path('M 480 425 L 390 500 L 570 500 Z', '#111827') + line(480, 425, 480, 500, p.cream, 8),
    [[480, 175], [650, 205], [235, 250]]),
  mixer: (p) => R(
    panel(125, 105, 710, 350, p, '#101820')
    + waveform(175, 170, 610, 74, p, 38)
    + Array.from({ length: 8 }, (_, i) => {
      const x = 190 + i * 82;
      return circ(x, 255, 24, '#1f2937', `stroke="${i % 2 ? p.accent2 : p.accent}" stroke-width="5"`)
        + line(x, 255, x + 14, 240, p.cream, 5)
        + line(x, 305, x, 420, p.cream, 5, 'opacity=".45"')
        + rr(x - 24, 335 + (i % 4) * 18, 48, 20, 8, i % 3 === 0 ? p.gold : p.accent);
    }).join('')
    + rr(720, 235, 58, 190, 14, '#1f2937')
    + [0, 1, 2, 3, 4, 5].map((i) => rr(732, 390 - i * 26, 34, 17, 5, i > 4 ? '#ef4444' : i > 2 ? p.gold : p.accent)).join(''),
    [[480, 170], [355, 345], [749, 300]]),
  rights: (p) => R(
    documentArt(235, 78, 360, 400, p, 'OBRA')
    + note(415, 285, 1.15, p.accent) + rr(290, 385, 250, 18, 9, p.ink, 'opacity=".3"')
    + shield(690, 285, 1.05, p)
    + circ(625, 455, 54, p.gold, `stroke="${p.cream}" stroke-width="6"`) + text(625, 470, '©', 48, p.ink, 900)
    + strokePath('M 595 410 L 575 500 L 625 465 L 675 500 L 655 410', p.accent2, 18),
    [[415, 285], [690, 285], [625, 455]]),
  career: (p) => R(
    path('M 180 90 L 390 430 L 570 430 L 780 90 L 650 90 L 480 330 L 310 90 Z', p.gold, 'opacity=".18"')
    + rr(235, 405, 490, 58, 18, '#111827', `stroke="${p.accent}" stroke-width="3"`)
    + note(480, 330, 1.25, p.accent) + circ(480, 300, 92, 'none', `stroke="${p.gold}" stroke-width="5" stroke-dasharray="12 12"`)
    + [210, 330, 450, 570, 690].map((x, i) => circ(x, 505, 34, i % 2 ? p.accent2 : p.accent)
      + path(`M ${x - 48} 565 C ${x - 35} 525 ${x + 35} 525 ${x + 48} 565 Z`, i % 2 ? p.accent2 : p.accent)).join('')
    + panel(655, 120, 180, 118, p, p.cream) + text(745, 165, 'ENCOMENDA', 20, p.ink, 900)
    + text(745, 210, 'preço com conta', 19, p.ink, 700),
    [[480, 300], [745, 180], [480, 520]]),
  interval: (p) => R(
    staff(250, p, 110, 850)
    + note(270, 345, 1.15, p.accent) + note(690, 250, 1.15, p.gold)
    + strokePath('M 292 255 C 410 105 560 105 668 170', p.cream, 7, 'stroke-dasharray="12 10"')
    + circ(480, 132, 48, p.accent2) + text(480, 148, '5ª', 38, '#fff', 900)
    + panel(190, 405, 580, 72, p, '#f8fafc')
    + Array.from({ length: 8 }, (_, i) => line(190 + i * 580 / 7, 405, 190 + i * 580 / 7, 477, '#cbd5e1', 2)).join('')
    + [270, 690].map((x) => circ(x, 441, 20, p.accent)).join(''),
    [[270, 345], [480, 132], [690, 250]]),
  scale: (p) => R(
    staff(150, p, 105, 855)
    + Array.from({ length: 8 }, (_, i) => {
      const x = 155 + i * 92; const y = 390 - i * 34;
      return rr(x - 42, y + 28, 84, 18, 8, i === 0 || i === 7 ? p.gold : p.accent, 'opacity=".9"')
        + note(x, y, 0.72, i === 0 || i === 7 ? p.gold : p.cream);
    }).join('')
    + strokePath('M 130 430 L 830 175', p.accent2, 5, 'stroke-dasharray="12 10" opacity=".8"')
    + text(155, 485, 'tônica', 22, p.gold, 900) + text(800, 485, 'oitava', 22, p.gold, 900),
    [[155, 390], [485, 270], [800, 152]]),
  chord: (p) => R(
    staff(175, p, 105, 610)
    + [360, 292, 224].map((y, i) => ell(330, y, 42, 27, [p.accent, p.gold, p.accent2][i], `transform="rotate(-16 330 ${y})"`)).join('')
    + line(370, 360, 370, 150, p.cream, 8)
    + panel(610, 105, 230, 330, p, '#2b1608')
    + Array.from({ length: 6 }, (_, i) => line(645 + i * 32, 145, 645 + i * 32, 395, p.cream, 3, 'opacity=".75"')).join('')
    + Array.from({ length: 5 }, (_, i) => line(645, 145 + i * 62, 805, 145 + i * 62, p.gold, 4, 'opacity=".8"')).join('')
    + [[645, 207], [677, 269], [741, 207], [805, 145]].map(([x, y]) => circ(x, y, 17, p.accent, `stroke="${p.cream}" stroke-width="4"`)).join('')
    + text(330, 470, 'terças empilhadas', 25, p.cream, 900),
    [[330, 292], [725, 250], [330, 455]]),
  cadence: (p) => R(
    strokePath('M 150 390 C 300 390 300 180 480 180 C 650 180 650 390 810 390', p.cream, 7, 'stroke-dasharray="14 12" opacity=".7"')
    + [[190, 390, 'ii', p.accent2], [480, 180, 'V', '#ef4444'], [770, 390, 'I', p.accent]].map(([x, y, label, fill]) =>
      circ(Number(x), Number(y), 78, String(fill)) + text(Number(x), Number(y) + 16, String(label), 44, '#fff', 900)).join('')
    + note(480, 330, 0.8, p.gold) + text(480, 478, 'tensão pede resolução', 27, p.cream, 900),
    [[190, 390], [480, 180], [770, 390]]),
  staff: (p) => R(
    panel(105, 88, 750, 360, p, p.cream)
    + [0, 1].map((g) => [0, 1, 2, 3, 4].map((i) => line(150, 150 + g * 150 + i * 17, 810, 150 + g * 150 + i * 17, p.ink, 2.5, 'opacity=".72"')).join('')).join('')
    + text(190, 235, 'G', 92, p.accent, 900) + text(190, 390, 'F', 76, p.accent2, 900)
    + note(360, 205, 0.85, p.ink) + note(500, 185, 0.85, p.accent) + note(640, 220, 0.85, p.ink)
    + note(390, 365, 0.8, p.accent2) + note(550, 345, 0.8, p.ink) + note(700, 380, 0.8, p.gold)
    + rr(300, 455, 360, 52, 26, p.accent) + text(480, 490, 'altura + tempo + cifra', 24, '#fff', 900),
    [[190, 205], [500, 185], [550, 345]]),
  ear: (p) => R(
    path('M 390 105 C 555 70 665 190 625 330 C 595 435 500 505 415 455 C 345 415 355 320 425 300 C 485 282 525 335 485 390 C 455 430 395 410 400 355', 'none',
      `stroke="${p.gold}" stroke-width="34" stroke-linecap="round"`)
    + path('M 430 175 C 520 150 580 225 555 315', 'none', `stroke="${p.accent}" stroke-width="18" stroke-linecap="round" opacity=".85"`)
    + [0, 1, 2].map((i) => strokePath(`M ${690 + i * 48} ${180 - i * 28} A ${105 + i * 48} ${105 + i * 48} 0 0 1 ${690 + i * 48} ${390 + i * 28}`, p.accent2, 9, 'opacity=".8"')).join('')
    + waveform(110, 285, 190, 150, p, 16)
    + line(480, 455, 480, 520, p.cream, 10) + circ(480, 530, 18, p.accent),
    [[205, 285], [505, 285], [760, 285]]),
  eye: (p) => R(
    path('M 105 285 C 285 105 675 105 855 285 C 675 465 285 465 105 285 Z', p.cream)
    + circ(480, 285, 118, p.accent2) + circ(480, 285, 72, p.ink) + circ(445, 248, 24, '#fff')
    + [0, 1, 2, 3].map((i) => line(180 + i * 200, 105, 180 + i * 200, 465, p.accent, 2, 'stroke-dasharray="8 10" opacity=".45"')).join('')
    + [0, 1, 2].map((i) => line(105, 170 + i * 115, 855, 170 + i * 115, p.accent, 2, 'stroke-dasharray="8 10" opacity=".35"')).join('')
    + brush(790, 390, 0.72, p, 42, p.gold),
    [[250, 285], [480, 285], [760, 360]]),
  materials: (p) => R(
    panel(150, 105, 420, 320, p, p.cream)
    + path('M 190 375 C 280 250 350 340 430 220 C 480 150 530 210 535 375 Z', p.accent2, 'opacity=".75"')
    + circ(455, 185, 42, p.gold) + path('M 190 375 L 535 375 L 535 405 L 190 405 Z', '#7c4a21')
    + tube(660, 300, 0.95, '#ef4444', 'COR', -10) + tube(760, 315, 0.85, '#2563eb', 'AZUL', 9)
    + rr(600, 405, 220, 70, 18, '#334155') + brush(650, 390, 0.62, p, 24, p.gold) + brush(735, 395, 0.58, p, -18, p.accent2)
    + shield(235, 455, 0.48, p, 'lock'),
    [[360, 270], [710, 300], [235, 455]]),
  colorwheel: (p) => {
    const colors = ['#ef4444', '#f97316', '#facc15', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4', '#2563eb', '#7c3aed', '#c026d3', '#ec4899', '#f43f5e'];
    let wedges = '';
    colors.forEach((color, i) => {
      const a1 = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2;
      wedges += path(`M 390 285 L ${n(390 + Math.cos(a1) * 185)} ${n(285 + Math.sin(a1) * 185)} A 185 185 0 0 1 ${n(390 + Math.cos(a2) * 185)} ${n(285 + Math.sin(a2) * 185)} Z`, color, 'stroke="#fff8ec" stroke-width="4"');
    });
    return R(wedges + circ(390, 285, 72, p.cream) + text(390, 278, 'cor', 34, p.ink, 900) + text(390, 312, 'mistura', 20, p.ink, 700)
      + ell(690, 205, 92, 58, '#ef4444') + ell(760, 300, 92, 58, '#2563eb') + ell(690, 390, 98, 60, '#6b4a2f')
      + text(690, 398, 'neutro', 24, '#fff', 900) + brush(820, 420, 0.62, p, 38, '#6b4a2f'),
      [[285, 180], [725, 205], [610, 390]]);
  },
  value: (p) => R(
    circ(205, 150, 58, p.gold) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = i / 8 * Math.PI * 2;
      return line(205 + Math.cos(a) * 76, 150 + Math.sin(a) * 76, 205 + Math.cos(a) * 102, 150 + Math.sin(a) * 102, p.gold, 7);
    }).join('')
    + circ(500, 285, 150, '#94a3b8')
    + path('M 500 135 A 150 150 0 0 1 500 435 C 585 360 585 210 500 135 Z', '#1f2937', 'opacity=".88"')
    + ell(445, 225, 58, 88, '#f8fafc', 'opacity=".88"')
    + ell(610, 455, 190, 28, '#111827', 'opacity=".72"')
    + Array.from({ length: 9 }, (_, i) => rr(735, 105 + i * 42, 105, 34, 6, `rgb(${245 - i * 26},${245 - i * 26},${245 - i * 26})`)).join('')
    + text(787, 92, 'valor', 22, p.cream, 900),
    [[205, 150], [500, 285], [787, 285]]),
  composition: (p) => R(
    panel(145, 78, 670, 400, p, '#bfe9ff')
    + circ(650, 180, 58, p.gold)
    + path('M 145 390 C 300 250 420 360 545 255 C 650 170 740 285 815 225 L 815 478 L 145 478 Z', '#2f7d4f')
    + path('M 145 478 C 330 390 455 455 815 350 L 815 478 Z', '#17452d')
    + path('M 430 478 C 470 405 520 380 650 300 L 690 320 C 570 405 540 440 545 478 Z', '#f4e4bc')
    + [368, 592].map((x) => line(x, 78, x, 478, '#fff', 3, 'stroke-dasharray="10 10" opacity=".8"')).join('')
    + [211, 345].map((y) => line(145, y, 815, y, '#fff', 3, 'stroke-dasharray="10 10" opacity=".8"')).join('')
    + circ(650, 180, 82, 'none', `stroke="${p.accent}" stroke-width="6" stroke-dasharray="12 10"`),
    [[300, 330], [650, 180], [500, 430]]),
  brush: (p) => R(
    panel(120, 88, 720, 390, p, p.cream)
    + path('M 165 360 C 300 180 430 430 575 230 C 660 120 760 210 800 150 L 825 205 C 735 320 650 205 565 330 C 440 515 285 270 190 420 Z', p.accent, 'opacity=".92"')
    + path('M 180 410 C 330 300 455 455 620 300 C 700 225 770 285 815 245', 'none', `stroke="${p.accent2}" stroke-width="34" stroke-linecap="round" opacity=".75"`)
    + Array.from({ length: 36 }, (_, i) => circ(190 + (i * 53) % 610, 150 + (i * 37) % 285, 3 + i % 4, i % 2 ? p.gold : p.ink, 'opacity=".35"')).join('')
    + brush(760, 330, 1.05, p, 42, p.accent),
    [[330, 300], [610, 300], [760, 330]]),
  watercolor: (p) => R(
    panel(145, 82, 670, 400, p, '#fffdf5')
    + ell(390, 260, 210, 125, '#38bdf8', 'opacity=".42"') + ell(560, 330, 205, 118, '#f472b6', 'opacity=".38"')
    + ell(480, 215, 150, 92, '#facc15', 'opacity=".42"') + ell(330, 365, 150, 78, '#34d399', 'opacity=".36"')
    + circ(650, 180, 52, '#fff', 'opacity=".96"') + text(650, 188, 'branco', 20, p.ink, 900)
    + path('M 210 420 C 330 330 430 430 560 340 C 650 280 735 350 790 305', 'none', `stroke="${p.accent2}" stroke-width="10" stroke-linecap="round" opacity=".65"`)
    + brush(790, 385, 0.82, p, 42, '#38bdf8')
    + rr(145, 430, 110, 62, 14, '#bae6fd', 'opacity=".85"') + ell(200, 432, 55, 13, '#e0f2fe'),
    [[390, 260], [650, 180], [760, 380]]),
  acrylic: (p) => R(
    panel(155, 90, 500, 380, p, '#f8fafc')
    + rr(195, 130, 420, 300, 18, '#38bdf8') + path('M 195 350 C 320 245 430 360 615 235 L 615 430 L 195 430 Z', '#166534')
    + circ(520, 195, 48, p.gold) + path('M 230 430 C 330 350 430 430 585 320 L 615 350 L 615 430 Z', '#7c2d12', 'opacity=".8"')
    + [0, 1, 2].map((i) => rr(685 + i * 18, 150 + i * 58, 150, 42, 14, [p.accent, p.accent2, p.gold][i], 'opacity=".92"')).join('')
    + tube(745, 405, 0.78, p.accent, 'ACRÍLICA', 8)
    + path('M 650 455 L 820 330 L 850 365 L 705 485 Z', '#cbd5e1') + rr(625, 455, 95, 28, 14, '#7c4a21', 'transform="rotate(-38 672 469)"'),
    [[405, 285], [760, 235], [745, 405]]),
  oil: (p) => R(
    panel(130, 90, 470, 370, p, '#f8fafc')
    + path('M 170 390 C 285 250 390 370 500 230 C 540 180 575 220 575 390 Z', '#365314')
    + circ(485, 190, 46, '#facc15') + path('M 170 390 C 300 320 430 405 575 315 L 575 425 L 170 425 Z', '#713f12')
    + path('M 680 150 C 790 115 875 215 825 330 C 780 435 650 450 610 360 C 575 282 610 180 680 150 Z', '#b7793f')
    + [[690, 205, '#ef4444'], [770, 220, '#2563eb'], [815, 300, '#facc15'], [735, 365, '#22c55e'], [655, 320, '#f8fafc']].map(([x, y, c]) =>
      ell(Number(x), Number(y), 42, 28, String(c))).join('')
    + circ(665, 250, 28, p.bg1)
    + brush(820, 420, 0.72, p, 42, '#365314')
    + shield(235, 455, 0.42, p, 'lock'),
    [[370, 285], [740, 285], [235, 455]]),
  landscape: (p) => R(
    panel(105, 75, 750, 410, p, '#bfe9ff')
    + circ(690, 165, 58, p.gold)
    + path('M 105 350 L 300 190 L 430 320 L 565 175 L 855 390 L 855 485 L 105 485 Z', '#64748b')
    + path('M 105 420 C 285 320 430 430 590 345 C 700 290 790 365 855 330 L 855 485 L 105 485 Z', '#2f7d4f')
    + path('M 105 485 C 300 420 520 485 855 410 L 855 485 Z', '#17452d')
    + [210, 300, 735].map((x) => path(`M ${x} 430 L ${x + 42} 330 L ${x + 84} 430 Z`, '#14532d') + rr(x + 36, 425, 12, 48, 5, '#713f12')).join('')
    + path('M 430 485 C 475 430 520 415 610 365 L 650 390 C 555 445 535 465 545 485 Z', '#f4e4bc'),
    [[300, 285], [690, 165], [500, 445]]),
  portrait: (p) => R(
    panel(235, 70, 490, 420, p, '#f8e8d8')
    + ell(480, 225, 118, 145, '#c98a5e')
    + path('M 362 210 C 365 85 595 80 600 215 C 560 145 405 140 362 210 Z', '#2b1608')
    + ell(435, 225, 17, 10, p.ink) + ell(525, 225, 17, 10, p.ink)
    + strokePath('M 480 235 C 468 270 468 292 488 300', '#8a5632', 6)
    + strokePath('M 438 338 C 465 355 500 355 525 338', '#8a3b3b', 8)
    + path('M 330 490 C 355 405 605 405 635 490 Z', p.accent2)
    + [362, 480, 598].map((x) => line(x, 82, x, 478, p.accent, 2, 'stroke-dasharray="8 10" opacity=".55"')).join('')
    + [150, 280, 410].map((y) => line(248, y, 712, y, p.accent, 2, 'stroke-dasharray="8 10" opacity=".4"')).join('')
    + checklist(745, 170, 165, p, ['consentiu', 'revisou']),
    [[480, 225], [480, 420], [825, 255]]),
  frame: (p) => R(
    rr(205, 70, 550, 390, 18, '#7c4a21') + rr(235, 100, 490, 330, 10, '#bfe9ff')
    + circ(610, 190, 48, p.gold) + path('M 235 360 C 360 250 470 370 725 240 L 725 430 L 235 430 Z', '#2f7d4f')
    + path('M 235 430 C 390 360 540 435 725 350 L 725 430 Z', '#17452d')
    + text(655, 410, 'assinatura', 24, p.cream, 800)
    + path('M 745 330 L 855 330 L 885 385 L 800 475 L 715 390 Z', p.gold)
    + circ(765, 365, 14, p.ink) + text(800, 425, 'preço', 25, p.ink, 900)
    + phone(105, 300, 105, 190, p) + circ(157, 395, 28, p.accent),
    [[480, 285], [157, 395], [800, 400]]),
  light: (p) => R(
    panel(105, 80, 300, 380, p, '#fef3c7')
    + [0, 1, 2, 3].map((i) => line(105, 175 + i * 95, 405, 175 + i * 95, '#b7793f', 8)).join('')
    + line(255, 80, 255, 460, '#b7793f', 10)
    + path('M 405 110 L 760 220 L 760 430 L 405 460 Z', p.gold, 'opacity=".24"')
    + circ(610, 300, 118, '#c98a5e') + path('M 492 285 C 500 175 720 175 728 290 C 680 215 540 210 492 285 Z', '#2b1608')
    + ell(565, 300, 15, 9, p.ink) + ell(655, 300, 15, 9, p.ink)
    + path('M 500 470 C 530 390 695 390 725 470 Z', p.accent2)
    + ell(815, 330, 48, 145, '#f8fafc', 'transform="rotate(12 815 330)" opacity=".95"'),
    [[255, 270], [610, 300], [815, 330]]),
  camera: (p) => R(
    cameraArt(430, 285, 1.05, p)
    + phone(735, 130, 145, 300, p)
    + rr(755, 160, 105, 150, 16, '#bfe9ff') + circ(820, 205, 24, p.gold)
    + path('M 755 310 C 790 255 825 300 860 265 L 860 310 Z', '#2f7d4f')
    + circ(807, 365, 27, 'none', `stroke="${p.cream}" stroke-width="5"`)
    + [0, 1, 2].map((i) => rr(175 + i * 42, 470, 30, 18, 8, [p.accent, p.gold, p.accent2][i])).join(''),
    [[430, 285], [807, 235], [240, 480]]),
  exposure: (p) => R(
    circ(335, 285, 165, '#111827', `stroke="${p.accent}" stroke-width="10"`)
    + Array.from({ length: 6 }, (_, i) => {
      const a = i / 6 * Math.PI * 2;
      return path(`M 335 285 L ${n(335 + Math.cos(a) * 150)} ${n(285 + Math.sin(a) * 150)} L ${n(335 + Math.cos(a + 1.05) * 105)} ${n(285 + Math.sin(a + 1.05) * 105)} Z`, i % 2 ? '#334155' : '#1f2937');
    }).join('')
    + circ(335, 285, 48, '#bfe9ff')
    + panel(575, 105, 255, 115, p, p.cream) + text(702, 150, '1/250', 42, p.ink, 900) + text(702, 190, 'velocidade', 21, p.ink, 700)
    + panel(575, 255, 255, 115, p, p.cream) + text(702, 300, 'ISO 400', 38, p.ink, 900) + text(702, 340, 'sensibilidade', 21, p.ink, 700)
    + waveform(590, 445, 225, 55, p, 18),
    [[335, 285], [702, 160], [702, 310]]),
  street: (p) => R(
    [120, 245, 385, 545, 690].map((x, i) => rr(x, 105 + (i % 2) * 45, 105, 300 - (i % 2) * 45, 8, ['#334155', '#475569', '#1e3a5f', '#365314', '#713f12'][i])
      + Array.from({ length: 12 }, (_, j) => rr(x + 16 + (j % 3) * 30, 135 + (i % 2) * 45 + Math.floor(j / 3) * 58, 18, 26, 3, j % 4 ? '#fde68a' : '#bae6fd', 'opacity=".9"')).join('')).join('')
    + path('M 80 485 L 880 485 L 760 405 L 200 405 Z', '#1f2937')
    + [330, 480, 625].map((x, i) => circ(x, 350, 27, '#c98a5e') + path(`M ${x - 34} 455 C ${x - 28} 385 ${x + 28} 385 ${x + 34} 455 Z`, [p.accent, p.gold, p.accent2][i])).join('')
    + rr(285, 285, 390, 190, 18, 'none', `stroke="${p.cream}" stroke-width="5" stroke-dasharray="16 12"`),
    [[300, 250], [480, 380], [700, 250]]),
  product: (p) => R(
    path('M 150 90 L 810 90 L 810 390 C 650 455 310 455 150 390 Z', '#f8fafc')
    + ell(480, 430, 285, 34, '#000', 'opacity=".22"')
    + circ(480, 300, 118, '#334155', `stroke="${p.accent}" stroke-width="14"`)
    + circ(480, 300, 72, '#94a3b8') + circ(480, 300, 34, '#1f2937')
    + Array.from({ length: 5 }, (_, i) => {
      const a = i / 5 * Math.PI * 2;
      return circ(480 + Math.cos(a) * 52, 300 + Math.sin(a) * 52, 13, p.gold);
    }).join('')
    + path('M 120 150 L 245 205 L 205 330 L 95 270 Z', p.gold, 'opacity=".92"')
    + path('M 840 150 L 715 205 L 755 330 L 865 270 Z', p.cream, 'opacity=".92"')
    + phone(735, 330, 105, 170, p),
    [[480, 300], [170, 240], [787, 415]]),
  editing: (p) => R(
    panel(110, 90, 520, 360, p, '#bfe9ff')
    + circ(500, 190, 52, p.gold) + path('M 110 385 C 260 270 380 390 630 260 L 630 450 L 110 450 Z', '#2f7d4f')
    + panel(675, 90, 205, 360, p, '#101820')
    + [0, 1, 2, 3].map((i) => line(705, 155 + i * 68, 850, 155 + i * 68, p.cream, 6, 'opacity=".45"')
      + circ(730 + i * 34, 155 + i * 68, 17, [p.accent, p.gold, p.accent2, p.cream][i])).join('')
    + chart(700, 390, 155, 42, p),
    [[370, 285], [777, 230], [777, 410]]),
  portfolio: (p) => R(
    [0, 1, 2, 3, 4, 5].map((i) => {
      const x = 125 + (i % 3) * 245; const y = 90 + Math.floor(i / 3) * 205;
      const fills = ['#38bdf8', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#facc15'];
      return panel(x, y, 215, 175, p, fills[i])
        + circ(x + 155, y + 55, 28, '#fff7cc')
        + path(`M ${x} ${y + 175} C ${x + 65} ${y + 105} ${x + 130} ${y + 160} ${x + 215} ${y + 95} L ${x + 215} ${y + 175} Z`, '#17452d', 'opacity=".82"')
        + (i === 1 || i === 4 ? text(x + 182, y + 42, '★', 42, '#fff', 900) : '');
    }).join(''),
    [[232, 177], [477, 177], [477, 382]]),
  hoop: (p) => R(
    circ(455, 285, 190, '#fff7ed', `stroke="#b7793f" stroke-width="24"`)
    + circ(455, 285, 164, 'none', `stroke="${p.accent}" stroke-opacity=".35" stroke-width="3" stroke-dasharray="8 9"`)
    + rr(420, 62, 70, 42, 10, '#94a3b8') + circ(455, 62, 20, 'none', `stroke="${p.gold}" stroke-width="8"`)
    + flower(455, 250, 1.15, p.accent, p.gold)
    + strokePath('M 455 320 C 450 380 445 420 430 455', '#2f7d4f', 10)
    + leaf(455, 385, 0.72, '#34d399', -28) + leaf(455, 410, 0.62, '#22c55e', 155)
    + skein(705, 170, 105, 230, p.accent, '#7f1d3a', 8) + skein(790, 210, 92, 205, p.accent2, '#065f46', -8)
    + strokePath('M 650 430 C 720 360 790 470 855 390', p.gold, 6)
    + line(820, 385, 885, 320, '#e5e7eb', 7) + ell(888, 316, 18, 8, 'none', `stroke="#e5e7eb" stroke-width="5" transform="rotate(-45 888 316)"`),
    [[455, 250], [455, 410], [760, 285]]),
  transfer: (p) => R(
    panel(180, 90, 500, 380, p, '#fff7ed')
    + flower(430, 270, 1.25, 'none', p.accent)
    + circ(430, 270, 112, 'none', `stroke="${p.accent}" stroke-width="5" stroke-dasharray="12 10"`)
    + strokePath('M 430 370 C 425 420 420 445 410 465', '#2f7d4f', 8, 'stroke-dasharray="10 8"')
    + path('M 650 405 L 800 175 L 845 210 L 705 450 L 625 470 Z', p.gold)
    + path('M 625 470 L 705 450 L 660 425 Z', p.ink)
    + rr(120, 430, 720, 42, 18, '#bae6fd', 'opacity=".75"') + text(480, 459, 'mesa de luz ou janela', 22, p.ink, 800),
    [[430, 270], [750, 300], [480, 450]]),
  stitches: (p) => R(
    panel(130, 85, 700, 390, p, '#fff7ed')
    + Array.from({ length: 12 }, (_, i) => line(175 + i * 54, 125, 205 + i * 54, 165, p.accent, 8)).join('')
    + strokePath('M 175 245 C 300 190 420 300 545 235 C 650 180 735 250 790 220', '#2f7d4f', 10, 'stroke-dasharray="22 14"')
    + [250, 430, 610].map((x, i) => flower(x, 365, 0.72, [p.accent, p.gold, p.accent2][i], p.cream)).join('')
    + line(760, 430, 855, 330, '#e5e7eb', 8) + ell(860, 325, 20, 9, 'none', 'stroke="#e5e7eb" stroke-width="5" transform="rotate(-45 860 325)"')
    + strokePath('M 760 430 C 690 480 620 420 560 465', p.accent, 6),
    [[430, 145], [500, 245], [430, 365]]),
  flowerfill: (p) => R(
    circ(430, 285, 195, '#fff7ed', `stroke="#b7793f" stroke-width="24"`)
    + flower(430, 245, 1.55, p.accent, p.gold)
    + leaf(430, 360, 0.95, '#34d399', -25) + leaf(430, 390, 0.82, '#22c55e', 155)
    + Array.from({ length: 18 }, (_, i) => circ(300 + (i * 47) % 260, 150 + (i * 61) % 270, 5, p.cream, 'opacity=".55"')).join('')
    + skein(700, 145, 100, 235, p.accent, '#7f1d3a', 7) + skein(795, 190, 88, 205, p.gold, '#92400e', -8)
    + circ(690, 445, 42, p.accent2) + text(690, 459, 'nó', 24, '#fff', 900),
    [[430, 245], [430, 390], [750, 260]]),
  crossstitch: (p) => {
    let grid = ''; let crosses = '';
    for (let i = 0; i <= 10; i++) {
      grid += line(230 + i * 50, 95, 230 + i * 50, 445, '#d6c7b2', 2);
      grid += line(230, 95 + i * 35, 730, 95 + i * 35, '#d6c7b2', 2);
    }
    const cells: Array<[number, number, string]> = [[4,1,p.accent],[5,1,p.accent],[3,2,p.accent],[6,2,p.accent],[2,3,p.accent],[7,3,p.accent],[3,4,p.gold],[4,4,p.accent],[5,4,p.accent],[6,4,p.gold],[4,5,p.accent],[5,5,p.accent],[4,6,p.accent2],[5,6,p.accent2],[4,7,p.accent2],[5,7,p.accent2]];
    cells.forEach(([cx, cy, color]) => {
      const x = 230 + cx * 50; const y = 95 + cy * 35;
      crosses += line(x + 8, y + 6, x + 42, y + 29, color, 8) + line(x + 42, y + 6, x + 8, y + 29, color, 8);
    });
    return R(panel(205, 70, 550, 400, p, '#fff7ed') + grid + crosses
      + line(480, 70, 480, 470, p.accent2, 3, 'stroke-dasharray="10 8"')
      + skein(790, 180, 92, 220, p.accent, '#7f1d3a', 8),
      [[480, 245], [480, 420], [835, 290]]);
  },
  yarnpalette: (p) => R(
    skein(150, 150, 115, 270, '#f43f5e', '#881337', -8)
    + skein(285, 125, 115, 295, '#fb923c', '#9a3412', -3)
    + skein(420, 110, 115, 310, '#facc15', '#a16207', 2)
    + skein(555, 125, 115, 295, '#34d399', '#065f46', 6)
    + skein(690, 150, 115, 270, '#38bdf8', '#075985', 10)
    + rr(300, 445, 360, 48, 24, p.cream) + text(480, 477, 'paleta curta, degradê pensado', 23, p.ink, 900),
    [[285, 285], [480, 265], [690, 285]]),
  finishing: (p) => R(
    rr(250, 75, 460, 390, 18, '#7c4a21') + rr(282, 107, 396, 326, 10, '#fff7ed')
    + flower(480, 245, 1.25, p.accent, p.gold)
    + strokePath('M 480 330 C 475 380 470 405 460 425', '#2f7d4f', 9)
    + leaf(480, 375, 0.72, '#34d399', -28)
    + path('M 710 150 L 830 105 L 855 175 L 760 235 Z', p.accent2)
    + circ(770, 170, 24, p.cream)
    + rr(130, 360, 150, 95, 18, p.cream) + text(205, 400, 'avesso', 24, p.ink, 900) + text(205, 432, 'limpo', 24, p.ink, 900),
    [[480, 245], [205, 405], [780, 170]]),
  crochettools: (p) => R(
    yarnBall(300, 300, 125, p.accent, '#7c2d12') + yarnBall(520, 245, 105, p.accent2, '#065f46') + yarnBall(705, 345, 92, p.gold, '#92400e')
    + strokePath('M 390 390 C 500 455 620 390 720 450', p.accent, 8)
    + [0, 1, 2].map((i) => line(650 + i * 48, 430, 790 + i * 35, 145 + i * 24, '#d6a15f', 13)
      + strokePath(`M ${790 + i * 35} ${145 + i * 24} C ${825 + i * 35} ${125 + i * 24} ${835 + i * 35} ${165 + i * 24} ${805 + i * 35} ${180 + i * 24}`, '#d6a15f', 11)).join('')
    + rr(145, 105, 230, 92, 18, p.cream) + text(260, 143, 'rótulo do fio', 24, p.ink, 900)
    + [0, 1, 2, 3].map((i) => rr(180 + i * 42, 160, 28, 18, 6, [p.accent, p.accent2, p.gold, p.ink][i])).join(''),
    [[300, 300], [520, 245], [760, 250]]),
  chain: (p) => R(
    panel(110, 100, 740, 370, p, '#fff7ed')
    + Array.from({ length: 9 }, (_, i) => ell(190 + i * 72, 300 + Math.sin(i * 1.4) * 42, 48, 30, 'none',
      `stroke="${i % 2 ? p.accent2 : p.accent}" stroke-width="15" transform="rotate(${i % 2 ? 24 : -24} ${190 + i * 72} ${300 + Math.sin(i * 1.4) * 42})"`)).join('')
    + Array.from({ length: 7 }, (_, i) => line(230 + i * 82, 390, 230 + i * 82, 190 - (i % 3) * 28, i % 2 ? p.gold : p.accent2, 13)
      + line(205 + i * 82, 190 - (i % 3) * 28, 255 + i * 82, 190 - (i % 3) * 28, i % 2 ? p.gold : p.accent2, 10)).join('')
    + line(735, 430, 855, 180, '#d6a15f', 15)
    + strokePath('M 855 180 C 895 155 905 205 870 225', '#d6a15f', 13)
    + yarnBall(180, 155, 58, p.gold, '#92400e'),
    [[300, 300], [520, 245], [800, 300]]),
  pattern: (p) => {
    let cells = '';
    for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
      const x = 190 + c * 62; const y = 105 + r * 50;
      cells += rr(x, y, 54, 42, 8, (r + c) % 5 === 0 ? p.accent : (r + c) % 3 === 0 ? p.accent2 : '#fff7ed', 'opacity=".94"')
        + text(x + 27, y + 29, (r + c) % 4 === 0 ? '×' : (r + c) % 3 === 0 ? '○' : '│', 24, (r + c) % 5 === 0 || (r + c) % 3 === 0 ? '#fff' : p.ink, 900);
    }
    return R(panel(155, 75, 650, 405, p, p.panel) + cells
      + circ(705, 180, 34, p.gold, `stroke="${p.cream}" stroke-width="6"`) + text(705, 192, '1', 32, p.ink, 900)
      + rr(300, 455, 360, 44, 22, p.cream) + text(480, 485, 'conte, marque, confira', 23, p.ink, 900),
      [[300, 180], [520, 280], [705, 180]]);
  },
  shape: (p) => R(
    circ(390, 285, 175, p.accent, 'opacity=".94"')
    + [145, 112, 78, 44].map((r, i) => circ(390, 285, r, 'none', `stroke="${i % 2 ? p.cream : p.gold}" stroke-width="13" stroke-dasharray="18 12" opacity=".85"`)).join('')
    + Array.from({ length: 12 }, (_, i) => {
      const a = i / 12 * Math.PI * 2;
      return line(390 + Math.cos(a) * 45, 285 + Math.sin(a) * 45, 390 + Math.cos(a) * 168, 285 + Math.sin(a) * 168, p.cream, 4, 'opacity=".5"');
    }).join('')
    + path('M 650 390 L 760 170 L 850 390 Z', p.accent2, 'opacity=".92"')
    + [0, 1, 2, 3].map((i) => line(680 + i * 18, 350 - i * 48, 820 - i * 18, 350 - i * 48, p.cream, 8, 'opacity=".75"')).join('')
    + strokePath('M 590 170 C 650 110 730 110 790 155', p.gold, 8) + path('M 790 155 L 755 145 L 770 180 Z', p.gold),
    [[390, 285], [750, 285], [700, 135]]),
  granny: (p) => {
    const cols = [p.accent, p.gold, p.accent2, '#f472b6', p.cream];
    let squares = '';
    for (let s = 0; s < 5; s++) {
      const inset = s * 34;
      squares += rr(285 + inset, 105 + inset, 390 - inset * 2, 360 - inset * 2, 34 - s * 4, cols[s], 'opacity=".96"');
    }
    let holes = '';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      holes += circ(480 + Math.cos(a) * 92, 285 + Math.sin(a) * 82, 17, p.bg1, 'opacity=".72"');
    }
    return R(squares + holes + flower(480, 285, 0.72, '#fff7ed', p.gold)
      + yarnBall(190, 420, 62, p.accent2, '#065f46') + yarnBall(775, 420, 62, p.accent, '#7c2d12'),
      [[480, 285], [350, 170], [650, 400]]);
  },
  circle: (p) => R(
    circ(345, 285, 175, p.accent2)
    + [142, 108, 74, 40].map((r, i) => circ(345, 285, r, 'none', `stroke="${i % 2 ? p.cream : p.gold}" stroke-width="14" stroke-dasharray="20 13"`)).join('')
    + circ(345, 285, 24, p.cream)
    + path('M 610 205 L 820 205 L 785 455 L 645 455 Z', p.accent)
    + ell(715, 205, 105, 34, p.gold) + ell(715, 205, 72, 20, p.bg1)
    + [0, 1, 2, 3].map((i) => strokePath(`M ${625 + i * 8} ${265 + i * 48} C 680 ${240 + i * 48} 750 ${290 + i * 48} ${805 - i * 8} ${265 + i * 48}`, p.cream, 9, 'opacity=".65"')).join(''),
    [[345, 285], [715, 205], [715, 360]]),
  amigurumi: (p) => R(
    ell(480, 455, 250, 30, '#000', 'opacity=".28"')
    + circ(365, 145, 62, p.accent) + circ(595, 145, 62, p.accent)
    + circ(365, 145, 34, '#fbcfe8') + circ(595, 145, 34, '#fbcfe8')
    + circ(480, 260, 145, p.accent)
    + [118, 88, 58].map((r) => circ(480, 260, r, 'none', `stroke="${p.cream}" stroke-width="7" stroke-dasharray="14 11" opacity=".55"`)).join('')
    + ell(480, 315, 72, 48, '#fff7ed') + circ(425, 245, 17, p.ink) + circ(535, 245, 17, p.ink)
    + ell(480, 300, 20, 13, p.ink) + strokePath('M 480 313 C 465 332 445 330 435 318 M 480 313 C 495 332 515 330 525 318', p.ink, 6)
    + ell(480, 445, 128, 82, p.accent2) + ell(330, 410, 72, 38, p.accent, 'transform="rotate(28 330 410)"')
    + ell(630, 410, 72, 38, p.accent, 'transform="rotate(-28 630 410)"')
    + shield(760, 210, 0.62, p),
    [[380, 175], [480, 445], [705, 155]]),
  colorballs: (p) => R(
    yarnBall(245, 300, 112, '#f43f5e', '#881337') + yarnBall(480, 255, 125, '#facc15', '#a16207') + yarnBall(715, 310, 108, '#38bdf8', '#075985')
    + strokePath('M 330 365 C 410 440 555 365 640 425', p.cream, 8, 'stroke-dasharray="16 12"')
    + rr(250, 455, 460, 38, 19, p.cream)
    + Array.from({ length: 11 }, (_, i) => line(280 + i * 40, 455, 280 + i * 40, i % 5 === 0 ? 485 : 475, p.ink, 3)).join('')
    + text(480, 438, 'metragem e lote conferidos', 24, p.cream, 900),
    [[245, 300], [480, 255], [715, 310]]),
  ai: (p) => R(
    panel(105, 80, 750, 400, p, '#071a14') + network(480, 285, p, 1.05)
    + rr(405, 205, 150, 160, 24, '#0f2d22', `stroke="${p.accent}" stroke-width="4"`)
    + text(480, 300, 'IA', 58, p.cream, 900)
    + [0, 1, 2, 3].map((i) => line(430 + i * 34, 205, 430 + i * 34, 165, p.accent, 7)
      + line(430 + i * 34, 365, 430 + i * 34, 405, p.accent, 7)).join(''),
    [[250, 285], [480, 285], [710, 285]]),
  training: (p) => R(
    [0, 1, 2, 3, 4, 5].map((i) => {
      const x = 130 + (i % 3) * 150; const y = 105 + Math.floor(i / 3) * 145;
      return panel(x, y, 125, 105, p, p.cream)
        + circ(x + 38, y + 38, 20, [p.accent, p.gold, p.accent2][i % 3])
        + rr(x + 24, y + 70, 78, 10, 5, p.ink, 'opacity=".35"');
    }).join('')
    + strokePath('M 600 285 L 690 285', p.gold, 12) + path('M 690 285 L 650 255 L 650 315 Z', p.gold)
    + panel(715, 145, 170, 280, p, '#0f2d22') + network(800, 285, p, 0.34)
    + text(800, 465, 'padrão', 25, p.cream, 900),
    [[300, 230], [645, 285], [800, 285]]),
  prompt: (p) => R(
    panel(155, 78, 650, 405, p, '#0b1220')
    + rr(195, 115, 430, 72, 24, p.accent) + text(410, 160, 'Tarefa + contexto', 27, '#fff', 900)
    + rr(335, 215, 430, 72, 24, p.cream) + text(550, 260, 'Formato da resposta', 26, p.ink, 900)
    + rr(195, 315, 360, 72, 24, p.accent2) + text(375, 360, 'Exemplo bom', 27, '#fff', 900)
    + circ(720, 355, 42, p.gold) + text(720, 370, '✓', 42, p.ink, 900)
    + rr(195, 420, 500, 28, 14, p.cream, 'opacity=".22"') + circ(740, 434, 24, p.accent),
    [[410, 151], [550, 251], [375, 351]]),
  workai: (p) => R(
    panel(120, 105, 470, 330, p, '#0b1220')
    + rr(155, 140, 400, 54, 16, p.accent, 'opacity=".25"') + text(355, 176, 'expediente organizado', 25, p.cream, 900)
    + [0, 1, 2].map((i) => rr(160, 225 + i * 58, 390 - i * 45, 34, 12, [p.accent, p.gold, p.accent2][i], 'opacity=".9"')).join('')
    + checklist(645, 125, 220, p, ['organizar', 'rascunhar', 'conferir'])
    + circ(760, 430, 58, p.gold) + text(760, 447, 'prova', 24, p.ink, 900),
    [[355, 270], [755, 250], [760, 430]]),
  textimage: (p) => R(
    documentArt(140, 90, 340, 380, p, 'TEXTO')
    + panel(520, 90, 330, 300, p, '#bfe9ff')
    + circ(760, 170, 42, p.gold) + path('M 520 350 C 620 245 710 350 850 255 L 850 390 L 520 390 Z', '#2f7d4f')
    + circ(610, 185, 34, p.accent) + path('M 575 390 C 590 300 635 300 650 390 Z', p.accent2)
    + magnifier(745, 420, 62, p)
    + text(310, 330, 'sua voz', 30, p.accent, 900),
    [[310, 285], [685, 240], [745, 420]]),
  audiovideo: (p) => R(
    panel(115, 95, 500, 330, p, '#0b1220')
    + rr(150, 130, 430, 220, 20, '#12314a') + circ(365, 240, 62, p.accent)
    + path('M 345 205 L 410 240 L 345 275 Z', '#fff')
    + rr(175, 375, 380, 28, 14, p.cream, 'opacity=".9"') + text(365, 397, 'legenda conferida', 20, p.ink, 900)
    + circ(725, 205, 72, '#334155', `stroke="${p.accent}" stroke-width="8"`)
    + rr(695, 270, 60, 130, 30, '#17212b')
    + waveform(650, 455, 210, 70, p, 20)
    + [0, 1, 2, 3].map((i) => rr(650 + i * 52, 90, 38, 52, 8, i % 2 ? p.gold : p.accent)).join(''),
    [[365, 240], [725, 205], [755, 455]]),
  privacy: (p) => R(
    documentArt(145, 95, 320, 370, p, 'DADOS')
    + [0, 1, 2].map((i) => rr(190, 210 + i * 62, 230, 34, 12, '#ef4444', 'opacity=".82"')).join('')
    + text(305, 405, 'não colar tudo', 25, '#b91c1c', 900)
    + shield(650, 285, 1.25, p, 'lock')
    + checklist(760, 150, 150, p, ['finalidade', 'consentiu']),
    [[305, 285], [650, 285], [835, 235]]),
  verify: (p) => R(
    documentArt(170, 85, 430, 390, p, 'AFIRMAÇÃO')
    + rr(220, 180, 330, 48, 16, p.gold, 'opacity=".85"')
    + [0, 1, 2].map((i) => rr(220, 260 + i * 52, 300 - i * 35, 16, 8, p.ink, 'opacity=".3"')).join('')
    + magnifier(610, 300, 118, p)
    + circ(790, 155, 54, p.accent) + text(790, 173, '✓', 52, '#fff', 900)
    + circ(800, 420, 54, '#ef4444') + text(800, 438, '×', 52, '#fff', 900),
    [[300, 204], [610, 300], [745, 115]]),
  agent: (p) => R(
    [[190, 285, 'plano'], [390, 175, 'ferramenta'], [390, 395, 'observa'], [620, 285, 'corrige']].map(([x, y, label], i) =>
      panel(Number(x) - 82, Number(y) - 58, 164, 116, p, i === 0 ? p.accent : '#0b1220')
      + text(Number(x), Number(y) + 8, String(label), 24, '#fff', 900)).join('')
    + strokePath('M 272 255 C 320 205 320 205 308 190 M 472 205 C 545 225 545 250 538 270 M 538 305 C 500 365 470 385 472 390 M 308 380 C 250 350 245 330 250 320', p.gold, 7, 'stroke-dasharray="12 9"')
    + circ(800, 285, 72, p.gold) + text(800, 275, 'você', 25, p.ink, 900) + text(800, 308, 'aprova', 25, p.ink, 900)
    + line(702, 285, 728, 285, p.cream, 8),
    [[190, 285], [390, 175], [800, 285]]),
  ethics: (p) => R(
    line(480, 105, 480, 430, p.cream, 12) + line(250, 165, 710, 165, p.gold, 12)
    + circ(480, 105, 28, p.gold)
    + [250, 710].map((x, i) => line(x, 165, x - 82, 300, p.cream, 5) + line(x, 165, x + 82, 300, p.cream, 5)
      + path(`M ${x - 105} 300 A 105 58 0 0 0 ${x + 105} 300 Z`, i ? p.accent2 : p.accent)).join('')
    + circ(250, 255, 42, p.cream) + text(250, 270, 'pessoa', 19, p.ink, 900)
    + circ(710, 255, 42, p.cream) + text(710, 270, 'direito', 19, p.ink, 900)
    + rr(345, 430, 270, 52, 18, '#111827') + text(480, 464, 'transparência', 25, p.cream, 900),
    [[250, 285], [710, 285], [480, 455]]),
  evaluation: (p) => R(
    checklist(135, 105, 330, p, ['critério claro', 'caso difícil', 'caso de borda', 'regressão'])
    + panel(540, 105, 300, 330, p, '#0b1220') + chart(580, 165, 220, 170, p)
    + circ(690, 395, 48, p.accent) + text(690, 412, '92', 36, '#fff', 900)
    + text(690, 475, 'nota com régua', 24, p.cream, 900),
    [[300, 255], [690, 250], [690, 395]]),
  data: (p) => R(
    [0, 1, 2].map((i) => {
      const x = 190 + i * 210;
      return ell(x, 150, 82, 34, [p.accent, p.gold, p.accent2][i])
        + path(`M ${x - 82} 150 L ${x - 82} 390 A 82 34 0 0 0 ${x + 82} 390 L ${x + 82} 150 A 82 34 0 0 1 ${x - 82} 150 Z`, [p.accent, p.gold, p.accent2][i], 'opacity=".88"')
        + ell(x, 245, 82, 34, 'none', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="4"`)
        + ell(x, 335, 82, 34, 'none', `stroke="${p.cream}" stroke-opacity=".4" stroke-width="4"`);
    }).join('')
    + magnifier(760, 390, 62, p)
    + rr(250, 445, 460, 44, 22, p.cream) + text(480, 474, 'limpo, atual, consentido', 24, p.ink, 900),
    [[190, 285], [400, 285], [760, 390]]),
  rag: (p) => R(
    documentArt(105, 105, 235, 320, p, 'FONTE')
    + [0, 1, 2].map((i) => panel(390, 105 + i * 105, 190, 78, p, i === 1 ? p.accent : '#0b1220')
      + text(485, 152 + i * 105, `trecho ${i + 1}`, 24, '#fff', 900)).join('')
    + strokePath('M 340 265 C 365 265 365 145 390 145 M 340 265 L 390 250 M 340 265 C 365 265 365 355 390 355', p.gold, 6, 'stroke-dasharray="10 8"')
    + panel(640, 130, 230, 300, p, p.cream)
    + text(755, 190, 'RESPOSTA', 25, p.ink, 900)
    + [0, 1, 2].map((i) => rr(675, 225 + i * 48, 160 - i * 22, 15, 8, p.ink, 'opacity=".32"')).join('')
    + rr(675, 380, 160, 34, 17, p.accent) + text(755, 404, 'com fonte [1]', 20, '#fff', 900),
    [[200, 360], [430, 250], [810, 360]]),
  api: (p) => R(
    panel(110, 150, 250, 250, p, '#0b1220') + text(235, 245, 'APP', 44, p.cream, 900)
    + rr(155, 285, 160, 34, 17, p.accent) + text(235, 309, 'requisição', 20, '#fff', 900)
    + panel(600, 150, 250, 250, p, '#0b1220') + text(725, 245, 'API', 44, p.cream, 900)
    + rr(645, 285, 160, 34, 17, p.accent2) + text(725, 309, 'resposta', 20, '#fff', 900)
    + strokePath('M 360 225 C 440 175 520 175 600 225', p.gold, 9) + path('M 600 225 L 560 205 L 565 250 Z', p.gold)
    + strokePath('M 600 335 C 520 390 440 390 360 335', p.accent, 9) + path('M 360 335 L 400 315 L 395 360 Z', p.accent)
    + shield(480, 285, 0.58, p, 'lock')
    + text(480, 470, '{ JSON }', 34, p.cream, 900),
    [[235, 275], [480, 285], [725, 275]]),
  models: (p) => R(
    path('M 170 300 L 300 205 L 430 300 L 430 445 L 170 445 Z', p.accent, 'opacity=".92"')
    + path('M 170 300 L 300 205 L 430 300 L 300 360 Z', p.gold)
    + text(300, 410, 'ABERTO', 30, '#fff', 900)
    + rr(575, 150, 255, 300, 28, '#1f2937', `stroke="${p.accent2}" stroke-width="6"`)
    + circ(702, 300, 82, '#0b1220', `stroke="${p.gold}" stroke-width="10"`)
    + [0, 1, 2, 3, 4, 5].map((i) => {
      const a = i / 6 * Math.PI * 2;
      return line(702, 300, 702 + Math.cos(a) * 68, 300 + Math.sin(a) * 68, p.gold, 9);
    }).join('')
    + text(702, 490, 'FECHADO', 28, p.cream, 900)
    + circ(480, 190, 48, p.cream) + text(480, 207, '×', 46, p.ink, 900),
    [[300, 340], [480, 190], [702, 300]]),
  gpu: (p) => R(
    rr(130, 150, 560, 270, 28, '#111827', `stroke="${p.accent}" stroke-width="5"`)
    + [285, 500].map((x) => circ(x, 285, 92, '#0b1220', `stroke="${p.accent2}" stroke-width="8"`)
      + Array.from({ length: 7 }, (_, i) => {
        const a = i / 7 * Math.PI * 2;
        return path(`M ${x} 285 L ${n(x + Math.cos(a) * 78)} ${n(285 + Math.sin(a) * 78)} A 78 78 0 0 1 ${n(x + Math.cos(a + .65) * 58)} ${n(285 + Math.sin(a + .65) * 58)} Z`, p.accent, 'opacity=".82"');
      }).join('') + circ(x, 285, 28, p.gold)).join('')
    + Array.from({ length: 8 }, (_, i) => rr(155 + i * 62, 435, 42, 58, 8, i % 2 ? p.accent2 : p.accent)).join('')
    + panel(730, 130, 140, 330, p, '#0b1220')
    + [0, 1, 2, 3, 4, 5].map((i) => rr(765, 390 - i * 42, 70, 28, 8, i > 4 ? '#ef4444' : i > 2 ? p.gold : p.accent)).join('')
    + text(800, 490, 'custo', 24, p.cream, 900),
    [[285, 285], [500, 285], [800, 285]]),
  guardrail: (p) => R(
    panel(105, 170, 210, 220, p, '#0b1220') + text(210, 270, 'ENTRADA', 27, p.cream, 900)
    + panel(645, 170, 210, 220, p, '#0b1220') + text(750, 270, 'SAÍDA', 27, p.cream, 900)
    + shield(480, 285, 1.22, p)
    + strokePath('M 315 285 L 365 285 M 595 285 L 645 285', p.gold, 11)
    + [0, 1, 2].map((i) => circ(210, 330 + i * 0, 0, 'none')).join('')
    + rr(150, 330, 120, 28, 14, '#ef4444') + rr(690, 330, 120, 28, 14, p.accent),
    [[210, 285], [480, 285], [750, 285]]),
  project: (p) => R(
    panel(130, 95, 500, 380, p, '#0b2b4a')
    + [0, 1, 2, 3].map((i) => line(130, 170 + i * 76, 630, 170 + i * 76, p.cream, 2, 'opacity=".18"')).join('')
    + path('M 380 390 C 330 300 345 190 430 105 C 515 190 530 300 480 390 L 430 350 Z', p.cream)
    + circ(430, 230, 42, p.accent2, `stroke="${p.gold}" stroke-width="8"`)
    + path('M 345 330 L 270 430 L 370 405 Z', p.accent) + path('M 515 330 L 590 430 L 490 405 Z', p.accent)
    + path('M 400 390 C 415 445 445 445 460 390 C 445 475 415 475 400 390 Z', p.gold)
    + checklist(675, 130, 205, p, ['escopo', 'teste', 'entrega', 'manutenção']),
    [[430, 285], [777, 280], [430, 440]]),
  architecture: (p) => R(
    [0, 1, 2, 3].map((i) => panel(150 + i * 28, 95 + i * 82, 660 - i * 56, 62, p, ['#0b3b2e', '#0b2b4a', '#2b145c', '#3b2416'][i])
      + text(480, 136 + i * 82, ['experiência', 'serviços e contratos', 'modelo e dados', 'infraestrutura'][i], 27, p.cream, 900)).join('')
    + [250, 480, 710].map((x) => line(x, 157, x, 425, p.gold, 5, 'stroke-dasharray="10 9" opacity=".75"')).join('')
    + circ(480, 465, 34, p.accent) + text(480, 477, 'fila', 22, '#fff', 900),
    [[205, 126], [755, 218], [480, 465]]),
  evals: (p) => R(
    panel(105, 90, 500, 380, p, '#0b1220') + chart(155, 145, 400, 230, p)
    + [0, 1, 2].map((i) => rr(160, 405 + i * 0, 110, 28, 14, [p.accent, p.gold, p.accent2][i])).join('')
    + panel(650, 90, 220, 380, p, '#0b1220')
    + [0, 1, 2, 3].map((i) => circ(705, 155 + i * 78, 20, [p.accent, p.gold, p.accent2, '#ef4444'][i])
      + rr(740, 142 + i * 78, 92, 18, 9, p.cream, 'opacity=".55"')).join('')
    + text(760, 485, 'traces', 24, p.cream, 900),
    [[355, 260], [760, 230], [760, 390]]),
  finetune: (p) => R(
    [0, 1, 2, 3, 4].map((i) => panel(190 + i * 24, 105 + i * 62, 430, 48, p, i === 2 ? p.accent : '#0b2b4a')
      + text(405 + i * 24, 137 + i * 62, i === 2 ? 'adapter LoRA' : `camada ${i + 1}`, 23, '#fff', 900)).join('')
    + panel(690, 130, 180, 300, p, p.cream)
    + text(780, 190, 'vale a pena?', 25, p.ink, 900)
    + [0, 1, 2].map((i) => rr(725, 230 + i * 55, 110 - i * 18, 20, 10, [p.accent, p.gold, p.accent2][i])).join('')
    + circ(780, 405, 34, p.gold) + text(780, 420, '?', 38, p.ink, 900),
    [[405, 260], [780, 255], [780, 405]]),
  ragadv: (p) => R(
    documentArt(90, 105, 220, 320, p, 'BASE')
    + strokePath('M 310 190 C 390 150 430 150 500 190 M 310 285 L 500 285 M 310 380 C 390 420 430 420 500 380', p.gold, 7, 'stroke-dasharray="11 9"')
    + panel(500, 105, 190, 360, p, '#0b1220')
    + [0, 1, 2, 3].map((i) => rr(530, 140 + i * 78, 130, 48, 14, [p.accent2, p.accent, p.gold, p.cream][i], 'opacity=".92"')
      + text(595, 172 + i * 78, `${i + 1}º`, 25, i === 3 ? p.ink : '#fff', 900)).join('')
    + panel(730, 150, 160, 270, p, p.cream) + text(810, 215, 'fonte', 27, p.ink, 900)
    + shield(810, 330, 0.55, p),
    [[200, 265], [595, 285], [810, 285]]),
  multiagent: (p) => R(
    circ(480, 285, 92, p.accent, `stroke="${p.cream}" stroke-width="6"`)
    + text(480, 275, 'ORQUESTRADOR', 21, '#fff', 900) + text(480, 308, 'limites', 21, '#fff', 800)
    + [[205, 150, 'pesquisa'], [755, 150, 'ferramenta'], [205, 420, 'revisão'], [755, 420, 'entrega']].map(([x, y, label]) =>
      line(480, 285, Number(x), Number(y), p.gold, 6, 'stroke-dasharray="11 9" opacity=".8"')
      + circ(Number(x), Number(y), 72, '#0b1220', `stroke="${p.accent2}" stroke-width="6"`)
      + text(Number(x), Number(y) + 8, String(label), 22, p.cream, 900)).join(''),
    [[205, 150], [480, 285], [755, 420]]),
  redteam: (p) => R(
    shield(390, 285, 1.3, p)
    + [150, 112, 74].map((r, i) => circ(720, 235, r, i % 2 ? p.cream : '#ef4444', 'opacity=".94"')).join('')
    + circ(720, 235, 34, p.gold)
    + magnifier(720, 360, 82, p)
    + rr(610, 455, 220, 44, 22, p.cream) + text(720, 485, 'teste autorizado', 23, p.ink, 900),
    [[390, 285], [720, 235], [720, 360]]),
  mlops: (p) => R(
    [[180, 'versão'], [390, 'teste'], [600, 'deploy'], [800, 'rollback']].map(([x, label], i) =>
      panel(Number(x) - 82, 190, 164, 150, p, i === 2 ? p.accent : '#0b1220')
      + circ(Number(x), 245, 34, i === 2 ? '#fff' : p.gold)
      + text(Number(x), 258, String(i + 1), 34, p.ink, 900)
      + text(Number(x), 315, String(label), 24, '#fff', 900)).join('')
    + [262, 472, 682].map((x) => strokePath(`M ${x} 265 L ${x + 46} 265`, p.gold, 9)
      + path(`M ${x + 46} 265 L ${x + 22} 248 L ${x + 22} 282 Z`, p.gold)).join('')
    + strokePath('M 800 390 C 650 485 330 485 180 390', p.accent2, 8, 'stroke-dasharray="14 11"')
    + chart(350, 405, 260, 62, p),
    [[180, 265], [600, 265], [800, 265]]),
  synthetic: (p) => R(
    path('M 430 95 L 530 95 L 530 205 L 650 430 C 665 465 635 490 595 490 L 365 490 C 325 490 295 465 310 430 L 430 205 Z', '#bae6fd', 'opacity=".72"')
    + path('M 365 350 L 595 350 L 650 430 C 665 465 635 490 595 490 L 365 490 C 325 490 295 465 310 430 Z', p.accent2, 'opacity=".82"')
    + [0, 1, 2, 3, 4].map((i) => circ(405 + i * 38, 410 + (i % 2) * 34, 14 + i * 2, p.cream, 'opacity=".8"')).join('')
    + rr(405, 70, 150, 42, 14, p.gold)
    + checklist(705, 135, 190, p, ['marcado', 'licença', 'origem'])
    + documentArt(105, 170, 210, 285, p, 'REAL'),
    [[210, 310], [480, 360], [800, 260]]),
  productai: (p) => R(
    phone(300, 65, 300, 440, p)
    + rr(335, 115, 230, 92, 22, p.accent, 'opacity=".28"') + network(450, 160, p, 0.32)
    + [0, 1, 2].map((i) => rr(340, 245 + i * 62, 220 - i * 28, 34, 14, [p.accent, p.gold, p.accent2][i])).join('')
    + circ(450, 455, 30, p.gold) + text(450, 468, '✓', 34, p.ink, 900)
    + panel(675, 115, 205, 150, p, '#0b1220') + chart(705, 145, 145, 82, p)
    + [205, 755].map((x, i) => circ(x, 390, 42, '#c98a5e')
      + path(`M ${x - 58} 485 C ${x - 45} 430 ${x + 45} 430 ${x + 58} 485 Z`, i ? p.accent2 : p.accent)).join(''),
    [[450, 285], [777, 190], [450, 455]]),
  governance: (p) => R(
    shield(300, 285, 1.18, p)
    + panel(520, 105, 330, 330, p, '#0b1220')
    + [0, 1, 2].map((r) => [0, 1, 2].map((c) =>
      rr(550 + c * 96, 135 + r * 96, 78, 78, 14, ['#22c55e', '#facc15', '#ef4444'][(r + c) % 3], 'opacity=".88"')).join('')).join('')
    + text(685, 475, 'risco mapeado', 25, p.cream, 900)
    + circ(300, 455, 42, p.gold) + text(300, 470, 'dono', 22, p.ink, 900),
    [[300, 285], [685, 285], [300, 455]]),
  brakeproof: (p) => R(
    circ(420, 285, 168, '#94a3b8', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="5"`)
    + circ(420, 285, 112, '#cbd5e1') + circ(420, 285, 52, '#334155')
    + Array.from({ length: 10 }, (_, i) => {
      const a = i / 10 * Math.PI * 2;
      return circ(420 + Math.cos(a) * 82, 285 + Math.sin(a) * 82, 13, '#475569');
    }).join('')
    + path('M 535 150 C 650 180 675 390 545 430 L 475 360 C 545 330 545 235 475 205 Z', '#dc2626')
    + rr(610, 205, 150, 120, 22, '#111827', `stroke="${p.gold}" stroke-width="5"`)
    + text(685, 260, '12,4', 42, p.cream, 900) + text(685, 300, 'mm medidos', 20, p.cream, 700)
    + line(560, 330, 650, 300, p.gold, 8)
    + checklist(120, 360, 210, p, ['antes', 'depois']),
    [[420, 285], [575, 285], [685, 265]]),
  suspensionproof: (p) => R(
    circ(300, 390, 112, '#111827') + circ(300, 390, 66, '#94a3b8') + circ(300, 390, 28, p.gold)
    + path('M 455 105 C 545 150 380 205 470 250 C 560 295 395 350 485 395', 'none', `stroke="${p.accent}" stroke-width="24" stroke-linecap="round"`)
    + line(470, 90, 470, 430, '#334155', 34) + rr(420, 72, 100, 42, 14, '#475569')
    + strokePath('M 330 390 L 650 330 L 790 390', p.cream, 16)
    + circ(650, 330, 34, p.gold) + circ(790, 390, 42, '#334155', `stroke="${p.accent2}" stroke-width="7"`)
    + [0, 1, 2].map((i) => line(610 + i * 90, 145, 610 + i * 90, 455, p.accent2, 3, 'stroke-dasharray="10 10" opacity=".55"')).join('')
    + text(745, 160, 'geometria', 25, p.cream, 900),
    [[300, 390], [470, 255], [745, 330]]),
  approval: (p) => R(
    phone(330, 55, 300, 465, p)
    + rr(365, 105, 230, 105, 20, '#12314a') + circ(430, 158, 34, p.gold)
    + path('M 365 210 C 430 150 500 210 595 155 L 595 210 Z', p.accent, 'opacity=".85"')
    + [0, 1, 2].map((i) => rr(370, 240 + i * 48, 220 - i * 30, 18, 9, p.cream, 'opacity=".55"')).join('')
    + rr(370, 400, 220, 58, 29, p.accent) + text(480, 438, 'APROVAR', 27, '#fff', 900)
    + checklist(110, 150, 190, p, ['foto', 'medição', 'preço'])
    + circ(760, 300, 78, p.gold) + text(760, 322, '✓', 68, p.ink, 900)
    + rr(675, 410, 170, 52, 26, p.cream) + text(760, 445, 'registrado', 23, p.ink, 900),
    [[145, 255], [480, 285], [700, 240]]),
  clinicgate: (p) => R(
    panel(90, 120, 300, 330, p, '#0a3d36')
    + rr(130, 170, 90, 280, 10, p.cream) + rr(245, 170, 90, 280, 10, p.accent)
    + circ(205, 320, 12, p.gold) + circ(262, 320, 12, p.gold)
    + path('M 90 120 L 240 55 L 390 120 Z', p.gold)
    + text(240, 100, 'SANTÉ', 30, p.ink, 900)
    + strokePath('M 420 450 L 560 450 L 560 405 L 700 405 L 700 360 L 845 360', p.cream, 14)
    + [0, 1, 2].map((i) => circ(470 + i * 140, 428 - i * 45, 26, i === 1 ? p.gold : p.accent)
      + text(470 + i * 140, 437 - i * 45, String(i + 1), 24, p.ink, 900)).join('')
    + rr(640, 130, 230, 110, 24, p.cream) + text(755, 178, 'recepção', 28, p.ink, 900)
    + text(755, 212, 'sem exposição', 22, p.ink, 700)
    + leaf(455, 250, 0.8, p.accent) + leaf(790, 300, 0.7, p.accent2, -140),
    [[240, 285], [610, 405], [700, 360]]),
  clinicagenda: (p) => R(
    panel(110, 80, 520, 400, p, p.cream)
    + rr(110, 80, 520, 64, 28, p.accent) + text(370, 122, 'AGENDA DO DIA', 30, '#fff', 900)
    + [0, 1, 2, 3].map((i) => rr(145, 175 + i * 72, 150, 48, 12, i % 2 ? p.gold : p.accent2, 'opacity=".9"')
      + rr(320, 175 + i * 72, 270 - i * 35, 48, 12, '#d7f5ee')
      + text(220, 207 + i * 72, ['9h', '10h', '11h', '12h'][i], 24, p.ink, 900)).join('')
    + circ(760, 210, 105, p.cream) + circ(760, 210, 88, 'none', `stroke="${p.accent}" stroke-width="8"`)
    + line(760, 210, 760, 145, p.ink, 10) + line(760, 210, 815, 240, p.accent2, 10) + circ(760, 210, 13, p.gold)
    + rr(660, 360, 210, 90, 22, p.accent) + text(765, 398, 'limpeza', 27, '#fff', 900) + text(765, 430, '+ registro', 23, '#fff', 800),
    [[370, 250], [760, 210], [665, 365]]),
  clinictriage: (p) => R(
    checklist(105, 105, 300, p, ['alergias', 'remédios', 'histórico', 'alerta'])
    + documentArt(470, 95, 250, 340, p, 'CONSENTIR')
    + shield(795, 250, 0.85, p)
    + rr(690, 400, 220, 62, 31, p.gold) + text(800, 440, 'entendeu?', 26, p.ink, 900)
    + strokePath('M 410 270 L 465 270 M 725 270 L 745 270', p.gold, 9),
    [[150, 150], [595, 265], [795, 250]]),
  clinicrecord: (p) => R(
    documentArt(105, 85, 300, 390, p, 'PRONTUÁRIO')
    + panel(465, 100, 250, 330, p, '#0b2b4a')
    + circ(590, 215, 62, p.cream) + path('M 490 400 C 520 320 660 320 690 400 Z', p.accent2)
    + rr(500, 405, 180, 20, 10, p.cream, 'opacity=".6"')
    + shield(800, 215, 0.8, p, 'lock')
    + rr(700, 370, 190, 66, 33, p.accent) + text(795, 412, 'LGPD', 30, '#fff', 900),
    [[255, 280], [590, 260], [800, 215]]),
  clinicplan: (p) => R(
    [0, 1, 2, 3].map((i) => panel(105 + i * 195, 330 - i * 72, 170, 130, p, i === 3 ? p.accent : '#0a3d36')
      + circ(190 + i * 195, 375 - i * 72, 34, p.gold)
      + text(190 + i * 195, 388 - i * 72, String(i + 1), 32, p.ink, 900)
      + text(190 + i * 195, 435 - i * 72, ['avaliar', 'etapas', 'reavaliar', 'alta'][i], 22, '#fff', 900)).join('')
    + strokePath('M 190 300 C 330 220 560 170 775 130', p.gold, 8, 'stroke-dasharray="14 11"')
    + rr(300, 70, 360, 62, 31, p.cream) + text(480, 110, 'sem promessa de resultado', 25, p.ink, 900),
    [[190, 375], [580, 230], [775, 160]]),
  clinicflow: (p) => R(
    panel(85, 95, 360, 360, p, '#0a3d36') + text(265, 145, 'ÁREA LIMPA', 28, p.accent, 900)
    + [0, 1, 2].map((i) => rr(130 + i * 95, 200, 72, 120, 14, p.cream)
      + rr(142 + i * 95, 225, 48, 16, 8, p.accent)).join('')
    + rr(130, 365, 270, 34, 17, p.accent)
    + panel(545, 95, 330, 360, p, '#3d2a0a') + text(710, 145, 'USADO / RESÍDUO', 27, p.gold, 900)
    + path('M 640 200 L 780 200 L 755 410 L 665 410 Z', '#f59e0b')
    + rr(625, 178, 170, 30, 12, '#b45309') + text(710, 320, 'sai', 34, '#fff', 900)
    + strokePath('M 450 275 L 540 275', p.gold, 12) + path('M 540 275 L 512 255 L 512 295 Z', p.gold),
    [[265, 270], [710, 300], [495, 240]]),
  clinicbio: (p) => R(
    circ(300, 255, 130, p.cream)
    + [0, 1, 2, 3].map((i) => ell(235 + i * 44, 165, 20, 52, p.cream)).join('')
    + path('M 205 300 C 230 400 380 400 400 295 L 385 430 L 220 430 Z', p.cream)
    + [0, 1, 2].map((i) => circ(255 + i * 48, 300 + (i % 2) * 40, 17, p.accent, 'opacity=".85"')).join('')
    + shield(610, 240, 1.0, p)
    + rr(730, 150, 150, 200, 24, p.accent2) + rr(758, 118, 94, 44, 16, p.cream)
    + text(805, 240, 'EPI', 36, '#fff', 900) + text(805, 282, 'pelo risco', 21, '#fff', 800)
    + rr(520, 400, 300, 58, 29, p.gold) + text(670, 438, 'trocar a cada cliente', 24, p.ink, 900),
    [[300, 280], [610, 240], [745, 165]]),
  clinicsterile: (p) => R(
    panel(90, 150, 300, 280, p, '#334155')
    + rr(130, 205, 220, 150, 20, '#0f172a') + circ(240, 280, 58, p.accent, 'opacity=".8"')
    + rr(130, 380, 220, 24, 12, p.gold) + text(240, 185, 'AUTOCLAVE', 25, p.cream, 900)
    + [0, 1, 2].map((i) => rr(465 + i * 28, 160 + i * 78, 250, 62, 14, p.cream)
      + rr(490 + i * 28, 180 + i * 78, 90, 22, 11, i === 1 ? p.accent2 : p.accent)
      + circ(675 + i * 28, 191 + i * 78, 17, p.gold)).join('')
    + checklist(745, 330, 160, p, ['ciclo', 'lote'])
    + strokePath('M 395 290 L 455 290', p.gold, 11) + path('M 455 290 L 428 270 L 428 310 Z', p.gold),
    [[240, 280], [590, 270], [760, 345]]),
  clinicstock: (p) => R(
    [0, 1, 2].map((r) => line(110, 205 + r * 120, 610, 205 + r * 120, p.cream, 10, 'opacity=".7"')
      + [0, 1, 2, 3].map((c) => rr(140 + c * 118, 118 + r * 120, 82, 82, 14, [p.accent, p.accent2, p.gold, p.cream][(r + c) % 4])
        + rr(155 + c * 118, 148 + r * 120, 52, 18, 9, '#fff', 'opacity=".85"')).join('')).join('')
    + magnifier(745, 235, 92, p)
    + rr(650, 390, 230, 70, 22, p.accent) + text(765, 420, 'validade', 27, '#fff', 900)
    + text(765, 448, 'lote rastreável', 21, '#fff', 800),
    [[300, 220], [745, 235], [660, 400]]),
  clinicdevice: (p) => R(
    panel(120, 110, 380, 320, p, '#0b2b4a')
    + rr(165, 155, 290, 130, 20, '#071826') + waveform(190, 220, 240, 80, p, 22)
    + [0, 1, 2].map((i) => circ(205 + i * 105, 350, 34, [p.accent, p.gold, p.accent2][i])).join('')
    + strokePath('M 500 300 C 590 300 590 390 680 390', p.cream, 12)
    + rr(650, 355, 190, 52, 24, p.accent2) + circ(845, 381, 24, p.gold)
    + checklist(690, 95, 190, p, ['manual', 'calibrar', 'revisar']),
    [[310, 260], [745, 385], [705, 110]]),
  clinicteam: (p) => R(
    [[240, 'gestão'], [480, 'técnica'], [720, 'equipe']].map(([x, label], i) =>
      circ(Number(x), 205, 72, ['#c98a5e', '#8d5524', '#e0ac69'][i])
      + path(`M ${Number(x) - 88} 430 C ${Number(x) - 70} 320 ${Number(x) + 70} 320 ${Number(x) + 88} 430 Z`, [p.accent, p.accent2, p.gold][i])
      + rr(Number(x) - 78, 445, 156, 44, 22, p.cream)
      + text(Number(x), 474, String(label), 23, p.ink, 900)).join('')
    + shield(480, 105, 0.55, p)
    + strokePath('M 330 250 L 390 250 M 570 250 L 630 250', p.gold, 9, 'stroke-dasharray="12 9"'),
    [[240, 280], [480, 200], [720, 280]]),
  clinicmoney: (p) => R(
    panel(100, 90, 400, 380, p, p.cream)
    + text(300, 145, 'CONTA ABERTA', 28, p.ink, 900)
    + [['insumo', 'R$'], ['tempo', 'R$'], ['sala+resíduo', 'R$'], ['margem', '%']].map(([a, b], i) =>
      rr(140, 180 + i * 62, 220, 20, 10, i === 3 ? p.accent : '#bfe9df')
      + text(140, 172 + i * 62, a, 20, p.ink, 800, 'start')
      + text(455, 200 + i * 62, b, 24, p.ink, 900)).join('')
    + circ(690, 215, 110, p.gold) + circ(690, 215, 88, 'none', `stroke="#b45309" stroke-width="7"`)
    + text(690, 242, 'R$', 62, p.ink, 900)
    + documentArt(625, 345, 230, 130, p, 'CONTRATO'),
    [[300, 280], [625, 150], [640, 360]]),
  clinicmarketing: (p) => R(
    panel(95, 105, 300, 340, p, '#475569') + text(245, 155, 'ANTES', 28, p.cream, 900)
    + circ(245, 265, 72, '#cbd5e1') + path('M 165 445 C 190 360 300 360 325 445 Z', '#94a3b8')
    + panel(455, 105, 300, 340, p, '#0a3d36') + text(605, 155, 'DEPOIS', 28, p.accent, 900)
    + circ(605, 265, 72, '#e0ac69') + path('M 525 445 C 550 360 660 360 685 445 Z', p.accent2)
    + shield(825, 215, 0.72, p)
    + rr(720, 360, 190, 70, 22, p.gold) + text(815, 390, 'autorizado', 25, p.ink, 900)
    + text(815, 418, 'sem promessa', 20, p.ink, 800),
    [[245, 280], [605, 280], [825, 215]]),
  clinicemergency: (p) => R(
    circ(330, 270, 150, '#dc2626') + rr(285, 185, 90, 170, 14, '#fff') + rr(245, 225, 170, 90, 14, '#fff')
    + panel(555, 110, 320, 180, p, p.cream)
    + text(715, 168, 'PARAR', 36, '#dc2626', 900) + text(715, 212, 'proteger · acionar', 24, p.ink, 800)
    + text(715, 250, 'registrar', 24, p.ink, 800)
    + rr(555, 340, 320, 92, 24, p.accent) + text(715, 380, 'acompanhar', 29, '#fff', 900)
    + text(715, 412, 'até resolver', 23, '#fff', 800),
    [[330, 270], [575, 130], [575, 360]]),
  clinicafter: (p) => R(
    documentArt(100, 85, 290, 390, p, 'ORIENTAÇÃO PÓS')
    + phone(470, 70, 230, 420, p)
    + rr(500, 130, 170, 64, 20, p.accent) + text(585, 170, 'como você', 23, '#fff', 900)
    + rr(500, 215, 140, 64, 20, p.cream) + text(570, 255, 'está?', 23, p.ink, 900)
    + rr(500, 300, 170, 64, 20, p.gold) + text(585, 340, 'retorno', 24, p.ink, 900)
    + circ(805, 215, 82, p.accent2) + text(805, 232, '!', 76, '#fff', 900)
    + rr(715, 340, 190, 76, 22, p.cream) + text(810, 372, 'sinal de', 23, p.ink, 900)
    + text(810, 400, 'alerta', 23, p.ink, 900),
    [[245, 280], [500, 105], [805, 215]]),
  clinicwaste: (p) => R(
    [[180, '#64748b', 'comum'], [400, '#f59e0b', 'infectante'], [620, '#dc2626', 'perfuro'], [815, '#7c3aed', 'químico']].map(([x, color, label]) =>
      path(`M ${Number(x) - 78} 190 L ${Number(x) + 78} 190 L ${Number(x) + 58} 440 L ${Number(x) - 58} 440 Z`, String(color))
      + rr(Number(x) - 88, 160, 176, 34, 14, '#1f2937')
      + text(Number(x), 330, String(label), 23, '#fff', 900)).join('')
    + strokePath('M 585 120 L 650 185', p.cream, 9) + circ(578, 112, 15, p.gold)
    + rr(300, 462, 360, 46, 23, p.accent) + text(480, 492, 'coleta com comprovante', 24, '#fff', 900),
    [[400, 225], [620, 225], [325, 470]]),
  cliniclicense: (p) => R(
    documentArt(110, 80, 320, 400, p, 'LICENÇA')
    + circ(360, 405, 58, p.gold) + circ(360, 405, 42, 'none', `stroke="#b45309" stroke-width="6"`)
    + text(360, 422, '✓', 48, p.ink, 900)
    + checklist(520, 100, 300, p, ['alvará', 'sanitária', 'resp. técnica', 'validade'])
    + rr(545, 425, 280, 56, 28, p.accent) + text(685, 461, 'fonte oficial', 26, '#fff', 900),
    [[270, 270], [545, 125], [560, 445]]),
  clinicindicators: (p) => R(
    panel(95, 90, 520, 380, p, '#0b2b4a') + chart(145, 140, 420, 240, p)
    + text(355, 445, 'segurança · agenda · retorno · caixa', 23, p.cream, 800)
    + magnifier(745, 225, 95, p)
    + checklist(680, 360, 205, p, ['auditar', 'corrigir']),
    [[355, 260], [745, 225], [695, 375]]),
  circuit: (p) => R(
    rr(105, 190, 190, 190, 22, '#17212b', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="3"`)
    + text(200, 255, '12,6V', 40, p.accent, 900) + text(200, 300, 'bateria', 22, p.cream, 800)
    + rr(150, 150, 34, 42, 8, '#dc2626') + rr(218, 150, 34, 42, 8, '#334155')
    + text(167, 140, '+', 30, '#f87171', 900) + text(235, 140, '−', 30, p.cream, 900)
    + strokePath('M 295 210 L 470 210 L 470 150 L 640 150', '#f87171', 9)
    + strokePath('M 295 350 L 470 350 L 470 410 L 640 410', p.accent, 9)
    + circ(470, 210, 13, p.gold) + circ(470, 350, 13, p.gold)
    + panel(640, 105, 235, 350, p, '#0b1220')
    + text(757, 155, 'multímetro', 24, p.cream, 900)
    + rr(672, 180, 170, 74, 14, '#052e16') + text(757, 228, '0,18V', 38, p.accent, 900)
    + circ(757, 325, 52, '#1f2937', `stroke="${p.gold}" stroke-width="6"`)
    + line(757, 325, 790, 292, p.gold, 7)
    + text(757, 425, 'queda no caminho', 21, p.gold, 900)
    + strokePath('M 640 410 L 560 410 M 545 396 L 575 410 L 545 424', p.accent, 7)
    + text(480, 462, 'retorno pela massa', 21, p.accent, 800),
    [[200, 260], [470, 210], [757, 220]]),
  scanner: (p) => R(
    panel(120, 85, 430, 360, p, '#0b1220')
    + text(335, 140, 'SCANNER', 28, p.accent, 900)
    + rr(155, 165, 360, 58, 14, '#7f1d1d') + text(335, 203, 'P0301 · cilindro 1', 27, '#fff', 900)
    + waveform(160, 300, 350, 95, p, 26)
    + text(335, 405, 'código orienta · medição decide', 21, p.gold, 900)
    + strokePath('M 550 330 C 650 330 650 410 745 410', p.cream, 10)
    + rr(720, 378, 130, 64, 16, '#17212b', `stroke="${p.accent}" stroke-width="4"`)
    + text(785, 418, 'OBD', 28, p.accent, 900)
    + magnifier(745, 205, 88, p)
    + circ(745, 205, 30, p.gold) + text(745, 215, 'V', 30, p.ink, 900),
    [[335, 195], [335, 300], [745, 205]]),
  enginecheck: (p) => R(
    panel(95, 110, 330, 320, p, '#0b1220')
    + text(260, 165, 'COMPRESSÃO', 25, p.accent, 900)
    + [0, 1, 2, 3].map((i) => rr(140 + i * 72, 330 - [150, 142, 60, 148][i], 48, [150, 142, 60, 148][i], 10,
      i === 2 ? '#ef4444' : p.accent)).join('')
    + line(125, 330, 400, 330, p.cream, 5, 'opacity=".6"')
    + text(260, 385, 'cilindro diferente denuncia', 20, p.gold, 800)
    + circ(590, 230, 105, '#17212b', `stroke="${p.gold}" stroke-width="8"`)
    + text(590, 215, 'pressão', 24, p.cream, 900) + text(590, 262, 'de óleo', 24, p.cream, 900)
    + line(590, 290, 650, 180, '#ef4444', 8) + circ(590, 290, 11, p.gold)
    + documentArt(735, 120, 170, 240, p, 'FLUIDO')
    + rr(735, 395, 175, 58, 29, p.accent) + text(822, 432, 'antes de abrir', 21, '#fff', 900),
    [[260, 240], [590, 230], [820, 230]]),
  approvalproof: (p) => R(
    phone(345, 50, 285, 475, p)
    + rr(378, 98, 220, 120, 18, '#12314a')
    + circ(440, 140, 30, p.gold) + path('M 378 218 C 440 160 510 218 598 165 L 598 218 Z', p.accent, 'opacity=".85"')
    + text(488, 245, 'foto da prova', 20, p.cream, 800)
    + rr(378, 272, 220, 44, 12, p.cream) + text(488, 301, 'pastilha 2,1 mm', 21, p.ink, 900)
    + rr(378, 330, 220, 44, 12, '#fef3c7') + text(488, 359, 'peça + mão de obra', 20, p.ink, 900)
    + rr(378, 392, 220, 58, 29, p.accent) + text(488, 430, 'APROVAR', 27, '#fff', 900)
    + checklist(105, 140, 205, p, ['prova', 'preço', 'destino'])
    + circ(770, 215, 72, p.gold) + text(770, 238, '✓', 62, p.ink, 900)
    + rr(680, 325, 185, 56, 28, p.cream) + text(772, 361, 'registrado', 23, p.ink, 900)
    + text(772, 430, 'sem desconfiança', 21, p.accent, 900),
    [[150, 210], [488, 300], [770, 215]]),
  handover: (p) => R(
    path('M 110 360 C 130 280 230 245 360 245 L 470 245 C 570 245 660 285 700 360 L 730 360 C 765 360 785 385 785 420 L 785 450 L 105 450 L 105 405 C 105 378 105 368 110 360 Z', p.accent, 'opacity=".9"')
    + path('M 255 330 C 285 278 345 262 415 262 L 470 262 C 545 262 615 288 650 330 Z', '#0b1220')
    + circ(240, 452, 52, '#111827') + circ(240, 452, 24, '#cbd5e1')
    + circ(635, 452, 52, '#111827') + circ(635, 452, 24, '#cbd5e1')
    + circ(480, 150, 52, 'none', `stroke="${p.gold}" stroke-width="13"`)
    + line(520, 185, 610, 265, p.gold, 15) + line(575, 235, 615, 205, p.gold, 13)
    + line(600, 258, 642, 228, p.gold, 13)
    + checklist(700, 70, 205, p, ['teste', 'garantia', 'pós-venda'])
    + rr(105, 95, 250, 62, 31, p.cream) + text(230, 135, 'chave entregue', 24, p.ink, 900),
    [[230, 125], [480, 150], [740, 130]]),
  warranty: (p) => R(
    shield(270, 265, 1.35, p)
    + text(270, 455, 'garantia escrita', 24, p.accent, 900)
    + panel(500, 95, 330, 300, p, p.cream)
    + rr(500, 95, 330, 58, 24, p.accent) + text(665, 133, 'AGENDA', 27, '#fff', 900)
    + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) =>
      rr(528 + (i % 4) * 74, 178 + Math.floor(i / 4) * 66, 56, 48, 10,
        i === 5 ? p.gold : '#dbeafe')).join('')
    + circ(665, 268, 24, '#dc2626') + text(665, 277, '✓', 26, '#fff', 900)
    + documentArt(520, 415, 300, 95, p, 'PRAZO E PREÇO'),
    [[270, 265], [665, 240], [650, 455]]),
  flexcan: (p) => R(
    rr(95, 130, 205, 330, 24, '#17212b', `stroke="${p.cream}" stroke-opacity=".55" stroke-width="3"`)
    + rr(120, 160, 155, 92, 16, '#052e16') + text(197, 198, 'FLEX', 34, p.accent, 900)
    + text(197, 232, 'etanol · gasolina', 19, p.cream, 800)
    + rr(125, 285, 66, 105, 12, '#16a34a') + text(158, 345, 'E', 36, '#fff', 900)
    + rr(205, 285, 66, 105, 12, '#f59e0b') + text(238, 345, 'G', 36, '#fff', 900)
    + text(197, 432, 'combustível conferido', 16, p.gold, 800)
    + network(565, 215, p, 0.62)
    + text(565, 392, 'rede CAN dos módulos', 22, p.accent2, 900)
    + strokePath('M 300 300 C 390 300 390 215 440 215', p.gold, 8, 'stroke-dasharray="12 9"')
    + path('M 770 330 L 875 500 L 665 500 Z', '#f97316')
    + path('M 782 385 L 758 445 L 782 445 L 762 488 L 800 428 L 776 428 L 798 385 Z', '#111827')
    + rr(600, 85, 325, 60, 30, '#7c2d12') + text(762, 124, 'ALTA TENSÃO: NÃO TOCAR', 19, '#fff', 900)
    + strokePath('M 700 145 C 720 220 745 260 770 320', '#f97316', 13),
    [[118, 152], [565, 215], [720, 415]]),
  clinicfinance: (p) => R(
    panel(85, 90, 370, 380, p, p.cream)
    + text(270, 145, 'ANEXO × PREÇO', 27, p.ink, 900)
    + [['receita', 'R$'], ['insumo', 'R$'], ['imposto', 'R$'], ['equilíbrio', 'mês']].map(([a, b], i) =>
      text(125, 205 + i * 62, a, 22, p.ink, 800, 'start')
      + rr(125, 218 + i * 62, 215, 18, 9, i === 3 ? p.accent : '#bfe9df')
      + text(415, 235 + i * 62, b, 23, p.ink, 900)).join('')
    + panel(520, 90, 355, 250, p, '#0b2b4a') + chart(560, 125, 275, 150, p)
    + text(697, 315, 'ponto de equilíbrio', 23, p.cream, 900)
    + circ(610, 430, 52, p.gold) + text(610, 448, 'R$', 38, p.ink, 900)
    + strokePath('M 700 430 L 850 430', p.accent, 10)
    + path('M 850 430 L 818 410 L 818 450 Z', p.accent)
    + text(775, 395, 'quantos pagam o mês', 20, p.accent, 800),
    [[270, 260], [697, 200], [610, 430]]),
  clinicprotocol: (p) => R(
    rr(110, 190, 300, 240, 26, '#dc2626')
    + rr(225, 140, 70, 52, 14, 'none', `stroke="${p.cream}" stroke-width="10"`)
    + rr(235, 255, 50, 115, 10, '#fff') + rr(202, 288, 115, 50, 10, '#fff')
    + text(260, 472, 'kit de emergência', 23, p.accent, 900)
    + path('M 540 150 L 700 150 L 675 430 L 565 430 Z', '#f59e0b')
    + rr(525, 118, 190, 36, 14, '#b45309')
    + text(620, 300, 'PERFURO', 27, '#fff', 900) + text(620, 335, 'CORTANTE', 27, '#fff', 900)
    + strokePath('M 470 105 L 560 180', p.cream, 9) + circ(462, 97, 15, p.gold)
    + checklist(730, 120, 190, p, ['parar', 'lavar', 'notificar'])
    + rr(720, 405, 200, 58, 29, p.accent) + text(820, 442, 'passo escrito', 22, '#fff', 900),
    [[205, 225], [560, 215], [742, 138]]),
  clinicnosell: (p) => R(
    circ(285, 265, 135, '#dc2626')
    + rr(180, 240, 210, 52, 26, '#fff')
    + text(285, 455, 'não vender também é gestão', 23, p.accent, 900)
    + documentArt(500, 85, 240, 320, p, 'FONTES')
    + shield(815, 200, 0.85, p)
    + rr(700, 350, 225, 66, 33, p.gold) + text(812, 392, 'limite respeitado', 22, p.ink, 900)
    + strokePath('M 430 300 C 500 300 560 360 690 380', p.gold, 8, 'stroke-dasharray="12 9"'),
    [[285, 265], [620, 240], [815, 200]]),
  /* ---- Onda 2 Art: gramática de cena ----
   * Pintura: cavalete mostrando a técnica da seção na tela.
   * Fotografia: visor (moldura + terços + HUD) sobre a cena real.
   * Marcador numerado nunca sobre texto: pontos em elementos da cena. */
  'cena-desenho': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#fff8ec')
      + strokePath('M 462 150 L 498 150 L 504 215 C 545 265 550 330 542 390 L 418 390 C 410 330 415 265 456 215 Z', '#7c4a21', 9)
      + strokePath('M 320 390 L 650 390', '#7c4a21', 6)
      + path('M 400 390 L 455 210 L 520 390 Z', p.accent2, 'opacity=".35"')
      + ell(560, 175, 52, 40, p.gold, 'opacity=".85"')
      + [350, 480, 610].map((x) => line(x, 100, x, 420, p.accent, 2, 'stroke-dasharray="7 9" opacity=".5"')).join('')
      + strokePath('M 300 150 C 420 110 560 130 660 105', p.accent, 5, 'opacity=".8"'))
    + bottle(150, 300, p) + brush(745, 330, 0.85, p, 40, '#7c4a21'),
    [[480, 290], [150, 300], [350, 300]]),
  'cena-materiais': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#bfe9ff')
      + circ(590, 175, 46, p.gold)
      + path('M 262 350 C 380 250 500 340 698 240 L 698 428 L 262 428 Z', '#2f7d4f')
      + path('M 262 428 C 420 360 560 425 698 355 L 698 428 Z', '#17452d'))
    + tube(140, 285, 0.8, '#ef4444', 'COR', -10) + tube(205, 300, 0.72, '#2563eb', 'AZUL', 9)
    + rr(735, 120, 130, 170, 14, '#bfe9ff') + circ(832, 158, 20, p.gold)
    + path('M 735 262 C 785 225 825 262 865 238 L 865 290 L 735 290 Z', '#2f7d4f')
    + rr(735, 120, 130, 170, 14, 'none', 'stroke="#b7793f" stroke-width="9"')
    + line(800, 120, 800, 290, '#b7793f', 8)
    + line(735, 205, 865, 205, '#b7793f', 8)
    + path('M 745 140 L 790 185 M 855 140 L 810 185', 'none', `stroke="${p.gold}" stroke-width="6" stroke-linecap="round"`)
    + rr(745, 360, 110, 78, 16, '#334155') + rr(775, 338, 50, 26, 8, p.accent)
    + shield(150, 450, 0.42, p, 'lock'),
    [[140, 222], [800, 205], [800, 400]]),
  'cena-cor': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#fff8ec')
      + colorWheel(430, 260, 128)
      + ell(610, 185, 62, 40, '#ef4444') + ell(630, 270, 62, 40, '#2563eb')
      + ell(605, 355, 66, 42, '#6b4a2f') + text(605, 363, 'neutro', 21, '#fff', 900))
    + paletteArt(150, 400, p) + brush(770, 330, 0.9, p, 42, '#6b4a2f'),
    [[355, 175], [618, 228], [150, 400]]),
  'cena-valor': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#e8e2d5')
      + circ(430, 255, 118, '#9aa5b1')
      + path('M 430 137 A 118 118 0 0 1 430 373 C 495 310 495 200 430 137 Z', '#23272e', 'opacity=".92"')
      + ell(388, 205, 42, 66, '#ffffff', 'opacity=".9"')
      + ell(500, 400, 150, 22, '#23272e', 'opacity=".65"')
      + Array.from({ length: 5 }, (_, i) => rr(590, 120 + i * 58, 78, 48, 6, `rgb(${242 - i * 52},${242 - i * 52},${242 - i * 52})`)).join(''))
    + circ(140, 150, 44, p.gold)
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = i / 8 * Math.PI * 2;
      return line(140 + Math.cos(a) * 58, 150 + Math.sin(a) * 58, 140 + Math.cos(a) * 78, 150 + Math.sin(a) * 78, p.gold, 6);
    }).join('')
    + path('M 195 185 L 330 235', 'none', `stroke="${p.gold}" stroke-width="7" stroke-linecap="round" stroke-dasharray="12 9"`)
    + brush(770, 340, 0.85, p, 42, '#23272e'),
    [[140, 150], [629, 260], [470, 340]]),
  'cena-composicao': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#bfe9ff')
      + circ(575, 185, 44, p.gold) + circ(575, 185, 66, 'none', `stroke="${p.accent}" stroke-width="5" stroke-dasharray="11 9"`)
      + path('M 262 360 C 390 265 500 350 698 255 L 698 428 L 262 428 Z', '#2f7d4f')
      + path('M 430 428 C 465 365 520 345 600 300 L 632 318 C 545 370 520 400 525 428 Z', '#f4e4bc')
      + [407, 553].map((x) => line(x, 92, x, 428, '#ffffff', 3, 'stroke-dasharray="10 10" opacity=".85"')).join('')
      + [204, 316].map((y) => line(262, y, 698, y, '#ffffff', 3, 'stroke-dasharray="10 10" opacity=".85"')).join(''))
    + [0, 1, 2].map((i) => panel(105, 120 + i * 118, 118, 96, p, '#fff8ec')
      + circ(165, 150 + i * 118, 17, p.gold)
      + path(`M 105 ${196 + i * 118} C 145 ${160 + i * 118} 185 ${195 + i * 118} 223 ${168 + i * 118} L 223 ${216 + i * 118} L 105 ${216 + i * 118} Z`, '#2f7d4f')).join('')
    + brush(775, 340, 0.85, p, 42, p.accent),
    [[575, 185], [340, 150], [480, 390]]),
  'cena-pincelada': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#fff8ec')
      + path('M 285 250 C 410 150 560 300 680 175 L 695 245 C 575 375 425 230 305 330 Z', p.accent, 'opacity=".95"')
      + path('M 290 400 C 430 290 550 425 675 305', 'none', `stroke="${p.accent2}" stroke-width="46" stroke-linecap="round" opacity=".9"`)
      + path('M 300 175 C 430 120 560 190 665 140', 'none', `stroke="${p.gold}" stroke-width="34" stroke-linecap="round" opacity=".9"`)
      + path('M 305 238 C 425 150 555 290 672 188', 'none', 'stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".55"')
      + path('M 300 392 C 435 292 548 412 665 308', 'none', 'stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".5"'))
    + brush(720, 300, 1.15, p, 42, p.accent)
    + panel(95, 330, 130, 120, p, '#fff8ec')
    + [0, 1, 2].map((i) => path(`M 112 ${368 + i * 32} C 145 ${348 + i * 32} 180 ${382 + i * 32} 208 ${360 + i * 32}`, 'none',
      `stroke="${[p.accent, p.accent2, '#7c4a21'][i]}" stroke-width="${10 - i * 2}" stroke-linecap="round"`)).join(''),
    [[720, 300], [480, 290], [160, 390]]),
  'cena-aquarela': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#fffdf5')
      + rr(262, 92, 436, 20, 4, '#d6c9a8') + rr(262, 408, 436, 20, 4, '#d6c9a8')
      + path('M 300 300 C 285 195 390 140 480 165 C 575 190 590 285 520 340 C 450 395 320 385 300 300 Z', '#38bdf8', 'opacity=".45"')
      + path('M 415 385 C 405 300 500 255 585 280 C 670 305 675 390 600 415 C 520 440 425 435 415 385 Z', '#f472b6', 'opacity=".4"')
      + path('M 355 215 C 360 145 470 115 545 145 C 615 172 610 245 535 262 C 460 278 350 270 355 215 Z', '#facc15', 'opacity=".45"')
      + path('M 300 300 C 285 195 390 140 480 165 C 575 190 590 285 520 340', 'none', 'stroke="#0284c7" stroke-width="5" opacity=".5"')
      + circ(610, 165, 40, '#ffffff', 'opacity=".97"')
      + path('M 300 390 C 420 320 540 395 665 325', 'none', `stroke="${p.accent2}" stroke-width="9" stroke-linecap="round" opacity=".65"`)
      + [0, 1, 2, 3, 4].map((i) => ell(330 + i * 72, 395 - (i % 2) * 14, 30, 10, '#38bdf8', 'opacity=".35"')).join(''))
    + rr(105, 385, 105, 70, 14, '#bae6fd', 'opacity=".9"') + ell(157, 388, 52, 12, '#e0f2fe')
    + brush(765, 330, 0.9, p, 42, '#38bdf8'),
    [[610, 165], [157, 420], [480, 300]]),
  'cena-acrilica': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#f8fafc')
      + rr(292, 122, 376, 276, 10, '#38bdf8')
      + path('M 292 335 C 420 240 540 340 668 235 L 668 398 L 292 398 Z', '#166534')
      + circ(575, 185, 40, p.gold)
      + path('M 320 398 C 430 325 545 398 640 315 L 668 345 L 668 398 Z', '#7c2d12', 'opacity=".85"')
      + path('M 292 122 L 470 122 L 292 300 Z', '#ffffff', 'opacity=".28"'))
    + [0, 1, 2].map((i) => rr(745 + i * 16, 130 + i * 56, 128, 40, 13, [p.accent, p.accent2, p.gold][i], 'opacity=".92"')).join('')
    + rr(95, 300, 130, 155, 10, '#c9a06c') + rr(112, 275, 130, 155, 10, '#e5d3ae')
    + tube(800, 410, 0.72, p.accent, 'ACRÍLICA', 8),
    [[820, 205], [480, 300], [160, 375]]),
  'cena-oleo': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#f8fafc')
      + path('M 262 370 C 390 240 510 365 698 245 L 698 428 L 262 428 Z', '#365314')
      + circ(590, 180, 42, '#facc15')
      + path('M 262 428 C 430 355 560 425 698 350 L 698 428 Z', '#713f12')
      + [0, 1, 2].map((i) => rr(295 + i * 34, 118 + i * 30, 235 - i * 34, 24, 12, ['#a16207', '#ca8a04', '#eab308'][i], 'opacity=".95"')).join(''))
    + paletteArt(150, 390, p)
    + circ(800, 165, 52, p.cream) + circ(800, 165, 52, 'none', `stroke="${p.accent}" stroke-width="6"`)
    + line(800, 165, 800, 128, p.ink, 7) + line(800, 165, 828, 182, p.ink, 7)
    + rr(730, 360, 125, 82, 16, '#334155') + rr(762, 336, 60, 28, 8, p.accent)
    + path('M 85 165 C 130 140 195 145 228 170 L 218 240 C 175 262 115 258 92 238 Z', '#e5d3ae', 'opacity=".97"')
    + path('M 100 190 C 145 172 190 176 218 192 M 98 218 C 142 202 188 206 214 220', 'none', 'stroke="#b7793f" stroke-width="5" opacity=".6"')
    + ell(150, 205, 26, 14, '#365314', 'opacity=".55"') + ell(195, 228, 18, 10, '#713f12', 'opacity=".5"'),
    [[410, 165], [800, 165], [792, 400]]),
  'cena-paisagem': (p) => R(
    rr(70, 60, 820, 410, 24, '#bfe9ff')
    + circ(760, 140, 48, p.gold)
    + path('M 70 330 L 260 190 L 390 310 L 540 175 L 890 360 L 890 470 L 70 470 Z', '#7d94a8', 'opacity=".75"')
    + path('M 70 405 C 280 320 470 410 890 330 L 890 470 L 70 470 Z', '#2f7d4f')
    + easel(p,
      rr(262, 92, 436, 336, 6, '#bfe9ff')
      + circ(590, 175, 42, p.gold)
      + path('M 262 345 L 400 225 L 490 320 L 575 235 L 698 350 L 698 428 L 262 428 Z', '#5b7d99')
      + path('M 262 428 C 420 360 560 425 698 360 L 698 428 Z', '#17452d')),
    [[480, 300], [820, 300], [180, 420]]),
  'cena-retrato': (p) => R(
    easel(p,
      rr(262, 92, 436, 336, 6, '#f8e8d8')
      + ell(480, 225, 105, 132, '#c98a5e')
      + path('M 375 205 C 380 95 580 90 586 210 C 545 145 420 140 375 205 Z', '#2b1608')
      + ell(440, 225, 15, 9, p.ink) + ell(522, 225, 15, 9, p.ink)
      + strokePath('M 480 235 C 470 268 470 288 488 296', '#8a5632', 6)
      + strokePath('M 442 332 C 468 348 498 348 520 332', '#8a3b3b', 8)
      + path('M 345 428 C 368 355 595 355 618 428 Z', p.accent2)
      + [375, 480, 586].map((x) => line(x, 100, x, 420, p.accent, 2, 'stroke-dasharray="7 9" opacity=".55"')).join('')
      + path('M 262 92 L 480 92 L 375 428 L 262 428 Z', '#ffffff', 'opacity=".18"'))
    + paletteArt(140, 400, p) + brush(150, 265, 0.8, p, 38, '#c98a5e')
    + checklist(722, 150, 208, p, ['consentiu', 'revisou']),
    [[480, 225], [345, 175], [764, 252]]),
  'cena-obra-pronta': (p) => R(
    rr(215, 65, 530, 400, 16, '#7c4a21') + rr(245, 95, 470, 340, 8, '#bfe9ff')
    + circ(605, 180, 44, p.gold)
    + path('M 245 355 C 380 250 500 360 715 245 L 715 435 L 245 435 Z', '#2f7d4f')
    + path('M 245 435 C 420 365 560 432 715 355 L 715 435 Z', '#17452d')
    + strokePath('M 590 408 C 620 392 650 414 690 398', p.cream, 6)
    + phone(105, 285, 105, 190, p) + circ(157, 380, 27, p.accent)
    + rr(130, 322, 54, 40, 6, '#bfe9ff') + circ(168, 336, 9, p.gold)
    + path('M 760 320 L 862 320 L 888 378 L 808 468 L 732 388 Z', p.gold)
    + circ(782, 355, 13, p.ink)
    + documentArt(745, 95, 150, 190, p, 'FICHA')
    + [0, 1, 2, 3].map((i) => rr(772, 168 + i * 28, 96 - (i % 2) * 26, 10, 5, '#8a5632', 'opacity=".65"')).join(''),
    [[640, 405], [157, 380], [812, 412]]),
  'visor-olhar': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#bfe9ff')
      + [0, 1, 2, 3].map((i) => rr(140 + i * 175, 150 + (i % 2) * 38, 120, 320 - (i % 2) * 38, 8, ['#7d94a8', '#5b7d99', '#94a8ba', '#6b8aa5'][i])).join('')
      + rr(110, 405, 740, 65, 10, '#475569')
      + path('M 385 405 C 392 322 568 322 575 405 Z', p.accent2) + circ(480, 282, 44, '#c98a5e')
      + path('M 436 269 C 440 225 522 223 526 272 C 502 247 460 246 436 269 Z', '#2b1608')
      + path('M 700 470 C 720 390 800 380 850 320 L 850 470 Z', '#2f7d4f'),
      '35 mm'),
    [[480, 340], [250, 300], [720, 150]]),
  'visor-luz': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#f8e8d8')
      + rr(135, 90, 215, 330, 12, '#fff7d6') + line(242, 90, 242, 420, '#b7793f', 8)
      + line(135, 255, 350, 255, '#b7793f', 8)
      + path('M 350 120 L 560 200 L 560 400 L 350 430 Z', p.gold, 'opacity=".28"')
      + ell(560, 265, 105, 132, '#c98a5e')
      + path('M 455 240 C 460 125 662 120 668 245 C 625 175 500 172 455 240 Z', '#2b1608')
      + path('M 560 133 A 105 132 0 0 1 560 397 C 625 330 625 200 560 133 Z', '#6b3a22', 'opacity=".55"')
      + ell(522, 262, 14, 9, p.ink) + ell(602, 262, 14, 9, p.ink)
      + strokePath('M 525 350 C 550 366 578 366 600 350', '#8a3b3b', 8)
      + path('M 720 170 L 830 230 L 800 420 L 700 360 Z', '#ffffff', 'opacity=".95"')
      + path('M 720 270 L 640 290', 'none', `stroke="${p.gold}" stroke-width="7" stroke-linecap="round" stroke-dasharray="12 9"`),
      'janela lateral'),
    [[242, 255], [620, 280], [765, 300]]),
  'visor-camera': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#dcecf5')
      + path('M 110 390 C 300 315 520 400 850 325 L 850 470 L 110 470 Z', '#2f7d4f')
      + circ(745, 150, 42, p.gold)
      + ell(480, 320, 150, 62, '#7d94a8', 'opacity=".6"'),
      '24 · 50 · 85 mm')
    + phone(150, 210, 110, 205, p) + circ(205, 270, 24, p.accent2) + circ(205, 270, 11, '#0f172a')
    + cameraArt(650, 300, 0.95, p),
    [[205, 270], [650, 300], [792, 222]]),
  'visor-exposicao': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#bfe9ff')
      + circ(720, 150, 46, p.gold)
      + path('M 110 390 C 320 300 540 400 850 315 L 850 470 L 110 470 Z', '#2f7d4f')
      + path('M 252 405 C 258 330 402 330 408 405 Z', p.accent2) + circ(330, 292, 42, '#c98a5e')
      + path('M 290 279 C 294 239 368 237 372 282 C 350 259 312 258 290 279 Z', '#2b1608')
      + circ(610, 290, 92, p.ink) + circ(610, 290, 58, '#1e293b')
      + Array.from({ length: 6 }, (_, i) => {
        const a = i / 6 * Math.PI * 2;
        return path(`M 610 290 L ${610 + Math.cos(a) * 88} ${290 + Math.sin(a) * 88} L ${610 + Math.cos(a + 0.9) * 88} ${290 + Math.sin(a + 0.9) * 88} Z`, '#475569', 'opacity=".9"');
      }).join('')
      + circ(610, 290, 30, '#bae6fd')
      + circ(762, 392, 46, '#ffffff') + circ(762, 392, 46, 'none', `stroke="${p.accent}" stroke-width="7"`)
      + line(762, 392, 762, 362, p.ink, 7) + line(762, 392, 786, 404, p.ink, 7)
      + rr(150, 360, 128, 88, 12, '#14532d')
      + Array.from({ length: 22 }, (_, i) => circ(168 + (i * 37) % 95, 376 + (i * 23) % 58, 3.5, '#bbf7d0', 'opacity=".8"')).join(''),
      'f/2.8 · 1/250 · ISO 400'),
    [[610, 290], [762, 392], [214, 404]]),
  'visor-retrato': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#dcecf5')
      + ell(430, 270, 120, 150, '#c98a5e')
      + path('M 310 240 C 315 105 548 100 553 245 C 505 165 360 160 310 240 Z', '#2b1608')
      + ell(388, 268, 15, 9, p.ink) + ell(475, 268, 15, 9, p.ink)
      + strokePath('M 392 362 C 418 380 448 380 472 362', '#8a3b3b', 9)
      + path('M 285 470 C 305 390 560 390 580 470 Z', p.accent)
      + rr(338, 168, 185, 185, 14, 'none', `stroke="${p.accent}" stroke-width="5" stroke-dasharray="12 9"`),
      'foco no olho')
    + checklist(648, 150, 208, p, ['consentiu', 'revisou']),
    [[430, 180], [388, 268], [690, 252]]),
  'visor-rua': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#f4e4bc')
      + [0, 1, 2].map((i) => rr(130 + i * 150, 130 + (i % 2) * 45, 105, 285 - (i % 2) * 45, 8, ['#c9a06c', '#a87e4f', '#d6b98a'][i])).join('')
      + rr(110, 400, 740, 70, 10, '#78716c')
      + ell(620, 335, 72, 62, p.accent2) + circ(620, 262, 34, '#8a5632')
      + path('M 700 470 C 715 405 775 390 820 350 L 850 470 Z', '#2f7d4f')
      + [0, 1, 2].map((i) => panel(128 + i * 104, 386, 92, 70, p, '#fff8ec')
        + rr(138 + i * 104, 396, 72, 42, 6, '#bfe9ff')
        + circ(192 + i * 104, 408, 9, p.gold)
        + path(`M ${138 + i * 104} 438 C ${160 + i * 104} 418 ${188 + i * 104} 438 ${210 + i * 104} 424 L ${210 + i * 104} 438 Z`, '#2f7d4f')).join(''),
      'esperar o momento'),
    [[620, 320], [300, 220], [278, 422]]),
  'visor-produto': (p) => R(
    viewfinder(p,
      rr(110, 65, 740, 405, 18, '#f8fafc')
      + rr(110, 385, 740, 85, 10, '#e5d3ae')
      + path('M 400 385 C 400 265 445 210 480 210 C 515 210 560 265 560 385 Z', p.accent2)
      + ell(480, 210, 42, 16, '#0f766e') + ell(452, 300, 22, 58, '#ffffff', 'opacity=".55"')
      + path('M 415 330 C 455 305 505 355 545 325', 'none', `stroke="${p.gold}" stroke-width="10" stroke-linecap="round"`)
      + rr(585, 150, 190, 190, 16, '#ffffff') + circ(680, 245, 62, 'none', `stroke="${p.accent}" stroke-width="6"`)
      + path('M 640 285 C 665 225 700 300 725 235', 'none', `stroke="${p.gold}" stroke-width="12" stroke-linecap="round"`)
      + rr(180, 410, 300, 26, 6, '#fef3c7')
      + Array.from({ length: 11 }, (_, i) => line(195 + i * 27, 410, 195 + i * 27, 410 + (i % 5 === 0 ? 24 : 13), p.ink, 3)).join(''),
      'f/8 · detalhe provado'),
    [[480, 300], [330, 423], [680, 245]]),
  'visor-edicao': (p) => R(
    panel(105, 70, 520, 400, p, '#0f172a')
    + rr(130, 95, 470, 275, 12, '#bfe9ff')
    + circ(490, 170, 38, p.gold)
    + path('M 130 320 C 280 245 430 330 600 260 L 600 370 L 130 370 Z', '#2f7d4f')
    + rr(130, 95, 235, 275, 12, '#94a3b8', 'opacity=".55"')
    + line(365, 95, 365, 370, '#ffffff', 5) + circ(365, 232, 24, p.accent)
    + path('M 355 232 L 375 232 M 365 222 L 365 242', 'none', `stroke="${p.ink}" stroke-width="5" stroke-linecap="round"`)
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => rr(150 + i * 52, 445 - [18, 34, 52, 66, 58, 40, 24, 12][i], 38, [18, 34, 52, 66, 58, 40, 24, 12][i], 4, p.accent2)).join('')
    + database(755, 215, 0.85, p) + shield(755, 405, 0.5, p, 'check'),
    [[365, 232], [755, 215], [490, 170]]),
  'visor-portfolio': (p) => R(
    [0, 1, 2, 3, 4, 5].map((i) => {
      const x = 105 + (i % 3) * 255, y = 75 + Math.floor(i / 3) * 225;
      const big = i === 1;
      return panel(x, y, 225, 195, p, big ? '#fff7d6' : '#f8fafc')
        + rr(x + 14, y + 14, 197, 135, 10, ['#bfe9ff', '#f8e8d8', '#dcecf5', '#f4e4bc', '#e8e2d5', '#d9f2e3'][i])
        + circ(x + 160, y + 55, 22, p.gold)
        + path(`M ${x + 14} ${y + 130} C ${x + 80} ${y + 82} ${x + 145} ${y + 132} ${x + 211} ${y + 95} L ${x + 211} ${y + 149} L ${x + 14} ${y + 149} Z`, '#2f7d4f')
        + (big ? path(`M ${x + 112} ${y + 158} l 8 17 18 2 -13 13 3 18 -16 -9 -16 9 3 -18 -13 -13 18 -2 Z`, p.gold) : '');
    }).join(''),
    [[472, 185], [217, 372], [727, 372]]),
  'visor-direitos': (p) => R(
    panel(130, 75, 330, 410, p, p.cream)
    + path('M 402 75 L 460 133 L 402 133 Z', p.accent, 'opacity=".8"')
    + text(164, 127, 'LICENÇA', 27, p.ink, 900, 'start')
    + [0, 1, 2].map((i) => circ(185, 185 + i * 58, 17, p.accent)
      + path(`M 176 ${185 + i * 58} l 7 8 l 13 -15`, 'none', `stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`)
      + rr(220, 178 + i * 58, 185 - (i % 2) * 45, 13, 7, '#8a5632', 'opacity=".55"')).join('')
    + strokePath('M 185 420 C 240 398 310 432 385 408', p.accent, 7)
    + panel(540, 95, 300, 185, p, '#fff8ec')
    + rr(565, 120, 180, 110, 10, '#bfe9ff') + circ(700, 155, 24, p.gold)
    + path('M 565 215 C 625 168 690 218 745 182 L 745 230 L 565 230 Z', '#2f7d4f')
    + path('M 760 300 L 855 300 L 880 355 L 805 440 L 735 365 Z', p.gold)
    + circ(782, 332, 12, p.ink)
    + phone(565, 330, 95, 160, p) + circ(612, 410, 23, p.accent),
    [[185, 185], [690, 185], [808, 398]]),
};

function wrapLabel(label: string): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 19 && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export function illustrationSvg(spec: CourseIllustrationSpec): string {
  // Arte fotográfica realista: o SVG é só a moldura da foto real em
  // public/ (validada arquivo a arquivo no check-educa).
  if (spec.image) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img" aria-label="${esc(spec.title)}"><image href="${spec.image}" width="960" height="600" preserveAspectRatio="xMidYMid slice"/></svg>`;
  }
  const p = PALETTES[spec.family] || PALETTES.educa;
  const uid = spec.id.replace(/[^a-z0-9]/gi, '');
  const motifFn = MOTIFS[spec.motif];
  if (!motifFn) {
    throw new Error(`Motivo de ilustração não registrado: "${spec.motif}" (${spec.courseId} · ${spec.sectionSlug}).`);
  }
  const motif = motifFn(p);
  const dots = Array.from({ length: 54 }, (_, i) => {
    const x = 36 + (i * 149) % 888;
    const y = 34 + (i * 83) % 430;
    return circ(x, y, i % 5 === 0 ? 3.2 : 1.8, p.cream, 'opacity=".2"');
  }).join('');
  const chips = spec.points.map((point, i) => {
    const x = 54 + i * 292;
    const lines = wrapLabel(point);
    return rr(x + 5, 516, 272, 62, 20, '#000', 'opacity=".28"')
      + rr(x, 510, 272, 62, 20, '#07130c', `stroke="${p.accent}" stroke-opacity=".65" stroke-width="2" fill-opacity=".88"`)
      + circ(x + 34, 541, 21, i === 1 ? p.gold : p.accent)
      + text(x + 34, 550, String(i + 1), 24, p.ink, 900)
      + lines.map((label, li) => text(x + 68, lines.length === 1 ? 550 : 536 + li * 24, label, 20, p.cream, 800, 'start')).join('');
  }).join('');
  const markers = motif.points.map(([x, y], i) =>
    circ(x, y, 25, '#07130c', 'opacity=".88"')
    + circ(x, y, 21, i === 1 ? p.gold : p.accent, `stroke="${p.cream}" stroke-width="3"`)
    + text(x, y + 8, String(i + 1), 24, p.ink, 900)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" role="img" aria-label="${esc(spec.title)}">`
    + `<defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg2}"/><stop offset=".55" stop-color="${p.bg1}"/><stop offset="1" stop-color="#030806"/></linearGradient>`
    + `<radialGradient id="glow${uid}" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${p.accent}" stop-opacity=".34"/><stop offset=".58" stop-color="${p.accent2}" stop-opacity=".13"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="floor${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.accent}" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>`
    + rr(0, 0, 960, 600, 0, `url(#bg${uid})`)
    + `<rect width="960" height="600" fill="url(#glow${uid})"/>`
    + dots
    + path('M 0 470 C 260 420 700 420 960 470 L 960 600 L 0 600 Z', `url(#floor${uid})`)
    + ell(480, 472, 390, 34, '#000', 'opacity=".3"')
    + motif.svg
    + markers
    + chips
    + rr(18, 18, 924, 564, 28, 'none', `stroke="${p.cream}" stroke-opacity=".22" stroke-width="2"`)
    + '</svg>';
}

export function illustrationDataUri(spec: CourseIllustrationSpec): string {
  if (spec.image) return spec.image;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(illustrationSvg(spec))}`;
}
