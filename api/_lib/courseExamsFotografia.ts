/**
 * Avaliações do curso de fotografia da Art — gabarito só no servidor.
 * 5 questões por seção, nota mínima 60; prova final de 10 questões,
 * nota mínima 60, libera o certificado de conclusão (curso livre).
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

export const PHOTO_SECTION_EXAMS: ExamQuestion[][] = [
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

export const PHOTO_FINAL_EXAM: ExamQuestion[] = [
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
