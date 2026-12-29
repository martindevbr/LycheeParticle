# LycheeParticle

Um mundo de partículas que roda no navegador: química, física, clima e ecossistemas de bichos pequenos, da bactéria ao beija-flor.

**[Abrir o simulador](https://martindevbr.github.io/LycheeParticle/)**

O motor é escrito em [Lychee](https://github.com/martindevbr/lychee) e compilado para WebAssembly. A página é JavaScript puro com WebGL, sem dependências.

## Modos

- **Sobreviver**: você acorda com uma picareta num mundo sem fim e nunca igual. Cave, junte, construa, forje, ache baús escondidos e aguente as noites (é só nelas que os monstros atacam), os meteoros e dois chefes. Teclado e mouse, toque ou controle; o mundo fica guardado no navegador.
- **Criação**: o mundo inteiro nas suas mãos.
- **Laboratório**: vulcão, reator, circuitos, aquários e lâminas de microscópio prontos.

## O que há no mundo

- **250 materiais** e os **118 elementos** da tabela periódica. O composto de dois elementos quaisquer é calculado pelas valências e eletronegatividades, e mais de duzentas reações têm regra própria.
- **305 plantas, musgos, cogumelos e corais**, **242 animais de pequeno porte** e **81 micróbios**, cada um com temperatura, alimento e ciclo de vida próprios.
- **34 cenários**: paredão de coral, floresta, Amazônia, cerrado, savana, fazenda, recife, mangue, polo, vulcão, reator nuclear, placa de Petri, fontes hidrotermais, um parque de física e outros.
- **Mundo que cresce**: acrescente espaço à esquerda, à direita, para cima ou para baixo, até 2048 × 768 células. O terreno e a água continuam sozinhos.
- **Componentes** para montar: bombas, filtros, aeradores, esteiras, ímãs, sensores, LEDs, diodos, portas lógicas, turbinas.
- **Objetos com peso e rotação**: caixas, bolas, cordas, correntes, roda d'água, alavanca, mola, roldana e carrinho.
- Calor, pressão, vento, chuva, estações, dia e noite, eletricidade, radioatividade, fissão com barras de controle, explosões.

## Como a vida funciona

- **Plantas** fazem fotossíntese com a luz que de fato chega à folha, bebem pela raiz e mostram na cor o que lhes falta. Cada flor, fruto e armadilha tem idade própria: botão, aberta, polinizada, murcha.
- **A dioneia** só fecha com dois toques, digere a mosca por dias e reabre. Cada armadilha aguenta poucas refeições.
- **Animais** têm fome, sede, medo e gostos. Um bicho que passa mal com uma comida aprende a evitá-la. Lagartos tomam sol, insetos e pássaros se abrigam da chuva, esquilos enterram sementes, e filhote, adulto e idoso têm tamanho, passo e fome diferentes.
- **Procriação**: a fêmea procura o parceiro na estação certa, carrega os ovos e os põe no lugar da espécie: a borboleta na folha, o sapo e a libélula na água, o peixe no fundo.
- **Caça**: peixes saltam para pegar insetos que voam baixo sobre a água.
- **Debaixo da terra**, toupeiras, paquinhas, cupins e formigas abrem galerias, e minhocas transformam restos em terra preta.
- **Micróbios** se dividem com pequenas mutações. Antibiótico demais seleciona os resistentes, e vírus estouram bactérias.
- **Qualquer substância** age sobre qualquer ser vivo: o efeito vem da fórmula. Sal queima a raiz, metal pesado se acumula na cadeia alimentar, adubo demais também mata.

É um modelo simplificado para brincar e aprender. Os animais seguem a ordem de tamanho da vida real, comprimida para que a formiga e o peixe caibam na mesma tela, e nada aqui serve de base para experimentos reais.

## Rodar e modificar

Instale a [Lychee](https://github.com/martindevbr/lychee/blob/main/docs/INSTALL.md) 0.48 ou mais nova e execute:

```
lychee run build.lych serve
```

O site abre em `http://localhost:8080`. Para testar: `lychee test tests/fuzz_test.lych` (há outros em `tests/`; o GitHub roda todos a cada envio).

- [AGENTS.md](AGENTS.md): onde fica cada coisa. Uma planta, um animal ou uma reação nova é uma linha em `src/data/`.
- [docs/PROTOCOL.md](docs/PROTOCOL.md): a conversa entre a página e o motor.
- [TODO.md](TODO.md): todas as coisas do mundo, com o que já funciona e o que falta.

## Licença

Sons: gravações em domínio público (CC0) e alguns gerados com [EzAudio](https://github.com/haidog-yaqub/EzAudio) (MIT); a lista está em [docs/SOUNDS.md](docs/SOUNDS.md).

[MIT](LICENSE)
