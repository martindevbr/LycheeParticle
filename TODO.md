# TODO: todas as coisas do mundo

Este arquivo lista o que do mundo real pode ser simulado no LycheeParticle: `[x]` funciona hoje, `[~]` funciona em parte e `[ ]` falta. As marcas foram feitas lendo o código em `src/`, `web/`, `tests/` e `tools/`, sem executar o simulador nem os testes. Para escolher uma tarefa, pegue um item `[~]` ou um `[ ]` cuja seção já tenha vizinhos marcados, confirme no código que ele continua pendente e marque-o quando der para observar o que a linha descreve. Hoje são 899 itens: 432 `[x]`, 59 `[~]` e 408 `[ ]`.

## Sumário

- [Física: mecânica](#física-mecânica)
- [Física: fluidos](#física-fluidos)
- [Física: som](#física-som)
- [Física: óptica](#física-óptica)
- [Física: termodinâmica](#física-termodinâmica)
- [Física: eletricidade](#física-eletricidade)
- [Física: magnetismo](#física-magnetismo)
- [Física: nuclear e partículas](#física-nuclear-e-partículas)
- [Física: relatividade, gravitação e quântica](#física-relatividade-gravitação-e-quântica)
- [Química: elementos](#química-elementos)
- [Química: inorgânica](#química-inorgânica)
- [Química: orgânica](#química-orgânica)
- [Química: polímeros](#química-polímeros)
- [Química: eletroquímica](#química-eletroquímica)
- [Química: cristais](#química-cristais)
- [Química: bioquímica](#química-bioquímica)
- [Materiais](#materiais)
- [Geologia](#geologia)
- [Água e oceanos](#água-e-oceanos)
- [Atmosfera e clima](#atmosfera-e-clima)
- [Astronomia](#astronomia)
- [Microbiologia](#microbiologia)
- [Fungos](#fungos)
- [Plantas: fisiologia](#plantas-fisiologia)
- [Plantas: órgãos e frutos](#plantas-órgãos-e-frutos)
- [Plantas: polinização](#plantas-polinização)
- [Plantas: carnívoras e sensitivas](#plantas-carnívoras-e-sensitivas)
- [Plantas: doenças e pragas](#plantas-doenças-e-pragas)
- [Animais: cardápio e catálogo](#animais-cardápio-e-catálogo)
- [Animais: peixes e vida marinha](#animais-peixes-e-vida-marinha)
- [Animais: anfíbios e répteis](#animais-anfíbios-e-répteis)
- [Animais: aves](#animais-aves)
- [Animais: mamíferos](#animais-mamíferos)
- [Animais: insetos e outros invertebrados](#animais-insetos-e-outros-invertebrados)
- [Animais: cuidados e ferramentas](#animais-cuidados-e-ferramentas)
- [Comportamento](#comportamento)
- [Corpo e fisiologia](#corpo-e-fisiologia)
- [Genética e evolução](#genética-e-evolução)
- [Ecologia e ciclos biogeoquímicos](#ecologia-e-ciclos-biogeoquímicos)
- [Biomas](#biomas)
- [Agricultura](#agricultura)
- [Seres humanos e civilização](#seres-humanos-e-civilização)
- [Máquinas e tecnologia](#máquinas-e-tecnologia)
- [Energia](#energia)
- [Culinária](#culinária)
- [Medicina](#medicina)
- [Desastres](#desastres)
- [Impacto ambiental](#impacto-ambiental)
- [Coisas do dia a dia](#coisas-do-dia-a-dia)
- [Interface e gráficos](#interface-e-gráficos)
- [Desempenho](#desempenho)
- [Ferramentas educativas](#ferramentas-educativas)
- [Cenários](#cenários)
- [Som e áudio](#som-e-áudio)
- [Multiplayer e compartilhamento](#multiplayer-e-compartilhamento)
- [Qualidade e testes](#qualidade-e-testes)

## Física: mecânica

- [x] Queda de pós: areia solta cai e forma um monte inclinado `src/phys/move.lych`
- [x] Gravidade ajustável: com gravidade baixa os grãos caem devagar, com zero ficam parados `src/phys/move.lych`
- [x] Afundamento por densidade em pós: um pó mais denso atravessa o líquido até o fundo `src/phys/move.lych`
- [x] Flutuação de pós leves: pó menos denso que o líquido sobe até a superfície `src/phys/move.lych`
- [x] Flutuação de corpos: bola de cortiça boia e bola de aço afunda conforme o empuxo `src/phys/bodies.lych`
- [x] Quique: bola de borracha quica mais que bola de pedra ao cair no chão `src/phys/bodies.lych`
- [x] Colisão entre corpos: duas bolas trocam velocidade de acordo com a massa de cada uma `src/phys/bodies.lych`
- [x] Arrasto do ar e da água: um corpo perde velocidade mais depressa dentro do líquido `src/phys/bodies.lych`
- [x] Vento sobre corpos leves: balão e bola de praia são levados pelo vento `src/phys/bodies.lych`
- [~] Rotação de corpos: a bola gira conforme rola, ainda sem atrito angular `src/phys/bodies.lych`
- [ ] Atrito por material: a mesma bola desliza longe no gelo e para logo na borracha
- [ ] Blocos rígidos soltos: uma viga sem apoio cai inteira, sem virar grãos
- [ ] Desabamento estrutural: ao tirar o pilar, a ponte cai no vão
- [ ] Centro de massa: uma torre torta tomba quando o centro passa da base
- [ ] Roldana fixa: puxar a corda para baixo sobe o balde
- [ ] Engrenagens: duas rodas dentadas giram em sentidos opostos com razão de dentes
- [ ] Mola: um peso oscila e a amplitude cai com o amortecimento
- [ ] Corda e corrente: uma corda pendurada toma a forma de catenária
- [ ] Lançamento de projétil: a trajetória é uma parábola desenhada na tela
- [ ] Conservação de momento: berço de Newton passa o impulso até a última bola
- [ ] Ressonância mecânica: empurrar no ritmo certo aumenta a oscilação
- [~] Cratera de impacto: o meteoro abre um buraco, falta o corpo rápido lançado fazer o mesmo `src/commands.lych` `src/phys/blast.lych`

## Física: fluidos

- [x] Escoamento de líquidos: água derramada se espalha e nivela num recipiente `src/phys/move.lych`
- [x] Viscosidade: mel escorre bem mais devagar que água `src/phys/move.lych` `src/data/materials.lych`
- [x] Camadas por densidade: óleo fica sobre a água e mercúrio vai para o fundo `src/phys/move.lych`
- [x] Mistura de soluções: sal ou açúcar dissolvido se espalha pela água parada `src/phys/move.lych`
- [x] Bolhas: gás gerado no fundo sobe pelo líquido `src/phys/move.lych`
- [x] Empuxo térmico em gases: gás quente sobe e gás frio desce `src/phys/move.lych`
- [x] Gases por densidade: CO₂ e propano se acumulam no fundo, hidrogênio sobe `src/phys/move.lych`
- [x] Pressão do ar: uma explosão cria alta pressão que se espalha e volta ao normal `src/phys/air.lych`
- [x] Vento por diferença de pressão: o ar corre da área de alta para a de baixa `src/phys/air.lych`
- [x] Salpico: corpo rápido agita o líquido ao redor `src/phys/bodies.lych`
- [x] Recipiente vedado: sem céu aberto os gases não escapam do mundo `src/phys/move.lych` `src/phys/air.lych`
- [ ] Vasos comunicantes: o nível se iguala entre dois tanques ligados por um cano
- [ ] Pressão hidrostática: um furo mais baixo no tanque esguicha mais longe
- [ ] Sifão: a água sobe pela mangueira e esvazia o tanque de cima
- [ ] Capilaridade: água sobe num tubo fino e o mercúrio desce
- [ ] Tensão superficial: gotas ficam redondas e um inseto anda sobre a água
- [ ] Ondas na superfície: uma pedra gera anéis que refletem nas bordas
- [ ] Princípio de Pascal: prensa hidráulica multiplica a força entre dois pistões
- [ ] Efeito Bernoulli: o vento sobre o telhado o puxa para cima
- [ ] Sustentação de asa: um perfil no vento sobe conforme o ângulo de ataque
- [ ] Arrasto e velocidade terminal: uma pena cai mais devagar que uma pedra, e no vácuo caem juntas
- [ ] Vácuo: retirar o ar de uma câmara faz o balão inflar
- [ ] Liquefação do solo: terremoto faz a areia molhada se comportar como líquido
- [ ] Difusão de tinta: uma gota de corante se espalha e colore a água aos poucos
- [ ] Osmose: água atravessa a membrana em direção ao lado mais salgado

## Física: som

- [ ] Propagação de ondas sonoras: uma batida gera frente de onda visível no ar
- [ ] Velocidade do som por meio: a onda anda mais depressa no aço que no ar
- [ ] Eco: a onda reflete na parede do cânion e volta atrasada
- [ ] Frequência: cordas curtas produzem som mais agudo
- [ ] Efeito Doppler: o tom da sirene muda ao passar pelo observador
- [ ] Ressonância acústica: a nota certa quebra a taça
- [ ] Estrondo sônico: corpo mais rápido que o som deixa um cone de choque

## Física: óptica

- [x] Sombra: objetos opacos fazem sombra que muda de ângulo ao longo do dia `src/phys/light.lych`
- [x] Transparência parcial: água funda, fumaça e folhagem tiram parte da luz `src/phys/chunks.lych`
- [x] Luz colorida de fontes: fogo, lâmpada, neon e plasma iluminam o entorno com sua cor `src/phys/chunks.lych` `src/phys/light.lych`
- [x] Incandescência: material quente brilha do vermelho ao branco azulado `src/view/render.lych`
- [x] Cor de chama por sal: sódio amarelo, cobre verde, estrôncio vermelho, potássio lilás `src/view/render.lych`
- [x] Luz que aquece: um raio de luz esquenta o sólido que o absorve e atravessa o vidro `src/phys/nuclear.lych`
- [ ] Reflexão em espelho: um feixe bate no metal polido e muda de direção com o mesmo ângulo
- [ ] Refração: o feixe dobra ao entrar na água e o lápis parece quebrado
- [ ] Reflexão total: a luz fica presa numa fibra óptica curva
- [ ] Dispersão em prisma: luz branca se abre em sete cores
- [ ] Arco-íris: sol baixo atrás e chuva à frente desenham o arco
- [ ] Lente convergente: foca o sol e acende papel
- [x] Céu azul e pôr do sol vermelho por espalhamento, variando com a hora `web/shaders.js`
- [~] Laser: feixe estreito que aquece e atravessa o vidro, falta refletir em espelhos `src/phys/nuclear.lych` `src/commands.lych`
- [ ] Bioluminescência: plâncton brilha quando agitado à noite

## Física: termodinâmica

- [x] Condução de calor: uma barra de cobre aquecida numa ponta esquenta a outra `src/phys/heat.lych`
- [x] Isolamento térmico: isopor, cerâmica e aerogel seguram o calor `src/phys/heat.lych` `src/data/materials.lych`
- [x] Capacidade térmica: a água demora mais que o metal para esquentar `src/phys/heat.lych` `src/data/materials.lych`
- [x] Convecção no ar: o calor sobe mais depressa do que desce `src/phys/heat.lych`
- [x] Temperatura ambiente: muda com hora, estação e altitude `src/phys/heat.lych`
- [x] Fusão e solidificação: gelo derrete e lava vira rocha ao esfriar `src/phys/heat.lych`
- [x] Ebulição e condensação: água ferve a 100 °C e o vapor volta a ser líquido `src/phys/heat.lych`
- [x] Sublimação: gelo seco vira gás sem passar por líquido `src/phys/heat.lych`
- [x] Anticongelante: água salgada só congela abaixo de zero `src/phys/heat.lych`
- [x] Cristalização por evaporação: a água ferve e sobra o sal no fundo `src/phys/heat.lych` `src/phys/weather.lych`
- [x] Decomposição térmica: calcário aquecido vira cal e solta CO₂ `src/phys/heat.lych`
- [x] Resfriamento brusco: lava que toca água vira obsidiana `src/phys/heat.lych`
- [x] Aquecedor e gelador fixos mantêm a própria temperatura `src/data/materials.lych`
- [ ] Calor latente: a temperatura para em 0 °C enquanto o gelo derrete
- [ ] Evaporação que resfria: pote de barro molhado gela a água
- [ ] Radiação térmica: a fogueira esquenta um objeto sem tocar nele
- [ ] Dilatação térmica: a ponte de metal cresce no calor e abre juntas
- [ ] Lei dos gases: aquecer um recipiente fechado aumenta a pressão até estourar
- [ ] Panela de pressão: a água ferve acima de 100 °C com a tampa presa
- [ ] Máquina a vapor: o vapor empurra um pistão que gira uma roda
- [ ] Ciclo de refrigeração: compressor esfria o interior e esquenta atrás

## Física: eletricidade

- [x] Pulso elétrico em fio: a corrente corre como onda do gerador ao aparelho `src/phys/electric.lych`
- [x] Condutores e isolantes: metal conduz, borracha e vidro não `src/phys/electric.lych`
- [x] Água salgada conduz eletricidade e água pura não `src/phys/electric.lych`
- [x] Semicondutor: silício passa a conduzir quando aquecido `src/phys/electric.lych`
- [x] Bateria dá pulsos ao fio encostado nela `src/phys/electric.lych`
- [x] Painel solar gera corrente só de dia e com sol `src/phys/electric.lych`
- [x] Sensor de calor dispara corrente acima de 60 °C `src/phys/electric.lych`
- [x] Resistência esquenta com a corrente `src/phys/electric.lych`
- [x] Resfriador termoelétrico esfria com a corrente `src/phys/electric.lych`
- [x] Lâmpada e neon acendem ao receber pulso `src/phys/electric.lych` `src/phys/chunks.lych`
- [x] Ventilador sopra para cima com corrente `src/phys/electric.lych`
- [x] Detonador explode ao receber corrente `src/phys/electric.lych`
- [x] Eletrólise: corrente na água solta hidrogênio e oxigênio, e cloro na água salgada `src/phys/electric.lych`
- [x] Raio: desce por caminho torto, aquece o ponto atingido e eletriza condutores `src/phys/blast.lych`
- [x] Interruptor: um clique abre ou fecha o bloco inteiro da chave `src/data/materials.lych` `src/commands.lych`
- [ ] Tensão e corrente: duas baterias em série acendem a lâmpada mais forte
- [ ] Circuito fechado: a lâmpada só acende se o fio volta à bateria
- [ ] Curto-circuito: fio direto entre os polos esquenta e descarrega a bateria
- [ ] Fusível e disjuntor: abrem o circuito quando a corrente passa do limite
- [ ] Para-raios: a haste ligada à terra atrai o raio e protege a casa
- [x] Diodo: a corrente passa só num sentido `src/phys/electric.lych`
- [ ] Transistor: um sinal pequeno liga uma corrente grande
- [ ] Portas lógicas E, OU e NÃO montadas com componentes da paleta
- [ ] Botão e placa de pressão: um animal pisando fecha o circuito
- [ ] Bateria que descarrega e recarrega

## Física: magnetismo

- [x] Ímã permanente: atrai limalha de ferro a distância `src/phys/gadgets.lych`
- [ ] Linhas de campo: limalha desenha o campo ao redor do ímã
- [ ] Eletroímã: bobina com corrente pega ferro e solta quando desliga
- [ ] Magnetização: ferro esfregado no ímã vira ímã
- [ ] Indução: ímã passando pela bobina gera pulso
- [ ] Motor elétrico: corrente faz o rotor girar
- [ ] Gerador: girar o eixo produz corrente
- [ ] Campo magnético da Terra desvia o vento solar e cria auroras

## Física: nuclear e partículas

- [x] Decaimento radioativo: elemento instável solta partículas e vira outro `src/phys/nuclear.lych`
- [x] Partícula alfa para em qualquer sólido e pode virar hélio `src/phys/nuclear.lych`
- [x] Radiação beta atravessa o ar e para em material denso `src/phys/nuclear.lych`
- [x] Radiação gama atravessa matéria e é barrada aos poucos por material denso `src/phys/nuclear.lych`
- [x] Fissão: nêutron parte o urânio e solta calor e mais nêutrons `src/phys/nuclear.lych`
- [x] Massa crítica: muito combustível junto foge do controle e explode `src/phys/nuclear.lych`
- [x] Moderador: grafite e água pesada freiam nêutrons e aumentam a fissão `src/phys/nuclear.lych`
- [x] Absorvedor: boro, cádmio e háfnio apagam a reação `src/phys/nuclear.lych`
- [x] Realimentação térmica: combustível quente captura menos nêutrons `src/phys/nuclear.lych`
- [x] Fertilidade do tório: nêutron lento transforma tório em urânio `src/phys/nuclear.lych`
- [x] Lixo radioativo: o combustível gasto continua quente e radioativo `src/phys/nuclear.lych`
- [x] Fusão: hidrogênio acima de 5.000 °C vira hélio e solta energia `src/phys/nuclear.lych`
- [x] Antimatéria aniquila a matéria que toca em clarão de raios gama `src/phys/nuclear.lych`
- [x] Contaminação: a radiação fica no local e some aos poucos `src/phys/nuclear.lych`
- [ ] Meia-vida medida: um gráfico mostra metade dos átomos sumindo em tempo fixo
- [ ] Contador Geiger: ferramenta que estala perto de fonte radioativa
- [ ] Blindagem comparada: papel, alumínio e chumbo barram alfa, beta e gama
- [~] Reator completo: a cena tem barras de cádmio, falta subir e descer com um controle `src/scene/labs.lych`
- [ ] Derretimento do núcleo quando a refrigeração para
- [ ] Bomba de fissão com nuvem em cogumelo e pulso de luz

## Física: relatividade, gravitação e quântica

- [x] Buraco negro: puxa e engole o que está em volta, até o ar `src/phys/nuclear.lych`
- [x] Energia de massa: aniquilação libera energia enorme de pouca matéria `src/phys/nuclear.lych`
- [ ] Gravidade entre corpos: massas se atraem em qualquer direção
- [ ] Órbita: um satélite lançado na velocidade certa dá a volta no planeta
- [ ] Velocidade de escape: o foguete lento cai e o rápido vai embora

## Química: elementos

- [x] Os 118 elementos na paleta, com densidade e estado próprios `src/chem/elements.lych` `src/core/mats.lych`
- [x] Pontos de fusão e ebulição por elemento `src/chem/elements.lych` `src/core/mats.lych`
- [x] Síntese: dois elementos em contato formam o composto quando atingem a temperatura `src/chem/pairs.lych` `src/chem/elements.lych`
- [x] Violência da reação: pares enérgicos soltam clarão, chama e pressão `src/chem/elements.lych`
- [x] Combustão de elementos: metal aquecido no ar vira óxido e consome oxigênio `src/chem/elements.lych`
- [x] Metais alcalinos na água soltam hidrogênio, os mais pesados explodem `src/chem/elements.lych`
- [x] Gases nobres não reagem `src/chem/pairs.lych`
- [x] Ligas e amálgamas: metais fundidos juntos formam ligas e alguns não se misturam `src/chem/pairs.lych`
- [x] Metais nobres resistem a ácido comum `src/chem/elements.lych`
- [x] Metais pesados e halogênios fazem mal à vida conforme a fórmula `src/life/bio.lych`
- [x] Tabela periódica na tela para escolher o elemento, buscar e ver suas propriedades `web/table.js`
- [~] Alótropos: grafite e diamante existem, falta o grafeno `src/data/materials.lych`
- [ ] Isótopos selecionáveis, como deutério, trítio e urânio 235

## Química: inorgânica

- [x] Neutralização: ácido com base vira água e calor `src/data/reactions.lych`
- [x] Ácido com carbonato borbulha CO₂ `src/data/reactions.lych`
- [x] Ácido corrói metal soltando hidrogênio e formando o sal `src/chem/elements.lych` `src/data/reactions.lych`
- [x] Ácido dissolve óxidos e sulfetos, soltando gás sulfídrico nos sulfetos `src/chem/elements.lych`
- [x] Deslocamento: metal mais reativo deposita o mais nobre que estava dissolvido `src/chem/elements.lych`
- [x] Precipitação: duas soluções juntas geram um sólido insolúvel `src/chem/elements.lych`
- [x] Efeito da água em compostos: dissolve, vira ácido, vira base ou solta gás `src/chem/elements.lych`
- [x] Compostos criados em tempo de execução ganham nome, fórmula e cor `src/core/mats.lych`
- [x] Equação balanceada mostrada quando a reação acontece `src/chem/pairs.lych` `src/chem/elements.lych`
- [x] Água régia dissolve ouro e platina `src/data/reactions.lych`
- [x] Ácido fluorídrico corrói vidro, areia e quartzo `src/data/reactions.lych`
- [x] Ácido nítrico ataca cobre e prata soltando gás castanho `src/data/reactions.lych`
- [x] Ácido sulfúrico desidrata açúcar e deixa uma torre de carvão `src/data/reactions.lych`
- [x] Termita: óxido de ferro com alumínio deixa ferro derretido `src/data/reactions.lych`
- [x] Redução de minério: carvão ou CO quente transformam óxido em metal `src/data/reactions.lych`
- [x] Chuva ácida: SO₂ e NO₂ na água formam ácido `src/data/reactions.lych`
- [x] Cal viva com água esquenta e cal hidratada vira pedra com CO₂ `src/data/reactions.lych`
- [x] Água oxigenada solta oxigênio com catalisador `src/data/reactions.lych`
- [x] Fumaça branca de cloreto de amônio quando amônia encontra HCl `src/data/reactions.lych`
- [ ] Indicador de pH: suco de repolho muda de cor no ácido e na base
- [ ] Solubilidade limitada: sal demais fica no fundo sem dissolver
- [ ] Catalisador visível: a reação acelera e o catalisador sobra
- [ ] Cinética: pó reage mais depressa que bloco do mesmo material
- [ ] Teste de chama com fio e amostra de sal

## Química: orgânica

- [x] Hidrocarbonetos combustíveis: metano, propano, acetileno, gasolina e diesel queimam `src/data/materials.lych` `src/chem/burn.lych`
- [x] Líquidos voláteis evaporam sozinhos: gasolina, etanol e acetona `src/phys/weather.lych`
- [x] Saponificação: óleo com soda vira sabão `src/data/reactions.lych`
- [x] Acetona dissolve plástico e isopor `src/data/reactions.lych`
- [x] Destilação seca do petróleo: aquecido sem chama vira gasolina e gás `src/phys/heat.lych`
- [x] Fermentação alcoólica: levedura transforma açúcar em etanol e CO₂ `src/life/microbes.lych`
- [x] Fermentação acética: etanol vira vinagre com bactérias `src/life/microbes.lych`
- [ ] Destilação fracionada: coluna separa o petróleo por ponto de ebulição
- [ ] Destilação simples: alambique separa álcool da água
- [ ] Combustão incompleta de hidrocarboneto solta CO e fuligem conforme o oxigênio
- [ ] Cromatografia: a tinta de caneta se separa em cores no papel
- [ ] Surfactante: sabão junta óleo e água em emulsão
- [ ] Cheiros que se espalham pelo ar e atraem animais

## Química: polímeros

- [x] Plástico derrete e queima com fumaça `src/data/materials.lych`
- [x] Borracha isola eletricidade e quica `src/data/materials.lych` `src/phys/bodies.lych`
- [x] Celulose em várias formas: madeira, serragem, papel e algodão queimam em velocidades diferentes `src/data/materials.lych`
- [ ] Polimerização: monômero líquido endurece ao juntar o catalisador
- [ ] Hidrogel: polímero que incha absorvendo água
- [ ] Microplásticos: plástico velho se fragmenta e entra na cadeia alimentar

## Química: eletroquímica

- [x] Eletrólise da água e da salmoura `src/phys/electric.lych`
- [x] Ferrugem: ferro e aço molhados oxidam devagar `src/data/reactions.lych`
- [ ] Pilha de Daniell: zinco e cobre em soluções geram corrente
- [ ] Galvanoplastia: camada de cobre depositada numa chave
- [ ] Corrosão galvânica: dois metais juntos na água, um se gasta
- [ ] Ferrugem acelerada por água salgada
- [ ] Bateria de chumbo que carrega e descarrega

## Química: cristais

- [x] Sal cristaliza quando a água evapora `src/phys/heat.lych` `src/phys/weather.lych`
- [x] Gelo e neve flutuam, gelo apoiado em rocha se sustenta `src/phys/move.lych`
- [x] Cloreto de prata escurece na luz e separa a prata `src/chem/react.lych`
- [ ] Crescimento de cristais: um germe na solução saturada cresce em facetas
- [ ] Resfriamento lento dá cristais grandes e rápido dá vidro
- [ ] Flocos de neve com seis pontas sob ampliação

## Química: bioquímica

- [x] Fotossíntese: luz e CO₂ viram energia e oxigênio `src/life/plants.lych` `src/life/microbes.lych`
- [x] Respiração: seres vivos gastam oxigênio e soltam CO₂ `src/life/microbes.lych`
- [x] Catalase do sangue faz a água oxigenada espumar `src/data/reactions.lych`
- [x] Leite coalha com ácido ou vinagre `src/data/reactions.lych`
- [x] Fixação de nitrogênio por bactérias junto às raízes `src/life/microbes.lych`
- [x] Decomposição: matéria morta vira nutriente e amônia `src/life/microbes.lych`
- [x] Quimiossíntese: arqueias vivem de enxofre sem luz `src/life/microbes.lych`
- [x] Metanogênese sem oxigênio solta metano `src/life/microbes.lych`
- [ ] Digestão de amido em açúcar pela saliva
- [x] Metal pesado sobe a cadeia: passa da água à carne e se concentra no predador `src/life/body.lych` `src/life/feed.lych`

## Materiais

- [x] Dureza: explosão quebra vidro e não quebra aço `src/phys/blast.lych` `src/data/materials.lych`
- [x] Fragmentação: rocha quebrada vira cascalho e tronco vira serragem `src/phys/blast.lych`
- [x] Areia derretida vira vidro ao esfriar `src/data/materials.lych` `src/phys/heat.lych`
- [x] Argila queimada a 900 °C vira cerâmica `src/data/materials.lych` `src/phys/heat.lych`
- [x] Cimento com água vira concreto `src/data/reactions.lych`
- [x] Gesso com água endurece e volta a pó no calor `src/data/reactions.lych` `src/phys/heat.lych`
- [x] Areia com barrilha vira vidro a temperatura menor `src/data/reactions.lych`
- [x] Ferro com carbono quente vira aço `src/data/reactions.lych`
- [x] Cobre com estanho vira bronze `src/data/reactions.lych`
- [x] Ponto de ignição próprio: papel pega a 233 °C, madeira a 300 °C `src/data/materials.lych` `src/chem/burn.lych`
- [x] Cera derrete e queima como vela `src/data/materials.lych`
- [ ] Resistência à tração, compressão e flexão diferentes por material
- [ ] Concreto armado aguenta mais flexão que concreto puro
- [x] Aço inoxidável que não enferruja `src/data/materials.lych`
- [ ] Porosidade: tijolo absorve água e esfria ao secar
- [ ] Carvão vegetal feito queimando madeira sem ar
- [ ] Adobe e taipa que amolecem na chuva
- [ ] Materiais que ficam frágeis no frio do nitrogênio líquido

## Geologia

- [x] Lava que esfria vira basalto ou granito `src/phys/heat.lych` `src/data/materials.lych`
- [x] Terremoto solta rochas sem apoio e agita pós e líquidos `src/phys/weather.lych`
- [x] Musgo transforma rocha em solo com o tempo `src/data/materials.lych`
- [x] Água desgasta cascalho até virar areia `src/data/reactions.lych`
- [x] Matéria orgânica vira húmus no solo `src/data/reactions.lych`
- [x] Solo encharca, a umidade escorre para baixo e a terra molhada escurece `src/chem/react.lych` `src/view/render.lych`
- [~] Vulcão: a lava sobe pela chaminé e o evento abre uma fissura com cinza, falta a câmara acumular pressão `src/commands.lych` `src/scene/labs.lych`
- [ ] Tipos de erupção: derrame calmo contra explosão com fluxo piroclástico
- [ ] Gêiser que jorra em intervalos
- [ ] Fontes termais aquecidas pelo magma
- [ ] Placas tectônicas que se afastam e colidem criando montanhas
- [ ] Falha geológica com degrau após o tremor
- [ ] Camadas sedimentares que se depositam em ordem
- [ ] Compactação: sedimento sob peso vira arenito
- [ ] Metamorfismo: calor e pressão transformam calcário em mármore
- [ ] Ciclo das rochas completo observável em tempo acelerado
- [ ] Fósseis: ser soterrado vira fóssil depois de muito tempo
- [ ] Formação de carvão a partir de floresta soterrada
- [ ] Formação de petróleo de plâncton soterrado sob camada selante
- [x] Carvão sob calor e pressão enormes vira diamante `src/chem/react.lych`
- [ ] Veios de minério depositados por água quente
- [ ] Cavernas dissolvidas no calcário pela água com CO₂
- [ ] Estalactites e estalagmites crescendo gota a gota
- [ ] Erosão por rio: o leito se aprofunda e forma cânion
- [ ] Deltas formados onde o rio perde velocidade
- [~] Erosão pelo vento: a areia é empurrada e amontoa, falta a duna avançar de forma visível `src/phys/move.lych`
- [ ] Deslizamento de encosta encharcada
- [ ] Raízes de árvores segurando o barranco
- [ ] Permafrost que derrete e solta metano

## Água e oceanos

- [x] Ciclo da água: o lago evapora, forma nuvem e volta como chuva `src/phys/weather.lych`
- [x] Água conservada: a soma entre líquido e vapor não muda num mundo vedado `src/phys/weather.lych`
- [x] Gelo boia e protege a água embaixo `src/phys/move.lych`
- [x] Oxigênio, CO₂ e nutrientes dissolvidos se espalham pela água `src/phys/air.lych`
- [x] CO₂ e amônia em contato com a água se dissolvem, acidificando ou adubando `src/chem/react.lych`
- [x] pH da água muda com ácido, base e CO₂ `src/phys/chunks.lych`
- [x] Recifes de coral crescem em água quente e branqueiam acima de 31 °C `src/life/plants.lych` `src/chem/react.lych`
- [x] Florestas de alga kelp crescendo em direção à superfície `src/life/grow.lych`
- [ ] Marés puxadas pela Lua subindo e descendo na praia
- [ ] Ondas do mar empurradas pelo vento que quebram na praia
- [ ] Correntes oceânicas levando calor e boias
- [ ] Circulação por temperatura e sal: água fria salgada afunda
- [ ] Termoclina: camada quente sobre a fria no lago
- [ ] Peixe de água doce morre no mar e vice-versa
- [x] Luz sumindo com a profundidade, do azul ao escuro `src/phys/chunks.lych` `web/shaders.js`
- [x] Fontes hidrotermais com comunidades sem luz `src/scene/labs.lych`
- [ ] Ressurgência trazendo nutrientes e peixes
- [ ] Floração de algas que tira o oxigênio e mata peixes
- [ ] Maré vermelha com toxina
- [ ] Rios que nascem na montanha e correm até o mar
- [ ] Nascente e lençol freático que enche um poço
- [ ] Aquífero que seca com bombeamento
- [ ] Geleira que avança e recua com a temperatura
- [ ] Iceberg com a maior parte submersa e quebra do topo
- [ ] Banquisa derretendo e refletindo menos sol
- [ ] Mangue com raízes aéreas filtrando lama
- [x] Pântano sem oxigênio soltando metano `src/life/microbes.lych` `src/data/scenes.lych`

## Atmosfera e clima

- [x] Dia e noite com luz solar variando `src/phys/light.lych` `src/phys/weather.lych`
- [x] Estações mudam a temperatura do ar e as cores das folhas `src/phys/heat.lych` `src/view/render.lych`
- [x] Nuvens onde o vapor se acumula no alto `src/phys/air.lych` `src/phys/weather.lych`
- [x] Nuvens com água própria, que andam com o vento, fazem sombra e chovem embaixo de si `src/phys/sky.lych`
- [x] Chuva quando a nuvem passa do limite, neve no frio `src/phys/weather.lych`
- [x] Clima forçado: limpo, chuva, neve ou tempestade `src/phys/weather.lych`
- [x] Vento configurável que empurra ar, pós, líquidos e gases `src/phys/air.lych` `src/phys/move.lych`
- [x] Tornado que levanta objetos, animais e quebra estruturas fracas `src/phys/weather.lych`
- [x] Raios em tempestade fixando nitrogênio e criando ozônio `src/phys/blast.lych`
- [x] Ar renovado perto do céu aberto e preso em mundo vedado `src/phys/air.lych`
- [x] Passagem das estações: o calendário avança sozinho e muda o ano do mundo `src/sim.lych` `src/phys/weather.lych`
- [ ] Umidade relativa e ponto de orvalho: gota na garrafa gelada
- [ ] Neblina em vale ao amanhecer
- [ ] Tipos de nuvem: cúmulo, estrato, cirro e cúmulo-nimbo
- [ ] Granizo formado em nuvem alta com correntes fortes
- [ ] Chuva orográfica: a montanha molha um lado e seca o outro
- [ ] Frentes frias e quentes avançando pelo mapa
- [ ] Furacão sobre água quente com olho calmo
- [ ] Tempestade de areia
- [ ] Pressão menor e menos oxigênio em altitude
- [ ] Camada de ozônio filtrando ultravioleta
- [ ] Efeito estufa: mais CO₂ e metano elevam a temperatura média
- [ ] Albedo: neve reflete sol e asfalto absorve
- [ ] Aurora nas noites polares
- [ ] Previsão do tempo: painel com tendência de pressão e umidade

## Astronomia

- [x] Sol que muda o ângulo das sombras conforme a hora `src/phys/light.lych`
- [x] Céu com ciclo de dia e noite desenhado conforme a hora `web/shaders.js`
- [x] Sol e Lua visíveis cruzando o céu `web/shaders.js`
- [ ] Fases da Lua ao longo dos dias
- [x] Eclipse solar escurecendo o dia `src/commands.lych` `src/phys/light.lych`
- [~] Estrelas que cintilam à noite, faltam constelações e o giro do céu `web/shaders.js`
- [ ] Estrelas cadentes e chuva de meteoros
- [x] Meteorito que cai, explode e abre cratera `src/commands.lych`
- [ ] Asteroide grande causando inverno de impacto
- [ ] Inclinação do eixo definindo duração do dia e estações
- [~] Gravidade da Lua, da Terra e de Júpiter como opções prontas, falta Marte `web/panels.js`
- [ ] Mundo sem atmosfera com céu preto e temperaturas extremas
- [ ] Vento solar e tempestade geomagnética queimando circuitos

## Microbiologia

- [x] Bactérias que nadam, comem, dividem e morrem `src/life/microbes.lych`
- [x] Mutação em genes de temperatura, resistência e velocidade `src/life/microbes.lych`
- [x] Seleção por antibiótico: só as resistentes sobram `src/life/microbes.lych`
- [x] Cianobactérias e algas microscópicas produzem oxigênio na luz `src/life/microbes.lych`
- [x] Protozoários caçam bactérias menores `src/life/microbes.lych`
- [x] Rotíferos e dáfnias filtram algas `src/life/microbes.lych`
- [x] Vírus bacteriófago infecta, estoura a bactéria e solta novos vírus `src/life/microbes.lych`
- [x] Tardígrado aguenta frio, fervura e radiação `src/life/microbes.lych`
- [x] Sabão, calor, acidez e veneno matam micróbios `src/life/microbes.lych`
- [x] Radiação aumenta a taxa de mutação `src/life/microbes.lych`
- [x] Morte de micróbios devolve matéria orgânica ao meio `src/life/microbes.lych`
- [x] Antibiótico em pó se dissolve e se espalha na água `src/data/reactions.lych`
- [~] Biofilme: o material existe e abriga micróbios, falta as bactérias o construírem `src/data/materials.lych`
- [x] Germes infectam animais próximos, que passam a doença adiante `src/life/body.lych` `src/life/microbes.lych`
- [ ] Esporos bacterianos que sobrevivem à fervura
- [~] Placa de Petri pronta, falta a colônia crescer em círculo nítido `src/scene/labs.lych`
- [ ] Antibiograma: halo sem crescimento ao redor do disco
- [ ] Transferência de genes de resistência entre bactérias
- [ ] Pasteurização: aquecer o leite sem ferver evita que azede
- [ ] Higiene: lavar as mãos reduz o contágio
- [x] Zoom que mostra o corpo e o formato de cada micróbio `web/overlay.js` `web/micro.js`

## Fungos

- [x] Cogumelos que crescem de esporos em lugar escuro e úmido `src/life/grow.lych` `src/life/plants.lych`
- [x] Fungos se alimentam da matéria orgânica dissolvida `src/life/plants.lych`
- [x] Esporos levados a partir do cogumelo adulto `src/life/plants.lych`
- [ ] Micélio se espalhando pelo solo e ligando cogumelos
- [ ] Micorriza: fungo troca água por açúcar com a árvore
- [ ] Decomposição de tronco caído até virar solo
- [ ] Bolor em pão e fruta com o tempo e umidade
- [ ] Penicílio matando bactérias ao redor
- [ ] Liquens colonizando rocha nua
- [x] Cogumelos venenosos ferem quem come e ensinam a evitar `src/life/feed.lych`
- [ ] Fermento fazendo a massa do pão crescer

## Plantas: fisiologia

- [x] Crescimento gradual da ponta do caule e dos galhos `src/life/grow.lych`
- [x] Raízes que se espalham no solo `src/life/grow.lych`
- [x] Absorção de água do solo pelas raízes `src/life/plants.lych`
- [x] Transpiração: a água sai pelas folhas e umedece o ar `src/life/plants.lych`
- [x] Fotossíntese depende de luz, CO₂ e oxigênio disponíveis `src/life/plants.lych`
- [x] Consumo de nutrientes do solo `src/life/plants.lych`
- [x] Estresse por frio, calor, veneno, radiação, pH e seca `src/life/plants.lych`
- [x] Calor acima de 65 °C cozinha folhas e chamusca troncos `src/chem/react.lych`
- [x] Morte vira matéria orgânica, tronco vira madeira e coral vira concha `src/life/plants.lych`
- [x] Sementes germinam com umidade, solo e temperatura certos `src/life/plants.lych`
- [x] Dormência no inverno das espécies de clima frio `src/life/plants.lych`
- [x] Folhas mudam de cor no outono `src/view/render.lych`
- [x] Gene de tamanho e de tom em cada planta `src/life/grow.lych` `src/view/render.lych`
- [x] 44 espécies de plantas, fungos e corais com formas próprias `src/data/plants.lych`
- [x] Plantar paisagem adulta de uma vez `src/life/grow.lych`
- [x] Musgo se arrasta sobre rocha, tronco e concreto `src/life/grow.lych`
- [ ] Fototropismo: o caule se inclina para o lado da luz
- [ ] Gravitropismo: semente virada ainda manda a raiz para baixo
- [ ] Hidrotropismo: raízes crescem em direção à água
- [ ] Competição por luz: a árvore alta sombreia e atrofia a baixa
- [ ] Poda: cortar a ponta faz brotar ramos laterais
- [ ] Rebrota do toco depois do corte ou do fogo
- [x] Queda de folhas no inverno frio e brotação quando esquenta `src/life/plants.lych`
- [x] Plantas morrem de velhice e dão lugar a outras `src/life/plants.lych`
- [x] Metal pesado no solo deixa as folhas arroxeadas e marrons `src/life/plants.lych`
- [x] Solo salgado queima as bordas das folhas `src/life/plants.lych`
- [x] Folhas velhas caem e formam serapilheira no chão `src/life/plants.lych`
- [x] Copa comida por herbívoros repõe folhas aos poucos `src/life/plants.lych`
- [x] Grama pastada ou queimada volta a brotar da raiz `src/life/plants.lych`
- [ ] Anéis de crescimento visíveis no tronco cortado
- [ ] Respiração noturna gastando oxigênio
- [ ] Estômatos que fecham na seca
- [x] Murcha visível antes da morte por falta de água `src/life/plants.lych`
- [x] Amarelamento por falta de nitrogênio `src/life/plants.lych`
- [ ] Sucção de água até a copa por capilaridade e transpiração
- [ ] Girassol jovem acompanhando o Sol
- [ ] Trepadeiras que sobem em suporte
- [ ] Propagação por estaca, bulbo e rizoma
- [ ] Enxertia juntando duas variedades
- [ ] Herança de traços entre gerações de plantas

## Plantas: órgãos e frutos

- [x] Flor com botão, abertura, murcha e queda das pétalas `src/life/organs.lych`
- [x] Fruto verde que amadurece e cai `src/life/organs.lych`
- [x] Flor polinizada vira fruto `src/life/organs.lych`
- [x] Flor noturna do mandacaru abre uma única noite `src/life/organs.lych`
- [x] Organ cortado, queimado ou comido deixa de agir `src/life/organs.lych`
- [x] Frutos surgem nas copas das espécies frutíferas `src/life/plants.lych` `src/life/grow.lych`
- [x] Espigas, cachos e capítulos nas espécies de lavoura `src/life/grow.lych`
- [x] Calor acelera e frio atrasa as fases dos órgãos das plantas `src/life/organs.lych` `src/life/grow.lych`
- [ ] Amadurecimento por etileno: a banana madura apressa as vizinhas
- [ ] Fruto podre que fermenta e atrai insetos
- [ ] Dispersão por vento: dente-de-leão e sementes aladas
- [ ] Dispersão por água: coco flutuando até outra praia
- [x] Dispersão por animal: semente comida germina longe `src/life/feed.lych`
- [ ] Dispersão explosiva: vagem que se abre e lança sementes
- [ ] Algodão que se abre em fibra levada pelo vento
- [ ] Espinhos que ferem herbívoros
- [ ] Flor que fecha à noite ou na chuva

## Plantas: polinização

- [x] Abelha ou borboleta leva pólen entre flores da mesma espécie `src/life/organs.lych`
- [x] Vitória-régia prende o besouro, muda de sexo e o solta coberto de pólen `src/life/organs.lych`
- [x] Vitória-régia abre branca, fica rosa depois de soltar o besouro e forma semente `src/life/organs.lych` `src/data/organs.lych`
- [ ] Polinização pelo vento nas gramíneas, com nuvem de pólen
- [~] Beija-flor leva pólen ao visitar flores, falta a preferência por flores vermelhas tubulares `src/life/organs.lych` `src/life/animals.lych`
- [~] Morcego-das-frutas leva pólen ao voar à noite, falta a flor feita para ele `src/life/organs.lych` `src/life/animals.lych`
- [ ] Polinização por mariposas atraídas pelo perfume
- [ ] Cores e padrões ultravioleta guiando abelhas
- [ ] Autopolinização em espécies que a permitem
- [ ] Queda na colheita quando faltam polinizadores

## Plantas: carnívoras e sensitivas

- [x] Dioneia só fecha depois de dois toques seguidos `src/life/organs.lych`
- [x] Planta carnívora precisa de muito menos nitrogênio no solo que as outras `src/life/plants.lych`
- [x] Tocar numa armadilha ou dormideira com a ferramenta Pegar a faz reagir `src/commands.lych` `src/life/organs.lych`
- [x] Dioneia digere a presa por dias e a armadilha morre após três refeições `src/life/organs.lych`
- [x] Drósera cola o inseto e se enrola nele `src/life/organs.lych`
- [x] Nepentes afoga o inseto no líquido do jarro `src/life/organs.lych`
- [x] Dormideira fecha ao toque e à noite `src/life/organs.lych`
- [x] Inseto escapa se a armadilha for destruída antes de digerir `src/life/organs.lych`
- [ ] Planta carnívora cresce melhor com presa quando falta nitrogênio no solo
- [ ] Presa grande demais que apodrece a folha

## Plantas: doenças e pragas

- [ ] Ferrugem foliar com manchas que se espalham pela lavoura
- [ ] Podridão de raiz em solo encharcado
- [x] Pulgões comendo brotos e joaninhas comendo pulgões `src/data/animals.lych` `src/life/feed.lych`
- [x] Lagartas desfolhando plantas `src/data/animals.lych` `src/life/feed.lych`
- [x] Praga de gafanhotos devastando campos `src/commands.lych` `src/life/feed.lych`
- [~] Cupins comem madeira morta e folhas, falta atacar o tronco vivo `src/data/animals.lych` `src/life/feed.lych`
- [ ] Imunidade variando entre indivíduos, monocultura cai inteira
- [ ] Quebra de dormência e queima por geada tardia

## Animais: cardápio e catálogo

- [x] Fichas de 242 espécies com casa, forma, dieta, tamanho, velocidade, visão e hábitos `src/data/animals.lych` `src/life/species.lych`
- [x] Cadeia alimentar declarada: cada predador lista suas presas `src/data/animals.lych` `src/life/species.lych`
- [x] Fome: o animal procura comida do seu cardápio e morre sem ela `src/life/body.lych` `src/life/feed.lych`
- [x] Sede: procura água e morre desidratado `src/life/mind.lych` `src/life/body.lych`
- [x] Sono: dorme fora do horário do seu hábito, diurno, noturno ou crepuscular `src/life/mind.lych`
- [x] Paladar: cada indivíduo tem um alimento favorito herdado `src/life/feed.lych` `src/life/breed.lych`
- [x] Caça: o predador persegue e a presa foge `src/life/mind.lych` `src/life/feed.lych`
- [x] Bando: espécies sociais andam juntas `src/life/mind.lych`
- [x] Época de acasalamento por estação `src/life/breed.lych`
- [x] Ovos que chocam depois de um tempo e se perdem com calor ou frio demais `src/life/breed.lych` `src/life/body.lych`
- [x] Parto de filhotes vivos `src/life/breed.lych`
- [x] Metamorfose: larva vira pupa e depois adulto `src/life/mind.lych` `src/life/body.lych`
- [x] Doença que passa entre animais e gera imunidade `src/life/body.lych`
- [x] Morte que deixa carne e osso no mundo `src/life/body.lych`
- [x] Velhice: passado o tempo de vida o animal enfraquece e morre `src/life/body.lych`

## Animais: peixes e vida marinha

- [x] Peixes nadam só na água, se debatem e sufocam fora dela `src/life/walk.lych` `src/life/body.lych`
- [x] Lambari em cardume se desviando do predador `src/life/mind.lych` `src/data/animals.lych`
- [~] Traíra caça lambari à noite, falta ficar de tocaia `src/data/animals.lych` `src/life/feed.lych`
- [x] Tubarão no topo da cadeia do mar `src/data/animals.lych` `src/life/feed.lych`
- [ ] Golfinho sobe para respirar
- [ ] Cavalo-marinho com gestação no macho
- [x] Água-viva à deriva pulsando `src/life/walk.lych`
- [x] Polvo caçando à noite `src/data/animals.lych` `src/life/mind.lych`
- [x] Tartaruga-marinha pastando e comendo medusas `src/data/animals.lych` `src/life/feed.lych`
- [x] Siri e camarão limpando restos do fundo `src/data/animals.lych` `src/life/feed.lych`
- [x] Estrela-do-mar lenta comendo restos `src/data/animals.lych` `src/life/feed.lych`
- [ ] Peixe-palhaço protegido pela anêmona
- [ ] Polvo mudando de cor para se camuflar
- [ ] Polvo soltando tinta ao fugir
- [ ] Estrela-do-mar regenerando um braço perdido

## Animais: anfíbios e répteis

- [x] Sapo vive entre água e terra com fase de girino `src/life/walk.lych` `src/life/body.lych`
- [~] Jacaré caça na margem, falta esperar parado `src/data/animals.lych` `src/life/feed.lych`
- [ ] Lagarto ao sol para se aquecer
- [ ] Cobra percebendo o calor da presa
- [ ] Temperatura do corpo de ectotérmicos seguindo o ambiente
- [ ] Lagarto que solta o rabo para escapar
- [ ] Temperatura do ninho definindo o sexo de jacarés e tartarugas
- [ ] Veneno de serpente paralisando a presa

## Animais: aves

- [x] Aves voam, pousam e desviam de obstáculos `src/life/walk.lych` `src/life/mind.lych`
- [x] Coruja caça à noite `src/life/mind.lych` `src/data/animals.lych`
- [x] Gavião enxerga a presa de longe `src/data/animals.lych` `src/life/feed.lych`
- [x] Arara e sabiá espalham sementes `src/life/feed.lych`
- [x] Galinha ciscando atrás de sementes e insetos `src/data/animals.lych` `src/life/feed.lych`
- [~] Beija-flor vai de flor em flor, falta pairar parado `src/life/walk.lych` `src/data/animals.lych`
- [x] Pinguim nadando atrás de peixes `src/life/walk.lych` `src/life/feed.lych`
- [ ] Ninhos construídos com gravetos
- [~] Filhotes seguem a mãe e recebem comida, falta chocar os ovos `src/life/mind.lych`
- [ ] Migração para longe no inverno

## Animais: mamíferos

- [x] Vaca e veado pastando em grupo `src/life/mind.lych` `src/life/feed.lych`
- [x] Coelho se reproduzindo depressa e fugindo `src/life/breed.lych` `src/life/mind.lych`
- [x] Rato espalhando sementes `src/life/feed.lych`
- [~] Capivara bebe e come plantas de água, falta preferir a margem `src/data/animals.lych` `src/life/mind.lych`
- [x] Onça caçando presas grandes `src/data/animals.lych` `src/life/feed.lych`
- [x] Lobo-guará de dieta mista `src/data/animals.lych` `src/life/feed.lych`
- [x] Macaco subindo em árvores `src/life/walk.lych` `src/life/mind.lych`
- [x] Anta plantando florestas por onde passa `src/life/feed.lych`
- [~] Tatu come formigas e besouros, falta cavar `src/data/animals.lych` `src/life/feed.lych`
- [~] Urso-polar caça focas, falta depender do gelo `src/data/animals.lych` `src/life/feed.lych`
- [~] Morcego voa à noite, falta a ecolocalização `src/data/animals.lych` `src/life/mind.lych`
- [ ] Castor construindo represa que muda o rio
- [~] Lobos andam juntos e dividem a presa, falta estratégia de cerco `src/life/mind.lych` `src/life/feed.lych`
- [x] Amamentação dos filhotes `src/life/mind.lych`

## Animais: insetos e outros invertebrados

- [x] Abelha visita flores e poliniza `src/life/animals.lych` `src/life/organs.lych`
- [x] Borboleta nasce de lagarta `src/life/breed.lych` `src/life/body.lych`
- [ ] Mosquito nasce na água
- [~] Vaga-lume pisca no desenho, falta o par responder à luz `web/sprites.js`
- [ ] Formiga carrega sementes e folhas
- [x] Besouro recicla madeira morta `src/data/animals.lych` `src/life/feed.lych`
- [x] Aranha come insetos `src/data/animals.lych` `src/life/feed.lych`
- [x] Caracol se arrasta devagar `src/life/walk.lych` `src/data/animals.lych`
- [x] Minhoca cava e aduba o solo `src/life/walk.lych`
- [~] Colmeia: o material existe, falta a colônia que produz mel e cera `src/data/materials.lych`
- [ ] Dança das abelhas indicando onde há flores
- [ ] Rainha, operárias e zangões com papéis próprios
- [x] Formigueiro escavado com câmaras `src/life/gallery.lych`
- [ ] Trilhas de feromônio que reforçam o caminho curto
- [ ] Saúvas cultivando fungo com folhas cortadas
- [ ] Teia de aranha que prende insetos voadores
- [ ] Gafanhoto que muda de solitário para enxame

## Animais: cuidados e ferramentas

- [x] Memória de cada animal: comida, água, abrigo e perigo, com esquecimento `src/life/memory.lych`
- [x] Aprender quais presas valem a pena, quem temer e que o anzol machuca `src/life/memory.lych`
- [x] Aprender com os companheiros e com a mãe `src/life/memory.lych`
- [x] Contornar obstáculos por um caminho planejado (A*) `src/life/route.lych`
- [x] Prever para onde a presa vai e cortar o caminho `src/life/plan.lych`
- [x] Três idades (filhote, adulto, idoso) com tamanho, passo, visão, fome e força próprios `src/life/body.lych`
- [x] Fome em degraus: o faminto procura mais longe e se arrisca `src/life/needs.lych`
- [x] Répteis tomam sol e procuram sombra, bichos pequenos se abrigam da chuva `src/life/needs.lych`
- [x] Quem é caçado para de comer para vigiar, esquilo enterra sementes `src/life/needs.lych`
- [x] Peixe procura abrigo para dormir e sobe para comer ao amanhecer e ao entardecer `src/life/needs.lych`
- [x] Lama e neve seguram o passo, gelo escorrega `src/life/needs.lych` `src/life/walk.lych`
- [x] Areia que cai num animal escorrega das costas dele `src/life/shove.lych`
- [x] Correnteza leva grãos soltos do leito, raízes seguram o solo `src/phys/move.lych`
- [x] Lupa mostra o que o animal pensa e lembra `src/view/probe.lych` `web/overlay.js`
- [x] Animais são arremessados e feridos por explosões, raios e tornados `src/phys/blast.lych` `src/phys/weather.lych`
- [x] Veneno e radiação ferem, e álcool faz o animal andar sem rumo `src/life/body.lych` `src/life/walk.lych`
- [ ] Alimentar um animal à mão com a ferramenta
- [x] Pegar e soltar um animal em outro lugar `src/commands.lych` `web/input.js`
- [~] Levar a câmera até um animal da espécie escolhida, falta dar nome a um indivíduo `web/panels.js`
- [~] Filhote menor que o adulto, falta mudar de aparência na velhice `src/life/body.lych` `web/sprites.js`
- [x] Paredes e cercas seguram os animais que andam `src/life/walk.lych`

## Comportamento

- [x] Visão limitada pelo alcance de cada espécie `src/life/mind.lych`
- [x] Aves e insetos pousam num apoio para dormir `src/life/mind.lych` `src/life/walk.lych`
- [x] Presa grande revida e fere o predador `src/life/feed.lych`
- [x] Predador prefere presas jovens, doentes e lentas `src/life/feed.lych`
- [x] Com muita fome o animal aceita o que antes recusava `src/life/feed.lych`
- [x] Aversão aprendida: a comida que fez mal passa a ser evitada `src/life/feed.lych`
- [x] Alarme de manada: quem vê o predador assusta os vizinhos da mesma espécie `src/life/mind.lych`
- [x] Escolha entre comer, beber, fugir, dormir e acasalar `src/life/mind.lych`
- [ ] Visão bloqueada por paredes e escuridão
- [x] Audição: barulho de explosão espanta animais `src/phys/blast.lych`
- [ ] Olfato: cheiro de carne atrai carniceiros pelo vento
- [ ] Camuflagem reduzindo a chance de ser visto
- [ ] Mimetismo de espécie venenosa
- [ ] Aprendizado: evitar o lugar onde foi atacado
- [~] Predadores solitários do mesmo sexo se afastam, falta marcar e defender território `src/life/mind.lych`
- [ ] Hierarquia no grupo com líder
- [~] O par é escolhido pelo tamanho e pela saúde, falta a exibição de corte `src/life/mind.lych`
- [~] Mãe alimenta os filhotes, falta defendê-los `src/life/mind.lych`
- [ ] Construção de abrigo e toca
- [x] Hibernação e torpor `src/life/body.lych`
- [ ] Migração em massa seguindo alimento
- [~] Bando divide a presa, falta cercar juntos `src/life/feed.lych`
- [~] Fuga do calor, da fumaça e do veneno, falta fugir da enchente `src/life/mind.lych`
- [ ] Procura de sombra no calor e de abrigo na chuva
- [~] Sobe degraus e dá meia-volta no obstáculo, falta buscar caminho `src/life/walk.lych`

## Corpo e fisiologia

- [x] Energia, sede e saúde por animal, gastas e repostas com o que ele faz `src/life/body.lych`
- [~] Lupa mostra saciedade, sede, saúde, idade e doença do indivíduo, falta a temperatura `src/view/probe.lych`
- [ ] Coração batendo mais rápido na fuga
- [ ] Respiração pulmonar, branquial, traqueal e pela pele
- [x] Falta de oxigênio levando ao desmaio e à morte `src/life/body.lych`
- [ ] Temperatura corporal: tremer no frio e ofegar no calor
- [~] Frio e calor fora da faixa da espécie ferem, falta mostrar hipotermia e insolação `src/life/body.lych`
- [ ] Digestão com tempo entre comer e ganhar energia
- [x] Dejetos que adubam o solo `src/life/feed.lych`
- [ ] Reserva de gordura para o inverno
- [ ] Sangramento e coagulação
- [x] Queda de grande altura fere animais grandes `src/life/walk.lych`
- [x] Queimadura por calor e ácido `src/life/body.lych`
- [x] Envenenamento com dose: pouco adoece, muito mata `src/life/body.lych` `src/life/bio.lych`
- [x] Embriaguez com movimento errático `src/life/body.lych` `src/life/walk.lych`
- [~] Imunidade depois da doença, falta a febre `src/life/body.lych`
- [ ] Sistema nervoso: reflexo rápido ao toque quente
- [ ] Corpo humano em corte com órgãos funcionando
- [x] Afogamento: animal de terra com a cabeça submersa perde saúde `src/life/body.lych`
- [ ] Desidratação mais rápida no calor seco

## Genética e evolução

- [x] Mutação pequena a cada divisão de micróbio `src/life/microbes.lych`
- [x] Seleção natural visível na resistência a antibiótico `src/life/microbes.lych`
- [x] Genes de tamanho e tom variam entre plantas `src/life/grow.lych`
- [x] Genes de tamanho, velocidade, visão e paladar herdados pelos filhotes `src/life/breed.lych`
- [x] Contagem de gerações por linhagem `src/life/breed.lych` `src/view/probe.lych`
- [ ] Alelos dominantes e recessivos com proporção 3 para 1
- [ ] Quadro de Punnett na lupa ao cruzar dois indivíduos
- [ ] Cor de pelagem herdada e visível
- [ ] Seleção por camuflagem: presas claras sobrevivem na neve
- [ ] Seleção sexual favorecendo caudas vistosas
- [ ] Especiação: grupos isolados deixam de cruzar
- [ ] Coevolução entre flor e polinizador
- [ ] Extinção registrada no histórico
- [ ] Gráfico da média de cada gene ao longo do tempo
- [ ] Seleção artificial: o jogador escolhe quem reproduz
- [~] Radiação aumenta a mutação dos filhotes de animais, falta o mesmo nas plantas `src/life/breed.lych`
- [ ] Árvore evolutiva desenhada das linhagens

## Ecologia e ciclos biogeoquímicos

- [x] Ciclo do carbono: CO₂ para plantas, restos, decomposição e de volta `src/phys/air.lych` `src/life/microbes.lych` `src/life/plants.lych`
- [x] Ciclo do nitrogênio: raio e bactérias fixam, decompositores devolvem `src/phys/blast.lych` `src/life/microbes.lych`
- [x] Ciclo do oxigênio: fotossíntese produz e respiração e fogo consomem `src/chem/burn.lych` `src/life/plants.lych`
- [x] Nutrientes passam devagar pelo solo e pela água `src/phys/air.lych`
- [x] Poluente dissolvido vira toxicidade local `src/phys/chunks.lych`
- [x] Cinzas e ossos voltam ao solo como húmus `src/data/reactions.lych`
- [x] Contagem de população por espécie mostrada no painel `src/sim.lych` `web/panels.js`
- [~] Curvas de população por espécie no painel, falta sobrepor predador e presa `web/panels.js`
- [x] Capacidade de suporte: a população para de crescer por fome ou por lotação `src/life/breed.lych` `src/life/body.lych`
- [ ] Pirâmide de energia por nível trófico
- [ ] Teia alimentar desenhada na tela
- [ ] Espécie-chave: remover a onça desequilibra o resto
- [ ] Sucessão ecológica de rocha nua até floresta
- [ ] Ciclo do fósforo da rocha aos ossos e de volta
- [ ] Ciclo do enxofre com vulcões, bactérias e chuva
- [ ] Eutrofização de lago por adubo
- [ ] Espécie invasora dominando um ambiente
- [ ] Mutualismo como peixe-palhaço e anêmona
- [ ] Competição que expulsa uma espécie do mesmo nicho
- [x] Carniceiros e moscas comem a carne que sobra `src/data/animals.lych` `src/life/feed.lych`
- [x] Filtradores comem o plâncton que vive na água `src/life/feed.lych`
- [x] Ruminantes soltam metano junto com o esterco `src/life/feed.lych`
- [ ] Índice de biodiversidade no painel
- [~] Aquário selado pronto, falta comprovar que se mantém por muito tempo `src/scene/labs.lych`

## Biomas

- [x] Espécies separadas por grupo de ambiente: selva, campo, lavoura, pomar, jardim, água e fungo `src/data/plants.lych`
- [x] Cenário de Mata Atlântica com jequitibá, ipê e onça `src/data/scenes.lych` `src/scene/land.lych`
- [x] Savana africana, taiga, pântano e montanha prontos para explorar `src/data/scenes.lych` `src/scene/land.lych`
- [x] Cenário de Amazônia com rio largo e chuva frequente `src/data/scenes.lych` `src/scene/land.lych`
- [x] Cenário de Cerrado com capim, fogo e lobo-guará `src/data/scenes.lych` `src/scene/land.lych`
- [x] Cenário de Caatinga com mandacaru e seca longa `src/data/scenes.lych` `src/scene/land.lych`
- [ ] Cenário de Pantanal com cheia e vazante anuais
- [~] Cena de manguezal, falta a maré `src/data/scenes.lych`
- [x] Recife de coral com peixes `src/data/scenes.lych` `src/scene/land.lych`
- [x] Cena de mar profundo, da superfície à escuridão `src/data/scenes.lych`
- [x] Lagos de água doce com peixes nas paisagens `src/data/scenes.lych` `src/scene/land.lych`
- [x] Deserto quente com oásis `src/data/scenes.lych` `src/scene/land.lych`
- [~] Cena de tundra, falta o solo congelado permanente `src/data/scenes.lych`
- [~] Cena de polo com gelo e pinguins, falta o urso-polar num mapa do Ártico `src/data/scenes.lych`
- [ ] Caverna escura com morcegos e fungos

## Agricultura

- [x] Lavouras de trigo, milho, arroz, soja, cana, café, algodão e tomate `src/data/plants.lych`
- [x] Arroz precisa de solo alagado para germinar `src/life/plants.lych`
- [x] Adubo dissolvido alimenta as plantas `src/life/plants.lych` `src/life/bio.lych`
- [x] Cinza e osso adubam a terra `src/data/reactions.lych`
- [x] Sal e veneno no solo prejudicam a planta `src/life/bio.lych` `src/life/plants.lych`
- [ ] Arar a terra antes de plantar
- [ ] Colheita que entrega grãos e deixa palha
- [ ] Irrigação por canal, gotejamento e aspersor
- [ ] Rotação de culturas recuperando o solo
- [ ] Plantio de leguminosa como adubo verde
- [ ] Esgotamento do solo por monocultura
- [x] Compostagem: restos viram húmus `src/data/reactions.lych`
- [x] Esterco como adubo `src/life/feed.lych`
- [ ] Pesticida que mata a praga e também a abelha
- [~] Joaninhas colocadas na lavoura comem pulgões, falta medir o efeito na colheita `src/data/animals.lych` `src/life/feed.lych`
- [ ] Estufa de vidro mantendo calor
- [ ] Silo com grãos que podem explodir de poeira
- [ ] Grãos estocados úmidos que mofam
- [ ] Queimada de limpeza que foge do controle

## Seres humanos e civilização

- [ ] Personagem humano que anda, nada e sobe
- [ ] Controlar o personagem com teclado ou toque
- [ ] Necessidades de comida, água, sono e abrigo
- [ ] Coletar recursos e guardar no inventário
- [ ] Fazer fogo por atrito e mantê-lo
- [ ] Cozinhar e comer
- [ ] Fabricar ferramentas de pedra, bronze e ferro
- [ ] Construir casa, ponte e muro que ficam de pé
- [ ] Plantar e colher
- [ ] Domesticar animais
- [ ] Vilarejo que cresce com comida disponível
- [ ] Barco a vela e a remo
- [ ] Poço, aqueduto e esgoto
- [ ] Saneamento reduzindo doenças
- [ ] Epidemia se espalhando pela vila
- [ ] Bombeiros apagando incêndio

## Máquinas e tecnologia

- [x] Fonte, ralo, clonador e parede como peças de montagem `src/data/materials.lych`
- [x] Fonte solta água, ralo engole e clonador copia o primeiro material que o toca `src/chem/react.lych`
- [ ] Cano que conduz líquido e gás entre dois pontos
- [x] Válvula que abre com sinal `src/phys/gadgets.lych`
- [x] Bomba que empurra água para cima `src/phys/gadgets.lych`
- [ ] Pistão empurrando blocos
- [x] Esteira carregando pós `src/phys/gadgets.lych`
- [ ] Funil e comporta dosando material
- [ ] Roda d'água girando com o rio
- [ ] Moinho de vento moendo grãos
- [ ] Canhão com pólvora e projétil
- [ ] Foguete com combustível e comburente
- [ ] Avião com asa e hélice
- [ ] Submarino com lastro
- [ ] Balão de ar quente que sobe ao aquecer
- [ ] Motor a combustão com ciclo de quatro tempos
- [ ] Alto-forno com carregamento e vazamento de ferro
- [x] Sensores de nível, luz e presença `src/phys/electric.lych`
- [ ] Fluxo de blocos para programar máquinas

## Energia

- [x] Energia solar em painel durante o dia `src/phys/electric.lych`
- [x] Energia química de combustíveis virando calor `src/chem/burn.lych`
- [x] Calor de fissão e fusão `src/phys/nuclear.lych`
- [ ] Usina termelétrica: fogo, vapor, turbina e lâmpada
- [ ] Usina hidrelétrica com represa e turbina
- [ ] Turbina eólica ligada à rede
- [ ] Usina nuclear com circuito de refrigeração
- [ ] Usina geotérmica sobre rocha quente
- [ ] Biodigestor gerando gás de restos
- [ ] Etanol de cana movendo motor
- [ ] Hidrogênio por eletrólise como armazenamento
- [ ] Medidor de energia gerada e consumida
- [ ] Apagão quando o consumo passa da geração

## Culinária

- [x] Caramelo: açúcar derretido escurece a 186 °C `src/data/materials.lych`
- [x] Coalhada: leite azeda com lactobacilos ou ácido `src/life/microbes.lych`
- [x] Pão e bebida: levedura solta CO₂ e álcool do açúcar `src/life/microbes.lych`
- [x] Vinagre a partir de álcool `src/life/microbes.lych`
- [x] Farinha no ar explode com faísca `src/data/materials.lych` `src/chem/burn.lych`
- [x] Bicarbonato com vinagre borbulha `src/data/reactions.lych`
- [~] Mel, óleo, leite e sal na paleta, falta o alimento cozinhar `src/data/materials.lych`
- [ ] Cozimento de carne que muda cor e textura
- [ ] Pipoca estourando no calor
- [ ] Comida queimada quando passa do ponto
- [ ] Fritura com óleo espirrando água
- [ ] Óleo em chamas que piora com água
- [ ] Salga e defumação conservando carne
- [ ] Geladeira retardando o apodrecimento
- [ ] Arroz absorvendo água na panela

## Medicina

- [x] Álcool mata micróbios `src/data/materials.lych` `src/life/microbes.lych`
- [x] Antibiótico combate bactérias e falha contra vírus `src/life/microbes.lych`
- [ ] Desinfecção de ferimento com água oxigenada
- [ ] Curativo estancando sangramento
- [ ] Vacinação e imunidade de rebanho
- [ ] Quarentena reduzindo o contágio
- [ ] Soro contra veneno de cobra
- [ ] Reidratação com água, sal e açúcar

## Desastres

- [x] Incêndio que se espalha e consome o oxigênio de lugares fechados `src/chem/burn.lych`
- [x] Explosão com calor, pressão, paredes quebradas e detritos arremessados `src/phys/blast.lych`
- [x] Explosivos em cadeia: pólvora, TNT e nitroglicerina detonam vizinhos `src/chem/burn.lych`
- [x] Fogo se apaga com CO₂ ou água `src/chem/burn.lych`
- [x] Terremoto acionável `src/phys/weather.lych`
- [x] Tornado acionável `src/phys/weather.lych`
- [x] Tempestade com raios `src/phys/weather.lych`
- [~] Tsunami acionável como parede de água, falta nascer de um tremor no fundo `src/commands.lych`
- [ ] Enchente com rio transbordando
- [ ] Seca prolongada secando lagos e matando plantas
- [~] Temperatura do mundo ajustável, falta o evento de onda de calor ou de frio `web/panels.js` `src/commands.lych`
- [ ] Nevasca e avalanche
- [x] Erupção acionável `src/commands.lych`
- [x] Queda de meteoro acionável `src/commands.lych`
- [ ] Deslizamento de terra
- [ ] Rompimento de barragem
- [ ] Incêndio florestal levado pelo vento com brasas
- [ ] Explosão de poeira em silo
- [ ] Vazamento de gás tóxico descendo pelo vale
- [ ] Acidente de reator com nuvem radioativa
- [ ] Derramamento de óleo no mar
- [~] Praga de insetos acionável, falta acionar uma epidemia `src/commands.lych`

## Impacto ambiental

- [x] Chuva ácida de gases de vulcão e poluição `src/data/reactions.lych` `src/data/materials.lych`
- [x] Fumaça e fuligem escurecem o céu e tiram luz `src/chem/burn.lych` `src/phys/chunks.lych`
- [x] Metais pesados envenenam solo e água e adoecem plantas e animais `src/life/bio.lych` `src/life/body.lych`
- [ ] Desmatamento mudando a chuva local
- [ ] Aquecimento global com painel de temperatura média
- [ ] Derretimento das calotas elevando o mar
- [ ] Buraco na camada de ozônio por gases CFC
- [ ] Smog em cidade com trânsito
- [ ] Esgoto no rio matando peixes
- [ ] Agrotóxico levado pela chuva até o lago
- [ ] Plástico boiando e sendo engolido por animais
- [ ] Pesca excessiva esvaziando o mar
- [ ] Caça levando espécie à extinção
- [ ] Mineração abrindo cava e sujando rio
- [ ] Reflorestamento recuperando área
- [ ] Tratamento de água com decantação e filtro
- [ ] Reciclagem de metal e vidro

## Coisas do dia a dia

- [x] Vela de cera derretendo e queimando `src/data/materials.lych`
- [x] Gelo boiando no copo `src/phys/move.lych`
- [x] Balão que flutua e estoura no calor `src/phys/bodies.lych`
- [x] Fogos de artifício coloridos `src/view/render.lych` `src/data/materials.lych`
- [x] Estopim levando o fogo até o alvo `src/data/materials.lych`
- [x] Sabão matando germes `src/life/microbes.lych`
- [ ] Fósforo que acende ao riscar
- [ ] Copo que sua no calor
- [ ] Roupa secando no varal com vento
- [ ] Panela fervendo com tampa que treme
- [ ] Refrigerante com gás que escapa ao abrir
- [ ] Garrafa térmica segurando o calor
- [ ] Ar-condicionado e aquecedor de quarto
- [ ] Vaso de planta que precisa ser regado
- [ ] Lareira com chaminé puxando fumaça
- [ ] Extintor de CO₂, água e pó

## Interface e gráficos

- [x] Expandir o mundo para os quatro lados `src/extend.lych`
- [x] Modos de visão: temperatura, pressão, O₂, CO₂, nutrientes, pH, radiação, luz, umidade, toxinas e eletricidade `src/view/render.lych`
- [x] Variação de grão por célula para textura `src/view/render.lych`
- [x] Classes de pixel para líquido, gás, vidro, folhagem e brilho `src/view/render.lych`
- [x] Mapa de luz e de ar por bloco para a página `src/view/render.lych`
- [x] Mensagens explicando o que acabou de acontecer `src/core/world.lych`
- [x] Rótulo com a fórmula no ponto da reação `src/core/world.lych` `src/chem/elements.lych`
- [x] Protocolo entre motor e página descrito em documento `docs/PROTOCOL.md`
- [x] Página no navegador que desenha os quadros do motor `web/app.js` `web/gl.js` `web/worker.js`
- [x] Pincel com tamanho ajustável e desenho contínuo `web/input.js` `src/commands.lych`
- [~] Borracha existe, faltam balde e linha reta `web/input.js`
- [x] Paleta por grupos com busca por nome ou fórmula `web/palette.js`
- [~] Lupa que mostra material, temperatura e espécie, falta a pressão `src/view/probe.lych` `web/app.js`
- [x] Câmera com zoom e arraste `web/input.js`
- [x] Menos animação quando o sistema pede movimento reduzido `web/overlay.js` `web/style.css`
- [x] Menu de eventos: raio, meteoro, terremoto, tornado, vulcão, tsunami, eclipse e praga `web/input.js` `src/commands.lych`
- [x] Lupa fixada num ponto que continua atualizando `web/app.js` `src/view/probe.lych`
- [x] Pintar com temperatura escolhida ou como bloco fixo `web/palette.js` `src/commands.lych`
- [x] Conta-gotas que pega o que está sob o ponteiro `web/input.js` `web/palette.js`
- [x] Minimapa que leva a vista ao ponto clicado `web/app.js`
- [x] Pausa, passo a passo e velocidade `web/panels.js` `web/input.js`
- [ ] Desfazer a última pincelada
- [x] Controles de vento, gravidade, temperatura base, hora e clima `web/panels.js`
- [x] Céu com gradiente por hora e estação `web/shaders.js`
- [x] Brilho em fogo, lava, plasma e lâmpadas `web/shaders.js`
- [x] Folhagem balançando com o vento `web/shaders.js`
- [x] Ondulação, brilho e reflexo do cenário na superfície da água `web/shaders.js` `web/light.js`
- [~] Chuva e neve caem como células, faltam partículas soltas de faísca e respingo `src/phys/weather.lych` `web/shaders.js`
- [x] Sprites animados dos animais `web/sprites.js` `web/overlay.js`
- [x] Micróbios visíveis ao aproximar `web/overlay.js` `web/micro.js`
- [x] Uso por toque em celular e tablet `web/input.js` `web/style.css`
- [x] Atalhos de teclado com tela de ajuda `web/input.js` `web/panels.js`
- [x] Legenda com escala nos modos de visão `web/panels.js`
- [ ] Tradução para inglês e espanhol

## Desempenho

- [x] Blocos parados dormem e não são processados `src/phys/move.lych`
- [x] Calor calculado só em blocos aquecidos, o resto em rodízio `src/phys/heat.lych`
- [x] Ar, luz e gases numa grade grossa de 4 × 4 células `src/phys/chunks.lych` `src/phys/air.lych`
- [x] Somas dos blocos atualizadas em quartos por passo `src/phys/chunks.lych`
- [x] Plantas, órgãos e micróbios visitados em rodízio `src/life/plants.lych` `src/life/organs.lych` `src/life/microbes.lych`
- [x] Limites máximos de micróbios, raios, animais e plantas `src/core/world.lych`
- [x] Motor em Web Worker separado da página `web/worker.js`
- [~] Tempo do motor por quadro na tela, falta separar por sistema `web/app.js`
- [~] Ferramenta de linha de comando mede o tempo por passo de uma cena, falta comparar versões `tools/report.lych`
- [x] Desenho por WebGL ou WebGPU `web/gl.js` `web/shaders.js`
- [ ] Envio à página só das regiões que mudaram
- [x] Reaproveitamento de buffers sem alocar a cada quadro `web/link.js` `web/worker.js`
- [x] Retratos dos animais pintados fora da página, em Web Workers `web/studio.js` `web/painter.js`
- [~] Mundo vazio em três tamanhos e menos pixels em placa lenta, falta escolher sozinho `web/app.js` `web/panels.js`
- [ ] Índice espacial para animais e órgãos

## Ferramentas educativas

- [x] Descrições curtas de materiais, plantas, animais e micróbios na paleta e na lupa `web/palette.js` `src/view/probe.lych`
- [~] Catálogo navegável com busca e descrições, faltam páginas com relações entre os itens `web/palette.js`
- [ ] Missões guiadas como fazer vidro ou acender uma lâmpada
- [ ] Tutorial de primeiros passos
- [ ] Experimentos prontos com pergunta e resultado esperado
- [~] Curvas de população ao longo do tempo, faltam temperatura e gases `web/panels.js`
- [ ] Sondas fixas que registram valores num ponto
- [x] Caderno de descobertas que registra reações já vistas `web/panels.js`
- [ ] Conquistas por fenômenos observados

## Cenários

- [x] Aquário pronto com peixes, plantas e areia `src/scene/labs.lych`
- [x] Floresta pronta com árvores, solo e animais `src/data/scenes.lych` `src/scene/land.lych`
- [x] Recife com praia, mar e palmeiras `src/data/scenes.lych`
- [x] Laboratório com recipientes e reagentes `src/scene/labs.lych`
- [x] Vulcão pronto para erupção `src/scene/labs.lych`
- [x] Mundo vazio e mundo gerado por semente `src/commands.lych` `src/scene/land.lych`
- [x] Fazenda com lavouras e gado `src/data/scenes.lych` `src/scene/land.lych`
- [x] Reator nuclear montado `src/scene/labs.lych`
- [x] Circuito elétrico de demonstração `src/scene/labs.lych`
- [x] Placa de Petri, sopa primordial, siderúrgica e parque da física prontos `src/scene/labs.lych`
- [ ] Lago congelado no inverno

## Som e áudio

- [ ] Som de água correndo proporcional ao movimento
- [ ] Crepitar do fogo
- [ ] Trovão atrasado em relação ao clarão
- [ ] Chuva e vento conforme o clima
- [ ] Explosão com volume pela potência
- [ ] Canto de pássaros ao amanhecer e grilos à noite
- [ ] Vozes de animais perto da câmera
- [ ] Música ambiente original que muda com o bioma
- [ ] Estalos de contador Geiger
- [ ] Controle de volume separado e mudo

## Multiplayer e compartilhamento

- [x] Salvar o mundo em texto `src/save.lych`
- [x] Carregar mundo salvo de arquivo `web/panels.js` `src/save.lych`
- [ ] Salvamento automático no navegador
- [x] Várias vagas de salvamento com miniatura `web/panels.js`
- [ ] Compartilhar mundo por link
- [x] Exportar imagem do mundo `web/app.js` `web/panels.js`
- [~] A mesma semente gera o mesmo mundo, falta gravar e repetir os comandos `src/sim.lych`
- [ ] Copiar e colar uma região como estampa
- [ ] Mundo compartilhado por duas pessoas em tempo real
- [ ] Materiais e espécies criados pelo usuário em arquivo de texto

## Qualidade e testes

- [x] Testes de queda, espalhamento e densidade `src/phys/move.lych`
- [x] Testes de fusão, ebulição e conservação de calor `src/phys/heat.lych`
- [x] Testes de conservação de gases e de pressão `src/phys/air.lych`
- [x] Teste de conservação da água no ciclo `src/phys/weather.lych`
- [x] Testes de fogo com e sem oxigênio `src/chem/burn.lych`
- [x] Testes de reações conhecidas e equações `src/chem/pairs.lych` `src/chem/elements.lych`
- [x] Testes de reator com e sem moderador `src/phys/nuclear.lych`
- [x] Testes de micróbios, resistência e vírus `src/life/microbes.lych`
- [x] Testes de crescimento das plantas e morte no escuro `src/life/plants.lych` `src/life/grow.lych`
- [x] Testes das armadilhas carnívoras `src/life/organs.lych`
- [x] Testes de circuito, explosão, luz, corpos e quadro `src/phys/electric.lych` `src/phys/blast.lych` `src/phys/light.lych` `src/phys/bodies.lych` `src/view/render.lych`
- [~] Teste confere as espécies citadas nas cenas, falta conferir as outras tabelas `tests/names_test.lych`
- [ ] Teste de conservação de massa nas reações
- [ ] Teste de determinismo com a mesma semente
- [~] Cada cena roda 150 passos com temperaturas conferidas, falta a duração longa `tests/scenes0_test.lych`
- [x] Teste de salvar e carregar sem perda `tests/names_test.lych`
- [x] Teste com comandos aleatórios e entradas inválidas sem parar o programa `tests/fuzz_test.lych`
- [ ] Teste da página em navegadores e celular
- [x] Integração contínua rodando os testes a cada envio `.github/workflows/site.yml`
- [ ] Verificação automática de desempenho mínimo
- [x] Registro de erro do motor mostrado na tela `web/worker.js` `web/app.js`
- [ ] Limites físicos conferidos: temperatura nunca abaixo de -273,15 °C
- [ ] Revisão dos valores de densidade, fusão e ebulição contra fonte confiável
- [x] Guia de contribuição explicando como adicionar material e espécie `AGENTS.md`
- [x] Documento de arquitetura dos módulos `AGENTS.md`
