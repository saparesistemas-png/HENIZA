/**
 * Avaliações do curso de fotografia da Art — gabarito só no servidor.
 * Banco de 15+ questões por seção (sorteia 5) e banco final de 30
 * estratificado por seção (sorteia 10, uma por seção), nota mínima
 * 60, certificado de conclusão só no fim (curso livre).
 */
import type { ExamQuestion } from './courseExams.js';

const q = (
  id: string, lessonId: string, stem: string, correct: string,
  wrong: [string, string, string], explanation: string
): ExamQuestion => {
  const opts = [correct, ...wrong];
  const rot = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const options = [...opts.slice(rot), ...opts.slice(0, rot)];
  return { id, lessonId: `curso:${lessonId}`, stem, options,
    correctIndex: (4 - rot) % 4, explanation };
};

const PHOTO_SECTION_BASE: ExamQuestion[][] = [
  [
    q('f01', 'fotografia-1', 'Antes de disparar, a primeira decisão é?', 'Definir o assunto e o que fica fora do quadro', ['Escolher o filtro', 'Subir o ISO', 'Dar zoom ao máximo'], 'Assunto definido manda no enquadramento.'),
    q('f02', 'fotografia-1', 'Conferir os quatro cantos do quadro evita?', 'Distração cortada e fundo brigando com o assunto', ['Foto nítida demais', 'Luz suave', 'Cor fiel'], 'Erro de borda é erro de olhar, não de equipamento.'),
    q('f03', 'fotografia-2', 'A regra dos terços serve para?', 'Sugerir posições fortes para assunto e horizonte', ['Proibir foto centralizada sempre', 'Definir o preço', 'Substituir o foco'], 'Terços são ponto de partida, não lei.'),
    q('f04', 'fotografia-2', 'Espaço negativo é?', 'Respiro ao redor do assunto que faz ele aparecer', ['Área preta da foto', 'Erro de exposição', 'Fundo proibido'], 'Respiro valoriza o assunto e recebe texto de anúncio.'),
    q('f05', 'fotografia-2', 'Linha na composição funciona como?', 'Caminho que conduz o olho até o assunto', ['Enfeite sem função', 'Marca de defeito', 'Substituto da luz'], 'Estrada, bancada e sombra guiam a leitura.'),
  ],
  [
    q('f06', 'fotografia-3', 'Luz lateral produz principalmente?', 'Volume e textura com sombra de modelagem', ['Imagem chapada sem sombra', 'Silhueta sempre', 'Cor errada'], 'Lateral modela rosto e peça.'),
    q('f07', 'fotografia-3', 'Luz suave vem de?', 'Fonte grande em relação ao assunto, como janela ampla ou céu nublado', ['Sol direto do meio-dia', 'Flash direto perto', 'Lâmpada pontual distante'], 'Fonte grande envolve e gradua a sombra.'),
    q('f08', 'fotografia-3', 'Hora dourada é valorizada porque?', 'Luz baixa, quente e lateral, de graça', ['É o horário mais claro do dia', 'Dispensa composição', 'Apaga a sombra toda'], 'Marcar horário é a decisão profissional mais barata.'),
    q('f09', 'fotografia-4', 'Flash direto perto do rosto costuma?', 'Estourar a testa, apagar o fundo e marcar sombra dura', ['Suavizar a pele sempre', 'Criar luz de janela', 'Melhorar a cor do produto'], 'Rebater ou difundir devolve naturalidade.'),
    q('f10', 'fotografia-4', 'Rebatedor caseiro serve para?', 'Devolver luz para o lado escuro sem apagar o volume', ['Bloquear toda a luz', 'Mudar a cor da peça', 'Substituir o foco'], 'Papelão branco e isopor resolvem com custo zero.'),
  ],
  [
    q('f11', 'fotografia-5', 'Foto lavada e sem contraste no celular costuma ser?', 'Lente suja de dedo', ['Sensor grande demais', 'Grade ligada', 'Foco por toque'], 'Limpar a lente é o primeiro conserto.'),
    q('f12', 'fotografia-5', 'Zoom digital deve ser evitado porque?', 'Só recorta e amplia defeito, perdendo detalhe', ['É proibido por lei', 'Muda a cor do céu', 'Apaga o arquivo'], 'Aproxime o corpo ou use lente telefoto real.'),
    q('f13', 'fotografia-5', 'HDR pede cuidado em movimento porque?', 'Pode criar fantasma e pele estranha', ['Sempre melhora tudo', 'Apaga o fundo', 'Troca a lente'], 'HDR ajuda contraste, mas cobra em ação.'),
    q('f14', 'fotografia-6', 'Lente telefoto em retrato tende a?', 'Comprimir planos e respeitar a proporção do rosto de longe', ['Deformar nariz de perto', 'Abrir espaço como grande-angular', 'Dispensar luz'], 'Afastar com focal maior favorece o rosto.'),
    q('f15', 'fotografia-6', 'Guardar o arquivo original sem edição permite?', 'Corrigir, reexportar e provar autoria depois', ['Vender sem licença', 'Apagar o backup', 'Ignorar consentimento'], 'Original é fonte e prova do trabalho.'),
  ],
  [
    q('f16', 'fotografia-7', 'Abertura, velocidade e ISO formam?', 'Um sistema: mexer em um pede compensar em outro', ['Controles independentes sem relação', 'Só enfeite do modo manual', 'A lista de preços'], 'Exposição é soma dos três controles.'),
    q('f17', 'fotografia-7', 'Velocidade baixa demais na mão causa?', 'Foto tremida e movimento borrado sem intenção', ['Mais nitidez sempre', 'Fundo mais escuro só', 'Cor mais fiel'], 'Apoio e velocidade segura evitam tremida.'),
    q('f18', 'fotografia-7', 'ISO alto cobra o preço de?', 'Ruído e perda de detalhe', ['Mais profundidade sempre', 'Arquivo menor', 'Foco automático'], 'Suba ISO só o necessário.'),
    q('f19', 'fotografia-8', 'Em retrato, o foco deve estar principalmente?', 'No olho mais próximo', ['No fundo', 'Na roupa', 'No canto do quadro'], 'Olho mole perde o retrato.'),
    q('f20', 'fotografia-8', 'Abertura grande produz?', 'Fundo desfocado e margem de foco fina', ['Tudo nítido sempre', 'Menos luz', 'Velocidade obrigatória baixa'], 'Desfoque isola, mas exige foco preciso.'),
  ],
  [
    q('f21', 'fotografia-9', 'Direção de retrato eficiente usa?', 'Instrução simples de olhar, ombro e mãos, com conversa', ['Mandar sorrir forçado', 'Silêncio e pressa', 'Flash na cara'], 'Pessoa relaxada entrega expressão verdadeira.'),
    q('f22', 'fotografia-9', 'Grande-angular muito perto do rosto?', 'Aumenta nariz e testa, deformando a proporção', ['Respeita o rosto sempre', 'Desfoca o fundo sozinha', 'Melhora a pele'], 'Afaste-se e use focal maior.'),
    q('f23', 'fotografia-10', 'Autorização de imagem deve registrar?', 'Quem é a pessoa, quais fotos, usos permitidos e prazo', ['Só o nome do fotógrafo', 'Só o preço da câmera', 'Nada, palavra basta sempre'], 'Uso definido protege todos os lados.'),
    q('f24', 'fotografia-10', 'Retrato de criança para divulgação pede?', 'Autorização de responsável', ['Só a vontade do fotógrafo', 'Só curtida na rede', 'Nenhuma permissão'], 'Menor exige responsável autorizando.'),
    q('f25', 'fotografia-10', 'Permissão para fotografar é igual a permissão para anunciar?', 'Não: fotografar, publicar e usar em anúncio são usos diferentes', ['Sim, sempre', 'Sim, se for bonito', 'Sim, se ninguém reclamar'], 'Cada uso pede autorização clara.'),
  ],
  [
    q('f26', 'fotografia-11', 'Fotografia de rua forte nasce de?', 'Observar, escolher fundo e luz e esperar o instante', ['Disparar sem parar andando', 'Flash em todo rosto', 'Perseguir quem recusou'], 'Paciência e antecipação fazem a cena.'),
    q('f27', 'fotografia-11', 'Espaço público não autoriza?', 'Humilhar ou expor pessoa vulnerável', ['Registrar a cena da rua', 'Esperar o instante', 'Conversar e pedir retrato'], 'Dignidade limita o registro.'),
    q('f28', 'fotografia-12', 'Série documental completa tem?', 'Abertura, detalhe, ação e fechamento', ['Só foto bonita solta', 'Só legenda longa', 'Só antes e depois exagerado'], 'Série ordenada conta a história.'),
    q('f29', 'fotografia-12', 'Legenda documental honesta traz?', 'Quem, onde, quando e o que acontece, sem inventar fato', ['Promessa de resultado', 'Fato encenado como espontâneo', 'Opinião disfarçada de fato'], 'Legenda completa a verdade da foto.'),
    q('f30', 'fotografia-12', 'Cortar o contexto que muda o sentido é?', 'Desonestidade narrativa', ['Boa edição sempre', 'Regra dos terços', 'Backup correto'], 'Contexto faz parte da verdade.'),
  ],
  [
    q('f31', 'fotografia-13', 'Foto de produto profissional mostra?', 'Forma geral, detalhe, escala e estado real da peça', ['Só o ângulo mais bonito', 'Filtro forte', 'Fundo bagunçado'], 'Cliente decide pelo que a foto prova.'),
    q('f32', 'fotografia-13', 'Escala na foto se mostra com?', 'Régua ou objeto conhecido ao lado, sem tampar a peça', ['Zoom digital', 'Legenda vaga', 'Mão tremendo na frente'], 'Escala legível evita devolução.'),
    q('f33', 'fotografia-13', 'Peça condenada na oficina fotografada com medição é?', 'Prova que sustenta orçamento e evita troca sem necessidade', ['Enfeite do anúncio', 'Motivo para esconder defeito', 'Substituto do teste'], 'Prova da peça gera confiança.'),
    q('f34', 'fotografia-14', 'Textura de artesanato aparece melhor com?', 'Luz lateral suave, sem filtro pesado', ['Flash frontal direto', 'Saturação máxima', 'Fundo escuro sempre'], 'Lateral revela ponto, veio e acabamento.'),
    q('f35', 'fotografia-14', 'Antes de anunciar peça artesanal, confira?', 'Cor da foto comparada com a peça ao lado', ['Só o número de curtidas', 'Só o cenário', 'Só o preço do concorrente'], 'Cor fiel evita troca e discussão.'),
  ],
  [
    q('f36', 'fotografia-15', 'Fluxo organizado começa com?', 'Importar para pasta com data e assunto e selecionar', ['Editar o original', 'Apagar tudo do celular', 'Postar sem selecionar'], 'Organização encontra e protege o trabalho.'),
    q('f37', 'fotografia-15', 'RAW vale a pena quando?', 'Precisa de margem para recuperar luz e cor em trabalho importante', ['Quer arquivo pronto e leve imediato', 'Não vai editar nunca', 'Quer apagar o original'], 'RAW guarda informação e cobra edição.'),
    q('f38', 'fotografia-15', 'Backup profissional é?', 'Original em dois lugares diferentes, um fora do aparelho', ['Tudo no celular só', 'Cópia na mesma pasta', 'Foto só na rede social'], 'Aparelho perdido não pode levar o trabalho.'),
    q('f39', 'fotografia-16', 'Edição honesta de produto mantém?', 'Cor fiel, defeito visível e peça reconhecível', ['Defeito apagado', 'Cor inventada', 'Fundo fingindo outro lugar'], 'Acabamento valoriza sem enganar.'),
    q('f40', 'fotografia-16', 'Se a edição muda a decisão de compra, ela virou?', 'Engano, não acabamento', ['Boa estratégia', 'Regra de composição', 'Backup'], 'Limite claro protege reputação.'),
  ],
  [
    q('f41', 'fotografia-17', 'Portfólio forte nasce de?', 'Corte corajoso: poucas fotos fortes em série coerente', ['Mostrar tudo que já fez', 'Foto repetida muitas vezes', 'Abrir com a foto fraca'], 'Seleção vende mais que quantidade.'),
    q('f42', 'fotografia-17', 'Série coerente tem?', 'Fio condutor, abertura forte e fechamento memorável', ['Temas misturados sem ordem', 'Só foto antiga', 'Legenda nenhuma'], 'Ordem cria leitura e desejo.'),
    q('f43', 'fotografia-18', 'Apresentação boa para cliente é?', 'Leve, abre no celular, com serviço, cidade, contato e convite', ['PDF pesado que não abre', 'Sem contato', 'Só foto sem legenda'], 'Facilitar a decisão gera orçamento.'),
    q('f44', 'fotografia-18', 'Rede social como vitrine deve mostrar?', 'Processo, prova e resultado com autorização, sem promessa falsa', ['Foto de cliente sem permissão', 'Resultado inventado', 'Só preço escondido'], 'Bastidor verdadeiro constrói confiança.'),
    q('f45', 'fotografia-18', 'Portfólio sem próximo passo vira?', 'Álbum bonito que não gera trabalho', ['Contrato fechado', 'Licença de uso', 'Backup seguro'], 'Convite claro transforma olhar em contato.'),
  ],
  [
    q('f46', 'fotografia-19', 'Na foto convivem quais direitos?', 'Autoria de quem fotografa, imagem de quem aparece e licença de uso do cliente', ['Só o direito de quem pagou', 'Só o direito da rede social', 'Nenhum direito'], 'Separar direitos evita discussão.'),
    q('f47', 'fotografia-19', 'Licença de uso define?', 'Onde, por quanto tempo e com que alcance a foto pode ser usada', ['A cor da foto', 'A lente usada', 'O horário da sessão'], 'Uso pessoal e campanha têm valores diferentes.'),
    q('f48', 'fotografia-19', 'Contrato simples registra antes do trabalho?', 'Serviço, valor, entrada, prazo, entrega, licença e autorização', ['Só a conversa vaga', 'Só o nome da câmera', 'Nada, depois resolve'], 'Combinado claro antes evita discussão depois.'),
    q('f49', 'fotografia-20', 'Preço de fotografia soma?', 'Tempo, custo, margem, equipamento e uso que o cliente fará', ['Só o clique', 'Só o preço do concorrente', 'Só o desconto'], 'Uso diferente, preço diferente.'),
    q('f50', 'fotografia-20', 'Entrega profissional é?', 'Arquivo no tamanho combinado, nomeado, no prazo, com original guardado', ['Tudo sem receber', 'Arquivo gigante sem nome', 'Foto só na conversa apagada'], 'Entrega também é produto.'),
  ],
];

const PHOTO_FINAL_BASE: ExamQuestion[] = [
  q('ff01', 'fotografia-2', 'Foto que comunica começa com?', 'Assunto definido, composição com respiro e borda conferida', ['Filtro forte', 'Zoom digital', 'Fundo bagunçado'], 'Olhar vem antes do equipamento.'),
  q('ff02', 'fotografia-3', 'Luz que valoriza rosto e peça costuma ser?', 'Suave e lateral, de janela, sombra aberta ou hora dourada', ['Sol do meio-dia na cabeça', 'Flash direto perto', 'Lâmpada colorida'], 'Direção e qualidade da luz decidem o volume.'),
  q('ff03', 'fotografia-5', 'Celular rende como câmera profissional quando?', 'Lente limpa, foco e exposição comandados e sem zoom digital', ['Tudo no automático cego', 'HDR em todo movimento', 'Modo retrato sem conferir recorte'], 'Domínio vale mais que aparelho caro.'),
  q('ff04', 'fotografia-7', 'Exposição sob controle combina?', 'Abertura, velocidade e ISO com intenção e compensação', ['ISO máximo sempre', 'Velocidade baixa na mão', 'Branco estourado'], 'Sistema de três controles, não acidente.'),
  q('ff05', 'fotografia-10', 'Retrato só publica e vende com?', 'Consentimento registrado para o uso pretendido', ['Silêncio da pessoa', 'Curtida na rede', 'Pressa do cliente'], 'Direito de imagem protege todos.'),
  q('ff06', 'fotografia-12', 'Documental honesto exige?', 'Série ordenada, legenda verdadeira e contexto preservado', ['Cena encenada como real', 'Corte que muda o sentido', 'Exposição de vulnerável'], 'Verdade é a força do documental.'),
  q('ff07', 'fotografia-13', 'Foto de produto que vende sem enganar mostra?', 'Geral, detalhe, escala, cor fiel e estado real', ['Defeito escondido', 'Cor de filtro', 'Tamanho imaginado'], 'Produto é prova e vitrine ao mesmo tempo.'),
  q('ff08', 'fotografia-16', 'Edição profissional é?', 'Correção e valorização sem alterar a verdade do que se vende', ['Apagar defeito da peça', 'Pele de plástico', 'Fundo fingindo resultado'], 'Acabamento não é maquiagem enganosa.'),
  q('ff09', 'fotografia-18', 'Portfólio que gera trabalho é?', 'Seleção enxuta em série, apresentação leve e convite claro', ['Cem fotos repetidas', 'Arquivo que não abre no celular', 'Sem contato'], 'Cliente contrata clareza.'),
  q('ff10', 'fotografia-20', 'Trabalho fotográfico sustentável fecha com?', 'Contrato simples, licença definida, preço com conta e entrega no prazo', ['Uso ilimitado sem saber', 'Entrega total sem receber', 'Preço copiado sem conta'], 'Direito e preço claros transformam foto em profissão.'),
];

/**
 * Onda 2 (2026-12-22): banco ampliado para 15+ por seção e final
 * estratificada de 30, com questões de cenário e números reais de
 * câmera. Sorteio no servidor: 5 por seção, 10 na final.
 */
const PHOTO_SECTION_EXTRA: ExamQuestion[][] = [
  [
    q('fx101', 'fotografia-1', 'Foto de peça de longe, com zoom digital, não mostra a trinca. A correção é?', 'Aproximar o corpo até 40 cm, na altura da peça, com fundo limpo', ['Dar mais zoom digital', 'Aplicar filtro de nitidez', 'Fotografar de mais longe ainda'], 'Aproximação melhora foto, fundo e resolução.'),
    q('fx102', 'fotografia-1', 'Assunto ocupando um canto pequeno do quadro, sem respiro pensado, indica?', 'Distância demais e decisão de menos no enquadramento', ['Composição profissional garantida', 'Lente longa demais', 'ISO alto demais'], 'Assunto precisa mandar no quadro ou respirar de propósito.'),
    q('fx103', 'fotografia-1', 'Conferir os quatro cantos antes de disparar evita?', 'Poste na cabeça, lixo no fundo e pessoa cortada na borda', ['Foto nítida demais', 'Luz suave demais', 'Cor fiel demais'], 'Erro de borda é erro de olhar.'),
    q('fx104', 'fotografia-2', 'Horizonte a um terço da base do quadro valoriza?', 'O céu e o clima da paisagem', ['A terra e a rua', 'O assunto no centro morto', 'Nada, horizonte é sempre no meio'], 'Terço decide o que a foto valoriza.'),
    q('fx105', 'fotografia-2', 'Foto de produto para anúncio com preço no espaço quieto pede?', 'Um terço do quadro de respiro planejado para texto', ['Quadro cheio sem parede limpa', 'Peça cortada pela borda', 'Fundo bagunçado atrás do preço'], 'Respiro também é decisão comercial.'),
    q('fx106', 'fotografia-2', 'Vertical 4:5 ou 9:16 é escolha certa quando?', 'O destino é tela de celular, retrato ou produto em rede social', ['A paisagem é larga e horizontal', 'O assunto é uma rua inteira', 'Nunca: horizontal sempre vence'], 'Formato se escolhe pelo destino.'),
    q('fx107', 'fotografia-2', 'Linha da bancada saindo do quadro sem chegar ao assunto faz o quê?', 'Leva o olho embora junto, sem pousar em nada', ['Guia o olho perfeitamente', 'Cria respiro', 'Substitui o ponto focal'], 'Linha guia precisa chegar ao assunto.'),
    q('fx108', 'fotografia-1', 'Fotografar criança na altura dela, câmera a cerca de 1 m, muda?', 'A relação com o fundo e a sensação de igualdade com o assunto', ['Só o tamanho da criança na foto', 'A cor da roupa', 'Nada, altura não importa'], 'Ponto de vista é decisão física.'),
    q('fx109', 'fotografia-2', 'Centro simétrico com olhar direto funciona quando?', 'Simetria e confronto são a intenção declarada da foto', ['Nunca, terços são lei', 'O fundo está bagunçado', 'A foto é de produto com preço'], 'Terços são ponto de partida, não lei.'),
    q('fx110', 'fotografia-1', 'Andar dois passos para o lado em vez de dar zoom muda principalmente?', 'O fundo atrás do assunto, não só o tamanho dele', ['A resolução do arquivo', 'O ISO da foto', 'A cor da luz'], 'Posição muda fundo; zoom só amplia.'),
  ],
  [
    q('fx201', 'fotografia-3', 'Retrato ao meio-dia com olho apertado e sombra dura se resolve melhor?', 'Sombra aberta olhando para a luz ou outro horário, como a hora dourada', ['Mais flash direto no rosto', 'ISO mais alto', 'Zoom digital de longe'], 'Luz dura se resolve mudando lugar ou hora.'),
    q('fx202', 'fotografia-3', 'Contraluz com rosto preto e céu bonito pede?', 'Compensação de +1 a +2 pontos ou rebatedor para o rosto', ['Fechar a exposição ainda mais', 'Flash direto a 30 cm', 'Desistir da foto sempre'], 'Exposição se decide pelo rosto quando ele importa.'),
    q('fx203', 'fotografia-3', 'Assunto a 1 metro da janela ampla recebe luz?', 'Suave e envolvente, porque a fonte é grande em relação a ele', ['Dura como sol do meio-dia', 'Nenhuma luz utilizável', 'Só luz de flash'], 'Fonte grande perto suaviza a sombra.'),
    q('fx204', 'fotografia-4', 'Metade do rosto amarela e metade azul indica?', 'Janela fria e lâmpada quente misturadas sem fonte dominante', ['ISO alto demais', 'Lente suja', 'Foco no fundo'], 'Uma fonte dominante manda na cor.'),
    q('fx205', 'fotografia-4', 'Dobrar a distância da lâmpada até o assunto faz a luz?', 'Cair a um quarto da força', ['Dobrar de força', 'Ficar igual', 'Mudar de cor para azul'], 'Distância manda na força da luz.'),
    q('fx206', 'fotografia-4', 'Flash direto a menos de 2 metros do rosto costuma?', 'Estourar a testa, apagar o fundo e criar sombra dura atrás', ['Suavizar a pele como janela', 'Desfocar o fundo', 'Corrigir a cor da luz'], 'Rebater ou difundir devolve naturalidade.'),
    q('fx207', 'fotografia-4', 'Rebatedor branco a 0,5–1 m do lado escuro faz o quê?', 'Preenche a sombra sem apagar o volume do rosto ou da peça', ['Apaga toda sombra e achata', 'Muda a cor para laranja', 'Substitui a luz principal'], 'Preenchimento controlado mantém modelagem.'),
    q('fx208', 'fotografia-3', 'Hora dourada é?', 'Primeira hora depois do nascer e última antes do pôr do sol, luz baixa e quente', ['Meio-dia com sol a pino', 'Horário do flash', 'Madrugada sem luz'], 'Luz lateral quente de graça, com horário conferido.'),
    q('fx209', 'fotografia-3', 'Pele azulada em foto na sombra aberta se explica por?', 'Luz da sombra é fria, acima de 6.500 K, e pede balanço de branco ajustado', ['ISO baixo demais', 'Lente grande-angular', 'Foco no fundo'], 'Cor da luz muda com hora e lugar.'),
    q('fx210', 'fotografia-4', 'Difusor de tecido perto de lâmpada quente é?', 'Risco de aquecimento e fogo; tecido longe de lâmpada quente, sempre', ['Truque profissional seguro', 'Obrigatório em estúdio caseiro', 'Seguro se for tecido fino'], 'Luz boa não precisa de risco.'),
  ],
  [
    q('fx301', 'fotografia-5', 'Foto lavada, sem contraste e com halo em volta da luz: primeira suspeita?', 'Lente suja de dedo e gordura', ['Sensor estragado', 'ISO baixo demais', 'Grade desligada'], 'Limpar a lente é o primeiro conserto.'),
    q('fx302', 'fotografia-5', 'Zoom digital de 2× faz o quê com a imagem?', 'Recorta e joga fora três quartos dos pixels, serrilhando o detalhe', ['Aproxima com qualidade óptica', 'Dobra a resolução', 'Desfoca o fundo como lente clara'], 'Aproxime o corpo ou use lente óptica.'),
    q('fx303', 'fotografia-6', 'Retrato a 30 cm com lente de 24 mm deforma porque?', 'Grande-angular perto aumenta nariz e testa em relação ao resto', ['24 mm é lente de retrato', 'O foco está no olho', 'ISO está baixo'], 'Distância e focal desenham o rosto.'),
    q('fx304', 'fotografia-6', 'Para retrato respeitando o rosto, a combinação clássica é?', '50–85 mm a 2–4 metros do assunto', ['24 mm a 30 cm', '16 mm a 1 metro', '200 mm a 30 cm'], 'Focal longa de longe comprime e respeita.'),
    q('fx305', 'fotografia-6', 'Lente de kit f/3.5–5.6 em relação a uma f/1.8 entrega?', 'Menos desfoque de fundo e pede mais luz', ['Mais desfoque e mais luz', 'O mesmo desfoque em qualquer luz', 'Foco automático melhor'], 'Abertura máxima decide o teto do desfoque.'),
    q('fx306', 'fotografia-5', 'Modo retrato do celular exige conferência porque?', 'Simula desfoque e erra em cabelo, óculos e borda de peça', ['Sempre acerta o recorte', 'Apaga o original', 'Muda a cor da pele sozinho'], 'Confira a borda ampliada antes de entregar.'),
    q('fx307', 'fotografia-5', 'Travar foco e exposição com toque longo serve para?', 'Manter a série consistente sem o aparelho mudar de ideia', ['Aumentar a resolução', 'Ligar o flash', 'Trocar de lente'], 'Consistência de série é profissionalismo.'),
    q('fx308', 'fotografia-6', 'Cartão de memória na câmera é?', 'Transporte, não arquivo: original vai para pasta nomeada com backup', ['Arquivo definitivo e seguro', 'Backup automático', 'Prova de autoria sozinho'], 'Arquivo mora em pasta organizada, em dois lugares.'),
    q('fx309', 'fotografia-6', 'Lente de 35–50 mm é indicada para?', 'Rua, oficina e produto, com desenho parecido com o do olho', ['Retrato colado no rosto', 'Paisagem extrema sem distorção', 'Macro de inseto'], 'Focal normal conta a cena sem deformar.'),
    q('fx310', 'fotografia-5', 'HDR em cena de movimento pode gerar?', 'Fantasma e pele estranha ao combinar exposições', ['Nitidez perfeita sempre', 'Arquivo RAW automático', 'Desfoque de lente clara'], 'HDR é para contraste alto parado.'),
  ],
  [
    q('fx401', 'fotografia-7', 'Fechar a abertura de f/2.8 para f/4 e manter a claridade pede?', 'Dobrar o ISO ou dobrar o tempo de velocidade: compensar um ponto', ['Nada, claridade se mantém sozinha', 'Fechar também a velocidade', 'Baixar o ISO pela metade'], 'Exposição se compensa em pontos.'),
    q('fx402', 'fotografia-7', 'Lente de 200 mm na mão pede velocidade mínima segura de cerca de?', '1/250, pelo inverso da distância focal', ['1/30, sem apoio', '1/60 sempre basta', '1 segundo com respiração presa'], 'Velocidade segura acompanha a focal.'),
    q('fx403', 'fotografia-7', 'Criança correndo pede velocidade em torno de?', '1/500 a 1/1000 para congelar o gesto', ['1/30 na mão', '1/60 com flash direto', '1 segundo no apoio'], 'Ação rápida pede obturador rápido.'),
    q('fx404', 'fotografia-8', 'Retrato a 85 mm, f/1.8, a 1,5 m tem profundidade de?', 'Poucos centímetros: olho nítido, orelha fora de foco', ['Metros de faixa nítida', 'Tudo nítido até o fundo', 'Nenhuma faixa nítida'], 'Abertura grande e perto encolhe a faixa.'),
    q('fx405', 'fotografia-8', 'Produto que precisa provar detalhe inteiro pede?', 'f/8 a f/11 com apoio e luz suficiente', ['f/1.8 para desfocar metade', 'ISO 3200 e 1/30 na mão', 'Modo retrato do celular'], 'Prova pede profundidade, não efeito.'),
    q('fx406', 'fotografia-21', 'Vídeo em 30 fps pela regra dos 180° pede obturador de?', '1/60, metade do tempo do quadro', ['1/1000 para congelar tudo', '1/30 sempre', '1/250 como foto de rua'], '180°: obturador é metade do quadro.'),
    q('fx407', 'fotografia-21', 'Gravar tudo em 60 fps sem destino pensado custa?', 'Dobro de arquivo e de luz, com movimento de novela ao exibir em 60', ['Nada, é sempre melhor', 'Menos arquivo que 30 fps', 'Menos luz necessária'], 'Fps se escolhe pelo destino.'),
    q('fx408', 'fotografia-7', 'Branco de camisa estourado sem textura se evita com?', 'Expor de −0,3 a −1 ponto e recuperar na edição, conferindo o histograma', ['Mais exposição para clarear', 'ISO no máximo', 'Flash direto de perto'], 'Estouro não volta na edição.'),
    q('fx409', 'fotografia-8', 'Mão do artesão borrada com peça nítida se faz com?', 'Velocidade de 1/30–1/60, apoio firme e foco na peça', ['1/1000 congelando tudo', 'Zoom digital durante a foto', 'f/1.8 sem conferir foco'], 'Borrão intencional é linguagem, não tremida.'),
    q('fx410', 'fotografia-21', 'Claridade do vídeo respirando no meio da tomada se resolve?', 'Travando exposição, foco e balanço de branco antes de gravar', ['Gravando mais longo', 'Subindo o ISO', 'Dando zoom durante a tomada'], 'Automático travado mantém a tomada estável.'),
  ],
  [
    q('fx501', 'fotografia-9', 'Pessoa travada diante da câmera relaxa mais com?', 'Direção simples, conversa curta e uma foto boa mostrada no visor', ['Ordem de sorrir mais forte', 'Lente colada no rosto', 'Flash direto repetido'], 'Confiança relaxa; ordem trava.'),
    q('fx502', 'fotografia-9', 'Ombro girado 30–45° em vez de frente quadrado faz?', 'Postura natural e volume no retrato', ['Rosto deformado', 'Fundo desaparecer', 'Foco automático falhar'], 'Direção de corpo é metade do retrato.'),
    q('fx503', 'fotografia-9', 'f/4 em retrato, comparado a f/1.8, entrega?', 'Rosto inteiro nítido com fundo ainda suave e margem para movimento', ['Desfoque máximo de fundo', 'Nenhum desfoque', 'Erro de foco garantido'], 'Abertura é escolha de margem e fundo.'),
    q('fx504', 'fotografia-10', 'Autorização de retrato para rede social cobre anúncio pago?', 'Não: cada uso pede autorização própria, anúncio é uso comercial', ['Sim, rede social cobre tudo', 'Sim, se a foto for bonita', 'Só se pagar depois'], 'Uso diferente, autorização diferente.'),
    q('fx505', 'fotografia-10', 'Criança em ensaio comercial pede?', 'Autorização de responsável, sem exceção', ['Só a vontade da criança', 'Autorização verbal do fotógrafo', 'Nada, criança não tem direito de imagem'], 'Menor só com responsável assinando.'),
    q('fx506', 'fotografia-10', 'Funcionário que recusa ser fotografado para a empresa?', 'Tem direito de recusar, mesmo com o chefe pedindo', ['É obrigado por ser funcionário', 'Pode ser fotografado escondido', 'Perde o direito ao entrar na empresa'], 'Consentimento é da pessoa, não do cargo.'),
    q('fx507', 'fotografia-9', 'Fundo a 2 metros ou mais atrás da pessoa ajuda porque?', 'Separa planos e suaviza o fundo sem brigar com o rosto', ['Escurece o rosto', 'Aumenta o nariz', 'Dispensa foco no olho'], 'Distância do fundo é desfoque gratuito.'),
    q('fx508', 'fotografia-10', 'Autorização guardada junto das fotos, nomeada igual, serve para?', 'Provar anos depois o que foi permitido, sem depender de memória', ['Enfeitar a pasta', 'Substituir o contrato de licença', 'Apagar o original'], 'Prova encontrável protege o uso futuro.'),
    q('fx509', 'fotografia-9', 'Placa de carro e documento aparecendo no fundo do retrato são?', 'Exposição de terceiro que o consentimento do retratado não cobre', ['Detalhe sem importância', 'Prova de contexto sempre boa', 'Responsabilidade só de quem aparece'], 'Fundo também expõe quem não autorizou.'),
    q('fx510', 'fotografia-10', 'Pessoa revoga autorização de uso futuro da foto. A conduta é?', 'Retirar de uso futuro e respeitar o combinado sobre o já publicado', ['Ignorar, foto é sua para sempre', 'Publicar mais rápido antes que ela veja', 'Cobrar multa dela'], 'Revogação se respeita; confiança sustenta o próximo trabalho.'),
  ],
  [
    q('fx601', 'fotografia-11', 'Foto de rua forte nasce mais de?', 'Fundo e luz escolhidos, esperando o instante entrar no quadro', ['Disparar sem parar torcendo para acertar', 'Flash na cara de quem passa', 'Zoom digital de longe'], 'Paciência antecipa o instante.'),
    q('fx602', 'fotografia-11', 'Velocidade e abertura clássicas para rua com cena legível são?', '1/250–1/500 e f/5.6–8', ['1/30 e f/1.8 na mão', '1 segundo e f/16 sem apoio', 'ISO 100 e 1/15 sempre'], 'Passo congelado e profundidade para a cena contar.'),
    q('fx603', 'fotografia-11', 'Pessoa em situação vulnerável na rua pede?', 'Cuidado redobrado e, muitas vezes, a decisão de não fotografar', ['Foto de perto sem avisar', 'Publicação imediata por engajamento', 'Flash para destacar a cena'], 'Dignidade vale mais que o clique.'),
    q('fx604', 'fotografia-12', 'Série documental completa tem?', 'Abertura, detalhe que prova, ação e fechamento em ordem', ['Doze fotos iguais do mesmo ângulo', 'Só a foto final bonita', 'Legenda genérica em tudo'], 'Ordem cria causa e efeito.'),
    q('fx605', 'fotografia-12', 'Cena dirigida repetida para a câmera, vendida como espontânea, é?', 'Encenação escondida que quebra o valor de prova do documental', ['Técnica normal sem aviso', 'Melhor que a cena real', 'Obrigatória em série curta'], 'Se dirigiu e muda o sentido, a legenda conta.'),
    q('fx606', 'fotografia-12', 'Teste final de uma série documental é?', 'Quem nunca esteve ali conta a história de volta só olhando', ['O fotógrafo acha bonito', 'Tem foto suficiente para encher a pasta', 'A legenda é longa'], 'História entendida sem explicação é série pronta.'),
    q('fx607', 'fotografia-11', 'Retrato próximo de rua com educação começa com?', 'Apresentar-se, explicar o projeto em uma frase e aceitar o não', ['Fotografar escondido primeiro', 'Seguir a pessoa até ela aceitar', 'Flash para chamar atenção'], 'Conversa de trinta segundos protege foto e publicação.'),
    q('fx608', 'fotografia-12', 'Detalhe que prova numa série de oficina é?', 'Medição, trinca ou peça condenada ao lado da nova, em foto fechada', ['Fachada da oficina', 'Carro lavado pronto', 'Logo da empresa'], 'Detalhe sustenta a história e o orçamento.'),
    q('fx609', 'fotografia-11', 'Andar de costas enquadrando em rua movimentada é?', 'Risco desnecessário: atenção ao trânsito vem antes da foto', ['Técnica profissional de rua', 'Seguro se a foto for boa', 'Obrigatório para fundo limpo'], 'Foto boa é a que você volta para editar.'),
    q('fx610', 'fotografia-12', 'Arquivo documental completo guarda junto da série?', 'Data, local, autorização de quem aparece e originais sem edição', ['Só as fotos editadas', 'Só as legendas', 'Nada além da série publicada'], 'Contexto guardado transforma foto em documento.'),
  ],
  [
    q('fx701', 'fotografia-13', 'Peça condenada fotografada para aprovar orçamento pede?', 'Detalhe do defeito a 30–60 cm, luz lateral, escala e série de ângulos', ['Flash direto de longe', 'Filtro que embeleza a peça', 'Foto única da fachada'], 'Prova visual aprova sem visita do cliente.'),
    q('fx702', 'fotografia-13', 'f/1.8 em foto de produto que precisa provar detalhe causa?', 'Metade da peça desfocada, escondendo o que o cliente precisa ver', ['Prova perfeita com fundo bonito', 'Mais escala na foto', 'Cor mais fiel'], 'Prova pede f/8–11 com apoio.'),
    q('fx703', 'fotografia-14', 'Textura de crochê, madeira e cerâmica aparece com?', 'Luz lateral suave a 45°, sem flash frontal', ['Flash direto de frente', 'Filtro de suavização', 'Luz de teto chapada'], 'Luz de lado desenha a superfície.'),
    q('fx704', 'fotografia-14', 'Devolução por cor diferente da foto se evita com?', 'Balanço de branco conferido e foto comparada com a peça ao lado', ['Saturação maior no anúncio', 'Foto sob lâmpada amarela sem ajuste', 'Filtro da rede social'], 'Cliente precisa receber o que viu.'),
    q('fx705', 'fotografia-13', 'Escala na foto de produto se mostra com?', 'Régua, moeda, mão ou objeto conhecido ao lado, sem tampar a peça', ['Zoom digital', 'Legenda vaga de tamanho', 'Fundo colorido'], 'Tamanho legível evita pergunta e devolução.'),
    q('fx706', 'fotografia-14', 'Foto principal de anúncio deve ser?', 'Limpa, frontal e fiel, peça ocupando 70–85% do quadro', ['Cenário bagunçado com a peça pequena', 'Contexto bonito sem prova', 'Detalhe cortado sem forma geral'], 'Primeira foto decide o clique e a comparação.'),
    q('fx707', 'fotografia-13', 'Fotografar acessórios incluídos junto da peça serve para?', 'Encerrar discussão de item faltando na entrega', ['Enfeitar a série', 'Aumentar o preço sozinho', 'Substituir a nota de venda'], 'Foto de prova também protege quem vende.'),
    q('fx708', 'fotografia-14', 'Imperfeição própria do feito à mão na foto deve?', 'Aparecer com verdade, como valor do trabalho, não escondida', ['Ser apagada na edição', 'Ser disfarçada com filtro', 'Impedir a venda sempre'], 'Textura e mão são o argumento de preço.'),
    q('fx709', 'fotografia-13', 'Série curta e completa de produto tem?', 'Frente, lado, cima e detalhe respondendo forma, estado e defeito', ['Uma foto enfeitada só', 'Dez fotos do mesmo ângulo', 'Só o detalhe sem forma geral'], 'Quatro a seis fotos respondem tudo.'),
    q('fx710', 'fotografia-14', 'Medida escrita e escala visual no anúncio fazem?', 'Cliente decidir sem perguntar, vendendo enquanto você dorme', ['Anúncio mais confuso', 'Preço cair sozinho', 'Foto perder qualidade'], 'Anúncio que responde tudo vende sozinho.'),
  ],
  [
    q('fx801', 'fotografia-15', 'RAW comparado a JPEG entrega?', 'Mais margem de luz e cor, arquivo maior e edição obrigatória', ['Arquivo menor e pronto', 'Menos informação para corrigir', 'Desfoque automático de fundo'], 'Formato se escolhe pelo uso e pela margem.'),
    q('fx802', 'fotografia-15', 'Exportar para rede social e WhatsApp pede cópia com lado maior perto de?', '2048 px, leve para subir e resistir à compressão da plataforma', ['Arquivo original gigante', '500 px borrado', 'RAW sem converter'], 'Destino manda no tamanho da cópia.'),
    q('fx803', 'fotografia-15', 'Backup de verdade é?', 'Original em dois lugares, um fora do aparelho, testado abrindo arquivo', ['Cópia na mesma pasta do celular', 'Esperança de não perder', 'Cartão de memória guardado'], 'Backup não testado é esperança.'),
    q('fx804', 'fotografia-16', 'Apagar trinca de peça à venda na edição é?', 'Engano que muda a decisão de compra e volta como devolução', ['Acabamento profissional', 'Correção de cor', 'Limpeza de distração'], 'Se muda a compra, deixou de ser acabamento.'),
    q('fx805', 'fotografia-16', 'Série editada com cada foto de uma cor passa?', 'Amadorismo; tratamento consistente passa profissionalismo', ['Criatividade premiada sempre', 'Fidelidade de cor', 'Prova de edição rápida'], 'Mesma temperatura e contraste na série inteira.'),
    q('fx806', 'fotografia-16', 'Editar sobre cópia guardando o original intacto permite?', 'Refazer a edição amanhã e provar o que a cena era', ['Apagar o original sem risco', 'Vender o original duas vezes', 'Dispensar backup'], 'Original é prova e matéria-prima.'),
    q('fx807', 'fotografia-15', 'Pasta com data, cliente e assunto serve para?', 'Encontrar qualquer foto em segundos meses depois', ['Enfeitar o computador', 'Substituir o backup', 'Aumentar a resolução'], 'Nome organizado é arquivo encontrável.'),
    q('fx808', 'fotografia-16', 'Pele de plástico e saturação estourada datam a foto e?', 'Quebram confiança em produto e retrato profissional', ['Valorizam qualquer trabalho', 'Corrigem cor fiel', 'Substituem luz boa'], 'Edição leve e fiel envelhece bem.'),
    q('fx809', 'fotografia-15', 'Arquivo leve de WhatsApp entregue para impressão grande resulta em?', 'Impressão serrilhada e sem detalhe', ['Qualidade de pôster', 'Cor mais fiel', 'Arquivo menor no papel'], 'Impressão pede arquivo grande do original.'),
    q('fx810', 'fotografia-16', 'Editar olhando a foto ampliada a 400% faz você?', 'Corrigir o invisível e estragar o que todo mundo vê no tamanho real', ['Acertar a cor fiel', 'Economizar tempo', 'Provar o defeito da peça'], 'Edite no tamanho real de uso.'),
  ],
  [
    q('fx901', 'fotografia-17', 'Portfólio com cem fotos misturadas costuma gerar?', 'Abandono no meio da leitura e nenhum orçamento', ['Mais clientes por quantidade', 'Prova de experiência completa', 'Seleção automática pelo cliente'], 'Dez fortes vendem mais que cem juntas.'),
    q('fx902', 'fotografia-17', 'Critério prático para cortar foto do portfólio é?', 'Se não entraria na sua parede nem no seu anúncio, não entra na seleção', ['Se deu trabalho fazer, fica', 'Se é a mais recente, fica', 'Se tem filtro bonito, fica'], 'Corte por impacto, não por esforço.'),
    q('fx903', 'fotografia-18', 'PDF de portfólio com 80 MB no celular do cliente resulta em?', 'Não abre com internet fraca: portfólio que não existe', ['Impressiona pelo tamanho', 'Abre mais rápido', 'Prova qualidade máxima'], 'Apresentação leve abaixo de 10 MB.'),
    q('fx904', 'fotografia-18', 'Portfólio sem contato, cidade e convite claro vira?', 'Álbum bonito que não gera trabalho', ['Estratégia de mistério que vende', 'Prova de profissionalismo', 'Filtro de cliente bom'], 'Próximo passo visível gera conversa.'),
    q('fx905', 'fotografia-17', 'Separar portfólio por serviço ajuda porque?', 'Cliente se enxerga contratando retrato, produto ou documental', ['Confunde menos o fotógrafo apenas', 'Aumenta o número de fotos', 'Dispensa seleção'], 'Série por serviço facilita a decisão.'),
    q('fx906', 'fotografia-18', 'Constância em rede social que funciona é?', 'Duas ou três publicações boas por semana, com autorização', ['Enxurrada num dia e silêncio por um mês', 'Foto de cliente sem permissão todo dia', 'Só preço sem processo nem resultado'], 'Processo e resultado com constância vendem.'),
    q('fx907', 'fotografia-17', 'Foto cortada do portfólio deve ser?', 'Guardada fora da apresentação, sem apagar o original bom', ['Apagada para sempre', 'Publicada mesmo fraca', 'Editada até virar outra foto'], 'Cortar da venda não é apagar arquivo.'),
    q('fx908', 'fotografia-18', 'Preço ou faixa visível na apresentação faz?', 'Filtrar curioso e atrair cliente de verdade', ['Espantar todo cliente', 'Obrigar desconto', 'Substituir o orçamento'], 'Quem quer comprar agradece a clareza.'),
    q('fx909', 'fotografia-17', 'Teste de um minuto do portfólio pergunta?', 'O que você vende e qual foto a pessoa lembra depois', ['Quantas fotos tem a pasta', 'Qual câmera foi usada', 'Quanto custou o ensaio'], 'Leitura de fora revela seleção e ordem.'),
    q('fx910', 'fotografia-18', 'Testar a apresentação fora do Wi-Fi, no seu celular, garante?', 'Que o cliente abre rápido com a internet que ele tem', ['Que a foto fica mais bonita', 'Que o preço está certo', 'Que ninguém copia o portfólio'], 'Teste como cliente, não como autor.'),
  ],
  [
    q('fx1001', 'fotografia-19', 'Foto vendida para rede social da loja usada em outdoor pede?', 'Licença de campanha paga à parte, uso maior vale mais', ['Nada, rede social cobre outdoor', 'Só avisar depois de impresso', 'Apagar a foto original'], 'Licença define mídia, prazo e alcance.'),
    q('fx1002', 'fotografia-19', 'Arquivo original de foto se entrega?', 'Não por padrão: entrega-se o final tratado no tamanho combinado', ['Sempre, sem combinar', 'Antes do pagamento', 'Junto com a senha da nuvem'], 'Original fora da entrega padrão.'),
    q('fx1003', 'fotografia-20', 'Cobrar igual por ensaio pessoal e campanha de loja causa?', 'Perder dinheiro no uso maior e espantar cliente no menor', ['Preço justo automático', 'Mais trabalhos garantidos', 'Menos discussão sempre'], 'Preço acompanha o uso da imagem.'),
    q('fx1004', 'fotografia-20', 'Entrada de metade do valor serve para?', 'Reservar data e cobrir custo inicial, com compromisso dos dois lados', ['Enriquecer antes do trabalho', 'Substituir o contrato', 'Dispensar prazo de entrega'], 'Sem entrada, data é só promessa.'),
    q('fx1005', 'fotografia-19', 'Contrato simples registra?', 'Serviço, data, valor, entrada, prazo, entrega, revisões e licença', ['Só o nome do cliente', 'A cor da roupa do ensaio', 'Nada, confiança dispensa'], 'Combinado escrito evita discussão depois.'),
    q('fx1006', 'fotografia-20', 'Conta de preço de fotografia soma?', 'Captura, edição, deslocamento, desgaste, margem e uso da imagem', ['Só o tempo de clicar', 'Só o preço da câmera', 'O que o vizinho cobra'], 'Conta aberta sustenta preço sem prejuízo.'),
    q('fx1007', 'fotografia-19', 'Marca famosa e obra de arte em foto comercial pedem?', 'Cuidado extra com direito antes de vender o uso', ['Uso livre se a foto for sua', 'Filtro para esconder', 'Publicação rápida'], 'Prevenir custa menos que retirar campanha.'),
    q('fx1008', 'fotografia-20', 'Atraso de entrega que mantém cliente é?', 'Avisado antes do prazo, com nova data cumprida', ['Silêncio até o cliente cobrar', 'Entrega parcial sem aviso', 'Desconto escondido sem explicação'], 'Comunicação antes do prazo preserva indicação.'),
    q('fx1009', 'fotografia-20', 'Depois de entregar, pedir avaliação e autorização para mostrar serve para?', 'Gerar prova social e a próxima venda com o mesmo cliente', ['Enfeitar a pasta', 'Substituir o pagamento', 'Apagar o arquivo entregue'], 'Cliente bem atendido volta e indica.'),
    q('fx1010', 'fotografia-19', 'Contrato e autorização guardados com os arquivos permitem?', 'Vender e licenciar a foto de novo provando o combinado anos depois', ['Apagar os originais', 'Cobrar duas vezes o mesmo uso', 'Dispensar backup'], 'Direito guardado é ativo do fotógrafo.'),
  ],
];

const PHOTO_FINAL_EXTRA: ExamQuestion[] = [
  q('ffx01', 'fotografia-1', 'Assunto definido e borda conferida significam?', 'Foto reconhecível em um segundo, sem distração cortada', ['Zoom digital no máximo', 'Centro morto sempre', 'Fundo competindo com o assunto'], 'Olhar vem antes do disparo.'),
  q('ffx02', 'fotografia-2', 'Composição que guia o olho usa?', 'Terços, linha, moldura e respiro com intenção', ['Quadro cheio sem respiro', 'Horizonte sempre no meio', 'Detalhe igual em tudo'], 'Composição é tirar o que sobra.'),
  q('ffx03', 'fotografia-3', 'Luz que modela rosto e peça sem gastar é?', 'Janela lateral perto ou sombra aberta, na hora certa', ['Sol do meio-dia na cabeça', 'Flash direto de perto', 'Lâmpada longe de frente'], 'Direção e qualidade da luz decidem.'),
  q('ffx04', 'fotografia-4', 'Cor uniforme em foto com janela e lâmpada pede?', 'Uma fonte dominante só, sem misturar cores de luz', ['ISO no máximo', 'Filtro saturado', 'Zoom digital'], 'Mistura de luz bagunça a cor.'),
  q('ffx05', 'fotografia-5', 'Celular dominado começa com?', 'Lente limpa, grade ligada, foco e exposição comandados', ['Zoom digital sempre', 'HDR em movimento', 'Original apagado'], 'Metade do celular ruim é vidro sujo.'),
  q('ffx06', 'fotografia-6', 'Retrato com proporção respeitada usa?', '50–85 mm a 2–4 metros do rosto', ['24 mm a 30 cm', '16 mm colado no nariz', 'Zoom digital de longe'], 'Focal e distância desenham o rosto.'),
  q('ffx07', 'fotografia-7', 'Exposição profissional combina?', 'Abertura, velocidade e ISO compensados em pontos', ['ISO alto como primeiro recurso', 'Velocidade abaixo do inverso da focal na mão', 'Estouro conferido só na tela'], 'Sistema em pontos, não acidente.'),
  q('ffx08', 'fotografia-8', 'Foco e profundidade certos são?', 'Olho ou detalhe cravado, f/ conforme isolar ou provar', ['Foco no fundo com luz bonita', 'f/1.8 em produto de prova', 'Grupo inteiro em abertura máxima'], 'Foco decide o que a foto prova.'),
  q('ffx09', 'fotografia-21', 'Vídeo com movimento natural pede?', 'Fps pelo destino, obturador nos 180° e automático travado', ['60 fps e 1/1000 para tudo', 'Exposição respirando na tomada', 'Zoom digital durante o plano'], '1/60 em 30 fps é o clássico.'),
  q('ffx10', 'fotografia-9', 'Retrato dirigido sem constranger junta?', 'Instrução simples, distância certa e fundo que ajuda', ['Ordem de sorrir e lente colada', 'Fundo bagunçado brigando', 'Pele retocada até apagar'], 'Direção respeitosa relaxa a pessoa.'),
  q('ffx11', 'fotografia-10', 'Consentimento de imagem profissional é?', 'Por uso, registrado e guardado junto das fotos', ['Verbal para campanha paga', 'Dispensável para menor', 'Depois de publicar'], 'Cada uso, sua autorização.'),
  q('ffx12', 'fotografia-11', 'Rua com ética é?', 'Observar, esperar o instante e respeitar quem passa', ['Perseguir quem recusa', 'Expor vulnerável por engajamento', 'Encenar como espontâneo'], 'Dignidade vale mais que o clique.'),
  q('ffx13', 'fotografia-12', 'Série documental que conta tem?', 'Abertura, detalhe, ação e fechamento com legenda honesta', ['Fotos soltas bonitas', 'Legenda inventada', 'Repetição sem corte'], 'Ordem cria causa e efeito.'),
  q('ffx14', 'fotografia-13', 'Foto de produto que prova mostra?', 'Série de ângulos, escala, cor fiel e estado sem esconder', ['Filtro que muda a cor', 'Defeito escondido no ângulo', 'Peça pequena no quadro'], 'Prova vende e evita devolução.'),
  q('ffx15', 'fotografia-14', 'Artesanato vende na foto por?', 'Textura com luz a 45°, cor fiel e foto principal limpa', ['Flash frontal apagando o ponto', 'Cor de lâmpada amarela sem ajuste', 'Cenário roubando a peça'], 'Feito à mão precisa aparecer.'),
  q('ffx16', 'fotografia-15', 'Arquivo profissional é?', 'Pasta nomeada, formato pelo destino e backup testado', ['Original só no celular', 'Cópia leve para impressão', 'Cartão como arquivo'], 'Backup em dois lugares salva trabalho.'),
  q('ffx17', 'fotografia-16', 'Edição honesta mantém?', 'Cor fiel, textura, defeito visível e original intacto', ['Pele de plástico', 'Produto alterado para vender', 'Série cada foto de uma cor'], 'Se muda a compra, é engano.'),
  q('ffx18', 'fotografia-17', 'Portfólio forte nasce de?', 'Corte corajoso para dez a vinte fotos em série coerente', ['Cem fotos misturadas', 'Foto fraca ao lado da forte', 'Nunca pedir leitura de fora'], 'Poucas fortes vendem mais.'),
  q('ffx19', 'fotografia-18', 'Apresentação que gera trabalho é?', 'Leve, legível no celular, com contato, preço e convite claro', ['PDF pesado sem contato', 'Álbum bonito sem próximo passo', 'Foto de cliente sem permissão'], 'Facilitar a decisão é vender.'),
  q('ffx20', 'fotografia-20', 'Fotografia sustentável cobra?', 'Tempo, custo, margem e uso, com entrada e entrega no prazo', ['Igual por uso pessoal e campanha', 'Sem entrada nem conta', 'Silêncio até o cliente cobrar'], 'Conta aberta e combinado escrito.'),
];

export const PHOTO_SECTION_EXAMS: ExamQuestion[][] =
  PHOTO_SECTION_BASE.map((section, i) => [...section, ...(PHOTO_SECTION_EXTRA[i] || [])]);
export const PHOTO_FINAL_EXAM: ExamQuestion[] = [...PHOTO_FINAL_BASE, ...PHOTO_FINAL_EXTRA];
