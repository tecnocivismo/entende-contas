# Dados, segurança e operação — Entende-Contas

## Fluxo da aplicação

1. `index.html` solicita os dados quando a página é aberta.
2. As Pages Functions mapeiam chamadas locais para a origem fixa `https://plataformamunicipal.com.br/api/v1/`.
3. `functions/api/[[path]].js` autoriza somente `GET` para `municipios/2108603`, `municipios/2108603/fiscal` e `municipios/2108603/emendas`. `OPTIONS` responde ao preflight; outros métodos, caminhos e query strings são recusados.
4. A resposta da origem precisa declarar um tipo JSON compatível e conter JSON parseável. Falha de rede, tipo inesperado ou JSON inválido resulta em erro genérico, sem repassar HTML ou detalhes internos.

Rotas não são montadas a partir de entrada livre do usuário. Ao adicionar uma rota, altere a allowlist, os testes de proxy e esta documentação na mesma mudança. A Function devolve `X-Content-Type-Options: nosniff`; respostas válidas ficam em cache público por 300 segundos. O cache é do proxy e não comprova quando a origem atualizou os dados.

## Proveniência e interpretação

Os objetos de indicador podem conter `value`, `unit`, `year`, `period`, `indicator_name`, `methodology`, `source_url` e `alerta`. Nos cartões CAPAG, a interface apresenta valor, escala/unidade, ano-base, período, alerta, metodologia e fonte separadamente; os demais blocos mostram os metadados pertinentes à tabela. A página não converte escores numéricos desconhecidos em letras A/B/C e não usa o campo `alerta` para inferir o escore.

Ano-base/período informados são referências temporais do registro; não são data de extração nem garantia de atualização recente. Quando a API omite ano, período ou link, a página não os inventa. Links de proveniência são abertos em nova aba somente se forem HTTPS e não incluírem credenciais.

### Observação CAPAG coletada em 30/12/2026

A consulta pública a `https://plataformamunicipal.com.br/api/v1/municipios/2108603` retornou um payload parcial (extração indicou conteúdo original de aproximadamente 88 KB). No trecho observado:

| Indicador | Valor | Escala/unidade | Ano preservado nesta nota | Alerta retornado |
|---|---:|---|---:|---|
| `capag_nota` | 3 | conceito (1–4) | 2025 | B |
| `capag_endividamento_nota` | 3 | conceito (1–3) | não preservado nesta nota | A |
| `capag_liquidez_nota` | 2 | conceito (1–3) | não preservado nesta nota | B |
| `capag_poupanca_nota` | 2 | conceito (1–3) | não preservado nesta nota | B |

O primeiro `indicator_name` observado contém “(C)”, enquanto `value` é numérico e `alerta` é `B`. A interface mantém esses dados como campos independentes, sem decidir que um deles substitui o outro. Os demais metadados variam por registro; consultar cada fonte e metodologia antes de explicar uma classificação.

A API apontou fonte/metodologia do Tesouro Nacional. Um arquivo XLSX observado como `source_url` foi:

<https://www.tesourotransparente.gov.br/ckan/dataset/9ff93162-409e-48b5-91d9-cf645a47fdfc/resource/f117161f-44c4-4ada-9cfe-0d5da8c5b10e/download/capag-municipios-posicao-2026-jun.xlsx>

Esse registro descreve apenas a resposta observada na data da consulta; não é um snapshot versionado da API nem validação independente do conteúdo oficial.

## Segurança do HTML e dos dados

- Texto vindo da API é escapado antes de ser inserido em templates HTML.
- `source_url` só vira link se passar pela validação de URL HTTPS sem usuário/senha; caso contrário, mostra-se texto sem link.
- Números são convertidos a finitos antes de formatação, cálculos ou CSS. Percentuais negativos/inválidos são tratados como indisponíveis; larguras visuais são limitadas entre 0% e 100%.
- Os cartões CAPAG só usam cores de letra para valores A/B/C reconhecidos; números permanecem neutros, respeitando a escala recebida.
- O proxy tem origem fixa, allowlist de rotas, GET/OPTIONS e rejeição de query strings arbitrárias. Ele valida `Content-Type` e parse JSON do upstream e usa erros genéricos.
- Os endpoints são buscados em paralelo com tratamento independente: falha em uma origem não apaga dados carregados pelas outras; as regiões afetadas recebem mensagem e deixam o estado busy.

## Acessibilidade e apresentação

Há um `main` nomeado, link “Pular para o conteúdo”, um `h1` de página e headings de seção semânticos. A navegação principal permanece disponível em telas estreitas, há foco visível, redução de movimento e mensagem de status anunciada. Tabelas largas ficam em regiões rotuladas, focalizáveis e com rolagem horizontal. A grade CAPAG apresenta as quatro dimensões previstas e se reorganiza em telas menores.

## Validação local

Na raiz do repositório:

```sh
node --test tests/security.test.cjs
sh build.sh
npx wrangler pages dev public
```

Os testes não chamam o provedor real. Para validar um novo contrato de API, prefira fixtures locais ou mocks e não use D1/R2 de produção. O build copia `index.html` para `public/`; a Function continua em `functions/` na raiz do projeto. Mudanças e documentação devem ser revisadas antes de qualquer publicação.
