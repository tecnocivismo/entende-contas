<div align="center">

<img src="favicon.svg" alt="Entende-Contas" width="96" height="96">

# Entende-Contas

**Receitas, despesas, indicadores fiscais e transferências de Pinheiro (MA), em linguagem simples e com a fonte à vista.**

[**Ver o site**](https://contas.tecnocivismo.com.br) · [Quanto eu pago](https://contas.tecnocivismo.com.br/quanto-eu-pago.html) · [Orçamento 2027](https://contas.tecnocivismo.com.br/orcamento-2027.html)

</div>

---

Parte do [Tecno Civismo](https://tecnocivismo.com.br). Município: Pinheiro–MA, IBGE `2108603`.

A página busca os dados ao abrir na Plataforma Municipal; uma Cloudflare Pages Function encaminha só rotas GET fixas (`/api/municipios/2108603`, `/fiscal` e `/emendas`), valida a resposta e guarda em cache por cinco minutos. Contrato, decisões de apresentação, segurança e acessibilidade: [docs/dados-e-seguranca.md](docs/dados-e-seguranca.md).

## Rodar e testar

```sh
node --test tests/security.test.cjs
sh build.sh
npx wrangler pages dev public
```

`build.sh` gera `public/` com as três páginas e `tributos-dados/`; `functions/` fica na raiz para o Cloudflare Pages. Projeto do Pages: `entende-contas`.
