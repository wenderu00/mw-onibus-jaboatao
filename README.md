# Ônibus complementar de Jaboatão

Site estático com as linhas do Sistema Complementar de Jaboatão dos Guararapes: busca por rua ou linha, itinerário de ida e volta, "de onde para onde" com até uma troca, índice de ruas, página de Barra de Jangada e os dados para baixar. Feito com o design system [@mw/ui](https://mwds.marciowendell.com.br).

No ar em https://onibus.marciowendell.com.br/.

## Dados

`content/linhas.json` é a fonte única: a transcrição da resposta da prefeitura a um pedido pela LAI (06/12/2026), com as notas da transcrição. `public/dados/` tem o PDF original e as cópias em JSON e CSV que o site oferece para download. Para atualizar, troque os dois JSON e os CSV e rode os testes.

O documento não traz horários, tarifas, paradas nem coordenadas, por isso o site não tem mapa.

- `lib/dados.ts`: carrega o JSON e monta linhas, sentidos e o índice de ruas (grafias do mesmo nome juntadas por `chaveRua`, em `lib/texto.ts`).
- `lib/trajeto.ts`: viagens diretas e com uma troca, seguindo a ordem do itinerário (ida e depois volta, passando pelo retorno).

## Comandos

```bash
npm run dev     # desenvolvimento
npm test        # testes dos dados e do trajeto (vitest)
npm run build   # export estático em out/
npm run e2e     # Playwright em out/: sem rolagem horizontal, axe, busca, trajeto e favoritos
```

Deploy: push na `main` publica a imagem `ghcr.io/wenderu00/onibus` (nginx com o `out/`) e atualiza o serviço `onibus` na VPS.
