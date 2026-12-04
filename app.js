const STORAGE_KEY = "scrtech_os_state_v1";

const DEFAULT_STATE = {
  currentUser: null,
  users: [
    { id: "u-admin", nome: "Oscar (Admin)", email: "admin@scrtech.com.br", perfil: "admin", ativo: true },
    { id: "u-tech1", nome: "Carlos Técnico", email: "carlos@scrtech.com.br", perfil: "tecnico", ativo: true },
    { id: "u-tech2", nome: "Rafael Suporte", email: "rafael@scrtech.com.br", perfil: "tecnico", ativo: true }
  ],
  orders: [
    {
      id: "OS-1001",
      cliente: "Mariana Souza",
      telefone: "(22) 99811-2233",
      equipamento: "Notebook Dell Inspiron 15",
      defeito: "Não liga e esquenta perto da entrada de carga.",
      diagnostico: "Curto na linha de entrada e pasta térmica ressecada.",
      status: "Em Análise",
      valorServico: 140,
      valorPecas: 65,
      criadoPorId: "u-admin",
      responsavelId: "u-tech1",
      atualizadoPorId: "u-tech1",
      atualizadoEm: "03/12/2026 01:10",
      historico: [
        { autor: "Oscar (Admin)", texto: "Abriu a OS-1001 e atribuiu para Carlos Técnico.", data: "02/12/2026 16:20" },
        { autor: "Carlos Técnico", texto: "Alterou status para 'Em Análise' e registrou diagnóstico inicial.", data: "03/12/2026 01:10" }
      ]
    }
  ]
};

let state = loadState();
let selectedOrderId = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : structuredClone(DEFAULT_STATE);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function getUserById(id) {
  return state.users.find((u) => u.id === id) || { nome: "Desconhecido", perfil: "tecnico" };
}

function getStatusBadgeClass(status) {
  const map = {
    "Aberta": "badge-aberta",
    "Em Análise": "badge-analise",
    "Aguardando Peça": "badge-peca",
    "Concluída": "badge-concluida",
    "Entregue": "badge-entregue"
  };
  return map[status] || "badge-aberta";
}

function applyPermissions() {
  const isAdmin = state.currentUser?.perfil === "admin";
  document.querySelectorAll(".admin-only").forEach((el) => {
    el.classList.toggle("hidden", !isAdmin);
  });
  document.getElementById("current-user-badge").textContent =
    `${state.currentUser.nome} • ${isAdmin ? "Administrador" : "Técnico"}`;
}

function loginUser(user) {
  if (!user || !user.ativo) {
    alert("Usuário inativo ou não encontrado.");
    return;
  }
  state.currentUser = user;
  saveState();
  document.getElementById("login-view").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");
  applyPermissions();
  populateTechSelects();
  switchView("dashboard-view");
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.getElementById(viewId).classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewId);
  });

  if (viewId === "dashboard-view") renderDashboard();
  if (viewId === "new-os-view") populateTechSelects();
  if (viewId === "team-view") renderTeam();
}

function populateTechSelects() {
  const activeTechs = state.users.filter((u) => u.ativo);
  const newOsTech = document.getElementById("os-tech");
  const techFilter = document.getElementById("tech-filter");

  newOsTech.innerHTML = activeTechs
    .map((u) => `<option value="${u.id}" ${u.id === state.currentUser.id ? "selected" : ""}>${u.nome}</option>`)
    .join("");

  const currentFilter = techFilter.value || "ALL";
  techFilter.innerHTML =
    `<option value="ALL">Todos os responsáveis</option>` +
    state.users.map((u) => `<option value="${u.id}">${u.nome}</option>`).join("");
  techFilter.value = currentFilter;
}

function renderDashboard() {
  const search = document.getElementById("search-input").value.trim().toLowerCase();
  const statusFilter = document.getElementById("status-filter").value;
  const techFilter = document.getElementById("tech-filter").value;

  const filtered = state.orders.filter((os) => {
    const matchSearch =
      !search ||
      os.id.toLowerCase().includes(search) ||
      os.cliente.toLowerCase().includes(search) ||
      os.equipamento.toLowerCase().includes(search);
    const matchStatus = statusFilter === "ALL" || os.status === statusFilter;
    const matchTech = techFilter === "ALL" || os.responsavelId === techFilter;
    return matchSearch && matchStatus && matchTech;
  });

  const openCount = state.orders.filter((o) => !["Concluída", "Entregue"].includes(o.status)).length;
  const doneCount = state.orders.filter((o) => ["Concluída", "Entregue"].includes(o.status)).length;
  const totalValue = state.orders.reduce((acc, o) => acc + Number(o.valorServico || 0) + Number(o.valorPecas || 0), 0);

  document.getElementById("stat-open").textContent = openCount;
  document.getElementById("stat-done").textContent = doneCount;
  document.getElementById("stat-total").textContent = formatBRL(totalValue);

  const listEl = document.getElementById("os-list");
  if (!filtered.length) {
    listEl.innerHTML = `<div class="card muted">Nenhuma ordem de serviço encontrada com esses filtros.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((os) => {
      const resp = getUserById(os.responsavelId);
      const lastUpd = getUserById(os.atualizadoPorId);
      const total = Number(os.valorServico || 0) + Number(os.valorPecas || 0);

      return `
        <div class="os-item" data-id="${os.id}">
          <div>
            <strong>${os.id} — ${os.cliente}</strong>
            <div class="os-meta">
              <span>Equip.: ${os.equipamento}</span>
              <span>Resp.: ${resp.nome}</span>
              <span>Última ação: ${lastUpd.nome} (${os.atualizadoEm})</span>
            </div>
          </div>
          <div style="text-align:right">
            <span class="badge ${getStatusBadgeClass(os.status)}">${os.status}</span>
            <div style="margin-top:6px; font-weight:700">${formatBRL(total)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll(".os-item").forEach((item) => {
    item.addEventListener("click", () => openOrderDetail(item.dataset.id));
  });
}

function openOrderDetail(orderId) {
  selectedOrderId = orderId;
  const os = state.orders.find((o) => o.id === orderId);
  if (!os) return;

  const isAdmin = state.currentUser.perfil === "admin";
  const resp = getUserById(os.responsavelId);
  const creator = getUserById(os.criadoPorId);
  const total = Number(os.valorServico || 0) + Number(os.valorPecas || 0);

  const statuses = ["Aberta", "Em Análise", "Aguardando Peça", "Concluída", "Entregue"];
  const techOptions = state.users
    .filter((u) => u.ativo)
    .map((u) => `<option value="${u.id}" ${u.id === os.responsavelId ? "selected" : ""}>${u.nome}</option>`)
    .join("");

  document.getElementById("os-detail-content").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
      <div>
        <h2>${os.id} — ${os.cliente}</h2>
        <p class="muted">WhatsApp: ${os.telefone} • Aberta por: ${creator.nome} • Responsável atual: ${resp.nome}</p>
      </div>
      <span class="badge ${getStatusBadgeClass(os.status)}">${os.status}</span>
    </div>

    <div class="form-grid" style="margin-top:16px;">
      <div class="field">
        <label>Status da OS</label>
        <select id="detail-status">
          ${statuses.map((s) => `<option value="${s}" ${s === os.status ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label>Técnico Responsável</label>
        <select id="detail-tech">${techOptions}</select>
      </div>
      <div class="field">
        <label>Valor Serviços (R$)</label>
        <input id="detail-service" type="number" step="0.01" value="${os.valorServico}" />
      </div>
      <div class="field">
        <label>Valor Peças (R$)</label>
        <input id="detail-parts" type="number" step="0.01" value="${os.valorPecas}" />
      </div>
      <div class="field full-span">
        <label>Diagnóstico Técnico / Solução</label>
        <textarea id="detail-diag" rows="3">${os.diagnostico || ""}</textarea>
      </div>
    </div>

    <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <strong>Total: ${formatBRL(total)}</strong>
      <div style="display:flex; gap:8px;">
        ${isAdmin ? `<button id="delete-os-btn" class="btn btn-danger">Excluir OS</button>` : ""}
        <button id="save-detail-btn" class="btn btn-primary">Salvar Alterações</button>
      </div>
    </div>

    <div class="timeline">
      <strong>Histórico de Movimentações da Equipe</strong>
      ${os.historico
        .slice()
        .reverse()
        .map((h) => `<div class="timeline-entry"><strong>${h.autor}</strong> <span class="muted">(${h.data})</span><div>${h.texto}</div></div>`)
        .join("")}
    </div>
  `;

  document.getElementById("save-detail-btn").addEventListener("click", () => {
    const newStatus = document.getElementById("detail-status").value;
    const newTech = document.getElementById("detail-tech").value;
    const newService = Number(document.getElementById("detail-service").value || 0);
    const newParts = Number(document.getElementById("detail-parts").value || 0);
    const newDiag = document.getElementById("detail-diag").value.trim();
    const nowStr = new Date().toLocaleString("pt-BR").slice(0, 16);

    os.status = newStatus;
    os.responsavelId = newTech;
    os.valorServico = newService;
    os.valorPecas = newParts;
    os.diagnostico = newDiag;
    os.atualizadoPorId = state.currentUser.id;
    os.atualizadoEm = nowStr;
    os.historico.push({
      autor: state.currentUser.nome,
      texto: `Atualizou OS para '${newStatus}', responsável: ${getUserById(newTech).nome}, total: ${formatBRL(newService + newParts)}.`,
      data: nowStr
    });

    saveState();
    openOrderDetail(os.id);
  });

  const delBtn = document.getElementById("delete-os-btn");
  if (delBtn) {
    delBtn.addEventListener("click", () => {
      if (!isAdmin) return;
      state.orders = state.orders.filter((o) => o.id !== os.id);
      saveState();
      switchView("dashboard-view");
    });
  }

  switchView("detail-view");
}

function renderTeam() {
  if (state.currentUser?.perfil !== "admin") return;
  const teamEl = document.getElementById("team-list");
  teamEl.innerHTML = state.users
    .map(
      (u) => `
      <div class="member-row">
        <div>
          <strong>${u.nome}</strong>
          <div class="muted" style="font-size:0.84rem">${u.email} • Perfil: ${u.perfil === "admin" ? "Administrador" : "Técnico"}</div>
        </div>
        <button class="btn btn-secondary toggle-user-btn" data-id="${u.id}">
          ${u.ativo ? "Ativo (Desativar)" : "Inativo (Ativar)"}
        </button>
      </div>
    `
    )
    .join("");

  teamEl.querySelectorAll(".toggle-user-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = state.users.find((u) => u.id === btn.dataset.id);
      if (!target || target.id === state.currentUser.id) return;
      target.ativo = !target.ativo;
      saveState();
      populateTechSelects();
      renderTeam();
    });
  });
}

/* EVENTOS */
document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === email);
  loginUser(user);
});

document.getElementById("demo-admin-btn").addEventListener("click", () => {
  loginUser(state.users.find((u) => u.perfil === "admin"));
});

document.getElementById("demo-tech-btn").addEventListener("click", () => {
  loginUser(state.users.find((u) => u.perfil === "tecnico" && u.ativo));
});

document.getElementById("logout-btn").addEventListener("click", () => {
  state.currentUser = null;
  saveState();
  document.getElementById("app-shell").classList.add("hidden");
  document.getElementById("login-view").classList.remove("hidden");
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("back-to-list-btn").addEventListener("click", () => switchView("dashboard-view"));

["search-input", "status-filter", "tech-filter"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderDashboard);
  document.getElementById(id).addEventListener("change", renderDashboard);
});

document.getElementById("new-os-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const nextNum = 1001 + state.orders.length;
  const nowStr = new Date().toLocaleString("pt-BR").slice(0, 16);
  const respId = document.getElementById("os-tech").value;

  const newOrder = {
    id: `OS-${nextNum}`,
    cliente: document.getElementById("os-client").value.trim(),
    telefone: document.getElementById("os-phone").value.trim(),
    equipamento: document.getElementById("os-equipment").value.trim(),
    defeito: document.getElementById("os-defect").value.trim(),
    diagnostico: "",
    status: "Aberta",
    valorServico: Number(document.getElementById("os-service-val").value || 0),
    valorPecas: Number(document.getElementById("os-parts-val").value || 0),
    criadoPorId: state.currentUser.id,
    responsavelId: respId,
    atualizadoPorId: state.currentUser.id,
    atualizadoEm: nowStr,
    historico: [
      {
        autor: state.currentUser.nome,
        texto: `Abriu a OS e atribuiu para ${getUserById(respId).nome}.`,
        data: nowStr
      }
    ]
  };

  state.orders.unshift(newOrder);
  saveState();
  e.target.reset();
  switchView("dashboard-view");
});

document.getElementById("add-member-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.currentUser?.perfil !== "admin") return;
  const nome = document.getElementById("member-name").value.trim();
  const email = document.getElementById("member-email").value.trim().toLowerCase();
  const perfil = document.getElementById("member-role").value;

  state.users.push({
    id: `u-${Date.now()}`,
    nome,
    email,
    perfil,
    ativo: true
  });

  saveState();
  e.target.reset();
  populateTechSelects();
  renderTeam();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}

if (state.currentUser) {
  loginUser(state.users.find((u) => u.id === state.currentUser.id) || state.currentUser);
}