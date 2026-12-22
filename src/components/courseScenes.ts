/**
 * Cenas da Universidade OficIA: arte técnica própria (render 3D
 * gerado para a HENIZA, sem imagem de terceiros) com pontos
 * tocáveis identificando peças e locais. x/y em % da arte.
 */
export type ScenePart = {
  name: string; where: string; fn: string; difficulty: string; tip: string;
  x: number; y: number;
};
export type CourseScene = { title: string; subtitle: string; image: string; parts: ScenePart[] };

export const COURSE_SCENES: Record<string, CourseScene> = {
  motor: {
    title: 'Cofre do motor — elétrica e injeção',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/motor.jpg',
    parts: [
      { name: 'Bateria', where: 'Cofre do motor, lateral', fn: 'Fonte de energia e referência de tensão', difficulty: 'Borne oxidado rouba tensão e imita defeito maior', tip: 'Meça no borne, não no terminal solto', x: 17, y: 42 },
      { name: 'Alternador', where: 'Frente do motor, acionado por correia', fn: 'Carrega a bateria com motor ligado', difficulty: 'Condenado sem medir queda de tensão no cabo', tip: '12,1V carregando pede medição do caminho antes da troca', x: 40, y: 60 },
      { name: 'Caixa de fusíveis e relés', where: 'Cofre do motor ou sob o painel', fn: 'Protege e comanda circuitos', difficulty: 'Relé com contato queimado falha intermitente', tip: 'Troque relé por outro igual para testar, registrando', x: 17, y: 63 },
      { name: 'Módulo de injeção (ECU)', where: 'Cofre do motor ou cabine', fn: 'Comanda injeção, ignição e atuadores', difficulty: 'Condenado sem conferir alimentação e massa', tip: 'ECU sem massa boa imita defeito de sensor', x: 34, y: 29 },
      { name: 'Sensor de rotação', where: 'Bloco/câmbio, perto da roda fônica', fn: 'Informa rotação e posição do virabrequim', difficulty: 'Chicote roçando corta o sinal com vibração', tip: 'Movimente o chicote com motor ligado e observe', x: 53, y: 84 },
      { name: 'Bobina e velas', where: 'Cabeçote do motor', fn: 'Geram a faísca da combustão', difficulty: 'Falha de ignição imita defeito de injeção', tip: 'Código de falha de cilindro pede teste de ignição e compressão', x: 56, y: 31 },
      { name: 'Massa do motor', where: 'Cabo entre motor e carroceria/bateria', fn: 'Retorno de corrente de todo o sistema', difficulty: 'Massa ruim causa sintomas elétricos variados', tip: 'Meça queda de tensão no retorno, não só no positivo', x: 20, y: 84 },
      { name: 'Conector do chicote', where: 'Ao longo do chicote do motor', fn: 'Liga sensores e atuadores ao módulo', difficulty: 'Pino recuado ou oxidado corta sinal', tip: 'Puxe fio a fio com leveza para revelar pino solto', x: 24, y: 67 },
    ],
  },
  freio: {
    title: 'Roda e freio — vista do conjunto',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/freio.jpg',
    parts: [
      { name: 'Disco de freio', where: 'No cubo da roda, gira com ela', fn: 'Superfície de atrito da frenagem', difficulty: 'Empeno/variação causa vibração no pedal', tip: 'Meça espessura e compare ao mínimo do manual', x: 47, y: 28 },
      { name: 'Pastilha', where: 'Dentro da pinça, dos dois lados do disco', fn: 'Material de atrito que aperta o disco', difficulty: 'Trocada sem medir e sem foto da prova', tip: 'Foto com paquímetro é a prova para o cliente', x: 70, y: 50 },
      { name: 'Pinça', where: 'Sobre o disco, fixa na manga de eixo', fn: 'Aperta as pastilhas contra o disco', difficulty: 'Pino deslizante travado desgasta irregular', tip: 'Pino limpo e lubrificado evita retorno', x: 78, y: 48 },
      { name: 'Mangueira flexível', where: 'Entre tubo rígido e pinça', fn: 'Leva fluido sob pressão à roda', difficulty: 'Ressecada/trincada é risco de segurança', tip: 'Inspecione com roda esterçada, dos dois lados', x: 68, y: 15 },
      { name: 'Cilindro mestre e reservatório', where: 'Parede corta-fogo, cofre do motor', fn: 'Gera pressão e guarda o fluido', difficulty: 'Nível baixo escondendo vazamento', tip: 'Descubra por que baixou antes de completar', x: 11, y: 20 },
      { name: 'Sensor ABS', where: 'Na manga de eixo, lendo a roda fônica', fn: 'Informa velocidade da roda ao ABS', difficulty: 'Sujeira/folga gera código intermitente', tip: 'Limpe e confira fixação antes de condenar', x: 81, y: 72 },
      { name: 'Cubo e rolamento', where: 'Centro da roda', fn: 'Gira a roda e sustenta o disco', difficulty: 'Cubo sujo/empenado causa vibração pós-troca', tip: 'Limpe o cubo antes de montar disco novo', x: 59, y: 54 },
    ],
  },
  suspensao: {
    title: 'Suspensão e direção — canto da roda',
    subtitle: 'Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/suspensao.jpg',
    parts: [
      { name: 'Amortecedor', where: 'Entre manga de eixo e carroceria', fn: 'Controla o movimento da mola', difficulty: 'Avaliado só pelo teste de balanço', tip: 'Vazamento, rua e coxins entram na avaliação', x: 43, y: 48 },
      { name: 'Mola', where: 'Ao redor ou ao lado do amortecedor', fn: 'Sustenta o peso e absorve impacto', difficulty: 'Quebrada na ponta passa despercebida', tip: 'Inspecione as extremidades da mola', x: 46, y: 27 },
      { name: 'Coxim e batente', where: 'Topo do amortecedor, na carroceria', fn: 'Isola ruído e limita curso', difficulty: 'Coxim morto faz ruído ao esterçar parado', tip: 'Ruído no esterço parado olha coxim primeiro', x: 48, y: 8 },
      { name: 'Bandeja e buchas', where: 'Embaixo, ligando roda ao subchassi', fn: 'Guia a roda e absorve vibração', difficulty: 'Bucha trincada condenada sem demonstração', tip: 'Alavanca + vídeo da folga é a prova', x: 47, y: 87 },
      { name: 'Pivô', where: 'Entre bandeja e manga de eixo', fn: 'Articulação que gira e sustenta', difficulty: 'Folga sem demonstração vira troca à toa', tip: 'Compare com o outro lado', x: 37, y: 79 },
      { name: 'Terminal de direção', where: 'Ponta da barra de direção, na manga', fn: 'Transmite o esterço à roda', difficulty: 'Folga aqui muda alinhamento e come pneu', tip: 'Depois de trocar, geometria conferida', x: 65, y: 68 },
      { name: 'Bieleta', where: 'Ligando barra estabilizadora ao amortecedor/bandeja', fn: 'Transmite força da estabilizadora', difficulty: 'Ruído em lombada é clássico de bieleta', tip: 'Reproduza em lombada antes de levantar', x: 61, y: 37 },
      { name: 'Caixa de direção', where: 'Subchassi, atrás do motor', fn: 'Transforma giro do volante em esterço', difficulty: 'Elétrica condenada sem olhar alimentação', tip: 'Código, alimentação e massa antes da caixa', x: 74, y: 50 },
    ],
  },
  bancada: {
    title: 'Bancada da prova — peça, medição e destino',
    subtitle: 'Toque nos pontos para identificar cada etapa da prova da peça.',
    image: '/cursos/bancada.svg',
    parts: [
      { name: 'Peça suspeita', where: 'No carro, ainda instalada', fn: 'Nasce suspeita em todo orçamento', difficulty: 'Orçada como condenada sem prova', tip: 'Suspeita se escreve suspeita', x: 21, y: 65 },
      { name: 'Multímetro / medição', where: 'Na bancada e no carro', fn: 'Mede tensão, resistência e sinal', difficulty: 'Medição sem esperado do manual não prova', tip: 'Anote medido × esperado lado a lado', x: 50, y: 56 },
      { name: 'Foto da prova', where: 'Celular do mecânico', fn: 'Registra dano, medição e peça velha', difficulty: 'Foto sem contexto não convence', tip: 'Medição e peça no mesmo enquadramento', x: 78, y: 58 },
      { name: 'Etiqueta PV', where: 'Na peça velha retirada', fn: 'Rastreia a peça até a baixa', difficulty: 'Etiquetar só no fim do dia mistura peças', tip: 'Etiqueta na hora da retirada', x: 36, y: 80 },
      { name: 'Casco / crédito', where: 'Fornecedor ou remanufaturador', fn: 'Peça velha com valor de retorno', difficulty: 'Prometer crédito estimado ao cliente', tip: 'Só abate depois de confirmado', x: 91, y: 82 },
      { name: 'Link do cliente', where: 'Celular do cliente', fn: 'Mostra prova, preço e aprovação', difficulty: 'Link sem prova gera ligação desconfiada', tip: 'Prova anexada aprova sem telefonema', x: 78, y: 80 },
      { name: 'Placar de acerto', where: 'Painel da oficina no OficIA', fn: 'Mostra prova que resolveu e retornos', difficulty: 'Esconder retorno e não aprender', tip: 'Placar honesto vende e treina', x: 79, y: 31 },
    ],
  },
  recepcao: {
    title: 'Recepção — entrada do carro e vídeo',
    subtitle: 'Toque nos pontos para identificar cada etapa da recepção.',
    image: '/cursos/recepcao.jpg',
    parts: [
      { name: 'Placa', where: 'Frente e traseira do carro', fn: 'Identifica e busca dados do veículo', difficulty: 'Foto tremida lê placa errada', tip: 'Confira a leitura antes de buscar dados', x: 19, y: 72 },
      { name: 'Painel / KM', where: 'Quadro de instrumentos', fn: 'Registra quilometragem de entrada', difficulty: 'KM anotado de memória gera discussão', tip: 'Foto do painel na entrada', x: 47, y: 36 },
      { name: 'Fotos guiadas', where: 'Frente, trás, lados e interior', fn: 'Registram estado e avarias anteriores', difficulty: 'Foto faltando vira discussão de avaria', tip: 'Mesma ordem sempre: frente, trás, lados, painel', x: 63, y: 55 },
      { name: 'Checklist de entrada', where: 'Celular da recepção', fn: 'Combustível, itens, estado geral', difficulty: 'Checklist pulado por pressa', tip: 'Um minuto de checklist economiza uma hora de discussão', x: 80, y: 85 },
      { name: 'Relato do cliente', where: 'Balcão / WhatsApp', fn: 'Condição do defeito para a triagem', difficulty: 'Relato vago: "tá fazendo barulho"', tip: 'Quando acontece, desde quando, o que já trocou?', x: 71, y: 90 },
      { name: 'Câmera / vídeo', where: 'Celular do mecânico', fn: 'Mostra a prova do serviço nas redes', difficulty: 'Gravar placa/rosto sem consentimento', tip: 'Consentimento primeiro, placa escondida', x: 88, y: 77 },
    ],
  },
  triagem: {
    title: 'Triagem — do relato ao plano de teste',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar etapa, local, dificuldade e dica.',
    image: '/cursos/triagem.jpg',
    parts: [
      { name: 'Capô aberto / acesso', where: 'Frente do carro, na triagem', fn: 'Primeiro olhar sem desmontar: nível, vazamento, conector e correia', difficulty: 'Desmontar antes de ter plano de teste', tip: 'Olhe, fotografe e só então pegue a chave', x: 17, y: 22 },
      { name: 'Cofre do motor', where: 'Compartimento do motor', fn: 'Onde o sintoma se confirma com teste dirigido', difficulty: 'Procurar defeito sem reproduzir a condição', tip: 'Frio, quente, carga ou rotação: anote a condição', x: 23, y: 52 },
      { name: 'Farol / item de segurança', where: 'Frente do veículo', fn: 'Segurança entra primeiro na prioridade da triagem', difficulty: 'Tratar item de segurança como agendável', tip: 'Freio, direção e iluminação passam na frente', x: 34, y: 38 },
      { name: 'Roda e freio', where: 'Canto da roda', fn: 'Ruído e vibração se reproduzem antes de levantar', difficulty: 'Levantar o carro e perder a condição do ruído', tip: 'Teste de rua curto antes do elevador', x: 15, y: 79 },
      { name: 'Tablet / plano de teste', where: 'Na mão de quem tria', fn: 'Relato, condição, prioridade e teste que prova', difficulty: 'Relato vago que a bancada não consegue usar', tip: 'Sintoma, condição e teste: escreva os três', x: 50, y: 35 },
      { name: 'Scanner', where: 'Carrinho de diagnóstico', fn: 'Código e parâmetro ao vivo orientam o teste', difficulty: 'Apagar código antes de salvar freeze frame', tip: 'Foto da tela antes de qualquer apagamento', x: 88, y: 42 },
      { name: 'Prioridade / segurança', where: 'Área de triagem', fn: 'Separa segurança, imobilizado e agendável', difficulty: 'Prometer prazo sem triagem', tip: 'Prazo só depois de saber o tamanho do defeito', x: 96, y: 85 },
    ],
  },
  scanner: {
    title: 'Scanner e injeção — código não é sentença',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/scanner.jpg',
    parts: [
      { name: 'Tela do scanner', where: 'Equipamento de diagnóstico', fn: 'Mostra código, freeze frame e parâmetro ao vivo', difficulty: 'Ler só o código e condenar a peça citada', tip: 'Código aponta o circuito; medição aponta o culpado', x: 22, y: 50 },
      { name: 'Cabo de diagnóstico', where: 'Entre scanner e veículo', fn: 'Liga o scanner à rede do carro', difficulty: 'Conexão frouxa gera falha de comunicação fantasma', tip: 'Sem comunicação, confira alimentação da tomada antes do módulo', x: 31, y: 79 },
      { name: 'Flauta e injetores', where: 'Sobre o coletor de admissão', fn: 'Entregam combustível dosado aos cilindros', difficulty: 'Injetor condenado sem medir comando e alimentação', tip: 'Pulso, alimentação e pressão vêm antes da troca', x: 55, y: 60 },
      { name: 'Sensor e conector', where: 'Motor, junto ao chicote', fn: 'Informa temperatura, pressão, posição ou rotação', difficulty: 'Sensor sem alimentação/massa imita sensor morto', tip: 'Confira 5V/12V e massa no conector primeiro', x: 60, y: 48 },
      { name: 'Chicote e mangueiras', where: 'Cofre do motor', fn: 'Levam sinal, vácuo e fluidos entre sistemas', difficulty: 'Chicote roçando corta sinal com vibração', tip: 'Movimente o chicote com motor ligado e observe', x: 78, y: 36 },
      { name: 'Módulo de injeção (ECU)', where: 'Cofre do motor ou cabine', fn: 'Comanda injeção, ignição e atuadores', difficulty: 'ECU condenada sem conferir alimentação e massa', tip: 'Massa ruim da ECU imita defeito de vários sensores', x: 87, y: 26 },
      { name: 'Ligação ao veículo', where: 'Cabo entrando no cofre', fn: 'Ponto de comunicação com os módulos', difficulty: 'Achar que scanner substitui multímetro', tip: 'Scanner diz onde olhar; multímetro prova', x: 90, y: 58 },
    ],
  },
  'motor-interno': {
    title: 'Motor por dentro — compressão, óleo e sincronismo',
    subtitle: 'Render ilustrativo em corte. Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/motor-interno.jpg',
    parts: [
      { name: 'Correia de sincronismo', where: 'Frente do motor', fn: 'Mantém virabrequim e comando no ponto', difficulty: 'Dente fora do ponto imita defeito de injeção', tip: 'Sincronismo pelo procedimento e prazo do manual', x: 7, y: 40 },
      { name: 'Cabeçote e comando', where: 'Topo do motor', fn: 'Comanda válvulas e veda a câmara de combustão', difficulty: 'Orçar retífica sem medir compressão', tip: 'Compare cilindros entre si antes de abrir', x: 47, y: 16 },
      { name: 'Pistões e bielas', where: 'Bloco do motor', fn: 'Transformam combustão em movimento', difficulty: 'Fumaça sem separar anel, retentor e respiro', tip: 'Cor da fumaça e condição contam a história', x: 41, y: 43 },
      { name: 'Virabrequim', where: 'Parte baixa do bloco', fn: 'Recebe a força dos pistões e gira o conjunto', difficulty: 'Ruído de baixo confundido com ruído de cima', tip: 'Localize o ruído com estetoscópio de bancada', x: 52, y: 70 },
      { name: 'Bomba de óleo', where: 'Frente/baixa do motor', fn: 'Gera pressão de lubrificação', difficulty: 'Confiar só na luz do painel', tip: 'Pressão de óleo se mede com manômetro', x: 14, y: 88 },
      { name: 'Cárter', where: 'Embaixo do motor', fn: 'Guarda o óleo e denuncia vazamento e limalha', difficulty: 'Rodar com nível baixo ou luz de óleo acesa', tip: 'Luz de óleo é parada obrigatória de diagnóstico', x: 35, y: 91 },
      { name: 'Radiador e ventoinha', where: 'Frente do carro', fn: 'Tiram calor do motor', difficulty: 'Fervura tratada só completando água', tip: 'Teste sob pressão acha vazamento escondido', x: 90, y: 47 },
    ],
  },
  cambio: {
    title: 'Câmbio e embreagem — separar antes de baixar',
    subtitle: 'Render ilustrativo em vista explodida. Toque nos pontos para identificar peça, local, dificuldade e dica.',
    image: '/cursos/cambio.jpg',
    parts: [
      { name: 'Volante do motor', where: 'Saída do motor, antes da embreagem', fn: 'Transmite o giro do motor à embreagem', difficulty: 'Trocar disco sem avaliar volante e atuador', tip: 'Conjunto de embreagem se avalia inteiro', x: 8, y: 44 },
      { name: 'Disco de embreagem', where: 'Entre volante e platô', fn: 'Acopla e desacopla motor e câmbio', difficulty: 'Baixar a caixa sem separar embreagem de câmbio', tip: 'Marcha alta sob carga denuncia disco patinando', x: 16, y: 45 },
      { name: 'Platô', where: 'Sobre o disco de embreagem', fn: 'Pressiona o disco contra o volante', difficulty: 'Pedal duro atribuído só ao disco', tip: 'Atuador, rolamento e platô entram no teste', x: 25, y: 45 },
      { name: 'Engrenagens da caixa manual', where: 'Dentro da carcaça do câmbio', fn: 'Multiplicam força por marcha', difficulty: 'Ruído em neutro sem separar rolamento de engrenagem', tip: 'Pedal apertado x solto muda o ruído e conta onde está', x: 51, y: 45 },
      { name: 'Sincronizados', where: 'Eixos da caixa manual', fn: 'Igualam rotação para a marcha entrar', difficulty: 'Marcha arranhando condenada sem olhar embreagem/óleo', tip: 'Óleo errado e embreagem arrastando imitam sincronizado', x: 58, y: 57 },
      { name: 'Conversor / automático', where: 'Câmbio automático e CVT', fn: 'Transmite força por fluido e comanda trocas', difficulty: 'Condenar automático sem olhar fluido e códigos', tip: 'Fluido errado imita defeito interno: manual manda', x: 87, y: 45 },
      { name: 'Alavanca e comando', where: 'Cabine até a caixa', fn: 'Seleciona a marcha pedida pelo motorista', difficulty: 'Folga de comando imita defeito interno', tip: 'Confira cabos/articulação antes de abrir a caixa', x: 47, y: 76 },
    ],
  },
  execucao: {
    title: 'Execução e logística reversa — serviço e destino',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar etapa, local, dificuldade e dica.',
    image: '/cursos/execucao.jpg',
    parts: [
      { name: 'Carro no elevador', where: 'Setor de execução', fn: 'Serviço aprovado com responsável e prazo', difficulty: 'Carro parado sem setor nem dono', tip: 'Pátio visível: quem está com o carro, desde quando', x: 27, y: 26 },
      { name: 'Mecânico executor', where: 'Junto ao carro', fn: 'Executa e confere torque, nível e teste', difficulty: 'Entregar sem conferência final', tip: 'Qualidade se confere antes da entrega, não depois', x: 47, y: 56 },
      { name: 'Peça velha etiquetada', where: 'Bancada, na retirada', fn: 'Prova e rastreio até a baixa', difficulty: 'Etiquetar só no fim do dia mistura peças', tip: 'Etiqueta PV na hora da retirada', x: 81, y: 62 },
      { name: 'Quadro de setores', where: 'Parede da oficina / sistema', fn: 'Mostra etapa, responsável e travamento', difficulty: 'Setor anterior não aciona o próximo', tip: 'Passagem de setor com motivo e histórico', x: 77, y: 32 },
      { name: 'Bateria usada', where: 'Área de logística reversa', fn: 'Volta pela cadeia do distribuidor/IBER', difficulty: 'Vender casco para comprador sem licença', tip: 'Bateria tem destino certo e comprovante', x: 17, y: 86 },
      { name: 'Pneu usado', where: 'Área de coleta', fn: 'Destino pela cadeia de reciclagem de pneus', difficulty: 'Pneu no lixo comum ou queimado', tip: 'Classifique e aguarde coleta registrada', x: 32, y: 86 },
      { name: 'Óleo usado', where: 'Galão identificado', fn: 'Coletor autorizado e certificado de coleta', difficulty: 'Óleo no ralo ou em galão sem identificação', tip: 'Óleo e filtro têm coletor próprio', x: 44, y: 84 },
      { name: 'Casco remanufaturável', where: 'Chão/bancada de retorno', fn: 'Crédito do fornecedor quando confirmado', difficulty: 'Prometer crédito estimado ao cliente', tip: 'Só abate depois de confirmado na baixa', x: 53, y: 86 },
    ],
  },
  entrega: {
    title: 'Entrega e pós-venda — fechar sem discussão',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar etapa, local, dificuldade e dica.',
    image: '/cursos/entrega.jpg',
    parts: [
      { name: 'Carro pronto e limpo', where: 'Área de entrega', fn: 'Serviço conferido: teste, níveis e painel', difficulty: 'Entregar sem teste de rua nem conferência', tip: 'Conferência final registrada antes da chave', x: 15, y: 47 },
      { name: 'Chave entregue', where: 'Balcão de entrega', fn: 'Fecha o serviço com o cliente presente', difficulty: 'Entregar sem explicar o que foi feito', tip: 'Explique prova, garantia e o que observar', x: 37, y: 56 },
      { name: 'Checklist de entrega', where: 'Prancheta / sistema', fn: 'Item a item do que foi prometido e feito', difficulty: 'Item esquecido vira retorno sem registro', tip: 'Entrega item a item, com assinatura/aceite', x: 48, y: 62 },
      { name: 'Celular / pós-venda', where: 'WhatsApp da oficina', fn: 'Mensagem de conferência e lembrete de revisão', difficulty: 'Sumir depois da entrega', tip: 'Pós-venda simples traz o cliente de volta', x: 63, y: 55 },
      { name: 'Balcão', where: 'Recepção/entrega', fn: 'Pagamento, garantia e próximo passo', difficulty: 'Garantia combinada só de boca', tip: 'Garantia explicada e registrada', x: 50, y: 74 },
      { name: 'Caixa da peça velha', where: 'Ao lado do balcão', fn: 'Devolução ao cliente ou destino provado', difficulty: 'Peça velha some e vira desconfiança', tip: 'Mostre a peça ou o destino dela na entrega', x: 89, y: 78 },
    ],
  },
  video: {
    title: 'Vídeo que vende — prova na tela, sem expor cliente',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar etapa, local, dificuldade e dica.',
    image: '/cursos/video.jpg',
    parts: [
      { name: 'Celular filmando', where: 'Tripé, de frente para a bancada', fn: 'Grava roteiro curto do caso real', difficulty: 'Gravar placa/rosto sem consentimento', tip: 'Consentimento primeiro, placa escondida', x: 14, y: 44 },
      { name: 'Tripé e enquadramento', where: 'Ao lado da bancada', fn: 'Imagem firme da medição e da peça', difficulty: 'Vídeo tremido sem mostrar a prova', tip: 'Prova no centro do quadro, luz no assunto', x: 14, y: 72 },
      { name: 'Multímetro', where: 'Bancada, junto à peça', fn: 'A medição é a estrela do vídeo', difficulty: 'Falar do defeito sem mostrar número', tip: 'Multímetro, folga ou pastilha no fim: prova na tela', x: 42, y: 62 },
      { name: 'Peça na bancada', where: 'Centro da cena', fn: 'Peça condenada com prova, antes/depois', difficulty: 'Mostrar peça nova sem a velha provada', tip: 'Velha etiquetada e nova lado a lado', x: 57, y: 61 },
      { name: 'Tablet com roteiro', where: 'Bancada', fn: 'Gancho, sintoma, medição, resultado e chamada', difficulty: 'Vídeo longo sem roteiro perde o cliente', tip: '30 a 60 segundos, frases curtas de bancada', x: 73, y: 75 },
      { name: 'Iluminação', where: 'Ao lado da cena', fn: 'Luz que mostra detalhe sem estourar', difficulty: 'Contraluz esconde a prova', tip: 'Luz de frente para a peça, não para a câmera', x: 88, y: 28 },
      { name: 'Carro ao fundo', where: 'Box da oficina, sem placa visível', fn: 'Contexto real do serviço', difficulty: 'Placa e documento aparecendo no fundo', tip: 'Confira o fundo antes de gravar e publicar', x: 58, y: 44 },
    ],
  },
  gestao: {
    title: 'Gestão e finanças — o dinheiro da oficina',
    subtitle: 'Render ilustrativo. Toque nos pontos para identificar etapa, local, dificuldade e dica.',
    image: '/cursos/gestao.jpg',
    parts: [
      { name: 'Painel de indicadores', where: 'Monitor do gestor', fn: 'Faturamento, retorno, prazo e prova que resolveu', difficulty: 'Gerir no achismo sem número revisado', tip: 'Indicador revisado com a equipe vira treinamento', x: 54, y: 61 },
      { name: 'Calculadora / precificação', where: 'Mesa do gestor', fn: 'Hora, peça, imposto e margem sobre o preço', difficulty: 'Copiar preço do vizinho sem conhecer o custo', tip: 'Margem é sobre o preço de venda, não sobre o custo', x: 20, y: 89 },
      { name: 'Fluxo de caixa', where: 'Papéis/planilha da mesa', fn: 'Entradas e saídas previstas por semana', difficulty: 'Pátio cheio e caixa vazio no fim do mês', tip: 'Some o custo fixo e ache o ponto de equilíbrio', x: 37, y: 86 },
      { name: 'Celular / Pix e cobrança', where: 'Mesa do gestor', fn: 'Recebimento e comprovante registrados', difficulty: 'Pix sem registro mistura caixa pessoal e oficina', tip: 'Comprovante ligado à ordem de serviço', x: 71, y: 83 },
      { name: 'Estoque', where: 'Prateleiras ao fundo', fn: 'Peça de giro fica; rara se pede com prazo', difficulty: 'Estoque parado é dinheiro dormindo', tip: 'Estoque mínimo só das peças de giro', x: 11, y: 47 },
      { name: 'Quadro da equipe', where: 'Parede do escritório', fn: 'Metas, placar de acerto e retorno visíveis', difficulty: 'Retorno escondido não treina ninguém', tip: 'Placar honesto é argumento de venda e de gestão', x: 88, y: 36 },
      { name: 'Oficina ao fundo', where: 'Pelo vidro do escritório', fn: 'Gestão enxerga pátio, setor e travamento', difficulty: 'Escritório longe da operação real', tip: 'Número bom nasce de processo bom no box', x: 49, y: 45 },
    ],
  },

};

/**
 * Cena fotográfica padrão de um curso conhecido — ou null.
 * Curso desconhecido NÃO ganha cena de recepção disfarçada (armadilha
 * corrigida na Onda 0): quem chama decide o que mostrar sem cena
 * (ilustração da seção / modelo 3D registrado), nunca arte errada.
 */
export const sceneForCourse = (courseId: string): string | null =>
  courseId.startsWith('eletrica') || courseId.startsWith('diagnostico') ? 'motor'
  : courseId.startsWith('freios') ? 'freio'
  : courseId.startsWith('suspensao') ? 'suspensao'
  : courseId.startsWith('prova') ? 'bancada'
  : courseId.startsWith('recepcao') ? 'recepcao'
  : null;
