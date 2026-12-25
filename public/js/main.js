import { apiClient } from "./apiClient.js";
import { IdleConstellationStage } from "./idleStage.js";
import { collectSchemaNodeIds, ProfitNetworkPlayer, TIER_COLORS } from "./networkPlayer.js";

const el = {
  svg: document.getElementById("graphCanvas"),
  idleCanvas: document.getElementById("idleCanvas"),
  idlePromptForm: document.getElementById("idlePromptForm"),
  idlePromptInput: document.getElementById("idlePromptInput"),
  btnIdleGenerate: document.getElementById("btnIdleGenerate"),
  idleChips: document.getElementById("idleChips"),
  btnHome: document.getElementById("btnHome"),
  btnHistory: document.getElementById("btnHistory"),
  historyCount: document.getElementById("historyCount"),
  historyDrawer: document.getElementById("historyDrawer"),
  btnCloseHistory: document.getElementById("btnCloseHistory"),
  historySearch: document.getElementById("historySearch"),
  historyList: document.getElementById("historyList"),
  promptForm: document.getElementById("promptForm"),
  promptInput: document.getElementById("promptInput"),
  btnGenerate: document.getElementById("btnGenerate"),
  modePills: document.getElementById("modePills"),
  metricPills: document.getElementById("metricPills"),
  profitPoolVal: document.getElementById("profitPoolVal"),
  btnReset: document.getElementById("btnReset"),
  btnJson: document.getElementById("btnJson"),
  legendHint: document.getElementById("legendHint"),
  usageSep: document.getElementById("usageSep"),
  aiStatus: document.getElementById("aiStatus"),
  popover: document.getElementById("nodePopover"),
  btnDisruptors: document.getElementById("btnDisruptors"),
  disruptorCount: document.getElementById("disruptorCount"),
  disruptorPopover: document.getElementById("disruptorPopover"),
  toast: document.getElementById("toast"),
  jsonModal: document.getElementById("jsonModal"),
  jsonTa: document.getElementById("jsonTa"),
  jsonErr: document.getElementById("jsonErr"),
  chkRebalance: document.getElementById("chkRebalance"),
  btnCloseJson: document.getElementById("btnCloseJson"),
  btnSaveJson: document.getElementById("btnSaveJson"),
  btnHelp: document.getElementById("btnHelp"),
  helpModal: document.getElementById("helpModal"),
  btnCloseHelp: document.getElementById("btnCloseHelp")
};

const appState = {
  graphs: [],
  activeGraph: null,
  viewMode: "free",
  metric: "profitShare",
  showUsage: false,
  aiInfo: null,
  totalTokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
  isGenerating: false,
  expandingNodeId: null,
  restoringFromUrl: false
};

const VALID_MODES = new Set(["free", "fixed"]);
const VALID_METRICS = new Set(["profitShare", "marginPct", "unitAmount"]);

function readUrlState() {
  const sp = new URLSearchParams(window.location.search);
  const id = sp.get("id") || null;
  const rawMode = sp.get("mode");
  const rawMetric = sp.get("metric");
  const node = sp.get("node") || null;
  const usage = sp.get("usage") === "true";
  const expanded = (sp.get("expanded") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    id,
    mode: VALID_MODES.has(rawMode) ? rawMode : "free",
    metric: VALID_METRICS.has(rawMetric) ? rawMetric : "profitShare",
    node,
    usage,
    expanded
  };
}

function syncUrl({ push = false } = {}) {
  if (appState.restoringFromUrl) return;
  const sp = new URLSearchParams();
  if (appState.activeGraph?.id) {
    sp.set("id", appState.activeGraph.id);
    if (appState.viewMode !== "free") {
      sp.set("mode", appState.viewMode);
    }
    if (appState.metric !== "profitShare") {
      sp.set("metric", appState.metric);
    }
    const selected = player.getSelectedNode();
    if (selected && !selected.isRoot) {
      sp.set("node", selected.id);
    }
    const expanded = player.getExpandedIds();
    if (expanded.length > 0) {
      sp.set("expanded", expanded.join(","));
    }
  }
  if (appState.showUsage) {
    sp.set("usage", "true");
  }

  const qs = sp.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;

  if (push) {
    window.history.pushState({ id: appState.activeGraph?.id || null }, "", nextUrl);
  } else {
    window.history.replaceState({ id: appState.activeGraph?.id || null }, "", nextUrl);
  }
}

function formatDuration(ms) {
  const n = Number(ms || 0);
  if (n <= 0) return "";
  if (n < 1000) return `${Math.round(n)}ms`;
  return `${(n / 1000).toFixed(1)}s`;
}

function renderUsageStatus() {
  const show = appState.showUsage;
  if (el.usageSep) el.usageSep.hidden = !show;
  if (el.aiStatus) el.aiStatus.hidden = !show;
  if (!show || !el.aiStatus) return;

  const modelLabel = appState.aiInfo?.configured
    ? appState.activeGraph?.usage?.model || appState.aiInfo.model
    : "演示模式";
  const gUsage = appState.activeGraph?.usage || {
    promptTokens: 0,
    completionTokens: 0,
    reasoningTokens: 0,
    totalTokens: 0,
    durationMs: 0
  };
  const totalTok = Number(appState.totalTokenUsage?.totalTokens || 0);
  const totalThink = Number(appState.totalTokenUsage?.reasoningTokens || 0);

  const durStr = formatDuration(gUsage.durationMs);
  const durPart = durStr ? `耗时 ${durStr}` : "";
  const curPart =
    gUsage.totalTokens > 0
      ? `本图 ${gUsage.totalTokens.toLocaleString("zh-CN")} tok (入${gUsage.promptTokens.toLocaleString("zh-CN")}/出${gUsage.completionTokens.toLocaleString("zh-CN")}, 思考${gUsage.reasoningTokens.toLocaleString("zh-CN")})`
      : "本图 0 tok";
  const sumPart =
    totalThink > 0
      ? `累计 ${totalTok.toLocaleString("zh-CN")} tok (思考${totalThink.toLocaleString("zh-CN")})`
      : `累计 ${totalTok.toLocaleString("zh-CN")} tok`;

  el.aiStatus.textContent = [modelLabel, durPart, curPart, sumPart].filter(Boolean).join(" · ");
}

function applyModeUI(mode) {
  appState.viewMode = mode;
  player.setViewMode(mode);
  el.modePills.querySelectorAll(".pill-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  el.legendHint.textContent =
    mode === "fixed"
      ? "固定版图已锁定（不可拖动）· 点击节点高亮链路 · 点 + 展开下级"
      : "拖拽移动 · 滚轮缩放 · 点 + 展开下级";
}

function applyMetricUI(metric) {
  appState.metric = metric;
  player.setMetric(metric);
  el.metricPills.querySelectorAll(".pill-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.metric === metric);
  });
}

let toastTimer = null;
function showToast(msg, isError = false) {
  el.toast.textContent = msg;
  el.toast.classList.toggle("error", isError);
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
}

const idleStage = new IdleConstellationStage(el.idleCanvas);

function closeDisruptorPopover() {
  el.disruptorPopover?.classList.remove("open");
  el.btnDisruptors?.classList.remove("active");
}

function renderDisruptors(schema) {
  const list = Array.isArray(schema?.disruptors) ? schema.disruptors : [];
  closeDisruptorPopover();

  if (!el.btnDisruptors || !el.disruptorPopover) return;
  if (list.length === 0) {
    el.btnDisruptors.hidden = true;
    el.disruptorPopover.innerHTML = "";
    return;
  }

  el.btnDisruptors.hidden = false;
  if (el.disruptorCount) el.disruptorCount.textContent = String(list.length);

  const threatLabel = { high: "强竞争", medium: "中度分流", emerging: "潜在替代" };

  el.disruptorPopover.innerHTML = `
    <div class="dp-head">
      <span class="dp-title">可能存在的市场份额竞争 (${list.length})</span>
      <button type="button" class="icon-close" id="btnCloseDisruptors">×</button>
    </div>
    <div class="dp-list">
      ${list
        .map(
          (d) => `
          <div class="dp-item">
            <div class="dp-item-top">
              <span class="dp-name">${escapeHtml(d.name)}</span>
              <span class="dp-badge ${escapeHtml(d.threatLevel || "medium")}">${threatLabel[d.threatLevel] || "替代冲击"}</span>
            </div>
            ${d.shareImpact ? `<div class="dp-impact">${escapeHtml(d.shareImpact)}</div>` : ""}
            ${d.reason ? `<div class="dp-reason">${escapeHtml(d.reason)}</div>` : ""}
            <div class="dp-foot">
              <div class="dp-players">
                ${(d.players || []).map((p) => `<span class="p-chip">${escapeHtml(p)}</span>`).join("")}
              </div>
              <button type="button" class="dp-explore-btn" data-explore-disruptor="${escapeHtml(d.name)}">透视它</button>
            </div>
          </div>
        `
        )
        .join("")}
    </div>
  `;

  document.getElementById("btnCloseDisruptors")?.addEventListener("click", closeDisruptorPopover);
  el.disruptorPopover.querySelectorAll("[data-explore-disruptor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.exploreDisruptor;
      closeDisruptorPopover();
      runGenerate(name);
    });
  });
}

function enterIdleStage({ updateUrl = false } = {}) {
  appState.activeGraph = null;
  document.title = "商业利润网状图 · P2Flat";
  document.body.classList.add("is-idle");
  el.popover.classList.remove("open");
  closeDisruptorPopover();
  if (el.btnDisruptors) el.btnDisruptors.hidden = true;
  el.svg.innerHTML = "";
  idleStage.start();
  renderHistoryList();
  renderUsageStatus();
  if (updateUrl) {
    syncUrl({ push: false });
  }
}

function exitIdleStage() {
  document.body.classList.remove("is-idle");
  idleStage.stop();
}

const player = new ProfitNetworkPlayer(el.svg, {
  onSelectNode: (node) => {
    renderPopover(node);
    syncUrl({ push: false });
  },
  onExpandChange: () => {
    syncUrl({ push: false });
  },
  onRequestAiExpand: (node) => handleAiExpand(node)
});

function updateSumBadge(schema) {
  if (!schema || !el.profitPoolVal) return;
  const cur = schema.trigger?.currency || "¥";
  const totalProfit = schema.nodes.reduce((acc, n) => acc + Math.max(0, Number(n.unitAmount || 0)), 0);
  el.profitPoolVal.textContent = totalProfit > 0 ? `${cur}${totalProfit.toFixed(2)}` : "—";
}

function renderHistoryList() {
  el.historyCount.textContent = String(appState.graphs.length);
  if (!appState.graphs.length) {
    el.historyList.innerHTML = `<div style="padding:18px; text-align:center; font-size:12px; color:#94A3B8;">暂无已保存版图</div>`;
    return;
  }

  el.historyList.innerHTML = appState.graphs
    .map((g) => {
      const active = appState.activeGraph?.id === g.id;
      const tag = g.sourceMode === "ai" ? "AI" : g.sourceMode === "seed" ? "示例" : "演示";
      const tokPart =
        appState.showUsage && g.usage?.totalTokens > 0
          ? ` · ${g.usage.totalTokens.toLocaleString("zh-CN")} tok${g.usage.reasoningTokens > 0 ? `(思${g.usage.reasoningTokens.toLocaleString("zh-CN")})` : ""}`
          : "";
      const durPart =
        appState.showUsage && g.usage?.durationMs > 0
          ? ` · ${formatDuration(g.usage.durationMs)}`
          : "";
      return `
        <div class="history-item ${active ? "active" : ""}" data-id="${g.id}">
          <div class="hi-main">
            <div class="hi-title">${escapeHtml(g.title)}</div>
            <div class="hi-meta tabular">${g.currency}${Number(g.unitPrice || 0).toFixed(2)} · ${g.nodeCount} 节点 · ${tag}${tokPart}${durPart}</div>
          </div>
          <button type="button" class="hi-del" data-del-id="${g.id}" title="删除">×</button>
        </div>
      `;
    })
    .join("");

  el.historyList.querySelectorAll(".history-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      if (e.target.closest("[data-del-id]")) return;
      loadGraphById(item.dataset.id, { pushUrl: true });
    });
  });

  el.historyList.querySelectorAll("[data-del-id]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const id = btn.dataset.delId;
      try {
        await apiClient.deleteGraph(id);
        await refreshHistory(el.historySearch.value);
        if (appState.activeGraph?.id === id) {
          enterIdleStage({ updateUrl: true });
        }
        showToast("已从数据库删除");
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

function renderPopover(node) {
  if (!node || node.isRoot || !appState.activeGraph) {
    el.popover.classList.remove("open");
    return;
  }
  closeDisruptorPopover();

  const schema = appState.activeGraph.schema;
  const cur = schema.trigger.currency || "¥";
  const isExp = player.isExpanded(node.id);
  const costPct = node.costPct ?? Math.max(0, 100 - (node.marginPct || 0));
  const marginPct = node.marginPct ?? 0;
  const unitProfit = Number(node.unitAmount || 0);
  const estRevenue =
    Number(node.unitRevenue) > 0
      ? Number(node.unitRevenue)
      : unitProfit > 0 && marginPct > 0
        ? unitProfit / (marginPct / 100)
        : 0;
  const isExpanding = appState.expandingNodeId === node.id;

  const accentColor =
    node.depth >= 3
      ? TIER_COLORS.deep
      : node.depth === 2
        ? TIER_COLORS.child
        : TIER_COLORS[node.tier] || "#0F172A";
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const canDrillMore = (node.depth || 1) < 6;

  el.popover.innerHTML = `
    ${
      node.lineage?.length
        ? `<div class="pop-lineage">${node.lineage.map((x) => escapeHtml(x)).join(" › ")}</div>`
        : ""
    }
    <div class="pop-head">
      <span class="pop-title">${escapeHtml(node.label)}</span>
      <button type="button" class="icon-close" id="btnPopClose">×</button>
    </div>
    ${
      node.insight
        ? `<div class="pop-insight" style="border-left-color:${accentColor}">${escapeHtml(node.insight)}</div>`
        : ""
    }
    <div class="pop-stats tabular">
      <div class="pop-stat">
        <div class="pop-stat-k">全链利润占比</div>
        <div class="pop-stat-v" style="color:${accentColor}">${node.profitShare ?? 0}%</div>
      </div>
      <div class="pop-stat">
        <div class="pop-stat-k">环节净利率</div>
        <div class="pop-stat-v">${marginPct}%</div>
      </div>
      <div class="pop-stat">
        <div class="pop-stat-k">单笔利润</div>
        <div class="pop-stat-v">${unitProfit > 0 ? cur + unitProfit.toFixed(2) : "衍生"}</div>
      </div>
    </div>
    ${
      estRevenue > 0 && unitProfit > 0
        ? `<div class="pop-formula tabular">估算营收 <strong>${cur}${estRevenue.toFixed(2)}</strong> × 净利率 <strong>${marginPct}%</strong> ≈ 净赚 <strong>${cur}${unitProfit.toFixed(2)}</strong></div>`
        : ""
    }
    <div class="ratio-bar">
      <div class="ratio-cost" style="width:${costPct}%"></div>
      <div class="ratio-profit" style="width:${100 - costPct}%"></div>
    </div>
    <div class="ratio-labels tabular">
      <span>成本占比 ${costPct}%</span>
      <span>净利空间 ${100 - costPct}%</span>
    </div>
    ${
      node.players?.length
        ? `<div class="players-row">${node.players.map((p) => `<span class="p-chip">${escapeHtml(p)}</span>`).join("")}</div>`
        : ""
    }
    ${
      canDrillMore
        ? `<div class="pop-actions">
            ${
              hasChildren
                ? `<button type="button" class="btn-drill" id="btnPopToggle">
                    ${isExp ? "收起下级" : `展开下级 (+${node.children.length})`}
                  </button>`
                : ""
            }
            <button type="button" class="btn-drill ${hasChildren ? "secondary" : ""}" id="btnPopAiExpand" ${isExpanding ? "disabled" : ""}>
              ${isExpanding ? "深度拆解中..." : hasChildren ? "AI 重拆" : "AI 深度拆解"}
            </button>
          </div>`
        : ""
    }
  `;

  el.popover.classList.add("open");

  document.getElementById("btnPopClose")?.addEventListener("click", () => player.clearSelection());
  document.getElementById("btnPopToggle")?.addEventListener("click", () => player.toggleExpand(node.id));
  document.getElementById("btnPopAiExpand")?.addEventListener("click", () => handleAiExpand(node));
}

async function handleAiExpand(node) {
  if (!appState.activeGraph || appState.expandingNodeId) return;
  appState.expandingNodeId = node.id;
  player.setLoadingNodeId(node.id);
  renderPopover(node);
  showToast(`正在深度拆解「${node.label}」...`);

  try {
    const { graph, usage, totalTokenUsage } = await apiClient.expandNode(appState.activeGraph.id, node.id);
    appState.activeGraph = graph;
    if (totalTokenUsage) appState.totalTokenUsage = totalTokenUsage;
    player.setLoadingNodeId(null);
    player.setSchema(graph.schema, { preservePos: true, keepExpanded: true });
    player.expandNodeId(node.id);
    player.selectNodeById(node.id);
    updateSumBadge(graph.schema);
    renderUsageStatus();
    const extra =
      appState.showUsage && usage?.totalTokens > 0
        ? ` · ${formatDuration(usage.durationMs)} · ${usage.totalTokens} tok (思考${usage.reasoningTokens || 0})`
        : "";
    showToast(`已深度拆解「${node.label}」并保存${extra}`);
  } catch (err) {
    player.setLoadingNodeId(null);
    showToast(err.message, true);
  } finally {
    appState.expandingNodeId = null;
    renderPopover(player.getSelectedNode());
  }
}

async function refreshHistory(query = "") {
  const { items } = await apiClient.listGraphs(query);
  appState.graphs = items;
  renderHistoryList();
}

async function loadGraphById(id, { pushUrl = false, restoreState = null } = {}) {
  const { graph } = await apiClient.getGraph(id);
  appState.restoringFromUrl = true;
  try {
    exitIdleStage();
    appState.activeGraph = graph;
    document.title = `${graph.title} · 商业利润网状图`;
    player.setSchema(graph.schema, { preservePos: false, keepExpanded: false });
    if (restoreState) {
      if (restoreState.expanded?.length) {
        const validIds = collectSchemaNodeIds(graph.schema.nodes);
        const validExpanded = restoreState.expanded.filter((nid) => validIds.has(nid));
        if (validExpanded.length) player.setExpandedIds(validExpanded);
      }
      if (restoreState.node) {
        player.selectNodeById(restoreState.node);
      }
    }
    updateSumBadge(graph.schema);
    renderDisruptors(graph.schema);
    renderHistoryList();
    renderUsageStatus();
  } finally {
    appState.restoringFromUrl = false;
  }
  syncUrl({ push: pushUrl });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Event Bindings
el.btnHome?.addEventListener("click", () => {
  el.historyDrawer.classList.remove("open");
  enterIdleStage({ updateUrl: false });
  syncUrl({ push: true });
});

el.btnHistory.addEventListener("click", () => {
  el.historyDrawer.classList.toggle("open");
});
el.btnCloseHistory.addEventListener("click", () => {
  el.historyDrawer.classList.remove("open");
});

let searchTimer = null;
el.historySearch.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => refreshHistory(el.historySearch.value), 180);
});

async function runGenerate(promptText) {
  const prompt = String(promptText || "").trim();
  if (!prompt || appState.isGenerating) return;

  appState.isGenerating = true;
  el.btnGenerate.disabled = true;
  el.btnGenerate.textContent = "生成中...";
  if (el.btnIdleGenerate) {
    el.btnIdleGenerate.disabled = true;
    el.btnIdleGenerate.textContent = "生成中...";
  }

  try {
    const { graph, sourceMode, usage, totalTokenUsage } = await apiClient.generateGraph(prompt);
    exitIdleStage();
    appState.activeGraph = graph;
    if (totalTokenUsage) appState.totalTokenUsage = totalTokenUsage;
    document.title = `${graph.title} · 商业利润网状图`;
    player.setSchema(graph.schema, { preservePos: false, keepExpanded: false });
    updateSumBadge(graph.schema);
    renderDisruptors(graph.schema);
    renderUsageStatus();
    el.promptInput.value = "";
    if (el.idlePromptInput) el.idlePromptInput.value = "";
    syncUrl({ push: true });
    await refreshHistory(el.historySearch.value);
    const extra =
      appState.showUsage && usage?.totalTokens > 0
        ? ` · ${formatDuration(usage.durationMs)} · ${usage.totalTokens} tok (思考${usage.reasoningTokens || 0})`
        : "";
    showToast(
      sourceMode === "ai"
        ? `已生成「${graph.title}」并保存${extra}`
        : `演示模式已生成「${graph.title}」（配置 .env AI_API_KEY 可启用真实模型）`
    );
  } catch (err) {
    showToast(err.message, true);
  } finally {
    appState.isGenerating = false;
    el.btnGenerate.disabled = false;
    el.btnGenerate.textContent = "生成";
    if (el.btnIdleGenerate) {
      el.btnIdleGenerate.disabled = false;
      el.btnIdleGenerate.textContent = "生成版图";
    }
  }
}

el.promptForm.addEventListener("submit", (e) => {
  e.preventDefault();
  runGenerate(el.promptInput.value);
});

el.idlePromptForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  runGenerate(el.idlePromptInput.value);
});

el.idleChips?.querySelectorAll(".idle-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const prompt = chip.dataset.prompt || chip.textContent;
    if (el.idlePromptInput) el.idlePromptInput.value = prompt;
    runGenerate(prompt);
  });
});

el.modePills.querySelectorAll(".pill-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyModeUI(btn.dataset.mode);
    syncUrl({ push: false });
  });
});

el.metricPills.querySelectorAll(".pill-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyMetricUI(btn.dataset.metric);
    syncUrl({ push: false });
  });
});

el.btnReset.addEventListener("click", () => player.resetLayout());

// Schema JSON Live Editor (Hidden from toolbar by default)
el.btnJson?.addEventListener("click", () => {
  if (!appState.activeGraph) return;
  el.jsonTa.value = JSON.stringify(appState.activeGraph.schema, null, 2);
  el.jsonErr.textContent = "";
  el.chkRebalance.checked = false;
  el.jsonModal.classList.add("open");
});

el.btnCloseJson.addEventListener("click", () => el.jsonModal.classList.remove("open"));
el.jsonModal.addEventListener("click", (e) => {
  if (e.target === el.jsonModal) el.jsonModal.classList.remove("open");
});

// Conditional Disruptors Popover Toggle
el.btnDisruptors?.addEventListener("click", () => {
  const willOpen = !el.disruptorPopover.classList.contains("open");
  if (willOpen) {
    player.clearSelection();
    el.disruptorPopover.classList.add("open");
    el.btnDisruptors.classList.add("active");
  } else {
    closeDisruptorPopover();
  }
});

// Help Documentation Modal
el.btnHelp.addEventListener("click", () => el.helpModal.classList.add("open"));
el.btnCloseHelp.addEventListener("click", () => el.helpModal.classList.remove("open"));
el.helpModal.addEventListener("click", (e) => {
  if (e.target === el.helpModal) el.helpModal.classList.remove("open");
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    el.helpModal.classList.remove("open");
    el.jsonModal.classList.remove("open");
    closeDisruptorPopover();
  }
});

el.btnSaveJson.addEventListener("click", async () => {
  if (!appState.activeGraph) return;
  try {
    const parsed = JSON.parse(el.jsonTa.value);
    const { graph } = await apiClient.updateGraphSchema(
      appState.activeGraph.id,
      parsed,
      el.chkRebalance.checked
    );
    appState.activeGraph = graph;
    document.title = `${graph.title} · 商业利润网状图`;
    player.setSchema(graph.schema, { preservePos: false, keepExpanded: false });
    updateSumBadge(graph.schema);
    renderDisruptors(graph.schema);
    syncUrl({ push: false });
    await refreshHistory(el.historySearch.value);
    el.jsonModal.classList.remove("open");
    showToast("Schema 已保存到 SQLite 并重绘");
  } catch (err) {
    el.jsonErr.textContent = "保存失败：" + err.message;
  }
});

async function restoreFromUrl() {
  const urlState = readUrlState();
  appState.restoringFromUrl = true;
  appState.showUsage = urlState.usage;
  applyModeUI(urlState.mode);
  applyMetricUI(urlState.metric);
  renderUsageStatus();
  appState.restoringFromUrl = false;

  if (urlState.id) {
    try {
      await loadGraphById(urlState.id, { pushUrl: false, restoreState: urlState });
      return;
    } catch {
      showToast("该版图不存在或已删除", true);
      enterIdleStage({ updateUrl: true });
      return;
    }
  }

  // No ?id in URL: stay on ambient landing animation without auto-selecting latest id
  enterIdleStage({ updateUrl: false });
}

window.addEventListener("popstate", () => {
  restoreFromUrl();
});

// Boot: apply URL state synchronously before first fetch to prevent any UI flash
async function boot() {
  const initialUrlState = readUrlState();
  appState.restoringFromUrl = true;
  appState.showUsage = initialUrlState.usage;
  applyModeUI(initialUrlState.mode);
  applyMetricUI(initialUrlState.metric);
  appState.restoringFromUrl = false;

  if (!initialUrlState.id) {
    enterIdleStage({ updateUrl: false });
  }

  try {
    const health = await apiClient.getHealth();
    appState.aiInfo = health.ai;
    if (health.tokenUsage) {
      appState.totalTokenUsage = health.tokenUsage;
    }
    renderUsageStatus();

    await refreshHistory();
    if (initialUrlState.id) {
      await restoreFromUrl();
    }
  } catch (err) {
    if (appState.showUsage && el.aiStatus) {
      el.aiStatus.hidden = false;
      el.aiStatus.textContent = "后端未连接";
    }
    showToast("初始化失败：" + err.message, true);
  }
}

boot();
