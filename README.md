# Entende-Contas

Site estático do projeto **Entende-Contas**, parte do [Tecno Civismo](https://tecnocivismo.com.br). Apresenta receitas, despesas, indicadores fiscais e transferências de Pinheiro (MA), em linguagem simples e com proveniência identificada.

- **Site:** https://contas.tecnocivismo.com.br
- **Código:** https://github.com/tecnocivismo/entende-contas
- **Município:** Pinheiro–MA, código IBGE `2108603`

## Desenvolvimento local

Requisitos: Node.js (para os testes) e Wrangler (para executar Pages localmente).

```sh
node --test tests/security.test.cjs
sh build.sh
npx wrangler pages dev public
```

`build.sh` cria `public/` e copia `index.html` para a saída estática. A pasta `functions/` deve permanecer na raiz do projeto para que o Cloudflare Pages reconheça a Function da API. O teste usa mocks locais; não grava nem altera dados do provedor.

## Origem e fluxo dos dados

A página busca dados ao abrir por meio da API pública da [Plataforma Municipal](https://plataformamunicipal.com.br/). Uma Cloudflare Pages Function em `functions/api/[[path]].js` encaminha somente estas rotas GET fixas:

- `/api/municipios/2108603`
- `/api/municipios/2108603/fiscal`
- `/api/municipios/2108603/emendas`

Não são aceitos outros caminhos nem query strings arbitrárias. A Function valida o tipo e o parse JSON da resposta da origem, retorna erros JSON genéricos e inclui `X-Content-Type-Options: nosniff`. Respostas válidas usam cache público de cinco minutos. A busca é feita na origem do provedor; este repositório não verifica nem controla a frequência com que cada conjunto de dados é atualizado.

### Leitura dos indicadores

Os registros podem incluir `value`, `unit`, `year`, `period`, `indicator_name`, `methodology`, `source_url` e `alerta`. Esses campos são separados: valor, escala, período/ano-base, metodologia, proveniência e alerta não devem ser tratados como equivalentes. Nos cartões CAPAG, a interface exibe esses metadados individualmente; um valor numérico não é automaticamente uma nota alfabética, e o campo `alerta` não substitui o escore. Os demais blocos mostram os metadados pertinentes à tabela. Quando o ano ou a proveniência não está disponível ou é inválida, a interface não inventa um rótulo.

Ano-base e período informados pela API descrevem o dado, não a data em que a fonte foi atualizada. Por isso, a página não promete atualidade em tempo real; consulte a fonte do indicador para confirmar a série e sua metodologia. A interface aceita links de proveniência somente em HTTPS sem credenciais.

Consulte [dados, segurança e operação](docs/dados-e-seguranca.md) para o contrato do proxy e as decisões de apresentação.

## Segurança e acessibilidade

Dados recebidos da API são normalizados antes de entrar no HTML: conteúdo textual é escapado, números não finitos/inválidos não são usados em estilos, larguras de barras são limitadas e links externos passam por validação de esquema. Falhas de um endpoint não removem as seções válidas dos demais; as áreas de dados encerram o estado de carregamento e informam indisponibilidade.

A página inclui landmark principal, link para pular ao conteúdo, navegação disponível em telas estreitas, foco visível, headings semânticos, estado anunciado para carregamento/erros, redução de movimento e regiões de rolagem acessíveis para tabelas largas.
