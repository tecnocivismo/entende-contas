const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

function makeNode() {
  const attrs = {};
  return {
    innerHTML: "",
    textContent: "",
    className: "",
    setAttribute(name, value) { attrs[name] = String(value); },
    getAttribute(name) { return attrs[name] || null; },
  };
}

function loadClient(fetchImpl = () => new Promise(() => {})) {
  const nodes = new Map();
  const document = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, makeNode());
      return nodes.get(id);
    },
    querySelectorAll() { return []; },
  };
  const match = html.match(/<script>\s*([\s\S]*?)<\/script>/);
  assert.ok(match, "script inline da aplicação existe");
  const source = match[1].replace(/\nloadAll\(\);\s*$/, "") + `
    globalThis.__testApi = {
      safeSourceUrl, toFinite, widthPct, renderCapag, renderFiscalGrid,
      renderDespesas, renderEmendas, renderSocial, loadAll
    };
  `;
  const context = vm.createContext({
    document,
    URL,
    fetch: fetchImpl,
    AbortSignal: { timeout: () => null },
    console: { error() {} },
  });
  vm.runInContext(source, context, { filename: "index-inline.js" });
  return { api: context.__testApi, nodes };
}

function loadProxy(fetchImpl) {
  const proxyPath = path.join(root, "functions/api/[[path]].js");
  const source = fs.readFileSync(proxyPath, "utf8")
    .replace("export async function onRequest", "async function onRequest") +
    "\nglobalThis.__handler = onRequest;";
  const context = vm.createContext({
    URL,
    Response,
    fetch: fetchImpl,
  });
  vm.runInContext(source, context, { filename: "proxy.js" });
  return context.__handler;
}

function jsonResponse(payload, status = 200, contentType = "application/json") {
  const body = typeof payload === "string" ? payload : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => contentType },
    json: async () => JSON.parse(body),
    text: async () => body,
  };
}

test("fontes dinâmicas aceitam somente HTTPS sem credenciais", () => {
  const { api } = loadClient();
  assert.equal(api.safeSourceUrl("https://dados.gov.br/fonte"), "https://dados.gov.br/fonte");
  for (const value of [
    "javascript:alert(1)",
    "data:text/html,<svg onload=alert(1)>",
    "http://dados.gov.br",
    "https://user:pass@dados.gov.br/fonte",
    "//dados.gov.br/fonte",
    "não é URL",
  ]) {
    assert.equal(api.safeSourceUrl(value), null, value);
  }
});

test("valores numéricos não finitos ou não numéricos viram indisponíveis e larguras são limitadas", () => {
  const { api } = loadClient();
  assert.equal(api.toFinite("12.5"), 12.5);
  assert.equal(api.toFinite("12%;color:red"), null);
  assert.equal(api.toFinite(Infinity), null);
  assert.equal(api.widthPct(-20), 0);
  assert.equal(api.widthPct(145), 100);
  assert.equal(api.widthPct("NaN"), 0);
});

test("CAPAG escapa os campos livres, valida a fonte e mantém escala, ano e alerta distintos", () => {
  const { api, nodes } = loadClient();
  const attack = '<img src=x onerror="alert(1)">';
  api.renderCapag({ indicadores: {
    capag_nota: {
      value: 3, unit: "conceito (1-4)", year: 2025, period: "2025",
      indicator_name: attack, alerta: attack, methodology: attack,
      source_url: "javascript:alert(1)",
    },
    capag_endividamento_nota: { value: 3, unit: "conceito (1-3)", year: 2025, alerta: "A", source_url: "https://tesouro.gov.br/" },
    capag_liquidez_nota: { value: 2, unit: "conceito (1-3)", year: 2025, alerta: "B", source_url: "https://tesouro.gov.br/" },
    capag_poupanca_nota: { value: 2, unit: "conceito (1-3)", year: 2025, alerta: "B", source_url: "https://tesouro.gov.br/" },
  } });
  const rendered = nodes.get("capag-row").innerHTML;
  assert.doesNotMatch(rendered, /<img|javascript:/i);
  assert.match(rendered, /&lt;img/);
  assert.match(rendered, /conceito \(1-4\)/);
  assert.match(rendered, /Alerta informado pela API/);
  assert.match(rendered, /Poupança corrente/);
  assert.match(rendered, /Ano-base: 2025/);
  assert.match(rendered, /Período informado: 2025/);
});

test("fontes e anos da tabela de despesas não podem injetar HTML nem atributos", () => {
  const { api, nodes } = loadClient();
  const attack = '<svg onload="alert(1)">';
  api.renderDespesas({ indicadores: {
    despesa_total: { value: 100, unit: "R$", year: attack, source: attack, source_url: "javascript:alert(1)" },
    despesa_saude: { value: 25, unit: "R$", year: 2025, source: "Siconfi", source_url: "https://siconfi.tesouro.gov.br/" },
  } });
  const rendered = nodes.get("despesas-table").innerHTML;
  assert.doesNotMatch(rendered, /<svg|javascript:/i);
  assert.match(rendered, /&lt;svg/);
  assert.match(rendered, /Siconfi/);
});

test("percentuais inválidos nunca viram CSS dinâmico", () => {
  const { api, nodes } = loadClient();
  api.renderFiscalGrid({ indicadores: {
    perc_pessoal_rcl: { value: "12%;background:url(javascript:alert(1))" },
    perc_investimento_rcl: { value: Infinity },
    perc_endividamento_rcl: { value: -999 },
  } }, {});
  const rendered = nodes.get("fiscal-grid").innerHTML;
  assert.doesNotMatch(rendered, /javascript:|background:url|width:NaN|width:Infinity/i);
  assert.match(rendered, /width:0%/);
  assert.doesNotMatch(rendered, /-999\.0%/);
  api.renderFiscalGrid({ indicadores: {
    perc_endividamento_rcl: { value: 999 },
  } }, {});
  assert.match(nodes.get("fiscal-grid").innerHTML, /width:100%/);
});

test("nome, contagem, totais e ano de emendas são normalizados", () => {
  const { api, nodes } = loadClient();
  const attack = '<script>alert(1)</script>';
  api.renderEmendas({
    year: attack,
    total: attack,
    count: attack,
    parlamentares: [{ nome: attack, areas: [attack], count: attack, valor_total: attack }],
  });
  const rendered = nodes.get("emendas-list").innerHTML;
  assert.doesNotMatch(rendered, /<script>|NaN/i);
  assert.match(rendered, /&lt;script&gt;/);
});

test("falha parcial encerra os estados de carregamento e anuncia erro", async () => {
  const { api, nodes } = loadClient(async (url) => {
    if (String(url).endsWith("/emendas")) return jsonResponse({ parlamentares: [] });
    throw new Error("offline");
  });
  await api.loadAll();
  const status = nodes.get("data-status");
  assert.match(status.textContent, /não puderam ser carregad/i);
  assert.equal(status.getAttribute("role"), "alert");
  assert.doesNotMatch(nodes.get("stat-row").innerHTML, /spinner/i);
  assert.doesNotMatch(nodes.get("capag-row").innerHTML, /Carregando/i);
  assert.match(nodes.get("stat-row").innerHTML, /não disponível/i);
  assert.equal(nodes.get("emendas-list").innerHTML.includes("Nenhum dado"), true);
});

test("proxy aceita apenas GET e rotas municipais previstas", async () => {
  const targets = [];
  const handler = loadProxy(async (url) => {
    targets.push(String(url));
    return jsonResponse({ geo_ibge: "2108603" });
  });
  const get = await handler({
    request: { method: "GET", url: "https://contas.tecnocivismo.com.br/api/municipios/2108603" },
    params: { path: ["municipios", "2108603"] },
  });
  assert.equal(get.status, 200);
  assert.equal((await get.json()).geo_ibge, "2108603");
  assert.equal(targets[0], "https://plataformamunicipal.com.br/api/v1/municipios/2108603");
  assert.equal(get.headers.get("x-content-type-options"), "nosniff");

  const bad = await handler({
    request: { method: "GET", url: "https://contas.tecnocivismo.com.br/api/admin" },
    params: { path: ["admin"] },
  });
  assert.equal(bad.status, 404);
  const post = await handler({
    request: { method: "POST", url: "https://contas.tecnocivismo.com.br/api/municipios/2108603" },
    params: { path: ["municipios", "2108603"] },
  });
  assert.equal(post.status, 405);
  assert.equal(targets.length, 1);
});

test("proxy rejeita query e respostas upstream que não sejam JSON válido", async () => {
  let calls = 0;
  const handler = loadProxy(async () => {
    calls += 1;
    return jsonResponse("<html>payload</html>", 200, "text/html");
  });
  const query = await handler({
    request: { method: "GET", url: "https://contas.tecnocivismo.com.br/api/municipios/2108603?path=admin" },
    params: { path: ["municipios", "2108603"] },
  });
  assert.equal(query.status, 400);
  assert.equal(calls, 0);
  const malformed = await handler({
    request: { method: "GET", url: "https://contas.tecnocivismo.com.br/api/municipios/2108603" },
    params: { path: ["municipios", "2108603"] },
  });
  assert.equal(malformed.status, 502);
  assert.equal(calls, 1);
});
