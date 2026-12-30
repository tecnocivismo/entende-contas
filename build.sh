#!/bin/sh
set -eu
mkdir -p public
cp index.html quanto-eu-pago.html public/
cp -r tributos-dados public/
# functions/ fica na raiz do projeto e é publicada automaticamente pelo Cloudflare Pages
