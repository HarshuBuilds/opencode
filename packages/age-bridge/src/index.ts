// AGENTIC_ENGINE_MOD — combined Godot+OpenCode bridge
// Minimal OpenCode plugin proxying age.* commands to AGE backend on http://127.0.0.1:7420

const BACKEND = "http://127.0.0.1:7420"

async function postJson(path: string, body?: unknown) {
  const res = await fetch(`${BACKEND}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
  return res.json()
}

export const commands = {
  "age.create_project": async (payload: unknown) => {
    const res = await fetch("http://127.0.0.1:7420/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return res.json()
  },

  "age.loop_run": async (payload: unknown) => {
    const res = await fetch("http://127.0.0.1:7420/api/loop/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return res.json()
  },

  "age.tool_execute": async (id: string, args?: unknown) => {
    const res = await fetch(`http://127.0.0.1:7420/api/tools/${id}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: args ? JSON.stringify(args) : undefined,
    })
    return res.json()
  },
}

// Fallback helper using /api/tools/:id/execute literal for docs grep
export async function toolExecuteById(id: string, args?: unknown) {
  return postJson(`/api/tools/${id}/execute`, args)
}

export default {
  commands,
}
