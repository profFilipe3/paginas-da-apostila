const selectApostila = document.querySelector("select#apostila");
const selectAula = document.querySelector("select#aula");
const mensagem = document.querySelector("#mensagem");
const botao = document.querySelector("#copiar");

let apostilas = [];
let aulas = [];

async function buscar(caminho) {
  const resp = await fetch(caminho);
  if (!resp.ok) throw new Error("Falha na requisição");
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

function numeroDaApostila(apostila) {
  return String(apostila.id).padStart(2, "0");
}

function nomeDaAula(aula) {
  const i = aula.indexOf("- ");
  return i === -1 ? aula.trim() : aula.slice(i + 2).trim();
}

function atualizarMensagem() {
  const aula = aulas.find((a) => String(a.id) === selectAula.value);
  if (!aula) {
    mensagem.textContent = "";
    botao.disabled = true;
    return;
  }
  const apostila = apostilas.find((a) => String(a.id) === selectApostila.value);
  mensagem.textContent =
    "Assunto e página(s) da apostila utilizadas na aula de hoje:\n\n" +
    `*Apostila ${numeroDaApostila(apostila)} - ${apostila.nome}*\n` +
    `*${nomeDaAula(aula.aula)} | Página(s) ${aula["página"]}*`;
  botao.disabled = false;
}

async function carregarAulas() {
  aulas = selectApostila.value ? await buscar(`/api/aulas?apostila=${selectApostila.value}`) : [];
  preencher(selectAula, aulas, (a) => a.aula);
  atualizarMensagem();
}

async function iniciar() {
  try {
    apostilas = await buscar("/api/apostilas");
    preencher(selectApostila, apostilas, (a) => `${numeroDaApostila(a)} - ${a.nome}`);
    await carregarAulas();
  } catch {
    mensagem.textContent = "Não foi possível carregar os dados.";
  }
}

selectApostila.addEventListener("change", carregarAulas);
selectAula.addEventListener("change", atualizarMensagem);

botao.addEventListener("click", async () => {
  let texto = "Mensagem copiada!";
  try {
    await navigator.clipboard.writeText(mensagem.textContent);
  } catch {
    texto = "Não foi possível copiar";
  }
  botao.textContent = texto;
  setTimeout(() => (botao.textContent = "Copiar mensagem"), 2000);
});

iniciar();
