/**
 * Avaliações do curso de teoria musical da Cult — gabarito só no servidor.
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

export const THEORY_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('t01', 'teoria-1', 'As quatro qualidades do som são?', 'Altura, timbre, intensidade e duração', ['Tom, ritmo, letra e capa', 'Volume, eco, preço e palco', 'Nota, acorde, escala e forma'], 'Separar as quatro qualidades é o começo do ouvido.'),
    q('t02', 'teoria-1', 'Timbre é o que permite?', 'Reconhecer instrumento ou voz tocando a mesma nota', ['Saber o BPM da música', 'Contar o compasso', 'Nomear o acorde'], 'Timbre é a cor que diferencia as fontes do som.'),
    q('t03', 'teoria-2', 'Entre quais notas naturais a distância já é de semitom?', 'Mi–fá e si–dó', ['Dó–ré e ré–mi', 'Fá–sol e sol–lá', 'Lá–si e dó–ré'], 'São os dois semitons naturais da escala de dó.'),
    q('t04', 'teoria-2', 'Dó sustenido e ré bemol são?', 'Enarmônicos: nomes diferentes para o mesmo som', ['Notas de oitavas diferentes', 'Um acorde maior e um menor', 'Sons impossíveis no piano'], 'Enarmonia troca o nome, não a altura.'),
    q('t05', 'teoria-2', 'A oitava se define por?', 'Mesmo nome de nota, frequência dobrada', ['Doze tons de distância', 'Mesmo volume sempre', 'Nota sem timbre'], 'A oitava repete o nome em outro andar.'),
  ],
  [
    q('t06', 'teoria-3', 'Andamento e compasso se diferenciam porque?', 'Andamento é velocidade do pulso; compasso é o agrupamento dos tempos', ['São a mesma coisa', 'Compasso é o volume', 'Andamento é o número de acordes'], 'BPM e fórmula de compasso são decisões separadas.'),
    q('t07', 'teoria-3', 'Samba e forró andam tipicamente em qual compasso?', '2/4, com passo firme em dois tempos', ['3/4 de valsa', '5/4 irregular', 'Sem compasso nenhum'], 'Dois tempos por compasso dão o passo do samba e do forró.'),
    q('t08', 'teoria-4', 'Síncope é?', 'Acento fora do tempo forte, sustentado sobre ele', ['Nota muito aguda', 'Silêncio no fim da música', 'Acorde com sétima'], 'Síncope desloca o acento e cria balanço.'),
    q('t09', 'teoria-4', 'O shuffle do blues divide o tempo em?', 'Tercina, tocando a primeira e a terceira parte', ['Duas colcheias retas', 'Quatro semicolcheias iguais', 'Um tempo só, sem divisão'], 'É esse balanço manco que o loop reto apaga.'),
    q('t10', 'teoria-4', 'O sotaque do gênero mora principalmente em?', 'Na subdivisão e no acento, mais que na velocidade', ['Só no BPM', 'Só no timbre', 'Só no tom da música'], 'Subdivisão trocada troca o gênero.'),
  ],
  [
    q('t11', 'teoria-5', 'Quem decide se o acorde é maior ou menor?', 'A terça, maior ou menor', ['A quinta justa', 'O baixo', 'O andamento'], 'Um semitom na terça muda o clima inteiro.'),
    q('t12', 'teoria-5', 'Quarta, quinta e oitava são intervalos?', 'Justos, estáveis e puros', ['Sempre maiores', 'Sempre menores', 'Diminutos por natureza'], 'Intervalos justos não são maiores nem menores.'),
    q('t13', 'teoria-6', 'O trítono é conhecido por?', 'Tensão máxima que pede resolução, mora no dominante', ['Repouso total', 'Ser a oitava disfarçada', 'Não existir na música brasileira'], 'É ele que faz o V querer voltar para o I.'),
    q('t14', 'teoria-6', 'Invertendo uma terça maior, obtemos?', 'Uma sexta menor', ['Uma quinta justa', 'Outra terça maior', 'Uma oitava'], 'Os números do intervalo e da inversão somam nove.'),
    q('t15', 'teoria-6', 'Reconhecer tensão de ouvido serve para?', 'Saber onde a música pede resolução', ['Aumentar o volume', 'Trocar o gênero', 'Esconder o refrão'], 'Tensão nomeada vira decisão de arranjo.'),
  ],
  [
    q('t16', 'teoria-7', 'O padrão da escala maior é?', 'Tom, tom, semitom, tom, tom, tom, semitom', ['Semitom em tudo', 'Tom em tudo', 'Tom, semitom repetido'], 'Aplicando o padrão, a escala nasce em qualquer tônica.'),
    q('t17', 'teoria-7', 'Armadura de clave é?', 'A lista fixa de sustenidos ou bemóis do tom', ['Enfeite da partitura', 'O desenho da capa', 'A velocidade da música'], 'Ela declara as notas da família uma única vez.'),
    q('t18', 'teoria-8', 'A menor harmônica levanta a sétima para?', 'Criar sensível e dominante forte que volta para casa', ['Soar igual à maior', 'Apagar a terça menor', 'Evitar qualquer tensão'], 'É por isso que lá menor usa mi maior.'),
    q('t19', 'teoria-8', 'O modo mixolídio, com sétima menor, é o som típico de?', 'Baião, forró e blues maior', ['Valsa clássica', 'Marcha fúnebre', 'Hino sem acorde'], 'Mixolídio é tempero nordestino e blueseiro.'),
    q('t20', 'teoria-8', 'A pentatônica perdoa no improviso porque?', 'Não tem semitons internos que briguem com o acorde', ['Tem doze notas', 'Só funciona no piano', 'Dispensa ouvir a harmonia'], 'Cinco notas seguras sobre o acorde certo.'),
  ],
  [
    q('t21', 'teoria-9', 'Acorde diminuto se forma com?', 'Terça menor e quinta diminuta', ['Terça maior e quinta justa', 'Terça maior e quinta aumentada', 'Só tônica e quinta'], 'É o acorde tenso e instável do campo.'),
    q('t22', 'teoria-9', 'C/E na cifra significa?', 'Dó maior com mi no baixo, uma inversão', ['Dó menor com sétima', 'Dois acordes ao mesmo tempo', 'Erro de digitação'], 'A barra indica a nota do baixo.'),
    q('t23', 'teoria-9', 'Sétima dominante combina?', 'Terça maior com sétima menor, exigindo resolução', ['Terça menor com sétima maior', 'Só notas da pentatônica', 'Quinta aumentada com terça menor'], 'É o acorde que move o blues inteiro.'),
    q('t24', 'teoria-10', 'No campo harmônico maior, os graus ii, iii e vi são?', 'Acordes menores', ['Acordes maiores', 'Diminutos', 'Dominantes'], 'Algarismo minúsculo indica acorde menor.'),
    q('t25', 'teoria-10', 'Pensar a progressão em graus permite?', 'Tocar e pedir a mesma música em qualquer tom', ['Ignorar a harmonia', 'Dispensar o ouvido', 'Trocar o compasso sozinho'], 'Grau é parentesco; nome de nota é endereço.'),
  ],
  [
    q('t26', 'teoria-11', 'As três funções harmônicas são?', 'Tônica, subdominante e dominante', ['Verso, refrão e ponte', 'Grave, médio e agudo', 'Maior, menor e diminuto'], 'Repouso, caminho e tensão organizam a progressão.'),
    q('t27', 'teoria-11', 'A cadência plagal IV–I é conhecida como?', 'O amém do gospel e do hino, chegada suave', ['A tensão máxima do blues', 'A pergunta sem resposta', 'A surpresa da balada'], 'Plagal fecha com suavidade, sem trítono.'),
    q('t28', 'teoria-11', 'Meia-cadência é a frase que?', 'Para no V, suspensa, como pergunta sem resposta', ['Termina na tônica com força', 'Troca de tom', 'Repete o verso'], 'Suspensão pede continuação.'),
    q('t29', 'teoria-12', 'A progressão ii–V–I é o motor típico de?', 'Bossa nova, samba harmônico e jazz', ['Só da valsa', 'Música sem acorde', 'Marcha de dois tempos apenas'], 'Subdominante prepara, dominante tensiona, tônica resolve.'),
    q('t30', 'teoria-12', 'Dominante secundária é?', 'O V de um acorde que não é a tônica', ['Um acorde sem terça', 'A tônica repetida', 'Erro de harmonia'], 'Ela cria desvio com tensão sem sair do tom.'),
  ],
  [
    q('t31', 'teoria-13', 'Contorno melódico é?', 'O desenho de subida, descida e repouso da melodia', ['O volume da voz', 'A lista de acordes', 'O tamanho da letra'], 'Contorno legível é melodia que se lembra.'),
    q('t32', 'teoria-13', 'Frase de pergunta e resposta funciona porque?', 'A pergunta suspende e a resposta resolve, com respiração', ['Enche a música', 'Troca o tom', 'Acelera o refrão'], 'É a pontuação da melodia.'),
    q('t33', 'teoria-14', 'Nota de passagem serve para?', 'Ligar notas do acorde andando por grau vizinho', ['Repousar na harmonia', 'Substituir o baixo', 'Marcar o compasso'], 'Passagem anda; nota do acorde repousa.'),
    q('t34', 'teoria-14', 'Refrão que não explode muitas vezes tem?', 'Clímax repetido demais ou tessitura igual à do verso', ['Acordes demais', 'Letra curta demais', 'BPM alto demais sempre'], 'Sem contraste de altura não há chegada.'),
    q('t35', 'teoria-14', 'Appoggiatura é a nota que?', 'Cai fora do acorde no tempo forte e resolve por semitom', ['Repete a tônica', 'Marca o fim da música', 'Só existe no baixo'], 'É a dor bonita da balada e do samba-canção.'),
  ],
  [
    q('t36', 'teoria-15', 'A clave de sol marca a posição de qual nota?', 'O sol da segunda linha da pauta', ['O dó central', 'O fá da quarta linha', 'A nota mais grave do piano'], 'Clave fixa onde cada nota mora na pauta.'),
    q('t37', 'teoria-15', 'O dó central fica?', 'Na linha suplementar entre clave de sol e clave de fá', ['Na primeira linha da clave de fá', 'Fora do piano', 'Sempre com sustenido'], 'Ele é a ponte entre as duas claves.'),
    q('t38', 'teoria-16', 'Em 4/4, a semínima vale?', 'Um tempo', ['O compasso inteiro', 'Meio tempo', 'Dois tempos'], 'Mínima vale dois; semibreve, o compasso todo.'),
    q('t39', 'teoria-16', 'Ponto de aumento ao lado da figura faz o quê?', 'Soma metade do valor da figura', ['Encurta a nota', 'Marca staccato', 'Troca a altura'], 'Ponto aumenta duração, não altura.'),
    q('t40', 'teoria-16', 'Na cifra, m7(b5) indica?', 'Acorde meio-diminuto', ['Maior com sétima maior', 'Dominante com nona', 'Acorde sem baixo'], 'É o ii típico do ii–V–i menor da bossa.'),
  ],
  [
    q('t41', 'teoria-17', 'Método de ditado correto começa por?', 'Pulso e ritmo, depois alturas como graus', ['Nome de todas as notas de uma vez', 'Chutar para preencher a folha', 'Escrever só o refrão'], 'Camadas separadas destravam a transcrição.'),
    q('t42', 'teoria-17', 'Conferir a transcrição cantando sobre o original serve para?', 'Transformar erro em aprendizado, não em vício', ['Aumentar o volume', 'Trocar o tom', 'Dispensar o ouvido'], 'Erro conferido ensina; sem conferência, vicia.'),
    q('t43', 'teoria-18', 'Para tirar harmonia de ouvido, a habilidade-chave é?', 'Cantar a nota do baixo de cada acorde', ['Decorar a letra', 'Contar os compassos em silêncio', 'Ouvir só a melodia'], 'O baixo conta a progressão mesmo com o resto embolado.'),
    q('t44', 'teoria-18', 'Reconhecer acorde pela qualidade é ouvir principalmente?', 'A terça: maior abre, menor fecha, dominante tensiona', ['O volume do acorde', 'A duração do acorde', 'O nome do instrumento'], 'Qualidade se ouve antes do nome.'),
    q('t45', 'teoria-18', 'Progressão se reconhece melhor por?', 'Padrão e função, não acorde a acorde isolado', ['Chute em cada acorde', 'Ordem alfabética das cifras', 'Timbre do instrumento'], 'I–V–vi–IV e ii–V–I são padrões que o ouvido guarda.'),
  ],
  [
    q('t46', 'teoria-19', 'Samba e bossa compartilham harmonia rica; o que os separa é?', 'O ritmo: síncope empurrada do samba contra a respiração da bossa', ['O tom da música', 'A ausência de acorde na bossa', 'O idioma da letra'], 'Mesma sofisticação harmônica, balanço diferente.'),
    q('t47', 'teoria-19', 'No blues, os acordes principais I, IV e V são?', 'Todos dominantes, com sétima menor', ['Todos maiores puros', 'Todos menores', 'Sem terça'], 'É o planeta harmônico próprio do blues.'),
    q('t48', 'teoria-19', 'Sertanejo e gospel popular vivem muito de?', 'I–V–vi–IV, cadência plagal e modulação no refrão final', ['ii–V–I com tensões o tempo todo', 'Forma de doze compassos', 'Acordes diminutos em sequência'], 'Campo maior bem usado é o sotaque dos dois.'),
    q('t49', 'teoria-20', 'Ficha teórica completa para o Sonora reúne?', 'Tom, modo, progressão em graus, compasso, subdivisão, BPM e forma', ['Só o título da música', 'Só o gênero pedido', 'Só a capa e o preço'], 'Pedido de quem entende teoria gera tomada dirigida.'),
    q('t50', 'teoria-20', 'Ao revisar uma tomada gerada, o certo é?', 'Nomear o defeito teórico e corrigir uma variável por vez', ['Gerar de novo sem mudar nada', 'Aceitar a primeira por cansaço', 'Mudar tudo ao mesmo tempo'], 'Quem nomeia o defeito corrige em uma geração.'),
  ],
];

export const THEORY_FINAL_EXAM: ExamQuestion[] = [
  q('tf01', 'teoria-2', 'Toda a teoria se mede, no fundo, em?', 'Tons e semitons cantados e contados', ['Desenhos de instrumento', 'Nomes decorados sem som', 'Volume e eco'], 'Tom e semitom são as réguas do sistema.'),
  q('tf02', 'teoria-4', 'Arranjo com sotaque de gênero certo nasce de?', 'Subdivisão, síncope e acento próprios do gênero', ['BPM qualquer com timbre bonito', 'Grade reta quantizada', 'Mais instrumento igual'], 'Gênero mora no balanço antes do timbre.'),
  q('tf03', 'teoria-6', 'A tensão que faz a harmonia querer voltar para casa é?', 'O trítono dentro do acorde dominante', ['A oitava da tônica', 'A quinta justa do I', 'O silêncio entre frases'], 'Trítono pede resolução; é o motor da cadência.'),
  q('tf04', 'teoria-8', 'Para temperar sem trocar de escala, o músico usa?', 'Modos: mesma família de notas, clima diferente', ['Notas aleatórias', 'Volume maior', 'Outro compasso sempre'], 'Dórico, mixolídio e frígio são temperos de clima.'),
  q('tf05', 'teoria-10', 'Harmonizar sem chute exige saber?', 'O campo harmônico do tom e a função de cada grau', ['Todas as cifras do mundo', 'Só a progressão da moda', 'O nome de cada nota isolada'], 'Família e função transformam chute em escolha.'),
  q('tf06', 'teoria-11', 'Progressão que emociona organiza?', 'Repouso, caminho e tensão resolvendo em cadência', ['Só acordes maiores', 'Acordes bonitos sem ordem', 'Tensão sem nunca resolver'], 'Função harmônica conta a história.'),
  q('tf07', 'teoria-14', 'Melodia memorável combina?', 'Motivo curto, contorno legível, respiração e clímax guardado', ['Notas sem rumo', 'Clímax repetido o tempo todo', 'Frase sem pausa'], 'Desenho melódico é o que fica na cabeça.'),
  q('tf08', 'teoria-16', 'Ler cifra completa permite?', 'Enxergar a harmonia inteira, com sétima, tensão e baixo', ['Dispensar o ouvido', 'Trocar a melodia sozinho', 'Definir o preço da música'], 'Cifra é o mapa resumido da harmonia.'),
  q('tf09', 'teoria-18', 'Ouvido de produtor se treina com?', 'Ditado em camadas, baixo cantado e padrão reconhecido', ['Música só como fundo', 'Maratona rara de estudo', 'Chute sem conferência'], 'Constância curta e conferência constroem o ouvido.'),
  q('tf10', 'teoria-20', 'Dirigir o Sonora com teoria é?', 'Montar ficha teórica, gerar, revisar nomeando defeitos e corrigir', ['Apertar gerar e aceitar a primeira', 'Pedir só o gênero', 'Esconder tom e progressão'], 'Do som ao arranjo: ouvido mandando na ferramenta.'),
];
