async function request(url, options = {}) {
  const resp = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `请求失败 (${resp.status})`);
  }
  return data;
}

export const apiClient = {
  getHealth() {
    return request("/api/health");
  },

  listGraphs(query = "") {
    const qs = query ? `?q=${encodeURIComponent(query)}` : "";
    return request(`/api/graphs${qs}`);
  },

  getGraph(id) {
    return request(`/api/graphs/${encodeURIComponent(id)}`);
  },

  generateGraph(prompt) {
    return request("/api/graphs/generate", {
      method: "POST",
      body: JSON.stringify({ prompt })
    });
  },

  updateGraphSchema(id, schema, autoRebalance = false) {
    return request(`/api/graphs/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ schema, autoRebalance })
    });
  },

  expandNode(graphId, nodeId) {
    return request(`/api/graphs/${encodeURIComponent(graphId)}/nodes/${encodeURIComponent(nodeId)}/expand`, {
      method: "POST"
    });
  },

  deleteGraph(id) {
    return request(`/api/graphs/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
  }
};
