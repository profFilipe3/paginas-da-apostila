const express = require("express");
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

const app = express();

const erro = (res, error) => {
  console.error(error);
  res.status(500).json({ erro: "Erro ao consultar o banco de dados." });
};

app.get("/api/apostilas", async (_req, res) => {
  const { data, error } = await supabase.from("apostilas").select("id, nome").order("id");
  if (error) return erro(res, error);
  res.json(data);
});

app.get("/api/aulas", async (req, res) => {
  const { apostila } = req.query;
  if (!/^\d+$/.test(String(apostila))) {
    return res.status(400).json({ erro: "Informe ?apostila=<id numérico>." });
  }
  const { data, error } = await supabase
    .from("páginas")
    .select("id, página, aula")
    .eq("apostila", apostila)
    .order("id");
  if (error) return erro(res, error);
  res.json(data);
});

module.exports = app;
