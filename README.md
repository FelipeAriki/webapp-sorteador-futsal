# Sorteador de times de futsal

Webapp para celular que divide 30 jogadores em 6 times equilibrados, com 1 goleiro em cada, e mostra o resultado em uma quadra 3D.

**Abrir o app: [sorteador-futsal.vercel.app](https://sorteador-futsal.vercel.app)**

| Lista de jogadores | Time em 3D | Todos os times |
|---|---|---|
| ![Tela com a bola 3D e a lista de jogadores](docs/lista.jpg) | ![Um time sorteado, na quadra 3D](docs/time-3d.jpg) | ![Os times sorteados em lista](docs/todos.jpg) |

Os nomes das imagens são inventados.

## O que ele faz

- **Sorteio equilibrado:** cada jogador recebe uma pedra, de A (mais forte) a D, e o sorteio espalha as pedras entre os times.
- **1 goleiro por time:** os 6 goleiros também têm pedra e nunca caem juntos.
- **Visual 3D:** o sorteio é uma animação que pode ser pulada. Arraste para girar e toque na bola ou nas camisas.
- **Funciona sem internet:** dá para instalar na tela inicial do celular.
- **Sem servidor e sem login:** a lista fica salva só no aparelho.

## Como usar

1. Cadastre 24 jogadores de linha e 6 goleiros, cada um com sua pedra.
2. Toque em **Sortear times**.
3. Veja um time por vez em 3D ou toque em **Ver todos**.

### Instalar no celular

- **iPhone:** abra o link no Safari, toque em Compartilhar e em "Adicionar à Tela de Início".
- **Android:** abra no Chrome, toque no menu de três pontos e em "Instalar app" ou "Adicionar à tela inicial".

Abra pelo ícone uma vez com internet antes de usar sem sinal. No iPhone, cadastre os jogadores já dentro do app instalado, porque a lista dele é separada da lista do Safari.

## Como o sorteio funciona

| Pedra | A | B | C | D |
|---|---|---|---|---|
| Pontos | 4 | 3 | 2 | 1 |

A força de um time é a soma dos pontos dos seus 5 jogadores.

1. Os goleiros e os jogadores de linha são embaralhados e distribuídos ao acaso.
2. O app troca jogadores da mesma função entre os times enquanto a troca melhorar o equilíbrio. Primeiro ele espalha cada pedra por igual, depois aproxima as forças.
3. Isso se repete 30 vezes, e fica o resultado mais equilibrado.

Mudar só o nome de alguém mantém os times. Adicionar, remover ou trocar a pedra ou a função apaga o sorteio.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. Não há variáveis de ambiente.

```bash
git clone https://github.com/FelipeAriki/webapp-sorteador-futsal.git
cd webapp-sorteador-futsal
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre em modo de desenvolvimento |
| `npm test` | Roda os testes |
| `npm run build` | Gera a versão final na pasta `dist/` |

Para publicar, envie a pasta `dist/` inteira para uma hospedagem com HTTPS.

## Tecnologias

[React](https://react.dev), [Vite](https://vite.dev) e [three.js](https://threejs.org). As peças 3D são desenhadas em código, sem arquivos de modelo.

```
src/
  App.jsx       telas e interações
  sorteio.js    regras do sorteio
  dados.js      leitura e validação da lista salva
  arena.js      cena 3D e animações
  modelos.js    bola, camisas e quadra
  pwa.js        uso sem internet
  *.test.js     testes
public/         ícones, manifesto e service worker
```

## Perguntas comuns

**Posso mudar a quantidade de times ou de jogadores?** Não pela tela. O app foi feito para 6 times de 5, e as quantidades ficam no começo de `src/sorteio.js`. As telas e a cena 3D também contam com esse formato.

**Minha lista some?** Só se você limpar os dados do navegador ou remover o app. Ela também não passa de um aparelho para outro.

**O 3D não aparece. E agora?** Em aparelhos sem WebGL, o app mostra os times em lista. Com "reduzir movimento" ligado no aparelho, a animação do sorteio é pulada.
