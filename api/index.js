require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const { SUPABASE_URL, SUPABASE_SERVICE_KEY, ALLOWED_ORIGINS, PORT } = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Faltam SUPABASE_URL e/ou SUPABASE_SERVICE_KEY nas variáveis de ambiente.");
}

// A service_role fica só no servidor. Ela ignora o RLS, por isso
// o frontend NUNCA deve falar direto com o Supabase.
const supabase = createClient(SUPABASE_URL || "http://localhost", SUPABASE_SERVICE_KEY || "x", {
  auth: { persistSession: false },
});

const app = express();
app.use(express.json());

const origins = (ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

// Tabelas e colunas com acento precisam ficar entre aspas no nome
const T = { apostilas: "apostilas", paginas: "páginas", turmas: "turmas" };

const erro = (res, error, status = 500) => {
  console.error(error);
  return res.status(status).json({ erro: "Erro interno ao consultar o banco de dados." });
};

const idValido = (v) => /^\d+$/.test(String(v));

// Saúde
app.get("/api", (_req, res) => res.json({ ok: true, servico: "Páginas Apostila API" }));

// Lista de apostilas
app.get("/api/apostilas", async (_req, res) => {
  const { data, error } = await supabase.from(T.apostilas).select("id, nome").order("id");
  if (error) return erro(res, error);
  res.json(data);
});

// Páginas de uma apostila: /api/paginas?apostila=1
app.get("/api/paginas", async (req, res) => {
  const { apostila } = req.query;
  if (!apostila || !idValido(apostila)) {
    return res.status(400).json({ erro: "Informe ?apostila=<id numérico>." });
  }
  const { data, error } = await supabase
    .from(T.paginas)
    .select("id, apostila, página, aula")
    .eq("apostila", apostila)
    .order("id");
  if (error) return erro(res, error);
  res.json(data);
});

// Lista de turmas
app.get("/api/turmas", async (_req, res) => {
  const { data, error } = await supabase.from(T.turmas).select("id, nome, professor").order("nome");
  if (error) return erro(res, error);
  res.json(data);
});

// Monta a mensagem final: { apostila, pagina, turma } (ids)
app.post("/api/mensagem", async (req, res) => {
  const { apostila, pagina, turma } = req.body || {};
  if (![apostila, pagina, turma].every(idValido)) {
    return res.status(400).json({ erro: "Envie apostila, pagina e turma como ids numéricos." });
  }

  const [a, p, t] = await Promise.all([
    supabase.from(T.apostilas).select("id, nome").eq("id", apostila).maybeSingle(),
    supabase.from(T.paginas).select("id, apostila, página, aula").eq("id", pagina).maybeSingle(),
    supabase.from(T.turmas).select("id, nome, professor").eq("id", turma).maybeSingle(),
  ]);

  if (a.error || p.error || t.error) return erro(res, a.error || p.error || t.error);
  if (!a.data || !p.data || !t.data) {
    return res.status(404).json({ erro: "Apostila, página ou turma não encontrada." });
  }
  if (String(p.data.apostila) !== String(a.data.id)) {
    return res.status(400).json({ erro: "Essa página não pertence à apostila escolhida." });
  }

  const mensagem =
    `Turma ${t.data.nome}` +
    (t.data.professor ? ` (Prof. ${t.data.professor})` : "") +
    `\n${a.data.nome}\n` +
    `Páginas: ${p.data["página"]}\n` +
    `Aula: ${p.data.aula}`;

  res.json({ mensagem, apostila: a.data, pagina: p.data, turma: t.data });
});

app.use((_req, res) => res.status(404).json({ erro: "Rota não encontrada." }));

// Local: node api/index.js | Vercel: usa o export
if (require.main === module) {
  const port = PORT || 3000;
  app.listen(port, () => console.log(`API rodando em http://localhost:${port}`));
}
module.exports = app;
