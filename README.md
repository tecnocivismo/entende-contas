# Entende-Contas

Site estático do projeto **Entende-Contas**, parte do [Tecno Civismo](https://tecnocivismo.com.br).

Acompanha orçamento, receitas, despesas e transferências do município de Pinheiro-MA, em linguagem simples, com fontes abertas.

- **Site:** https://contas.tecnocivismo.com.br
- **Código:** https://github.com/tecnocivismo/entende-contas

## Desenvolvimento

```sh
sh build.sh
npx wrangler pages dev public
```

Os dados vêm da API pública da Plataforma Municipal, acessada via Cloudflare Pages Function (`functions/api/[[path]].js`) para contornar CORS.
