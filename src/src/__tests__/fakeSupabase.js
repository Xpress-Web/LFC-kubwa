// A tiny in-memory stand-in for the Supabase client, used only by tests.
// Rows are stored exactly as Postgres would return them (snake_case).

export function createFake(initial = {}) {
  const tables = JSON.parse(JSON.stringify(initial));
  const inserted = [];
  let session = { access_token: "t", user: { id: "admin-1" } };

  const builder = (table) => {
    const state = { table, filters: [], op: "select", payload: null, single: false, maybe: false };

    const run = async () => {
      const rows = tables[state.table] || [];
      if (state.op === "insert") {
        inserted.push({ table: state.table, row: state.payload });
        const row = { id: `new-${inserted.length}`, created_at: new Date().toISOString(), ...state.payload };
        tables[state.table] = [...rows, row];
        return { data: state.single ? row : [row], error: null };
      }
      if (state.op === "update") {
        const target = rows.find((r) => state.filters.every(([k, v]) => r[k] === v));
        if (!target) return { data: null, error: { message: "not found" } };
        Object.assign(target, state.payload);
        return { data: state.single ? target : [target], error: null };
      }
      if (state.op === "delete") {
        tables[state.table] = rows.filter((r) => !state.filters.every(([k, v]) => r[k] === v));
        return { data: null, error: null };
      }
      if (state.op === "upsert") {
        tables[state.table] = [state.payload];
        return { data: null, error: null };
      }
      const found = rows.filter((r) => state.filters.every(([k, v]) => r[k] === v));
      if (state.maybe || state.single) return { data: found[0] || null, error: null };
      return { data: found, error: null };
    };

    const api = {
      select: () => api,
      order: () => api,
      eq: (k, v) => { state.filters.push([k, v]); return api; },
      insert: (p) => { state.op = "insert"; state.payload = p; return api; },
      update: (p) => { state.op = "update"; state.payload = p; return api; },
      upsert: (p) => { state.op = "upsert"; state.payload = p; return api; },
      delete: () => { state.op = "delete"; return api; },
      single: () => { state.single = true; return api; },
      maybeSingle: () => { state.maybe = true; return api; },
      then: (res, rej) => run().then(res, rej),
    };
    return api;
  };

  const channel = () => {
    const ch = { on: () => ch, subscribe: () => ch };
    return ch;
  };

  const calls = { invoke: [] };
  let invokeResult = { data: { ok: true, found: 3, added: 2 }, error: null };

  const supabase = {
    from: builder,
    functions: {
      invoke: async (name, opts) => {
        calls.invoke.push({ name, opts });
        return invokeResult;
      },
    },
    channel,
    removeChannel: () => {},
    rpc: async () => ({ data: true, error: null }),
    auth: {
      getSession: async () => ({ data: { session } }),
      signOut: async () => { session = null; return {}; },
      updateUser: async () => ({ error: null }),
      signInWithPassword: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
    storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: (p) => ({ data: { publicUrl: `https://x.supabase.co/${p}` } }) }) },
  };

  return { supabase, tables, inserted, calls, setInvokeResult: (r) => { invokeResult = r; } };
}
