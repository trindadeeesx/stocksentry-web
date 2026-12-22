# stocksentry-web

Sistema de estoque do Armazém Itinga, um atacado fictício. É o front-end do [stocksentry](https://github.com/trindadeeesx/stocksentry), minha API de estoque em Java.

**No ar:** <https://trindadeeesx.github.io/estoque/>\
**Como a API funciona:** <https://trindadeeesx.github.io/backend/stocksentry/>

![Estoque do Armazém Itinga com uma etiqueta de prateleira por produto](docs/home.jpg)

## A ideia

Esta página é o que a equipe do armazém veria ao usar a API: ela fala a língua do armazém, e o lado técnico fica num botão discreto.

- **A etiqueta de prateleira.** É o que marca a página: cada produto é uma, e a que cai abaixo do mínimo ganha a faixa preta e amarela.
- **O chão do armazém.** Cinza de concreto, tinta preta e amarelo de segurança, com letra condensada de placa.

## As telas

| Abaixo do mínimo                                                                      | Outra empresa                                                                      |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![Produto abaixo do mínimo, com a faixa de aviso e o alerta no canto](docs/alert.jpg) | ![Outra empresa tentando ver o estoque do Armazém e sendo barrada](docs/other.jpg) |

<p>
  <img src="docs/home-mobile.jpg" alt="Sistema de estoque no celular" width="260" />
  <img src="docs/labels-mobile.jpg" alt="Etiquetas dos produtos no celular" width="260" />
</p>

## Como funciona

- **Tudo é simulado.** Quem responde é uma versão da API em TypeScript (`src/lib/api/mock.ts`), com as mesmas rotas, status e erros. Nenhum e-mail sai.
- **Alertas ao vivo** (`src/scripts/alerts.ts`). Chegam pelo stream de eventos e aparecem na hora num aviso no canto da tela.
- **Cada empresa no seu canto** (`src/scripts/other.ts`). Uma segunda empresa entra com a conta dela, tenta ver e mexer no estoque do Armazém, e não consegue.
- **Ver por dentro.** O botão no canto abre todas as requisições e os eventos.

Feito com [Astro](https://astro.build/) e TypeScript strict, em página estática.

## A versão em Angular

O front-end anterior deste projeto, em Angular, fala com a API de verdade. Ele está inteiro na branch
[`angular`](https://github.com/trindadeeesx/stocksentry-web/tree/angular).

## Rodar

Precisa do Node 26 e do pnpm.

```sh
pnpm install
pnpm dev     # modo de desenvolvimento
pnpm build   # gera o site em dist/
pnpm lint    # ESLint, Stylelint e Prettier
pnpm check   # tipos
```

## De onde vem este código

O site é desenvolvido e publicado no monorepo
[trindadeeesx.github.io](https://github.com/trindadeeesx/trindadeeesx.github.io), na pasta
`apps/estoque`. O repositório `stocksentry-web` é uma cópia que instala e builda sozinha, com as
configurações compartilhadas em `vendor/`.
