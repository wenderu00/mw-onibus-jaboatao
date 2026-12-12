# Ônibus complementar de Jaboatão

Site estático e independente (não é da prefeitura) com as linhas do Sistema Complementar de Jaboatão dos Guararapes: busca por rua ou linha, itinerário de ida e volta, "de onde para onde" com até uma troca, mapa das linhas, índice de ruas, página de Barra de Jangada e os dados para baixar. Feito com o design system [@mw/ui](https://mwds.marciowendell.com.br).

No ar em https://onibus.marciowendell.com.br/.

## Dados

`content/linhas.json` é a fonte única: a transcrição da resposta da prefeitura a um pedido pela LAI (06/12/2026), com as notas da transcrição. `public/dados/` tem o PDF original; as cópias em JSON, CSV e GeoJSON são geradas a partir de `content/` por `scripts/gerar-dados.mjs` antes do dev e do build. Para atualizar, troque `content/linhas.json`, refaça o traçado e rode os testes.

O documento não traz horários, tarifas, paradas nem coordenadas. O mapa é um traçado aproximado: `scripts/osm/baixar.mjs` baixa as ruas do OpenStreetMap (Overpass) e `scripts/osm/tracar.mjs` liga os nomes do itinerário a essas ruas e gera `content/tracado.geojson`. Ruas não localizadas viram trechos estimados, tracejados no mapa; correções à mão ficam em `content/ruas-osm-manual.json`.

- `lib/dados.ts`: carrega o JSON e monta linhas, sentidos e o índice de ruas (grafias do mesmo nome juntadas por `chaveRua`, em `lib/texto.ts`).
- `lib/trajeto.ts`: viagens diretas e com uma troca, seguindo a ordem do itinerário (ida e depois volta, passando pelo retorno).

## Comandos

```bash
npm run dev     # desenvolvimento
npm test        # testes dos dados e do trajeto (vitest)
npm run build   # export estático em out/
npm run e2e     # Playwright em out/: sem rolagem horizontal, axe, busca, trajeto e favoritos
```

Analytics: Microsoft Clarity (`components/ui/clarity.tsx`, do registry `@marcio`), só no domínio de produção e nunca em `/mapa`. Entrar no mapa com o Clarity já carregado recarrega a página sem ele. O projeto `producao` do Playwright aponta o domínio para o servidor local e intercepta o `clarity.ms`, sem mandar dados. O que se digita na busca, no índice de ruas e no trajeto (com os resultados e as ruas escolhidas) fica dentro de `data-clarity-mask` e não aparece nas gravações; `e2e/clarity-mascara.spec.ts` confere a marcação.

Monitor: `.github/workflows/monitor.yml` confere a home, a linha 041 e `/dados/linhas.json` de 15 em 15 minutos. Se algo falha, abre uma issue com o rótulo `site-fora`; quando o site volta, comenta e fecha a mesma issue.

CSP: `docker/csp.conf`, incluída em cada `location` do `docker/nginx.conf`. Os outros cabeçalhos de segurança (HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy) vêm do Caddy, no repositório `vps`. Hoje está em modo só relatório (`Content-Security-Policy-Report-Only`): o navegador avisa no console e não bloqueia nada. O servidor dos testes manda o mesmo cabeçalho, e `e2e/csp.spec.ts` e `e2e/csp-producao.spec.ts` aplicam a política em modo de bloqueio: as páginas não podem gerar violação, o mapa precisa abrir com o fundo do OpenFreeMap (stubs na forma do estilo real) e o Clarity precisa carregar e enviar. Para passar a bloquear, troque `Content-Security-Policy-Report-Only` por `Content-Security-Policy` em `docker/csp.conf`. Um host novo (outro mapa de fundo, outro analytics) entra na política e no stub do teste.

Erros nos dados chegam pelas issues, com o formulário `.github/ISSUE_TEMPLATE/dado-errado.yml`, linkado no rodapé, no Sobre e em cada linha.

Deploy: push na `main` publica a imagem `ghcr.io/wenderu00/onibus` (nginx com o `out/`) e atualiza o serviço `onibus` na VPS.

## Licença

Código sob a licença MIT ([LICENSE](LICENSE)). Dados transcritos sob CC BY 4.0 ([LICENSE-DADOS](LICENSE-DADOS)); o traçado usa dados do OpenStreetMap (ODbL).
