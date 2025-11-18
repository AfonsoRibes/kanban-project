/* ============================================================
   KANBAN PRO v4.0 — VERSÃO COMPLETA
   Todas as funcionalidades extras implementadas
============================================================ */

// ====================================
// PROTEÇÃO DE ROTA
// ====================================
(function verificarAutenticacao() {
  const usuario = localStorage.getItem("usuarioLogado");
  
  if (!usuario) {
    alert("⚠️ Você precisa fazer login primeiro!");
    window.location.href = "login.html";
  }
})();

// ====================================
// VARIÁVEIS GLOBAIS
// ====================================
let tarefas = [];
let tarefaEditando = null;
let tagsTemp = [];
let subtasksTemp = [];
let modoCompacto = false;

const modal = document.getElementById("modal");
const form = document.getElementById("tarefa-form");

// ====================================
// NOTIFICAÇÕES DO NAVEGADOR
// ====================================
function solicitarPermissaoNotificacao() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function enviarNotificacao(titulo, mensagem) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(titulo, {
      body: mensagem,
      icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='0.9em' font-size='90'>📚</text></svg>"
    });
  }
}

function verificarTarefasVencendo() {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  tarefas.forEach(tarefa => {
    if (tarefa.coluna === "coluna3") return; // Ignorar concluídas
    
    const vencimento = new Date(tarefa.vencimento);
    vencimento.setHours(0, 0, 0, 0);
    
    const diff = Math.ceil((vencimento - hoje) / (1000 * 60 * 60 * 24));
    
    if (diff === 0) {
      enviarNotificacao("⏰ Tarefa vence hoje!", tarefa.titulo);
    } else if (diff < 0 && diff > -3) {
      enviarNotificacao("⚠️ Tarefa atrasada!", tarefa.titulo);
    }
  });
}

// ====================================
// STORAGE
// ====================================
function carregarStorage() {
  const usuario = JSON.parse(localStorage.getItem("usuarioLogado")).user;
  const chave = `kanban_tarefas_${usuario}`;
  const dados = localStorage.getItem(chave);
  
  tarefas = dados ? JSON.parse(dados) : [];
}

function salvarStorage() {
  const usuario = JSON.parse(localStorage.getItem("usuarioLogado")).user;
  const chave = `kanban_tarefas_${usuario}`;
  
  localStorage.setItem(chave, JSON.stringify(tarefas));
}

// ====================================
// EXPORTAR / IMPORTAR
// ====================================
function exportarDados() {
  const dados = {
    usuario: JSON.parse(localStorage.getItem("usuarioLogado")).user,
    data: new Date().toISOString(),
    tarefas: tarefas,
    versao: "4.0"
  };
  
  const json = JSON.stringify(dados, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement("a");
  a.href = url;
  a.download = `kanban-backup-${Date.now()}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
  alert("✅ Backup exportado com sucesso!");
}

function importarDados() {
  document.getElementById("importFile").click();
}

document.getElementById("importFile").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  
  reader.onload = (ev) => {
    try {
      const dados = JSON.parse(ev.target.result);
      
      if (!dados.tarefas || !Array.isArray(dados.tarefas)) {
        throw new Error("Formato inválido");
      }
      
      if (confirm(`📥 Importar ${dados.tarefas.length} tarefa(s)?\n\nIsso vai SUBSTITUIR todas as tarefas atuais!`)) {
        tarefas = dados.tarefas;
        salvarStorage();
        renderizarKanban();
        alert("✅ Dados importados com sucesso!");
      }
    } catch (err) {
      alert("❌ Erro ao importar: arquivo inválido!");
      console.error(err);
    }
  };
  
  reader.readAsText(file);
  e.target.value = ""; // Reset input
});

// ====================================
// MODAL
// ====================================
function abrirModal(coluna) {
  tarefaEditando = null;
  tagsTemp = [];
  subtasksTemp = [];
  
  form.reset();
  document.getElementById("colunaAtual").value = coluna;
  document.getElementById("modal-titulo").textContent = "Nova Tarefa";
  document.getElementById("previewTags").innerHTML = "";
  document.getElementById("subtaskList").innerHTML = "";
  document.getElementById("progresso").value = 0;
  document.getElementById("progressoValor").textContent = "0%";
  
  const hoje = new Date().toISOString().split("T")[0];
  document.getElementById("vencimento").min = hoje;
  
  modal.classList.remove("hidden");
}

function fecharModal() {
  modal.classList.add("hidden");
  tarefaEditando = null;
  tagsTemp = [];
  subtasksTemp = [];
}

document.querySelector("#modal .close").addEventListener("click", fecharModal);
document.getElementById("cancelar-btn").addEventListener("click", fecharModal);

modal.addEventListener("click", (e) => {
  if (e.target === modal) fecharModal();
});

// ====================================
// PROGRESSO
// ====================================
document.getElementById("progresso").addEventListener("input", (e) => {
  document.getElementById("progressoValor").textContent = e.target.value + "%";
});

// ====================================
// TAGS
// ====================================
document.getElementById("btnAddTag").addEventListener("click", () => {
  const nome = document.getElementById("tagNameInput").value.trim();
  const cor = document.getElementById("tagColorInput").value;
  
  if (!nome) {
    alert("Digite o nome da tag!");
    return;
  }
  
  if (tagsTemp.some(t => t.nome.toLowerCase() === nome.toLowerCase())) {
    alert("Tag já adicionada!");
    return;
  }
  
  tagsTemp.push({ nome, cor });
  renderizarPreviewTags();
  
  document.getElementById("tagNameInput").value = "";
});

function removerTag(index) {
  tagsTemp.splice(index, 1);
  renderizarPreviewTags();
}

function renderizarPreviewTags() {
  const container = document.getElementById("previewTags");
  container.innerHTML = "";
  
  tagsTemp.forEach((tag, i) => {
    const div = document.createElement("div");
    div.className = "preview-tag";
    div.style.background = tag.cor;
    div.innerHTML = `
      ${tag.nome}
      <button type="button" onclick="removerTag(${i})">×</button>
    `;
    container.appendChild(div);
  });
}

// ====================================
// SUBTAREFAS
// ====================================
document.getElementById("btnAddSubtask").addEventListener("click", () => {
  const texto = document.getElementById("subtaskInput").value.trim();
  
  if (!texto) {
    alert("Digite a subtarefa!");
    return;
  }
  
  subtasksTemp.push({ texto, concluida: false });
  renderizarSubtasks();
  
  document.getElementById("subtaskInput").value = "";
});

function removerSubtask(index) {
  subtasksTemp.splice(index, 1);
  renderizarSubtasks();
}

function toggleSubtask(index) {
  subtasksTemp[index].concluida = !subtasksTemp[index].concluida;
  renderizarSubtasks();
}

function renderizarSubtasks() {
  const container = document.getElementById("subtaskList");
  container.innerHTML = "";
  
  subtasksTemp.forEach((sub, i) => {
    const div = document.createElement("div");
    div.className = `subtask-item ${sub.concluida ? "completed" : ""}`;
    
    div.innerHTML = `
      <input type="checkbox" ${sub.concluida ? "checked" : ""} onchange="toggleSubtask(${i})" />
      <label>${sub.texto}</label>
      <button type="button" onclick="removerSubtask(${i})">×</button>
    `;
    
    container.appendChild(div);
  });
}

// ====================================
// SALVAR TAREFA
// ====================================
form.addEventListener("submit", (e) => {
  e.preventDefault();
  
  const titulo = document.getElementById("titulo").value.trim();
  const descricao = document.getElementById("descricao").value.trim();
  const prioridade = document.getElementById("prioridade").value;
  const vencimento = document.getElementById("vencimento").value;
  const responsavel = document.getElementById("responsavel").value.trim();
  const progresso = parseInt(document.getElementById("progresso").value);
  const coluna = document.getElementById("colunaAtual").value;
  
  if (!titulo || !vencimento || !responsavel) {
    alert("⚠️ Preencha todos os campos obrigatórios!");
    return;
  }
  
  const dataVencimento = new Date(vencimento);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  if (dataVencimento < hoje) {
    if (!confirm("⚠️ A data de vencimento está no passado. Deseja continuar?")) {
      return;
    }
  }
  
  if (tarefaEditando) {
    tarefaEditando.titulo = titulo;
    tarefaEditando.descricao = descricao;
    tarefaEditando.prioridade = prioridade;
    tarefaEditando.vencimento = vencimento;
    tarefaEditando.responsavel = responsavel;
    tarefaEditando.progresso = progresso;
    tarefaEditando.tags = [...tagsTemp];
    tarefaEditando.subtasks = [...subtasksTemp];
  } else {
    const novaTarefa = {
      id: Date.now(),
      titulo,
      descricao,
      prioridade,
      vencimento,
      responsavel,
      progresso,
      coluna,
      tags: [...tagsTemp],
      subtasks: [...subtasksTemp],
      fixada: false,
      criada: new Date().toISOString()
    };
    
    tarefas.push(novaTarefa);
  }
  
  salvarStorage();
  fecharModal();
  renderizarKanban();
});

// ====================================
// CRIAR CARD
// ====================================
function criarCard(tarefa) {
  const card = document.createElement("div");
  card.className = `card prioridade-${tarefa.prioridade} ${tarefa.fixada ? "pinned" : ""}`;
  card.draggable = true;
  card.dataset.id = tarefa.id;
  
  const hoje = new Date();
  const vencimento = new Date(tarefa.vencimento);
  const diasRestantes = Math.ceil((vencimento - hoje) / (1000 * 60 * 60 * 24));
  
  let alertaVencimento = "";
  if (diasRestantes < 0 && tarefa.coluna !== "coluna3") {
    alertaVencimento = `<div class="alerta-atrasado">⚠️ Atrasado há ${Math.abs(diasRestantes)} dias</div>`;
  } else if (diasRestantes >= 0 && diasRestantes <= 7 && tarefa.coluna !== "coluna3") {
    alertaVencimento = `<div class="alerta-proximo">⏰ Vence em ${diasRestantes} dia(s)</div>`;
  }
  
  const tagsHTML = tarefa.tags?.map(tag => 
    `<span class="tag" style="background:${tag.cor}">${tag.nome}</span>`
  ).join("") || "";
  
  const subtasksHTML = tarefa.subtasks?.length > 0 ? `
    <div class="card-subtasks">
      <div class="card-subtasks-title">✓ ${tarefa.subtasks.filter(s => s.concluida).length}/${tarefa.subtasks.length} concluídas</div>
      ${tarefa.subtasks.slice(0, 3).map(sub => `
        <div class="card-subtask-item">
          <input type="checkbox" ${sub.concluida ? "checked" : ""} disabled />
          <span style="${sub.concluida ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${sub.texto}</span>
        </div>
      `).join("")}
      ${tarefa.subtasks.length > 3 ? `<div style="font-size: 0.8rem; color: #999; margin-top: 4px;">+${tarefa.subtasks.length - 3} mais...</div>` : ""}
    </div>
  ` : "";
  
  const progressoHTML = tarefa.progresso > 0 ? `
    <div class="card-progress">
      <div class="card-progress-bar">
        <div class="card-progress-fill" style="width: ${tarefa.progresso}%"></div>
      </div>
      <div class="card-progress-text">${tarefa.progresso}% concluído</div>
    </div>
  ` : "";
  
  card.innerHTML = `
    <button class="pin-btn" onclick="togglePin(${tarefa.id})" title="Fixar tarefa">${tarefa.fixada ? "📌" : "📍"}</button>
    ${alertaVencimento}
    <h3>${tarefa.titulo}</h3>
    <p>${tarefa.descricao || "<em>Sem descrição</em>"}</p>
    <div class="meta">
      <div>📌 Prioridade: <strong>${tarefa.prioridade}</strong></div>
      <div>📅 Vence: <strong>${formatarData(tarefa.vencimento)}</strong></div>
      <div>👤 Responsável: <strong>${tarefa.responsavel}</strong></div>
    </div>
    ${progressoHTML}
    ${tagsHTML ? `<div class="tags-row">${tagsHTML}</div>` : ""}
    ${subtasksHTML}
    <div class="botoes-card">
      <button class="edit" onclick="editarTarefa(${tarefa.id})" title="Editar">✎</button>
      <button class="delete" onclick="excluirTarefa(${tarefa.id})" title="Excluir">🗑</button>
    </div>
  `;
  
  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", tarefa.id);
    card.classList.add("arrastando");
  });
  
  card.addEventListener("dragend", () => {
    card.classList.remove("arrastando");
  });
  
  return card;
}

// ====================================
// FIXAR TAREFA
// ====================================
function togglePin(id) {
  const tarefa = tarefas.find(t => t.id === id);
  if (tarefa) {
    tarefa.fixada = !tarefa.fixada;
    salvarStorage();
    renderizarKanban();
  }
}

// ====================================
// FORMATAR DATA
// ====================================
function formatarData(data) {
  const d = new Date(data + "T00:00:00");
  return d.toLocaleDateString("pt-BR");
}

// ====================================
// EDITAR TAREFA
// ====================================
function editarTarefa(id) {
  const tarefa = tarefas.find(t => t.id === id);
  
  if (!tarefa) {
    alert("Tarefa não encontrada!");
    return;
  }
  
  tarefaEditando = tarefa;
  tagsTemp = [...(tarefa.tags || [])];
  subtasksTemp = [...(tarefa.subtasks || [])];
  
  document.getElementById("titulo").value = tarefa.titulo;
  document.getElementById("descricao").value = tarefa.descricao;
  document.getElementById("prioridade").value = tarefa.prioridade;
  document.getElementById("vencimento").value = tarefa.vencimento;
  document.getElementById("responsavel").value = tarefa.responsavel;
  document.getElementById("progresso").value = tarefa.progresso || 0;
  document.getElementById("progressoValor").textContent = (tarefa.progresso || 0) + "%";
  document.getElementById("colunaAtual").value = tarefa.coluna;
  
  document.getElementById("modal-titulo").textContent = "Editar Tarefa";
  
  renderizarPreviewTags();
  renderizarSubtasks();
  modal.classList.remove("hidden");
}

// ====================================
// EXCLUIR TAREFA
// ====================================
function excluirTarefa(id) {
  if (!confirm("🗑️ Tem certeza que deseja excluir esta tarefa?")) {
    return;
  }
  
  tarefas = tarefas.filter(t => t.id !== id);
  salvarStorage();
  renderizarKanban();
}

// ====================================
// RENDERIZAR KANBAN
// ====================================
function renderizarKanban() {
  const colunas = {
    coluna1: document.getElementById("lista1"),
    coluna2: document.getElementById("lista2"),
    coluna3: document.getElementById("lista3")
  };
  
  Object.values(colunas).forEach(col => col.innerHTML = "");
  
  const tarefasFiltradas = aplicarFiltros();
  
  // Ordenar: fixadas primeiro
  tarefasFiltradas.sort((a, b) => {
    if (a.fixada && !b.fixada) return -1;
    if (!a.fixada && b.fixada) return 1;
    return 0;
  });
  
  tarefasFiltradas.forEach(tarefa => {
    const card = criarCard(tarefa);
    colunas[tarefa.coluna].appendChild(card);
  });
  
  atualizarContadores();
}

// ====================================
// CONTADORES
// ====================================
function atualizarContadores() {
  document.getElementById("count-coluna1").textContent = 
    tarefas.filter(t => t.coluna === "coluna1").length;
  
  document.getElementById("count-coluna2").textContent = 
    tarefas.filter(t => t.coluna === "coluna2").length;
  
  document.getElementById("count-coluna3").textContent = 
    tarefas.filter(t => t.coluna === "coluna3").length;
}

// ====================================
// DRAG & DROP
// ====================================
document.querySelectorAll(".lista").forEach(lista => {
  lista.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    lista.classList.add("drag-over");
  });
  
  lista.addEventListener("dragleave", () => {
    lista.classList.remove("drag-over");
  });
  
  lista.addEventListener("drop", (e) => {
    e.preventDefault();
    lista.classList.remove("drag-over");
    
    const id = parseInt(e.dataTransfer.getData("text/plain"));
    const tarefa = tarefas.find(t => t.id === id);
    
    if (!tarefa) return;
    
    const colunaDestino = lista.dataset.coluna;
    tarefa.coluna = colunaDestino;
    
    salvarStorage();
    renderizarKanban();
  });
});

// ====================================
// BOTÕES ADICIONAR
// ====================================
document.querySelectorAll(".add-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const coluna = btn.dataset.coluna;
    abrirModal(coluna);
  });
});

// ====================================
// FILTROS
// ====================================
function aplicarFiltros() {
  const busca = document.getElementById("searchInput").value.toLowerCase();
  const prioridade = document.getElementById("filterPriority").value;
  const responsavel = document.getElementById("filterResponsavel").value.toLowerCase();
  const vencimento = document.getElementById("filterDue").value;
  
  return tarefas.filter(tarefa => {
    const matchBusca = !busca || 
      tarefa.titulo.toLowerCase().includes(busca) ||
      tarefa.descricao.toLowerCase().includes(busca);
    
    const matchPrioridade = !prioridade || tarefa.prioridade === prioridade;
    
    const matchResponsavel = !responsavel || 
      tarefa.responsavel.toLowerCase().includes(responsavel);
    
    let matchVencimento = true;
    if (vencimento) {
      const hoje = new Date();
      const dataVenc = new Date(tarefa.vencimento);
      const diff = Math.ceil((dataVenc - hoje) / (1000 * 60 * 60 * 24));
      
      if (vencimento === "atrasadas") {
        matchVencimento = diff < 0 && tarefa.coluna !== "coluna3";
      } else if (vencimento === "7dias") {
        matchVencimento = diff >= 0 && diff <= 7 && tarefa.coluna !== "coluna3";
      }
    }
    
    return matchBusca && matchPrioridade && matchResponsavel && matchVencimento;
  });
}

document.getElementById("searchInput").addEventListener("input", renderizarKanban);
document.getElementById("filterPriority").addEventListener("change", renderizarKanban);
document.getElementById("filterResponsavel").addEventListener("input", renderizarKanban);
document.getElementById("filterDue").addEventListener("change", renderizarKanban);

// ====================================
// ESTATÍSTICAS
// ====================================
function abrirStats() {
  const total = tarefas.length;
  const concluidas = tarefas.filter(t => t.coluna === "coluna3").length;
  const progresso = tarefas.filter(t => t.coluna === "coluna2").length;
  
  const hoje = new Date();
  const atrasadas = tarefas.filter(t => {
    if (t.coluna === "coluna3") return false;
    const venc = new Date(t.vencimento);
    return venc < hoje;
  }).length;
  
  document.getElementById("statTotal").textContent = total;
  document.getElementById("statConcluidas").textContent = concluidas;
  document.getElementById("statProgresso").textContent = progresso;
  document.getElementById("statAtrasadas").textContent = atrasadas;
  
  const taxaConclusao = total > 0 ? Math.round((concluidas / total) * 100) : 0;
  document.getElementById("progressFill").style.width = taxaConclusao + "%";
  document.getElementById("progressText").textContent = taxaConclusao + "%";
  
  // Gráfico de prioridades
  const alta = tarefas.filter(t => t.prioridade === "Alta").length;
  const media = tarefas.filter(t => t.prioridade === "Média").length;
  const baixa = tarefas.filter(t => t.prioridade === "Baixa").length;
  
  const maxPrioridade = Math.max(alta, media, baixa, 1);
  
  document.getElementById("priorityChart").innerHTML = `
    <div class="bar-item">
      <div class="bar-label">🔴 Alta</div>
      <div class="bar-wrapper">
        <div class="bar-fill alta" style="width: ${(alta / maxPrioridade) * 100}%">${alta}</div>
      </div>
    </div>
    <div class="bar-item">
      <div class="bar-label">🟡 Média</div>
      <div class="bar-wrapper">
        <div class="bar-fill media" style="width: ${(media / maxPrioridade) * 100}%">${media}</div>
      </div>
    </div>
    <div class="bar-item">
      <div class="bar-label">🟢 Baixa</div>
      <div class="bar-wrapper">
        <div class="bar-fill baixa" style="width: ${(baixa / maxPrioridade) * 100}%">${baixa}</div>
      </div>
    </div>
  `;
  
  document.getElementById("modalStats").classList.remove("hidden");
}

function fecharStats() {
  document.getElementById("modalStats").classList.add("hidden");
}

document.getElementById("btnStats").addEventListener("click", abrirStats);

// ====================================
// POMODORO
// ====================================
let pomodoroTimer = null;
let pomodoroSegundos = 25 * 60;
let pomodoroAtivo = false;
let pomodoroCount = parseInt(localStorage.getItem("pomodoroCount") || "0");

function abrirPomodoro() {
  document.getElementById("pomodoroCount").textContent = pomodoroCount;
  atualizarDisplayPomodoro();
  document.getElementById("modalPomodoro").classList.remove("hidden");
}

function fecharPomodoro() {
  pausarPomodoro();
  document.getElementById("modalPomodoro").classList.add("hidden");
}

function atualizarDisplayPomodoro() {
  const min = Math.floor(pomodoroSegundos / 60);
  const seg = pomodoroSegundos % 60;
  document.getElementById("pomodoroDisplay").textContent = 
    `${min.toString().padStart(2, "0")}:${seg.toString().padStart(2, "0")}`;
}

function iniciarPomodoro() {
  if (pomodoroAtivo) return;
  
  pomodoroAtivo = true;
  document.getElementById("btnStartPomodoro").disabled = true;
  document.getElementById("btnPausePomodoro").disabled = false;
  
  pomodoroTimer = setInterval(() => {
    pomodoroSegundos--;
    atualizarDisplayPomodoro();
    
    if (pomodoroSegundos <= 0) {
      finalizarPomodoro();
    }
  }, 1000);
}

function pausarPomodoro() {
  pomodoroAtivo = false;
  clearInterval(pomodoroTimer);
  document.getElementById("btnStartPomodoro").disabled = false;
  document.getElementById("btnPausePomodoro").disabled = true;
}

function resetarPomodoro() {
  pausarPomodoro();
  const foco = parseInt(document.getElementById("pomodoroFoco").value) || 25;
  pomodoroSegundos = foco * 60;
  atualizarDisplayPomodoro();
  document.getElementById("pomodoroLabel").textContent = "Tempo de Foco";
}

function finalizarPomodoro() {
  pausarPomodoro();
  
  pomodoroCount++;
  localStorage.setItem("pomodoroCount", pomodoroCount);
  document.getElementById("pomodoroCount").textContent = pomodoroCount;
  
  enviarNotificacao("🎉 Pomodoro Completo!", "Parabéns! Faça uma pausa.");
  
  const pausa = parseInt(document.getElementById("pomodoroPausa").value) || 5;
  pomodoroSegundos = pausa * 60;
  document.getElementById("pomodoroLabel").textContent = "Tempo de Pausa";
  atualizarDisplayPomodoro();
}

document.getElementById("btnPomodoro").addEventListener("click", abrirPomodoro);
document.getElementById("btnStartPomodoro").addEventListener("click", iniciarPomodoro);
document.getElementById("btnPausePomodoro").addEventListener("click", pausarPomodoro);
document.getElementById("btnResetPomodoro").addEventListener("click", resetarPomodoro);

// ====================================
// MODO FOCO
// ====================================
function toggleModoFoco() {
  document.body.classList.toggle("modo-foco");
  
  if (document.body.classList.contains("modo-foco")) {
    const btnExit = document.createElement("button");
    btnExit.className = "foco-exit";
    btnExit.textContent = "Sair do Modo Foco (ESC)";
    btnExit.onclick = () => document.body.classList.remove("modo-foco");
    document.body.appendChild(btnExit);
  } else {
    document.querySelector(".foco-exit")?.remove();
  }
}

document.getElementById("btnFoco").addEventListener("click", toggleModoFoco);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("modo-foco")) {
    toggleModoFoco();
  }
});

// ====================================
// MODO COMPACTO
// ====================================
document.getElementById("btnCompacto").addEventListener("click", () => {
  document.body.classList.toggle("modo-compacto");
  const ativo = document.body.classList.contains("modo-compacto");
  document.getElementById("btnCompacto").textContent = ativo ? "📋 Modo Normal" : "📋 Modo Compacto";
});

// ====================================
// EXPORTAR/IMPORTAR
// ====================================
document.getElementById("btnExport").addEventListener("click", exportarDados);
document.getElementById("btnImport").addEventListener("click", importarDados);

// ====================================
// PERSONALIZAÇÃO
// ====================================
const btnMenu = document.getElementById("btnMenu");
const menuPersonalizacao = document.getElementById("menuPersonalizacao");

btnMenu.addEventListener("click", () => {
  menuPersonalizacao.classList.toggle("hidden");
  const expandido = !menuPersonalizacao.classList.contains("hidden");
  btnMenu.setAttribute("aria-expanded", expandido);
});

// Temas predefinidos
const temas = {
  claro: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570",
  noturno: "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  minimalista: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b"
};

document.querySelectorAll(".tema-buttons button").forEach(btn => {
  btn.addEventListener("click", () => {
    const tema = btn.dataset.tema;
    const url = temas[tema];
    
    document.body.style.backgroundImage = `url(${url})`;
    localStorage.setItem("kanban_fundo", url);
  });
});

// Upload de imagem
document.getElementById("btnUpload").addEventListener("click", () => {
  document.getElementById("uploadFundo").click();
});

document.getElementById("uploadFundo").addEventListener("change", (e) => {
  const file = e.target.files[0];
  
  if (!file) return;
  
  if (!file.type.startsWith("image/")) {
    alert("⚠️ Selecione apenas imagens!");
    return;
  }
  
  const reader = new FileReader();
  
  reader.onload = (ev) => {
    const url = ev.target.result;
    document.body.style.backgroundImage = `url(${url})`;
    localStorage.setItem("kanban_fundo", url);
  };
  
  reader.readAsDataURL(file);
});

// Cor do tema
document.getElementById("colorPicker").addEventListener("change", (e) => {
  const cor = e.target.value;
  document.documentElement.style.setProperty("--primary", cor);
  localStorage.setItem("kanban_cor", cor);
});

// Modo escuro
document.getElementById("btnModoEscuro").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  const ativo = document.body.classList.contains("dark-mode");
  
  localStorage.setItem("kanban_dark", ativo ? "true" : "false");
  
  const btn = document.getElementById("btnModoEscuro");
  btn.textContent = ativo ? "☀️ Modo Claro" : "🌙 Modo Escuro";
  btn.setAttribute("aria-pressed", ativo);
});

// Carregar preferências
function carregarPreferencias() {
  const fundo = localStorage.getItem("kanban_fundo");
  const cor = localStorage.getItem("kanban_cor");
  const dark = localStorage.getItem("kanban_dark");
  
  if (fundo) {
    document.body.style.backgroundImage = `url(${fundo})`;
  }
  
  if (cor) {
    document.documentElement.style.setProperty("--primary", cor);
    document.getElementById("colorPicker").value = cor;
  }
  
  if (dark === "true") {
    document.body.classList.add("dark-mode");
    document.getElementById("btnModoEscuro").textContent = "☀️ Modo Claro";
    document.getElementById("btnModoEscuro").setAttribute("aria-pressed", "true");
  }
}

// ====================================
// TELA CHEIA
// ====================================
document.getElementById("btnFullscreen").addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(err => {
      alert(`Erro ao entrar em tela cheia: ${err.message}`);
    });
  } else {
    document.exitFullscreen();
  }
});

// ====================================
// LOGOUT
// ====================================
document.getElementById("logoutBtn").addEventListener("click", () => {
  if (confirm("🚪 Deseja realmente sair?")) {
    localStorage.removeItem("usuarioLogado");
    window.location.href = "login.html";
  }
});

// ====================================
// INICIALIZAÇÃO
// ====================================
document.addEventListener("DOMContentLoaded", () => {
  carregarStorage();
  carregarPreferencias();
  renderizarKanban();
  
  // Solicitar permissão para notificações
  solicitarPermissaoNotificacao();
  
  // Verificar tarefas vencendo
  verificarTarefasVencendo();
  
  console.log("✅ Kanban Pro v4.0 carregado com sucesso!");
  console.log("🎉 Todas as funcionalidades extras ativadas!");
});