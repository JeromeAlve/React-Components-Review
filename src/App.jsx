// ─────────────────────────────────────────────────────────────────────────────
// Named imports from React. We only pull in what we need.
// React 17+ doesn't require `import React from 'react'` anymore because of the
// new JSX transform — the compiler handles it automatically.
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// ╔═══════════════════════════════════════════════════════════════════════════╗
// ║           BASETWO.AI — REACT INTERVIEW PREP (FULLY ANNOTATED)            ║
// ║  Manufacturing AI Platform | 1-Hour Frontend Coding Interview Templates   ║
// ╚═══════════════════════════════════════════════════════════════════════════╝
//
// LIKELY COMPONENT TYPES FOR THIS ROLE:
//   1. Data Table — sorting, filtering, pagination, row selection
//   2. Real-time Dashboard — polling, live metric cards
//   3. Multi-step Form — validation, step navigation
//   4. Autocomplete / Typeahead — debounce, keyboard nav
//   5. Drag-and-drop Pipeline Builder — HTML5 drag API
//
// HOW TO USE THIS FILE:
//   Read every comment. The goal isn't just to copy the code —
//   it's to understand WHY each pattern exists so you can explain
//   it out loud during the interview.
// ─────────────────────────────────────────────────────────────────────────────


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌TEMPLATE 1: DATA TABLE
// ▌Most common interview component. Demonstrates:
// ▌  • useState for multiple pieces of UI state
// ▌  • useMemo for expensive derived computations
// ▌  • useEffect to sync side-effects (reset page on filter)
// ▌  • Set data structure for O(1) membership checks
// ▌  • Controlled inputs, accessibility attributes
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Array.from({ length: 50 }, callback) — creates an array of 50 items.
// The callback receives (currentValue, index). We ignore the value with `_`
// (underscore is a JS convention meaning "I don't care about this argument").
const MOCK_DATA = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,

  // Template literal (backtick string): embeds expressions with ${}
  // String.fromCharCode(65) = 'A', 66 = 'B', etc.
  // i % 8 cycles through 0-7, giving us letters A-H
  // Math.floor(i / 8) gives us a "group number" 0,1,2,...
  machine: `Machine ${String.fromCharCode(65 + (i % 8))}-${Math.floor(i / 8) + 1}`,

  // Array indexing with modulo: cycles through the 4 statuses forever
  status: ["Running", "Idle", "Error", "Maintenance"][i % 4],

  // Math.random() gives a float in [0, 1). Multiply to scale, add to set minimum.
  // Math.round() turns 72.6 into 73
  efficiency: Math.round(60 + Math.random() * 40),
  output: Math.round(100 + Math.random() * 900),

  // Date.now() = current timestamp in ms. Subtract random ms to fake past times.
  // .toISOString() = "2024-01-15T10:30:00.000Z" format
  lastUpdated: new Date(Date.now() - Math.random() * 86400000).toISOString(),
}));

function DataTable() {
  // ── useState ────────────────────────────────────────────────────────────
  // useState(initialValue) returns [currentValue, setterFunction]
  // Calling the setter triggers a re-render with the new value.
  // We use array destructuring to name them: const [value, setValue]

  const [data] = useState(MOCK_DATA);
  // Note: no setter here — we never change `data` directly.
  // In real life this would come from an API call.

  const [search, setSearch] = useState("");         // empty string by default
  const [sortKey, setSortKey] = useState("id");     // which column to sort by
  const [sortDir, setSortDir] = useState("asc");    // "asc" or "desc"
  const [page, setPage] = useState(1);              // current page (1-indexed)
  const [selectedIds, setSelectedIds] = useState(new Set()); // Set = no duplicates
  const PAGE_SIZE = 10; // rows per page — a plain const, not state (never changes)

  // ── useMemo ─────────────────────────────────────────────────────────────
  // useMemo(fn, [deps]) — runs fn and CACHES the result.
  // Only re-runs when something in the deps array changes.
  // Without useMemo, these computations would run on EVERY render,
  // even when unrelated state (like selectedIds) changes.

  const filtered = useMemo(
    () =>
      // Array.filter() returns a NEW array containing only items where callback = true
      data.filter(
        (row) =>
          // .toLowerCase() for case-insensitive matching
          // .includes(str) checks if the string contains the substring
          row.machine.toLowerCase().includes(search.toLowerCase()) ||
          row.status.toLowerCase().includes(search.toLowerCase())
      ),
    [data, search] // only recompute if data or search changes
  );

  const sorted = useMemo(() => {
    // IMPORTANT: [...filtered] uses the SPREAD OPERATOR to make a SHALLOW COPY.
    // Why? Because Array.sort() mutates (modifies) the array IN PLACE.
    // Mutating state or derived state directly causes React bugs.
    // Spread syntax: [...arr] copies all elements into a new array.
    // Also works on objects: { ...obj } copies all key-value pairs.
    return [...filtered].sort((a, b) => {
      // Bracket notation: a[sortKey] — accesses a property using a variable name.
      // Same as a.machine, a.status, etc., but dynamic (the key is a variable).
      const av = a[sortKey];
      const bv = b[sortKey];

      // typeof checks the runtime type: "string", "number", "boolean", etc.
      // localeCompare() compares strings alphabetically, returns -1, 0, or 1
      // For numbers: a - b gives negative (a<b), 0 (equal), or positive (a>b)
      // sort() expects: negative = a first, positive = b first, 0 = equal
      const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;

      // Ternary operator: condition ? valueIfTrue : valueIfFalse
      // Negating cmp (-cmp) reverses the sort order
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  // ── useEffect ───────────────────────────────────────────────────────────
  // useEffect(fn, [deps]) runs the function AFTER render when deps change.
  // This keeps page in sync with search — when user types, go back to page 1.
  // Empty deps [] = run once on mount. No deps array = run every render.
  useEffect(() => {
    setPage(1);
  }, [search]); // runs whenever `search` changes

  // Slice the sorted array to get just the current page's rows.
  // slice(start, end) — end is exclusive.
  // Page 1: slice(0, 10), Page 2: slice(10, 20), etc.
  const pageData = useMemo(
    () => sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sorted, page]
  );

  // Math.ceil rounds UP: 11 items / 10 per page = ceil(1.1) = 2 pages
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  // ── Event Handlers ──────────────────────────────────────────────────────

  const handleSort = (key) => {
    if (key === sortKey) {
      // Toggle direction if clicking the same column.
      // Functional update: setSortDir(prev => newValue) — use this form when
      // the new state depends on the previous state. Avoids stale closure bugs.
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      // New column clicked — set it and default to ascending
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const toggleRow = (id) =>
    // Functional update form — always use this when new state depends on old state
    setSelectedIds((prev) => {
      // Set is immutable-by-convention in React — always make a new one
      // new Set(prev) copies all existing members into a fresh Set
      const next = new Set(prev);

      // Ternary used as a statement (not just an expression):
      next.has(id) ? next.delete(id) : next.add(id);
      return next; // React sees a new object reference -> triggers re-render
    });

  const toggleAll = () =>
    setSelectedIds(
      // If all current-page rows are selected, deselect all; otherwise select all
      selectedIds.size === pageData.length
        ? new Set() // empty Set
        // .map() transforms each item: here we extract just the id
        // new Set([...]) from an array creates a Set of those values
        : new Set(pageData.map((r) => r.id))
    );

  // Object literal used as a lookup table (like a mini dictionary).
  // Faster and cleaner than a switch or if/else chain.
  // statusColor["Running"] returns "#22c55e"
  const statusColor = {
    Running: "#22c55e",    // green
    Idle: "#f59e0b",       // amber
    Error: "#ef4444",      // red
    Maintenance: "#6366f1" // indigo
  };

  // Array of column config objects. Centralizing this makes the table
  // easy to extend — add a column by adding one object here.
  const cols = [
    { key: "machine", label: "Machine" },
    { key: "status", label: "Status" },
    { key: "efficiency", label: "Efficiency %" },
    { key: "output", label: "Output (units)" },
    { key: "lastUpdated", label: "Last Updated" },
  ];

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", minHeight: "100vh", color: "#e2e8f0" }}>
      <h2 style={{ color: "#38bdf8", marginBottom: 16, fontSize: 20 }}>Machine Monitoring — Data Table</h2>

      {/*
        CONTROLLED INPUT:
        value={search} makes React own the input — the DOM never diverges from state.
        onChange fires on every keystroke; e.target.value is the new string.
        aria-label gives screen readers a description (no visible label here).
      */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search machines..."
        style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#e2e8f0", marginBottom: 16, width: 280, fontSize: 14 }}
        aria-label="Search machines"
      />

      {/*
        SHORT-CIRCUIT RENDERING: condition && <JSX />
        If condition is falsy, React renders nothing. If truthy, renders the JSX.
        Here: only show "X selected" text when something is selected.
      */}
      <div style={{ color: "#64748b", fontSize: 12, marginBottom: 8 }}>
        {selectedIds.size > 0 && `${selectedIds.size} selected · `}
        {sorted.length} results
      </div>

      {/*
        role="grid" — ARIA landmark so screen readers know this is a data grid.
        Semantic HTML + ARIA roles = accessibility. Always add these.
      */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }} role="grid">
        <thead>
          <tr style={{ background: "#1e293b", borderBottom: "1px solid #334155" }}>
            <th style={{ padding: "10px 12px", textAlign: "left" }}>
              {/*
                "Select all" checkbox:
                checked = true only when ALL page rows are selected AND there's at least one row.
                The && short-circuit prevents "all selected" when page is empty.
              */}
              <input
                type="checkbox"
                checked={selectedIds.size === pageData.length && pageData.length > 0}
                onChange={toggleAll}
                aria-label="Select all"
              />
            </th>

            {/*
              .map() over the cols array to render a <th> for each column.
              key prop: React needs a unique, stable key to efficiently
              reconcile (diff) the list. Use IDs or unique strings, never
              array index when order can change.
            */}
            {cols.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col.key)}
                style={{
                  padding: "10px 12px",
                  textAlign: "left",
                  cursor: "pointer",
                  userSelect: "none", // prevents text highlight on click
                  color: sortKey === col.key ? "#38bdf8" : "#94a3b8"
                }}
                // aria-sort tells screen readers which column is sorted and how
                aria-sort={sortKey === col.key ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
              >
                {col.label} {sortKey === col.key ? (sortDir === "asc" ? "up" : "down") : "--"}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {pageData.map((row) => (
            <tr
              key={row.id} // stable unique ID — never use index here
              onClick={() => toggleRow(row.id)}
              style={{
                borderBottom: "1px solid #1e293b",
                // .has() on a Set: O(1) lookup vs O(n) Array.includes()
                background: selectedIds.has(row.id) ? "#1e3a5f" : "transparent",
                cursor: "pointer",
                transition: "background 0.15s", // CSS transition for smooth color change
              }}
            >
              <td style={{ padding: "10px 12px" }}>
                <input
                  type="checkbox"
                  checked={selectedIds.has(row.id)}
                  onChange={() => toggleRow(row.id)}
                  // e.stopPropagation() prevents the click from bubbling up
                  // to the <tr>'s onClick, which would double-toggle.
                  // Event bubbling: events travel up the DOM tree by default.
                  onClick={(e) => e.stopPropagation()}
                />
              </td>
              <td style={{ padding: "10px 12px" }}>{row.machine}</td>
              <td style={{ padding: "10px 12px" }}>
                {/*
                  Bracket notation lookup: statusColor[row.status]
                  e.g. if row.status = "Error", returns "#ef4444"
                */}
                <span style={{ color: statusColor[row.status], fontWeight: 600 }}>● {row.status}</span>
              </td>
              <td style={{ padding: "10px 12px" }}>
                {/* Inline mini progress bar using a nested div with dynamic width */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 60, height: 4, background: "#334155", borderRadius: 2 }}>
                    {/*
                      Nested ternary for color thresholds:
                        efficiency > 80  green
                        efficiency > 60  amber  (else-branch of first ternary)
                        else             red    (else-branch of second ternary)
                      Template literal embeds the number as CSS width.
                    */}
                    <div style={{
                      width: `${row.efficiency}%`,
                      height: "100%",
                      background: row.efficiency > 80 ? "#22c55e" : row.efficiency > 60 ? "#f59e0b" : "#ef4444",
                      borderRadius: 2
                    }} />
                  </div>
                  {row.efficiency}%
                </div>
              </td>
              {/*
                .toLocaleString() formats numbers with commas: 1234 becomes "1,234"
                Always format numbers for display — shows attention to detail.
              */}
              <td style={{ padding: "10px 12px" }}>{row.output.toLocaleString()}</td>
              {/*
                new Date(isoString) parses the ISO string back to a Date object.
                .toLocaleTimeString() formats it as "10:30:00 AM" per the user's locale.
              */}
              <td style={{ padding: "10px 12px", color: "#64748b" }}>{new Date(row.lastUpdated).toLocaleTimeString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination controls */}
      <div style={{ display: "flex", gap: 8, marginTop: 16, alignItems: "center" }}>
        {/* First page */}
        <button onClick={() => setPage(1)} disabled={page === 1} style={btnStyle}>First</button>

        {/*
          Functional update: setPage(p => Math.max(1, p - 1))
          Math.max(1, p-1) clamps the value — it can never go below 1.
          Functional form is used because new state depends on previous state.
        */}
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={btnStyle}>Prev</button>

        <span style={{ fontSize: 13, color: "#94a3b8" }}>Page {page} of {totalPages}</span>

        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={btnStyle}>Next</button>
        {/* Last page */}
        <button onClick={() => setPage(totalPages)} disabled={page === totalPages} style={btnStyle}>Last</button>
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌TEMPLATE 2: REAL-TIME DASHBOARD METRICS
// ▌Demonstrates:
// ▌  • Custom hooks — extracting stateful logic into reusable functions
// ▌  • useEffect with cleanup (intervals, timeouts)
// ▌  • The "3 states" pattern: loading / error / data
// ▌  • Conditional early returns for guard clauses
// ▌  • Prop destructuring in component signature
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// ── Custom Hook ─────────────────────────────────────────────────────────────
// Custom hooks are just regular functions that start with "use" and call
// other hooks internally. They let you extract and REUSE stateful logic
// without changing your component tree. Same rules as hooks apply:
// only call at the top level, not inside loops or conditionals.
function useFakeMetrics() {
  // null = "not loaded yet". We'll fill this once data arrives.
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Simulating an initial API call with setTimeout.
    // In production: fetch('/api/metrics').then(r => r.json())...
    const init = setTimeout(() => {
      setMetrics(generateMetrics());
      setLoading(false); // done loading
    }, 800); // 800ms simulated network delay

    // setInterval fires the callback repeatedly every N milliseconds.
    // This is how we "poll" an API — useful when WebSockets aren't available.
    const interval = setInterval(() => {
      setMetrics(generateMetrics()); // replace state with fresh data
    }, 3000); // every 3 seconds

    // ── CLEANUP FUNCTION ────────────────────────────────────────────────
    // useEffect can return a cleanup function that React calls when:
    //   1. The component unmounts (is removed from the DOM)
    //   2. Before the effect runs again (if deps changed)
    //
    // WHY THIS MATTERS: Without cleanup, if the component unmounts while
    // the interval is still running, it will try to call setState on an
    // unmounted component — memory leak + React warning.
    //
    // ALWAYS clean up: intervals, timeouts, event listeners, fetch aborts.
    return () => {
      clearTimeout(init);      // cancel the initial load if component unmounts first
      clearInterval(interval); // stop the polling loop
    };
  }, []); // [] = run once on mount, cleanup on unmount. No deps = no re-runs.

  // Return an object so callers can destructure only what they need:
  // const { metrics, loading } = useFakeMetrics() — ignoring error
  return { metrics, loading, error };
}

// Generates a fake snapshot of manufacturing metrics.
// In production this would be replaced by a real API response.
function generateMetrics() {
  return {
    oee: Math.round(70 + Math.random() * 25),          // Overall Equipment Effectiveness %
    throughput: Math.round(800 + Math.random() * 400),  // units per hour
    // + prefix converts string to number. .toFixed(2) rounds to 2 decimals as a string.
    // +(3.14159).toFixed(2) gives 3.14 (as a number, not a string)
    defectRate: +(Math.random() * 3).toFixed(2),
    uptime: Math.round(85 + Math.random() * 14),        // machine uptime %
    activeMachines: Math.floor(12 + Math.random() * 8), // whole number only
    alerts: Math.floor(Math.random() * 5),
  };
}

// ── Presentational / "Dumb" Component ───────────────────────────────────────
// MetricCard only renders UI — no state, no side effects.
// All data comes from props. This makes it easy to test and reuse.
//
// PROP DESTRUCTURING: instead of `function MetricCard(props)` and then
// using `props.label`, we destructure directly in the signature.
// Default value syntax: color = "#38bdf8" means "use this if color isn't passed"
function MetricCard({ label, value, unit, trend, color = "#38bdf8" }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "20px 24px", border: "1px solid #334155", minWidth: 160 }}>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color, fontFamily: "'IBM Plex Mono', monospace" }}>
        {value}<span style={{ fontSize: 16, color: "#64748b", marginLeft: 4 }}>{unit}</span>
      </div>
      {/*
        Short-circuit: only renders the trend line if `trend` is truthy (not 0, null, undefined).
        Math.abs() strips the sign so we can show the number and let the arrow indicate direction.
      */}
      {trend && (
        <div style={{ fontSize: 12, color: trend > 0 ? "#22c55e" : "#ef4444", marginTop: 6 }}>
          {trend > 0 ? "up" : "down"} {Math.abs(trend)}% vs last hour
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  // Object destructuring from our custom hook's return value
  const { metrics, loading, error } = useFakeMetrics();

  // ── GUARD CLAUSES — always handle all 3 states ───────────────────────
  // Early return pattern: exit the function early for special cases.
  // This avoids deeply nested if/else and keeps the happy path clean.
  // Show these 3 states in every interview — it signals production thinking.
  if (loading) return (
    <div style={{ padding: 40, color: "#64748b", fontFamily: "monospace" }}>
      Loading metrics...
    </div>
  );
  if (error) return (
    <div style={{ padding: 40, color: "#ef4444", fontFamily: "monospace" }}>
      Error: {error.message}
    </div>
  );
  // If we reach here, metrics is guaranteed to be non-null

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ color: "#38bdf8", margin: 0, fontSize: 18 }}>Live Production Dashboard</h2>
        <span style={{ fontSize: 11, color: "#22c55e" }}>● LIVE — updates every 3s</span>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {/*
          Each MetricCard receives props. Notice metrics.defectRate's color
          is computed inline with a ternary — the data drives the visual.
          This is "derived presentation" — don't store computed display values in state.
        */}
        <MetricCard label="OEE Score"       value={metrics.oee}            unit="%"    trend={2.3}  color="#38bdf8" />
        <MetricCard label="Throughput"      value={metrics.throughput}     unit="u/hr" trend={-1.1} color="#a78bfa" />
        <MetricCard label="Defect Rate"     value={metrics.defectRate}     unit="%"    trend={-0.4} color={metrics.defectRate > 2 ? "#ef4444" : "#22c55e"} />
        <MetricCard label="Uptime"          value={metrics.uptime}         unit="%"    trend={0.8}  color="#22c55e" />
        <MetricCard label="Active Machines" value={metrics.activeMachines} unit=""                  color="#f59e0b" />
        <MetricCard label="Active Alerts"   value={metrics.alerts}         unit=""                  color={metrics.alerts > 2 ? "#ef4444" : "#94a3b8"} />
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌TEMPLATE 3: MULTI-STEP FORM
// ▌Demonstrates:
// ▌  • Single state object for all form fields
// ▌  • Higher-order function (function returning a function) for field updates
// ▌  • Computed validation with error accumulation
// ▌  • Conditional rendering by step index
// ▌  • Object.entries() / Object.keys() for iterating objects
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Plain array of step labels — used for the progress indicator
const STEPS = ["Machine Info", "Parameters", "Review"];

function MultiStepForm() {
  const [step, setStep] = useState(0);               // 0-indexed current step
  const [submitted, setSubmitted] = useState(false); // show success screen?

  // All form fields in ONE state object.
  // Alternative: a separate useState per field — works but gets messy fast.
  // This approach is easier to pass around, log, and submit as one unit.
  const [formData, setFormData] = useState({
    machineName: "",
    machineType: "",
    location: "",
    targetOEE: "",
    cycleTime: "",
    shiftHours: "8", // pre-filled default
  });

  // Validation errors: { fieldName: "error message" }
  // Empty object = no errors.
  const [errors, setErrors] = useState({});

  // ── Higher-Order Function (HOF) ──────────────────────────────────────
  // `update` is a function that RETURNS a function.
  // update("machineName") returns an onChange handler for that field.
  // This avoids writing a separate handler for every input.
  //
  // Without HOF (repetitive):
  //   const handleMachineName = (e) => setFormData(prev => ({ ...prev, machineName: e.target.value }))
  //   const handleMachineType = (e) => setFormData(prev => ({ ...prev, machineType: e.target.value }))
  //
  // With HOF (one function covers all fields):
  //   onChange={update("machineName")}
  const update = (field) => (e) =>
    setFormData((prev) => ({
      // SPREAD SYNTAX on an object: { ...prev } copies all existing key-value pairs
      // into the new object. Then we OVERRIDE just the one field we're updating.
      // Without spread, we'd lose all other fields!
      // Example:
      //   prev = { machineName: "A", machineType: "B" }
      //   { ...prev, machineName: "C" } = { machineName: "C", machineType: "B" }
      ...prev,
      // COMPUTED PROPERTY NAME: [field] evaluates the variable as the key name.
      // Same as dynamically doing: obj[someVariable] = value
      // If field = "machineName", this is equivalent to: machineName: e.target.value
      [field]: e.target.value,
    }));

  // ── Validation ──────────────────────────────────────────────────────
  // Returns true if valid, false if there are errors.
  // Accumulates ALL errors at once so we can show them all simultaneously.
  const validate = () => {
    const e = {}; // local errors object — we accumulate into this

    if (step === 0) {
      // Falsy check: empty string "" is falsy in JS.
      // Other falsy values: 0, null, undefined, false, NaN
      if (!formData.machineName) e.machineName = "Required";
      if (!formData.machineType) e.machineType = "Required";
    }
    if (step === 1) {
      // isNaN() — "is Not a Number". isNaN("abc") = true, isNaN("85") = false
      if (!formData.targetOEE || isNaN(formData.targetOEE)) e.targetOEE = "Must be a number";
      if (formData.targetOEE < 0 || formData.targetOEE > 100) e.targetOEE = "Must be 0-100";
    }

    setErrors(e);

    // Object.keys(obj) returns an array of the object's own property names.
    // If length === 0, there are no errors, so we return true (valid).
    return Object.keys(e).length === 0;
  };

  // Arrow functions using the functional update form of setState.
  // (s) => s + 1 means "give me previous state, return previous + 1"
  const next = () => { if (validate()) setStep((s) => s + 1); };
  const back = () => setStep((s) => s - 1); // no validation needed going backward

  const submit = () => {
    if (validate()) {
      // In a real app: await fetch('/api/machines', { method: 'POST', body: JSON.stringify(formData) })
      console.log("Submitted:", formData);
      setSubmitted(true);
    }
  };

  // ── Dynamic style function ───────────────────────────────────────────
  // Returns a style object, with border color depending on whether
  // this field has an error. Called as: style={fieldStyle("machineName")}
  const fieldStyle = (name) => ({
    padding: "8px 12px",
    borderRadius: 6,
    // Template literal with ternary for dynamic border color
    border: `1px solid ${errors[name] ? "#ef4444" : "#334155"}`,
    background: "#1e293b",
    color: "#e2e8f0",
    fontSize: 14,
    width: "100%",
    boxSizing: "border-box", // padding doesn't add to the reported width
  });

  // ── Conditional early return for success state ───────────────────────
  if (submitted) return (
    <div style={{ padding: 40, textAlign: "center", fontFamily: "monospace", color: "#22c55e" }}>
      Machine configuration saved!
      <button
        onClick={() => {
          // Reset everything back to initial state in one handler
          setSubmitted(false);
          setStep(0);
          setFormData({ machineName: "", machineType: "", location: "", targetOEE: "", cycleTime: "", shiftHours: "8" });
        }}
        // SPREAD SYNTAX on style objects: { ...btnStyle, marginLeft: 16 }
        // Copies all of btnStyle's properties and adds/overrides marginLeft.
        // This is the CSS-in-JS equivalent of combining class names.
        style={{ ...btnStyle, marginLeft: 16 }}
      >
        Add Another
      </button>
    </div>
  );

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0", maxWidth: 480 }}>

      {/* Step Progress Indicator */}
      <div style={{ display: "flex", gap: 0, marginBottom: 28 }}>
        {STEPS.map((label, i) => (
          <div key={i} style={{ flex: 1, textAlign: "center" }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%", margin: "0 auto 6px",
              // Multi-condition color logic using nested ternaries:
              //   i < step   = completed (green)
              //   i === step = current (blue)
              //   i > step   = future (gray)
              background: i < step ? "#22c55e" : i === step ? "#38bdf8" : "#334155",
              color: i <= step ? "#0f172a" : "#64748b",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700,
            }}>
              {/* Show checkmark for completed steps, number for others */}
              {i < step ? "✓" : i + 1}
            </div>
            <div style={{ fontSize: 11, color: i === step ? "#38bdf8" : "#64748b" }}>{label}</div>
          </div>
        ))}
      </div>

      {/*
        CONDITIONAL RENDERING BY STEP:
        `step === 0 && <JSX>` renders the JSX only when step is 0.
        This is the JSX equivalent of: if (step === 0) return <JSX>
        but works inline so all steps can share the same return statement.
      */}

      {/* Step 0: Basic Info */}
      {step === 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={labelStyle}>Machine Name *
            {/* onChange uses our HOF: update("machineName") returns the handler fn */}
            <input value={formData.machineName} onChange={update("machineName")} style={fieldStyle("machineName")} placeholder="CNC-Line-A1" />
            {/* Only render error message if this field has an error */}
            {errors.machineName && <span style={errStyle}>{errors.machineName}</span>}
          </label>

          <label style={labelStyle}>Machine Type *
            {/* select is controlled the same way as input: value + onChange */}
            <select value={formData.machineType} onChange={update("machineType")} style={fieldStyle("machineType")}>
              <option value="">Select type...</option>
              <option>CNC Milling</option>
              <option>Injection Molding</option>
              <option>Assembly</option>
              <option>Packaging</option>
            </select>
            {errors.machineType && <span style={errStyle}>{errors.machineType}</span>}
          </label>

          <label style={labelStyle}>Location (optional)
            <input value={formData.location} onChange={update("location")} style={fieldStyle("location")} placeholder="Plant B, Row 3" />
          </label>
        </div>
      )}

      {/* Step 1: Parameters */}
      {step === 1 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={labelStyle}>Target OEE (%) *
            {/* type="number" gives numeric keyboard on mobile + browser-native validation */}
            <input type="number" min="0" max="100" value={formData.targetOEE} onChange={update("targetOEE")} style={fieldStyle("targetOEE")} placeholder="85" />
            {errors.targetOEE && <span style={errStyle}>{errors.targetOEE}</span>}
          </label>

          <label style={labelStyle}>Cycle Time (seconds)
            <input type="number" value={formData.cycleTime} onChange={update("cycleTime")} style={fieldStyle("cycleTime")} placeholder="120" />
          </label>

          <label style={labelStyle}>Shift Hours
            <input type="number" min="1" max="24" value={formData.shiftHours} onChange={update("shiftHours")} style={fieldStyle("shiftHours")} />
          </label>
        </div>
      )}

      {/* Step 2: Review — shows all filled-in fields */}
      {step === 2 && (
        <div style={{ background: "#1e293b", borderRadius: 8, padding: 16, fontSize: 13 }}>
          <div style={{ color: "#64748b", marginBottom: 12 }}>Review your configuration:</div>
          {/*
            Object.entries(obj) converts an object to an array of [key, value] pairs.
            Example: { name: "A", type: "B" } becomes [["name", "A"], ["type", "B"]]

            .filter(([, v]) => v) — note the comma with no first variable!
            This is array destructuring where we SKIP the key and only name the value.
            It filters out entries where the value is an empty string (falsy).

            .map(([k, v]) => ...) — destructure each pair into key (k) and value (v)
          */}
          {Object.entries(formData)
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #334155" }}>
                <span style={{ color: "#94a3b8" }}>{k}</span>
                <span style={{ color: "#e2e8f0" }}>{v}</span>
              </div>
            ))}
        </div>
      )}

      {/* Navigation Buttons */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button onClick={back} disabled={step === 0} style={btnStyle}>Back</button>

        {/*
          Ternary to swap between Next and Submit button:
          On all steps except the last, show Next.
          On the last step, show Submit.
          STEPS.length - 1 is the index of the final step.
        */}
        {step < STEPS.length - 1
          ? <button onClick={next} style={{ ...btnStyle, background: "#38bdf8", color: "#0f172a" }}>Next</button>
          : <button onClick={submit} style={{ ...btnStyle, background: "#22c55e", color: "#0f172a" }}>Submit</button>
        }
      </div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌TEMPLATE 4: AUTOCOMPLETE / TYPEAHEAD
// ▌Demonstrates:
// ▌  • Custom hook with useEffect for debouncing
// ▌  • useRef for DOM access and mutable values (no re-render on change)
// ▌  • Outside-click detection with document event listener
// ▌  • Keyboard navigation (up/down arrows, Enter, Escape)
// ▌  • Optional chaining (?.) and nullish patterns
// ▌  • Regex for text highlighting
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MACHINES_DB = [
  "CNC-A1", "CNC-A2", "CNC-B1", "Milling-01", "Milling-02",
  "Lathe-01", "Lathe-02", "Injection-A", "Injection-B",
  "Assembly-Line-1", "Assembly-Line-2", "Packaging-Unit-1"
];

// ── Custom Hook: useDebounce ──────────────────────────────────────────────────
// Problem: filtering on every keystroke wastes CPU and (with real APIs) network.
// Solution: only update the "active" value after the user STOPS typing for N ms.
//
// How it works:
//   1. User types "C" — starts a 200ms timer
//   2. User types "N" before 200ms — CLEARS old timer, starts new 200ms timer
//   3. User stops typing — timer completes — debounced value updates — search runs
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    // Start a timer to update debounced after delay ms
    const t = setTimeout(() => setDebounced(value), delay);

    // Cleanup: if `value` changes before the timer fires, cancel the old timer.
    // This is the key to debouncing — only the final timer completes.
    return () => clearTimeout(t);
  }, [value, delay]); // re-run whenever value or delay changes

  return debounced;
}

// ── Autocomplete Component ───────────────────────────────────────────────────
// onSelect is a prop: a callback function the parent passes in.
// When the user picks a result, we call onSelect(value) to notify the parent.
// This is the "lifting state up" / "callback prop" pattern for child-to-parent communication.
function Autocomplete({ onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1); // -1 means nothing is highlighted

  // ── useRef ────────────────────────────────────────────────────────────
  // useRef(initialValue) returns an object: { current: initialValue }
  // Unlike useState, CHANGING ref.current does NOT trigger a re-render.
  // Two main use cases:
  //   1. Storing a reference to a real DOM element (ref={someRef})
  //   2. Storing a mutable value that should NOT cause re-renders
  const containerRef = useRef(null); // will hold the actual <div> DOM node after mount

  const debouncedQuery = useDebounce(query, 200);

  // useMemo: filter the machine list only when the debounced query changes
  const results = useMemo(
    () =>
      debouncedQuery.length < 1
        ? [] // empty query — show no results
        : MACHINES_DB.filter((m) =>
            m.toLowerCase().includes(debouncedQuery.toLowerCase())
          ),
    [debouncedQuery]
  );

  // ── Outside-click detection ───────────────────────────────────────────
  // We want to close the dropdown when the user clicks anywhere outside our component.
  // Attach a listener to document, then check if the clicked element is inside our ref.
  useEffect(() => {
    const handler = (e) => {
      // OPTIONAL CHAINING: containerRef.current?.contains(e.target)
      // The ?. operator short-circuits to undefined if the left side is null/undefined,
      // instead of throwing "Cannot read properties of null".
      // Safe equivalent of: containerRef.current && containerRef.current.contains(e.target)
      if (!containerRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };

    // "mousedown" fires before "click", which is before input's "blur" —
    // so we capture the event before the dropdown would close from losing focus.
    document.addEventListener("mousedown", handler);

    // CLEANUP: always remove listeners added to document/window.
    // Without this, the handler runs forever even after the component unmounts.
    return () => document.removeEventListener("mousedown", handler);
  }, []); // [] = register once on mount, unregister on unmount

  // ── Keyboard Navigation ───────────────────────────────────────────────
  const handleKeyDown = (e) => {
    if (!open) return; // ignore if dropdown isn't visible

    if (e.key === "ArrowDown") {
      // Math.min clamps so we can't go past the last result
      setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      // Math.max clamps so we can't go above index 0
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIdx >= 0) {
      setQuery(results[activeIdx]);
      setOpen(false);
      // OPTIONAL CHAINING on a function call: onSelect?.(value)
      // If onSelect wasn't passed as a prop (undefined), this does nothing
      // instead of throwing "onSelect is not a function"
      onSelect?.(results[activeIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    // ref={containerRef} attaches the DOM node to our ref object.
    // After the component mounts: containerRef.current === the real <div> element.
    <div ref={containerRef} style={{ position: "relative", width: 320, fontFamily: "monospace" }}>
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActiveIdx(-1); // reset keyboard selection whenever query changes
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search machines..."
        // ARIA attributes for screen reader accessibility:
        role="combobox"                        // tells assistive tech this has a popup list
        aria-expanded={open && results.length > 0} // is the list currently visible?
        aria-autocomplete="list"               // suggestions come from a list
        style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#e2e8f0", width: "100%", boxSizing: "border-box", fontSize: 14 }}
      />

      {/* Render the dropdown only when open AND there are matching results */}
      {open && results.length > 0 && (
        <ul
          role="listbox" // ARIA: this is the suggestion list container
          style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#1e293b", border: "1px solid #334155", borderRadius: 6, marginTop: 4, listStyle: "none", padding: 4, zIndex: 100, maxHeight: 200, overflowY: "auto" }}
        >
          {results.map((item, i) => (
            <li
              key={item}
              role="option"
              aria-selected={i === activeIdx} // true for the keyboard-highlighted item
              // onMouseDown instead of onClick: fires BEFORE the input loses focus,
              // so the dropdown doesn't close before we register the selection.
              onMouseDown={() => {
                setQuery(item);
                setOpen(false);
                onSelect?.(item);
              }}
              style={{
                padding: "8px 12px",
                borderRadius: 4,
                cursor: "pointer",
                background: i === activeIdx ? "#334155" : "transparent",
                color: "#e2e8f0",
                fontSize: 13
              }}
            >
              {/*
                MATCH HIGHLIGHTING — step by step:

                Step 1: .replace(regex, "[$1]")
                  new RegExp(`(${debouncedQuery})`, "gi") builds a dynamic regex:
                    g = global flag: replace ALL occurrences (not just the first)
                    i = case insensitive flag
                    (${debouncedQuery}) = capture group: $1 in the replacement
                  "[$1]" wraps the match in brackets to use as a split delimiter.
                  "CNC-A1" with query "c" becomes "[C]N[C]-A1"

                Step 2: .split(/[\[\]]/)
                  Splits on [ or ] characters using a character class regex.
                  "[\[\]]" means: either [ or ] (the backslashes escape the brackets).
                  "[C]N[C]-A1".split(/[\[\]]/) = ["", "C", "N", "C", "-A1"]

                Step 3: .map((part, j) => ...)
                  For each part, if it case-insensitively equals the query,
                  wrap it in <strong> with a highlight color. Otherwise render as text.
              */}
              {item
                .replace(new RegExp(`(${debouncedQuery})`, "gi"), "[$1]")
                .split(/[\[\]]/)
                .map((part, j) =>
                  part.toLowerCase() === debouncedQuery.toLowerCase()
                    ? <strong key={j} style={{ color: "#38bdf8" }}>{part}</strong>
                    : part
                )
              }
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌TEMPLATE 5: DRAG-AND-DROP PIPELINE BUILDER (zero external libraries)
// ▌Demonstrates:
// ▌  • HTML5 Drag and Drop API (draggable, onDragStart, onDragOver, onDrop)
// ▌  • useRef to track drag state WITHOUT triggering re-renders
// ▌  • Array reorder pattern using splice + spread
// ▌  • e.preventDefault() to enable drop targets (required by the browser)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const INITIAL_PIPELINE = [
  { id: "1", label: "Data Ingestion",      color: "#38bdf8" },
  { id: "2", label: "Cleanse & Normalize", color: "#a78bfa" },
  { id: "3", label: "Feature Extraction",  color: "#f59e0b" },
  { id: "4", label: "ML Model",            color: "#22c55e" },
  { id: "5", label: "Export / Alert",      color: "#fb923c" },
];

function PipelineBuilder() {
  const [steps, setSteps] = useState(INITIAL_PIPELINE);

  // WHY useRef instead of useState for dragIdx?
  // During a drag, onDragOver fires many times per second (on every pixel moved).
  // If dragIdx were state, each update would trigger a full re-render of the list.
  // useRef lets us track which item is being dragged without any re-renders.
  const dragIdx = useRef(null);

  // dragOver IS state because we want a visual drop-target highlight,
  // which requires the component to re-render when it changes.
  const [dragOver, setDragOver] = useState(null);

  // Called when the user starts dragging an item
  const handleDragStart = (i) => {
    dragIdx.current = i; // store which index is being dragged (no re-render)
  };

  const handleDragOver = (e, i) => {
    // REQUIRED: e.preventDefault() tells the browser this element accepts drops.
    // By default browsers don't allow dropping anywhere — you must opt in.
    // Without this, the onDrop event never fires.
    e.preventDefault();
    setDragOver(i); // highlight this slot as a valid drop target
  };

  const handleDrop = (i) => {
    // Guard clauses: if nothing is being dragged, or dropped on itself, bail out
    if (dragIdx.current === null || dragIdx.current === i) return;

    // ── Array Reorder Pattern ──────────────────────────────────────────
    // 1. [...steps] — SPREAD to make a shallow copy. NEVER mutate state directly.
    //    Mutating state directly (steps.splice(...)) won't trigger a re-render
    //    because React checks object identity, not contents.
    //
    // 2. next.splice(dragIdx.current, 1)
    //    splice(startIndex, deleteCount) — REMOVES deleteCount elements starting at startIndex.
    //    It MUTATES the array AND returns the removed elements as a new array.
    //    const [moved] uses array destructuring to get the single removed element.
    //
    // 3. next.splice(i, 0, moved)
    //    splice(insertIndex, 0, item) — INSERTS item at insertIndex, removing 0 elements.
    //    This is the canonical "move item within an array" algorithm.
    const next = [...steps];                         // shallow copy (safe to mutate)
    const [moved] = next.splice(dragIdx.current, 1); // remove from old position
    next.splice(i, 0, moved);                         // insert at new position
    setSteps(next);                                   // trigger re-render with new order

    // Reset drag tracking
    dragIdx.current = null;
    setDragOver(null);
  };

  // Array.filter() returns a NEW array with only items that pass the test.
  // step.id !== id means "keep everything EXCEPT the one we're removing"
  const removeStep = (id) =>
    setSteps((s) => s.filter((step) => step.id !== id));

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0" }}>
      <h3 style={{ color: "#a78bfa", marginBottom: 16, fontSize: 16 }}>Pipeline Builder — drag to reorder</h3>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0 }}>
        {steps.map((step, i) => (
          // key={step.id} — using the stable ID, NOT the index `i`.
          // If we used key={i}, React would confuse items when they reorder.
          <div key={step.id} style={{ display: "flex", alignItems: "center" }}>
            <div
              draggable            // HTML5 attribute: makes this element draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={(e) => handleDragOver(e, i)} // must pass `e` for preventDefault
              onDrop={() => handleDrop(i)}
              onDragEnd={() => setDragOver(null)} // fired if drag ends without dropping (e.g. Escape)
              style={{
                padding: "10px 16px",
                borderRadius: 8,
                background: dragOver === i ? "#334155" : "#1e293b", // visual drop-target feedback
                border: `2px solid ${step.color}`,
                cursor: "grab",          // show grab cursor to hint draggability
                fontSize: 13,
                transition: "all 0.15s", // smooth visual transitions
                userSelect: "none",      // prevent text selection during drag gesture
                position: "relative",
              }}
            >
              <span style={{ color: step.color }}>●</span> {step.label}
              <button
                onClick={() => removeStep(step.id)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", marginLeft: 8, fontSize: 14, padding: 0 }}
                title="Remove step" // native tooltip on hover
              >×</button>
            </div>

            {/*
              Show the connector arrow between steps, but NOT after the last one.
              i < steps.length - 1 is false for the last item, so nothing renders.
              steps.length - 1 = index of the last element.
            */}
            {i < steps.length - 1 && (
              <span style={{ color: "#334155", fontSize: 20, margin: "0 4px" }}>—</span>
            )}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, fontSize: 11, color: "#475569" }}>Drag steps to reorder the pipeline</div>
    </div>
  );
}


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌MAIN APP — Tab navigation + Study Notes
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const TABS = [
  "Data Table",
  "Dashboard",
  "Multi-Step Form",
  "Autocomplete",
  "Pipeline Builder",
  "Study Notes"
];

// Template literal with multiple lines — backtick strings preserve newlines.
// Used inside a <pre> tag so whitespace and line breaks are preserved for display.
const STUDY_NOTES = `
INTERVIEW STRATEGY
───────────────────────────────────────────────────────────

STEP 1 — CLARIFY FIRST (first 2-3 minutes)
  Ask before you code:
  • What does the data look like? (ask for a sample API response shape)
  • Any accessibility requirements? (keyboard nav, screen readers?)
  • Is this for mobile too, or desktop only?
  • Should I use any specific state management library?
  • Are there existing components or design systems I should follow?
  WHY: Clarifying shows senior engineering instincts. It prevents
  building the wrong thing and signals you've done this before.

STEP 2 — PLAN OUT LOUD, THEN BUILD SIMPLE FIRST
  • Sketch the component tree verbally:
    "I'll have a parent that holds state, and pass data + handlers
     down as props to child components"
  • Build the MINIMUM working version first — no styling, no edge cases
  • Then layer: loading states -> error states -> empty states -> polish
  • Never gold-plate before the base requirement works

STEP 3 — NARRATE YOUR DECISIONS (most important!)
  Say your reasoning out loud. Examples:
  "I'm using useMemo here because this filter runs on every render
   and the dataset could grow large — memoizing caches the result."
  "I'm spreading the array before sorting because Array.sort() mutates
   in place and we never want to directly mutate React state."
  "I'm using a Set for selectedIds because .has() is O(1) constant time
   vs O(n) linear time for Array.includes() — better for large lists."

KEY PATTERNS TO ALWAYS DEMONSTRATE
───────────────────────────────────────────────────────────
  Loading / Error / Empty states    the "holy trinity" of async UI
  Controlled inputs                 value + onChange, React owns the state
  useEffect cleanup                 intervals, listeners, fetch aborts
  Functional setState               when new state depends on previous
  useMemo for derived data          avoid recomputing on every render
  Custom hooks                      extract and name reusable stateful logic
  aria-* attributes                 accessibility for screen readers
  Stable key props                  IDs not index when list can reorder

LIKELY FOLLOW-UP QUESTIONS
───────────────────────────────────────────────────────────
Q: "How would you wire this to a real API?"
A: Replace mock data with fetch() inside useEffect.
   Use AbortController to cancel stale requests (cleanup function).
   In production: React Query or SWR (handles caching, retries, dedup).

Q: "How would you handle 10,000 rows?"
A: Server-side pagination, sorting, filtering — send params in request.
   Client-side: virtual scrolling with react-window (only renders visible rows).

Q: "How would you test this component?"
A: React Testing Library + user-event to simulate real user interactions.
   Mock the API with MSW (Mock Service Worker).
   Test behavior not implementation: "when user types X, they see Y"

Q: "How would you share state between sibling components?"
A: Lift state to the closest common parent (prop drilling).
   For deeply nested sharing: React Context + useContext.
   For complex global state: Zustand (lightweight) or Redux Toolkit.

Q: "How would you make this performant?"
A: useMemo for expensive derived computations.
   useCallback for stable function references passed as props.
   React.memo() to skip re-renders of pure child components.
   Code-splitting with React.lazy() + Suspense for large features.

COMMON GOTCHAS — AVOID THESE
───────────────────────────────────────────────────────────
WRONG:  state.push(item)           — mutating state directly
RIGHT:  setItems([...items, item]) — spread into new array

WRONG:  No useEffect return        — memory leak from interval/listener
RIGHT:  return () => clearInterval(id) — always clean up

WRONG:  useEffect reads stale state — stale closure bug
RIGHT:  Use functional update: setState(prev => prev + 1)
        Or add the variable to the deps array

WRONG:  key={index}  on reorderable/filterable lists
RIGHT:  key={item.id} — use a stable unique identifier

WRONG:  Only handling the success case (no loading, no error)
RIGHT:  if (loading) ... | if (error) ... | return <happyPath>

JAVASCRIPT CONCEPTS THAT COME UP
───────────────────────────────────────────────────────────
Spread syntax arrays:    [...arr]        shallow copy of array
Spread syntax objects:   { ...obj }      shallow copy of object
Spread to merge/override: { ...obj, key: newVal }  override one key

Optional chaining:  obj?.prop           undefined if obj is null/undefined
                    fn?.()              no-op if fn is undefined

Nullish coalescing: a ?? b              b only if a is null or undefined
                                        (unlike ||, doesn't treat 0/"" as falsy)

Destructuring array:  const [a, b] = arr
Destructuring object: const { x, y } = obj
Skip elements:        const [, second] = arr  (skip first with comma)
Rename on destruct:   const { x: myX } = obj

Template literals:  Hello ${name}!      string interpolation with backticks

Array methods (know these cold):
  .map(fn)      transform each item, return new array of same length
  .filter(fn)   keep items where fn returns true, return shorter array
  .find(fn)     return first item where fn is true (or undefined)
  .reduce(fn)   accumulate items into a single value
  .some(fn)     true if ANY item matches
  .every(fn)    true if ALL items match
  .flat()       flatten nested arrays one level
  .sort(compareFn)  sort in place (always spread first in React!)
  .slice(start,end) return subarray without mutating

Set:  new Set()          collection of unique values
      set.has(val)       O(1) membership check
      set.add(val)       add a value
      set.delete(val)    remove a value
      set.size           number of unique values

Object utilities:
  Object.keys(obj)       array of property names
  Object.values(obj)     array of property values
  Object.entries(obj)    array of [key, value] pairs
  Object.fromEntries(arr) inverse of entries — array to object

Async patterns:
  async function fn() { const data = await fetch(url).then(r => r.json()); }
  try { await something() } catch (err) { handle error }
  Promise.all([p1, p2])  run promises in parallel, wait for all
`;

// ── Shared style constants ──────────────────────────────────────────────────
// Defined once at module level and reused across components via spread:
//   style={{ ...btnStyle, marginLeft: 16 }}
// In a real codebase, these would live in a theme.js or styles.js file.
const btnStyle = {
  padding: "8px 14px",
  borderRadius: 6,
  border: "1px solid #334155",
  background: "#1e293b",
  color: "#94a3b8",
  cursor: "pointer",
  fontSize: 13,
  fontFamily: "'IBM Plex Mono', monospace"
};
// labelStyle used for <label> wrappers in the form
const labelStyle = { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "#94a3b8" };
// errStyle used for validation error messages
const errStyle = { color: "#ef4444", fontSize: 11, marginTop: 2 };

// ── Root App Component ───────────────────────────────────────────────────────
// `export default` makes this the main export of the file.
// The React renderer imports and mounts this at the root of the app.
export default function App() {
  const [activeTab, setActiveTab] = useState(0); // which tab index is currently shown

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#0f172a", minHeight: "100vh", color: "#e2e8f0" }}>

      {/* Header bar */}
      <div style={{ background: "#0a0f1e", borderBottom: "1px solid #1e293b", padding: "16px 24px" }}>
        <div style={{ fontSize: 11, color: "#38bdf8", letterSpacing: 3, marginBottom: 4 }}>BASETWO.AI INTERVIEW PREP</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#e2e8f0" }}>React Component Templates — Fully Annotated</div>
      </div>

      {/* Tab bar — .map() over TABS array, render a button for each */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #1e293b", overflowX: "auto" }}>
        {TABS.map((tab, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)} // clicking sets the active tab
            style={{
              padding: "12px 18px",
              background: "none",
              border: "none",
              // Active tab gets a visible bottom border; inactive gets transparent
              borderBottom: activeTab === i ? "2px solid #38bdf8" : "2px solid transparent",
              color: activeTab === i ? "#38bdf8" : "#64748b",
              cursor: "pointer",
              fontSize: 12,
              whiteSpace: "nowrap", // prevent tab labels from wrapping to second line
              fontFamily: "'IBM Plex Mono', monospace",
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content area — conditionally renders only the active component */}
      <div>
        {/* Each line: if activeTab matches this index, render this component */}
        {activeTab === 0 && <DataTable />}
        {activeTab === 1 && <Dashboard />}
        {activeTab === 2 && <MultiStepForm />}
        {activeTab === 3 && (
          <div style={{ padding: 24 }}>
            <h3 style={{ color: "#38bdf8", marginBottom: 16, fontSize: 16 }}>Autocomplete / Typeahead</h3>
            {/* onSelect receives the selected value — a callback prop pattern */}
            <Autocomplete onSelect={(v) => alert(`Selected: ${v}`)} />
          </div>
        )}
        {activeTab === 4 && <PipelineBuilder />}
        {activeTab === 5 && (
          // <pre> preserves all whitespace and newlines in the STUDY_NOTES string
          // whiteSpace: "pre-wrap" wraps long lines instead of scrolling horizontally
          <pre style={{ padding: 28, fontSize: 12, lineHeight: 1.8, color: "#94a3b8", whiteSpace: "pre-wrap", maxWidth: 780 }}>
            {STUDY_NOTES}
          </pre>
        )}
      </div>
    </div>
  );
}
