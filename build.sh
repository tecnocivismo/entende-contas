#!/bin/sh
set -eu
mkdir -p public
cp index.html public/
# functions/ fica na raiz do projeto e é publicada automaticamente pelo Cloudflare Pages
