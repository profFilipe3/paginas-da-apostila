// Frontend e API ficam no mesmo projeto da Vercel, então a URL é relativa
const API_URL = "";

const selectApostila = document.querySelector("select#apostila");
const selectPagina = document.querySelector("select#pagina");
const selectTurma = document.querySelector("select#turma");
const botao = document.querySelector("button");

async function get(caminho) {
  const resp = await fetch(`${API_URL}${caminho}`);
  if (!resp.ok) throw new Error((await resp.json()).erro || "Erro na requisição");
  return resp.json();
}

function preencher(select, itens, texto) {
  select.innerHTML = "";
  for (const item of itens) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = texto(item);
    select.appendChild(opt);
  }
}

async function carregarPaginas() {
  if (!selectApostila.value) return;
  const paginas = await get(`/api/paginas?apostila=${selectApostila.value}`);
  preencher(selectPagina, paginas, (p) => `Página ${p["página"]}`);
}

async function iniciar() {
  try {
    const [apostilas, turmas] = await Promise.all([get("/api/apostilas"), get("/api/turmas")]);
    preencher(selectApostila, apostilas, (a) => a.nome);
    preencher(selectTurma, turmas, (t) => t.nome);
    await carregarPaginas();
  } catch (e) {
    alert("Não foi possível carregar os dados: " + e.message);
  }
}

selectApostila.addEventListener("change", carregarPaginas);

botao.addEventListener("click", async () => {
  try {
    const resp = await fetch(`${API_URL}/api/mensagem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apostila: selectApostila.value,
        pagina: selectPagina.value,
        turma: selectTurma.value,
      }),
    });
    const dados = await resp.json();
    if (!resp.ok) throw new Error(dados.erro);

    // Aqui você decide o que fazer com a mensagem. Exemplo: copiar para a área de transferência
    await navigator.clipboard.writeText(dados.mensagem);
    alert("Mensagem copiada:\n\n" + dados.mensagem);
  } catch (e) {
    alert("Erro: " + e.message);
  }
});

iniciar();
