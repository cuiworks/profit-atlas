const SVG_NS = "http://www.w3.org/2000/svg";

export const TIER_COLORS = {
  root: "#0F172A",
  winner: "#047857",
  normal: "#1E293B",
  squeezed: "#BE123C",
  child: "#1D4ED8",
  deep: "#6D28D9"
};

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

export function collectSchemaNodeIds(nodes, out = new Set()) {
  if (!Array.isArray(nodes)) return out;
  for (const n of nodes) {
    if (n?.id) out.add(n.id);
    if (Array.isArray(n?.children) && n.children.length) {
      collectSchemaNodeIds(n.children, out);
    }
  }
  return out;
}

export class ProfitNetworkPlayer {
  constructor(svgEl, callbacks = {}) {
    this.svg = svgEl;
    this.callbacks = callbacks;

    this.schema = null;
    this.viewMode = "free"; // free | fixed
    this.metric = "profitShare"; // profitShare | marginPct | unitAmount
    this.selectedId = null;
    this.loadingNodeId = null;
    this.expandedIds = new Set();

    this.nodes = [];
    this.links = [];
    this.cam = { x: 0, y: 0, k: 1 };

    this.dragNode = null;
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };
    this.camStart = { x: 0, y: 0 };
    this.pointerMoved = false;
    this.alpha = 1;
    this.rafId = null;

    this.worldG = null;
    this.orbitG = null;
    this.linksG = null;
    this.labelsG = null;
    this.nodesG = null;

    this._bindGlobalEvents();
  }

  setSchema(schema, { preservePos = false, keepExpanded = false } = {}) {
    this.schema = schema;
    if (!keepExpanded) {
      this.expandedIds.clear();
      this.selectedId = null;
    }
    if (!preservePos) {
      this.cam = { x: 0, y: 0, k: 1 };
    }
    this._buildGraph(preservePos);
    this._notifySelection();
  }

  setLoadingNodeId(nodeId) {
    this.loadingNodeId = nodeId || null;
    if (this.schema) {
      this._buildGraph(true);
    }
  }

  setViewMode(mode) {
    this.viewMode = mode === "fixed" ? "fixed" : "free";
    this.dragNode = null;
    this.isPanning = false;
    this.svg.classList.remove("panning");
    this.svg.classList.toggle("fixed-mode", this.viewMode === "fixed");

    if (this.viewMode === "fixed") {
      this._updateOrbitGuide();
    } else {
      this.alpha = 0.65;
    }
    if (this.orbitG) {
      this.orbitG.style.display = this.viewMode === "fixed" ? "block" : "none";
    }
  }

  setMetric(metric) {
    this.metric = metric;
    if (this.schema) {
      this._buildGraph(true);
    }
  }

  resetLayout() {
    this.cam = { x: 0, y: 0, k: 1 };
    this.selectedId = null;
    this.expandedIds.clear();
    if (this.schema) {
      this._buildGraph(false);
    }
    this._notifySelection();
    if (this.callbacks.onExpandChange) {
      this.callbacks.onExpandChange([]);
    }
  }

  clearSelection() {
    this.selectedId = null;
    this._applySelectionStyles();
    this._notifySelection();
  }

  toggleExpand(nodeId) {
    if (this.expandedIds.has(nodeId)) {
      this.expandedIds.delete(nodeId);
    } else {
      this.expandedIds.add(nodeId);
    }
    this._buildGraph(true);
    this._notifySelection();
    if (this.callbacks.onExpandChange) {
      this.callbacks.onExpandChange(this.getExpandedIds());
    }
  }

  expandNodeId(nodeId) {
    this.expandedIds.add(nodeId);
    this._buildGraph(true);
    this._notifySelection();
    if (this.callbacks.onExpandChange) {
      this.callbacks.onExpandChange(this.getExpandedIds());
    }
  }

  setExpandedIds(ids = []) {
    this.expandedIds = new Set(ids);
    if (this.schema) {
      this._buildGraph(false);
      this._notifySelection();
    }
  }

  getExpandedIds() {
    return Array.from(this.expandedIds);
  }

  selectNodeById(nodeId) {
    const exists = nodeId && this.nodes.some((n) => n.id === nodeId);
    this.selectedId = exists ? nodeId : null;
    this._applySelectionStyles();
    this._notifySelection();
  }

  getSelectedNode() {
    return this.nodes.find((n) => n.id === this.selectedId) || null;
  }

  isExpanded(nodeId) {
    return this.expandedIds.has(nodeId);
  }

  _totalUnitPool() {
    if (!this.schema?.nodes?.length) return 1;
    const sum = this.schema.nodes.reduce((acc, item) => acc + Math.max(0, Number(item.unitAmount || 0)), 0);
    return sum > 0 ? sum : this.schema.trigger?.unitPrice || 1;
  }

  _nodeColor(n) {
    if (n.isRoot) return TIER_COLORS.root;
    if (n.depth >= 3) return TIER_COLORS.deep;
    if (n.depth === 2) return TIER_COLORS.child;
    return TIER_COLORS[n.tier] || TIER_COLORS.normal;
  }

  _nodeRadius(n) {
    if (n.isRoot) return 52;
    if (n.depth >= 3) return Math.max(26, Math.min(34, 25 + (n.profitShare || 0) * 0.55));
    if (n.depth === 2) return Math.max(30, Math.min(39, 28 + (n.profitShare || 0) * 0.65));

    // Scale main nodes smoothly even when 7~10 nodes are present
    const countFactor = (this.schema?.nodes?.length || 6) >= 8 ? 0.9 : 1;
    let val = n.profitShare || 0;
    if (this.metric === "marginPct") {
      val = (n.marginPct || 0) * 0.45;
    } else if (this.metric === "unitAmount") {
      val = (Math.max(0, Number(n.unitAmount || 0)) / this._totalUnitPool()) * 100;
    }
    return Math.round(Math.max(35, Math.min(56, (33 + val * 0.82) * countFactor)));
  }

  _metricDisplay(n) {
    if (!this.schema) return "";
    const cur = this.schema.trigger.currency || "¥";
    if (n.isRoot) return `${cur}${Number(this.schema.trigger.unitPrice || 0).toFixed(2)}`;
    if (this.metric === "profitShare") return `${n.profitShare ?? 0}%`;
    if (this.metric === "marginPct") return `${n.marginPct ?? 0}%`;
    const amt = Number(n.unitAmount || 0);
    return amt > 0 ? `${cur}${amt.toFixed(2)}` : "衍生";
  }

  _ringFraction(n) {
    if (n.isRoot) return 1;
    if (this.metric === "profitShare") return Math.min(1, Math.max(0, (n.profitShare || 0) / 100));
    if (this.metric === "marginPct") return Math.min(1, Math.max(0, (n.marginPct || 0) / 100));
    return Math.min(1, Math.max(0, Math.max(0, Number(n.unitAmount || 0)) / this._totalUnitPool()));
  }

  _computeFixedTargets() {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2 + 12;
    const maxVisibleDepth = this.nodes.reduce((m, n) => Math.max(m, n.depth || 0), 1);

    const maxR = Math.min(window.innerWidth * 0.45, window.innerHeight * 0.43);
    const depthScale = maxVisibleDepth >= 3 ? 0.64 : maxVisibleDepth === 2 ? 0.76 : 0.92;
    const primaryRx = Math.min(window.innerWidth * 0.33, maxR * depthScale * (window.innerWidth > window.innerHeight ? 1.12 : 0.96));
    const primaryRy = Math.min(window.innerHeight * 0.31, maxR * depthScale * 0.88);

    const primaryNodes = this.nodes.filter((n) => n.depth === 1);
    const angleMap = new Map();
    const byId = new Map(this.nodes.map((n) => [n.id, n]));

    this.nodes.forEach((n) => {
      if (n.isRoot) {
        n.tx = cx;
        n.ty = cy;
      }
    });

    primaryNodes.forEach((n, idx) => {
      const angle = (idx / Math.max(1, primaryNodes.length)) * Math.PI * 2 - Math.PI / 2;
      angleMap.set(n.id, angle);
      n.tx = cx + Math.cos(angle) * primaryRx;
      n.ty = cy + Math.sin(angle) * primaryRy;
    });

    // Place recursive descendants level by level outward along parent radial vector
    for (let d = 2; d <= maxVisibleDepth; d++) {
      const childrenByParent = new Map();
      this.nodes
        .filter((n) => n.depth === d)
        .forEach((ch) => {
          if (!childrenByParent.has(ch.parentId)) childrenByParent.set(ch.parentId, []);
          childrenByParent.get(ch.parentId).push(ch);
        });

      const stepDist = d === 2 ? Math.max(100, Math.min(126, maxR * 0.38)) : Math.max(82, Math.min(104, maxR * 0.30));

      childrenByParent.forEach((list, parentId) => {
        const parent = byId.get(parentId);
        if (!parent) return;
        const baseAngle = angleMap.get(parentId) ?? Math.atan2(parent.ty - cy, parent.tx - cx);
        const spreadArc = d === 2 ? 1.15 : 0.95;
        const stepAngle = Math.min(0.58, spreadArc / Math.max(1, list.length));

        list.forEach((ch, idx) => {
          const offset = (idx - (list.length - 1) / 2) * stepAngle;
          const a = baseAngle + offset;
          angleMap.set(ch.id, a);
          ch.tx = Math.max(46, Math.min(window.innerWidth - 46, parent.tx + Math.cos(a) * stepDist));
          ch.ty = Math.max(82, Math.min(window.innerHeight - 66, parent.ty + Math.sin(a) * stepDist));
        });
      });
    }

    // Gentle non-overlap relaxation among child targets (depth >= 2)
    const childNodes = this.nodes.filter((n) => n.depth >= 2);
    for (let iter = 0; iter < 12; iter++) {
      for (let i = 0; i < childNodes.length; i++) {
        for (let j = i + 1; j < childNodes.length; j++) {
          const a = childNodes[i], b = childNodes[j];
          const dx = b.tx - a.tx;
          const dy = b.ty - a.ty;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minGap = this._nodeRadius(a) + this._nodeRadius(b) + 18;
          if (dist < minGap) {
            const push = (minGap - dist) * 0.35;
            const px = (dx / dist) * push;
            const py = (dy / dist) * push;
            a.tx = Math.max(46, Math.min(window.innerWidth - 46, a.tx - px));
            a.ty = Math.max(82, Math.min(window.innerHeight - 66, a.ty - py));
            b.tx = Math.max(46, Math.min(window.innerWidth - 46, b.tx + px));
            b.ty = Math.max(82, Math.min(window.innerHeight - 66, b.ty + py));
          }
        }
      }
    }

    return { cx, cy, primaryRx, primaryRy };
  }

  _updateOrbitGuide() {
    const geom = this._computeFixedTargets();
    if (this.orbitG && this.orbitG.firstChild) {
      this.orbitG.firstChild.setAttribute("cx", geom.cx);
      this.orbitG.firstChild.setAttribute("cy", geom.cy);
      this.orbitG.firstChild.setAttribute("rx", geom.primaryRx);
      this.orbitG.firstChild.setAttribute("ry", geom.primaryRy);
    }
  }

  _buildGraph(preservePos) {
    const s = this.schema;
    if (!s) return;
    const oldMap = new Map(this.nodes.map((n) => [n.id, n]));
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    const nextNodes = [];
    const rootOld = oldMap.get(s.trigger.id);
    nextNodes.push({
      id: s.trigger.id,
      label: s.trigger.label,
      isRoot: true,
      isChild: false,
      depth: 0,
      lineage: [],
      tier: "root",
      x: preservePos && rootOld ? rootOld.x : cx,
      y: preservePos && rootOld ? rootOld.y : cy,
      vx: 0,
      vy: 0
    });

    const addChildrenRecursive = (parentRuntime, rawChildren, parentAngle, depth, lineage) => {
      if (!Array.isArray(rawChildren) || !rawChildren.length) return;
      rawChildren.forEach((ch, cIdx) => {
        const prevCh = oldMap.get(ch.id);
        const spread = (cIdx - (rawChildren.length - 1) / 2) * 0.55;
        const ca = parentAngle + spread;
        const dist = depth === 2 ? 115 : 96;
        const childNode = {
          ...ch,
          parentId: parentRuntime.id,
          isRoot: false,
          isChild: true,
          depth,
          lineage,
          x: preservePos && prevCh ? prevCh.x : parentRuntime.x + Math.cos(ca) * dist,
          y: preservePos && prevCh ? prevCh.y : parentRuntime.y + Math.sin(ca) * dist,
          vx: 0,
          vy: 0
        };
        nextNodes.push(childNode);

        if (this.expandedIds.has(ch.id) && Array.isArray(ch.children) && ch.children.length) {
          addChildrenRecursive(childNode, ch.children, ca, depth + 1, [...lineage, ch.label]);
        }
      });
    };

    const count = s.nodes.length;
    s.nodes.forEach((raw, idx) => {
      const prev = oldMap.get(raw.id);
      const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
      const dist = Math.min(window.innerWidth, window.innerHeight) * 0.31;
      const node = {
        ...raw,
        isRoot: false,
        isChild: false,
        depth: 1,
        lineage: [],
        x: preservePos && prev ? prev.x : cx + Math.cos(angle) * dist,
        y: preservePos && prev ? prev.y : cy + Math.sin(angle) * dist,
        vx: 0,
        vy: 0
      };
      nextNodes.push(node);

      if (this.expandedIds.has(raw.id) && Array.isArray(raw.children) && raw.children.length) {
        addChildrenRecursive(node, raw.children, angle, 2, [raw.label]);
      }
    });

    const nodeById = new Map(nextNodes.map((n) => [n.id, n]));
    const nextLinks = [];
    s.links.forEach((l) => {
      const src = nodeById.get(l.source);
      const tgt = nodeById.get(l.target);
      if (src && tgt) {
        nextLinks.push({ source: src, target: tgt, label: l.label || "", isChild: false, depth: 1 });
      }
    });

    nextNodes.forEach((n) => {
      if (n.isChild && nodeById.has(n.parentId)) {
        nextLinks.push({
          source: nodeById.get(n.parentId),
          target: n,
          label: "",
          isChild: true,
          depth: n.depth
        });
      }
    });

    this.nodes = nextNodes;
    this.links = nextLinks;
    this.alpha = 0.85;

    this._computeFixedTargets();
    if (this.viewMode === "fixed" && !preservePos) {
      this.nodes.forEach((n) => {
        n.x = n.tx;
        n.y = n.ty;
      });
    }

    this._mountDom();
    this._startSimulation();
  }

  _mountDom() {
    this.svg.innerHTML = "";
    const defs = createSvgEl("defs");

    const marker = createSvgEl("marker", {
      id: "arrow", viewBox: "0 0 10 10", refX: "9", refY: "5",
      markerWidth: "5.5", markerHeight: "5.5", orient: "auto-start-reverse"
    });
    marker.appendChild(createSvgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: "#94A3B8" }));
    defs.appendChild(marker);

    const markerActive = createSvgEl("marker", {
      id: "arrow-active", viewBox: "0 0 10 10", refX: "9", refY: "5",
      markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse"
    });
    markerActive.appendChild(createSvgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: "#0F172A" }));
    defs.appendChild(markerActive);
    this.svg.appendChild(defs);

    this.worldG = createSvgEl("g");
    this.orbitG = createSvgEl("g", { style: "pointer-events:none;" });
    this.linksG = createSvgEl("g");
    this.labelsG = createSvgEl("g");
    this.nodesG = createSvgEl("g");

    this.worldG.appendChild(this.orbitG);
    this.worldG.appendChild(this.linksG);
    this.worldG.appendChild(this.labelsG);
    this.worldG.appendChild(this.nodesG);
    this.svg.appendChild(this.worldG);

    const geom = this._computeFixedTargets();
    this.orbitG.appendChild(createSvgEl("ellipse", {
      cx: geom.cx, cy: geom.cy, rx: geom.primaryRx, ry: geom.primaryRy,
      fill: "none", stroke: "#CBD5E1", "stroke-width": 1.2, "stroke-dasharray": "5 6", opacity: 0.75
    }));
    this.orbitG.style.display = this.viewMode === "fixed" ? "block" : "none";

    // Links
    this.links.forEach((l) => {
      const cls = l.isChild
        ? l.depth >= 3
          ? "link-line child-link deep-link"
          : "link-line child-link"
        : "link-line";
      const line = createSvgEl("line", {
        class: cls,
        "stroke-width": l.isChild ? 1.4 : 1.75,
        "marker-end": l.isChild ? "" : "url(#arrow)"
      });
      this.linksG.appendChild(line);
      l._lineEl = line;

      if (l.label) {
        const lg = createSvgEl("g", { class: "link-label-g" });
        const width = Math.max(52, l.label.length * 12 + 16);
        const rect = createSvgEl("rect", {
          rx: 9, ry: 9, height: 20, width,
          fill: "#FFFFFF", stroke: "#CBD5E1", "stroke-width": 1
        });
        const txt = createSvgEl("text", {
          "text-anchor": "middle", "dominant-baseline": "central",
          "font-size": 11.5, "font-weight": 600, fill: "#334155"
        });
        txt.textContent = l.label;
        lg.appendChild(rect);
        lg.appendChild(txt);
        this.labelsG.appendChild(lg);
        l._labelG = lg;
        l._labelW = width;
      }
    });

    // Nodes
    this.nodes.forEach((n) => {
      const r = this._nodeRadius(n);
      const color = this._nodeColor(n);
      const g = createSvgEl("g", { class: "node-g", "data-id": n.id });

      if (n.isRoot) {
        g.appendChild(createSvgEl("circle", {
          r: r + 8, fill: "none", stroke: "#0F172A", "stroke-opacity": 0.14, "stroke-width": 1.5, "stroke-dasharray": "4 4"
        }));
      }

      const disk = createSvgEl("circle", {
        r,
        fill: n.isRoot ? "#0F172A" : "#FFFFFF",
        stroke: n.isRoot ? "#0F172A" : "#E2E8F0",
        "stroke-width": n.isRoot ? 2 : 1.5,
        filter: "drop-shadow(0 4px 12px rgba(15,23,42,0.08))"
      });
      g.appendChild(disk);
      n._diskEl = disk;

      if (!n.isRoot) {
        const ringR = r - 4;
        const circ = 2 * Math.PI * ringR;
        g.appendChild(createSvgEl("circle", {
          r: ringR, fill: "none", stroke: "#F1F5F9", "stroke-width": n.depth >= 2 ? 3.5 : 4.5
        }));
        g.appendChild(createSvgEl("circle", {
          r: ringR, fill: "none", stroke: color, "stroke-width": n.depth >= 2 ? 3.5 : 4.5,
          "stroke-linecap": "round",
          "stroke-dasharray": `${(circ * this._ringFraction(n)).toFixed(2)} ${circ.toFixed(2)}`,
          transform: "rotate(-90)"
        }));
      }

      const valText = createSvgEl("text", {
        y: n.isRoot ? -8 : -6,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": n.isRoot ? 16 : n.depth >= 3 ? 12 : n.depth === 2 ? 13 : 16.5,
        "font-weight": 700,
        fill: n.isRoot ? "#FFFFFF" : color,
        style: "font-variant-numeric: tabular-nums; pointer-events:none;"
      });
      valText.textContent = this._metricDisplay(n);
      g.appendChild(valText);

      const nameText = createSvgEl("text", {
        y: n.depth >= 3 ? 11 : 13,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": n.depth >= 3 ? 10.5 : n.depth === 2 ? 11.5 : 12,
        "font-weight": 600,
        fill: n.isRoot ? "#E2E8F0" : "#0F172A",
        style: "pointer-events:none;"
      });
      const maxChars = n.depth >= 3 ? 5 : 7;
      nameText.textContent = n.label.length > maxChars ? n.label.slice(0, maxChars - 1) + "…" : n.label;
      g.appendChild(nameText);

      // Multi-level drill-down "+" / "−" badge on EVERY non-root node up to depth 5!
      if (!n.isRoot && n.depth < 6) {
        const hasChildren = Array.isArray(n.children) && n.children.length > 0;
        const isExp = this.expandedIds.has(n.id) && hasChildren;
        const isLoading = this.loadingNodeId === n.id;
        const badgeR = n.depth >= 2 ? 8 : 9;
        const badgeG = createSvgEl("g", {
          transform: `translate(${r * 0.72}, ${r * 0.72})`,
          style: "cursor:pointer;"
        });
        badgeG.appendChild(createSvgEl("circle", {
          r: badgeR,
          fill: isLoading ? "#0F172A" : isExp ? color : "#FFFFFF",
          stroke: isLoading ? "#0F172A" : isExp ? color : "#CBD5E1",
          "stroke-width": 1.2
        }));
        const bt = createSvgEl("text", {
          "text-anchor": "middle", "dominant-baseline": "central",
          "font-size": n.depth >= 2 ? 10 : 11, "font-weight": 700,
          fill: isLoading || isExp ? "#FFFFFF" : "#475569",
          style: "pointer-events:none;"
        });
        bt.textContent = isLoading ? "…" : isExp ? "−" : "+";
        badgeG.appendChild(bt);
        badgeG.addEventListener("mousedown", (e) => {
          e.stopPropagation();
          if (isLoading) return;
          if (hasChildren) {
            this.toggleExpand(n.id);
          } else if (this.callbacks.onRequestAiExpand) {
            this.callbacks.onRequestAiExpand(n);
          }
        });
        g.appendChild(badgeG);
      }

      g.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        if (this.viewMode === "fixed") {
          this.selectedId = this.selectedId === n.id ? null : n.id;
          this._applySelectionStyles();
          this._notifySelection();
          return;
        }
        this.dragNode = n;
        this.pointerMoved = false;
        n.fx = n.x;
        n.fy = n.y;
        this.alpha = Math.max(this.alpha, 0.35);
      });

      g.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        if (!n.isRoot && n.depth < 6) {
          if (n.children?.length) this.toggleExpand(n.id);
          else if (this.callbacks.onRequestAiExpand) this.callbacks.onRequestAiExpand(n);
        }
      });

      this.nodesG.appendChild(g);
      n._gEl = g;
    });

    this._applySelectionStyles();
    this._renderPositions();
  }

  _applySelectionStyles() {
    const sel = this.selectedId;
    const neighborIds = new Set();
    if (sel) {
      neighborIds.add(sel);
      this.links.forEach((l) => {
        if (l.source.id === sel) neighborIds.add(l.target.id);
        if (l.target.id === sel) neighborIds.add(l.source.id);
      });
    }

    this.nodes.forEach((n) => {
      const dimmed = sel && !neighborIds.has(n.id);
      n._gEl.classList.toggle("dimmed", Boolean(dimmed));
      if (!n.isRoot && n._diskEl) {
        n._diskEl.setAttribute("stroke", n.id === sel ? "#0F172A" : "#E2E8F0");
        n._diskEl.setAttribute("stroke-width", n.id === sel ? 2.5 : 1.5);
      }
    });

    this.links.forEach((l) => {
      const isAct = sel && (l.source.id === sel || l.target.id === sel);
      const isDim = sel && !isAct;
      l._lineEl.classList.toggle("active", Boolean(isAct));
      l._lineEl.classList.toggle("dimmed", Boolean(isDim));
      if (!l.isChild) {
        l._lineEl.setAttribute("marker-end", isAct ? "url(#arrow-active)" : "url(#arrow)");
      }
      if (l._labelG) l._labelG.classList.toggle("dimmed", Boolean(isDim));
    });
  }

  _tickPhysics() {
    if (this.viewMode === "fixed") {
      this.cam.x += (0 - this.cam.x) * 0.22;
      this.cam.y += (0 - this.cam.y) * 0.22;
      this.cam.k += (1 - this.cam.k) * 0.22;
      if (Math.abs(this.cam.x) < 0.2) this.cam.x = 0;
      if (Math.abs(this.cam.y) < 0.2) this.cam.y = 0;
      if (Math.abs(this.cam.k - 1) < 0.002) this.cam.k = 1;

      this.nodes.forEach((n) => {
        n.vx = 0;
        n.vy = 0;
        const dx = (n.tx ?? n.x) - n.x;
        const dy = (n.ty ?? n.y) - n.y;
        if (Math.hypot(dx, dy) < 0.35) {
          n.x = n.tx ?? n.x;
          n.y = n.ty ?? n.y;
        } else {
          n.x += dx * 0.2;
          n.y += dy * 0.2;
        }
      });
      return;
    }

    const nodes = this.nodes;
    const links = this.links;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minGap = this._nodeRadius(a) + this._nodeRadius(b) + (a.isChild || b.isChild ? 36 : 52);
        const repulse = 4400 / (dist * dist);
        const fx = (dx / dist) * repulse;
        const fy = (dy / dist) * repulse;
        a.vx -= fx; a.vy -= fy;
        b.vx += fx; b.vy += fy;

        if (dist < minGap) {
          const push = (minGap - dist) * 0.14;
          const px = (dx / dist) * push;
          const py = (dy / dist) * push;
          a.vx -= px; a.vy -= py;
          b.vx += px; b.vy += py;
        }
      }
    }

    links.forEach((l) => {
      const a = l.source, b = l.target;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const targetLen = l.depth >= 3 ? 102 : l.isChild ? 122 : 220;
      const k = l.isChild ? 0.05 : 0.025;
      const f = (dist - targetLen) * k;
      const fx = (dx / dist) * f;
      const fy = (dy / dist) * f;
      a.vx += fx; a.vy += fy;
      b.vx -= fx; b.vy -= fy;
    });

    nodes.forEach((n) => {
      const pull = n.isRoot ? 0.05 : n.isChild ? 0.003 : 0.008;
      n.vx += (cx - n.x) * pull;
      n.vy += (cy - n.y) * pull;

      if (n.fx !== undefined && n.fy !== undefined) {
        n.x = n.fx; n.y = n.fy;
        n.vx = 0; n.vy = 0;
      } else {
        n.vx *= 0.78;
        n.vy *= 0.78;
        n.x += n.vx * this.alpha;
        n.y += n.vy * this.alpha;
      }
    });

    this.alpha = Math.max(0.015, this.alpha * 0.985);
  }

  _renderPositions() {
    if (!this.worldG) return;
    this.worldG.setAttribute("transform", `translate(${this.cam.x}, ${this.cam.y}) scale(${this.cam.k})`);

    this.links.forEach((l) => {
      const a = l.source, b = l.target;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const rA = this._nodeRadius(a) + 3;
      const rB = this._nodeRadius(b) + (l.isChild ? 3 : 8);
      const x1 = a.x + (dx / dist) * rA;
      const y1 = a.y + (dy / dist) * rA;
      const x2 = b.x - (dx / dist) * rB;
      const y2 = b.y - (dy / dist) * rB;

      l._lineEl.setAttribute("x1", x1);
      l._lineEl.setAttribute("y1", y1);
      l._lineEl.setAttribute("x2", x2);
      l._lineEl.setAttribute("y2", y2);

      if (l._labelG) {
        const mx = Math.round((x1 + x2) / 2);
        const my = Math.round((y1 + y2) / 2);
        l._labelG.setAttribute("transform", `translate(${mx}, ${my})`);
        const rect = l._labelG.firstChild;
        rect.setAttribute("x", -l._labelW / 2);
        rect.setAttribute("y", -10);
      }
    });

    const snapPx = this.viewMode === "fixed" || this.alpha <= 0.04;
    this.nodes.forEach((n) => {
      const nx = snapPx ? Math.round(n.x) : n.x;
      const ny = snapPx ? Math.round(n.y) : n.y;
      n._gEl.setAttribute("transform", `translate(${nx}, ${ny})`);
    });
  }

  _startSimulation() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const loop = () => {
      this._tickPhysics();
      this._renderPositions();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  _screenToWorld(clientX, clientY) {
    return {
      x: (clientX - this.cam.x) / this.cam.k,
      y: (clientY - this.cam.y) / this.cam.k
    };
  }

  _notifySelection() {
    if (this.callbacks.onSelectNode) {
      this.callbacks.onSelectNode(this.getSelectedNode());
    }
  }

  _bindGlobalEvents() {
    this.svg.addEventListener("mousedown", (e) => {
      if (this.viewMode === "fixed") {
        this.clearSelection();
        return;
      }
      if (this.dragNode) return;
      this.isPanning = true;
      this.pointerMoved = false;
      this.svg.classList.add("panning");
      this.panStart = { x: e.clientX, y: e.clientY };
      this.camStart = { x: this.cam.x, y: this.cam.y };
    });

    window.addEventListener("mousemove", (e) => {
      if (this.dragNode) {
        this.pointerMoved = true;
        const p = this._screenToWorld(e.clientX, e.clientY);
        this.dragNode.fx = p.x;
        this.dragNode.fy = p.y;
        this.alpha = Math.max(this.alpha, 0.35);
      } else if (this.isPanning) {
        const dx = e.clientX - this.panStart.x;
        const dy = e.clientY - this.panStart.y;
        if (Math.hypot(dx, dy) > 3) this.pointerMoved = true;
        this.cam.x = this.camStart.x + dx;
        this.cam.y = this.camStart.y + dy;
      }
    });

    window.addEventListener("mouseup", () => {
      if (this.dragNode) {
        const clicked = this.dragNode;
        delete clicked.fx;
        delete clicked.fy;
        this.dragNode = null;
        if (!this.pointerMoved) {
          this.selectedId = this.selectedId === clicked.id ? null : clicked.id;
          this._applySelectionStyles();
          this._notifySelection();
        }
      } else if (this.isPanning) {
        this.isPanning = false;
        this.svg.classList.remove("panning");
        if (!this.pointerMoved) {
          this.clearSelection();
        }
      }
    });

    this.svg.addEventListener(
      "wheel",
      (e) => {
        if (this.viewMode === "fixed") return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.08 : 0.92;
        const nextK = Math.min(2.2, Math.max(0.45, this.cam.k * factor));
        const mx = e.clientX;
        const my = e.clientY;
        this.cam.x = mx - ((mx - this.cam.x) / this.cam.k) * nextK;
        this.cam.y = my - ((my - this.cam.y) / this.cam.k) * nextK;
        this.cam.k = nextK;
      },
      { passive: false }
    );

    window.addEventListener("resize", () => {
      if (this.viewMode === "fixed") {
        this._updateOrbitGuide();
      } else {
        this.alpha = Math.max(this.alpha, 0.3);
      }
    });
  }
}
