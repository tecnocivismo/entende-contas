#!/bin/sh
set -eu
mkdir -p public
cp index.html quanto-eu-pago.html orcamento-2027.html public/
cp -r tributos-dados public/
# functions/ fica na raiz do projeto e é publicada automaticamente pelo Cloudflare Pages
