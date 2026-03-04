import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// ============================================================
// BASETWO.AI REACT INTERVIEW PREP
// Manufacturing AI Platform - Frontend Interview Templates
// ============================================================
// LIKELY COMPONENT TYPES FOR THIS ROLE:
//   1. Data Table with sorting/filtering/pagination
//   2. Dashboard with real-time metrics
//   3. Form builder / multi-step form
//   4. Drag-and-drop pipeline builder
//   5. Chart/data visualization
//   6. Autocomplete / typeahead search
//   7. File upload with progress
//   8. Tree/hierarchy navigator
// ============================================================

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE 1: DATA TABLE
// Most common interview component. Shows: state, derived data,
// performance awareness, accessibility, pagination logic.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MOCK_DATA = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  machine: `Machine ${String.fromCharCode(65 + (i % 8))}-${Math.floor(i / 8) + 1}`,
  status: ["Running", "Idle", "Error", "Maintenance"][i % 4],
  efficiency: Math.round(60 + Math.random() * 40),
  output: Math.round(100 + Math.random() * 900),
  lastUpdated: new Date(Date.now() - Math.random() * 86400000).toISOString(),
}));

function DataTable() {
  // ── State ──────────────────────────────────────────────
  const [data] = useState(MOCK_DATA);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("id");
  const [sortDir, setSortDir] = useState("asc"); // "asc" | "desc"
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const PAGE_SIZE = 10;

  // ── Derived / computed data (useMemo = no recompute unless deps change) ──
  const filtered = useMemo(
    () =>
      data.filter(
        (row) =>
          row.machine.toLowerCase().includes(search.toLowerCase()) ||
          row.status.toLowerCase().includes(search.toLowerCase())
      ),
    [data, search]
  );

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  // Reset to page 1 when filter changes
  useEffect(() => { setPage(1); }, [search]);

  const pageData = useMemo(
    () => sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sorted, page]
  );
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  // ── Handlers ───────────────────────────────────────────
  const handleSort = (key) => {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelectedIds(
      selectedIds.size === pageData.length
        ? new Set()
        : new Set(pageData.map((r) => r.id))
    );

  const statusColor = { Running: "#22c55e", Idle: "#f59e0b", Error: "#ef4444", Maintenance: "#6366f1" };

  const cols = [
    { key: "machine", label: "Machine" },
    { key: "status", label: "Status" },
    { key: "efficiency", label: "Efficiency %" },
    { key: "output", label: "Output (units)" },
    { key: "lastUpdated", label: "Last Updated" },
  ];

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", minHeight: "100vh", color: "#e2e8f0" }}>
      <h2 style={{ color: "#38bdf8", marginBottom: 16, fontSize: 20 }}>⚙ Machine Monitoring — Data Table</h2>

      {/* Search */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search machines..."
        style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#e2e8f0", marginBottom: 16, width: 280, fontSize: 14 }}
        aria-label="Search machines" // accessibility
      />

      <div style={{ color: "#64748b", fontSize: 12, marginBottom: 8 }}>
        {selectedIds.size > 0 && `${selectedIds.size} selected · `}
        {sorted.length} results
      </div>

      {/* Table */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }} role="grid">
        <thead>
          <tr style={{ background: "#1e293b", borderBottom: "1px solid #334155" }}>
            <th style={{ padding: "10px 12px", textAlign: "left" }}>
              {/* Select all checkbox */}
              <input type="checkbox"
                checked={selectedIds.size === pageData.length && pageData.length > 0}
                onChange={toggleAll}
                aria-label="Select all"
              />
            </th>
            {cols.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col.key)}
                style={{ padding: "10px 12px", textAlign: "left", cursor: "pointer", userSelect: "none", color: sortKey === col.key ? "#38bdf8" : "#94a3b8" }}
                aria-sort={sortKey === col.key ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
              >
                {col.label} {sortKey === col.key ? (sortDir === "asc" ? "↑" : "↓") : "⇅"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pageData.map((row) => (
            <tr
              key={row.id}
              onClick={() => toggleRow(row.id)}
              style={{
                borderBottom: "1px solid #1e293b",
                background: selectedIds.has(row.id) ? "#1e3a5f" : "transparent",
                cursor: "pointer",
                transition: "background 0.15s",
              }}
            >
              <td style={{ padding: "10px 12px" }}>
                <input type="checkbox" checked={selectedIds.has(row.id)} onChange={() => toggleRow(row.id)} onClick={(e) => e.stopPropagation()} />
              </td>
              <td style={{ padding: "10px 12px" }}>{row.machine}</td>
              <td style={{ padding: "10px 12px" }}>
                <span style={{ color: statusColor[row.status], fontWeight: 600 }}>● {row.status}</span>
              </td>
              <td style={{ padding: "10px 12px" }}>
                {/* Inline mini progress bar */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 60, height: 4, background: "#334155", borderRadius: 2 }}>
                    <div style={{ width: `${row.efficiency}%`, height: "100%", background: row.efficiency > 80 ? "#22c55e" : row.efficiency > 60 ? "#f59e0b" : "#ef4444", borderRadius: 2 }} />
                  </div>
                  {row.efficiency}%
                </div>
              </td>
              <td style={{ padding: "10px 12px" }}>{row.output.toLocaleString()}</td>
              <td style={{ padding: "10px 12px", color: "#64748b" }}>{new Date(row.lastUpdated).toLocaleTimeString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination */}
      <div style={{ display: "flex", gap: 8, marginTop: 16, alignItems: "center" }}>
        <button onClick={() => setPage(1)} disabled={page === 1} style={btnStyle}>«</button>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={btnStyle}>‹</button>
        <span style={{ fontSize: 13, color: "#94a3b8" }}>Page {page} of {totalPages}</span>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={btnStyle}>›</button>
        <button onClick={() => setPage(totalPages)} disabled={page === totalPages} style={btnStyle}>»</button>
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE 2: REAL-TIME DASHBOARD METRICS
// Shows: useEffect cleanup, polling/intervals, derived state,
// conditional rendering, loading/error states (the holy trinity)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function useFakeMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Simulate initial fetch
    const init = setTimeout(() => {
      setMetrics(generateMetrics());
      setLoading(false);
    }, 800);

    // Polling every 3 seconds — always clean up intervals!
    const interval = setInterval(() => {
      setMetrics(generateMetrics());
    }, 3000);

    // CRITICAL: cleanup prevents memory leaks + stale updates
    return () => { clearTimeout(init); clearInterval(interval); };
  }, []);

  return { metrics, loading, error };
}

function generateMetrics() {
  return {
    oee: Math.round(70 + Math.random() * 25), // Overall Equipment Effectiveness
    throughput: Math.round(800 + Math.random() * 400),
    defectRate: +(Math.random() * 3).toFixed(2),
    uptime: Math.round(85 + Math.random() * 14),
    activeMachines: Math.floor(12 + Math.random() * 8),
    alerts: Math.floor(Math.random() * 5),
  };
}

function MetricCard({ label, value, unit, trend, color = "#38bdf8" }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "20px 24px", border: "1px solid #334155", minWidth: 160 }}>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color, fontFamily: "'IBM Plex Mono', monospace" }}>
        {value}<span style={{ fontSize: 16, color: "#64748b", marginLeft: 4 }}>{unit}</span>
      </div>
      {trend && <div style={{ fontSize: 12, color: trend > 0 ? "#22c55e" : "#ef4444", marginTop: 6 }}>{trend > 0 ? "▲" : "▼"} {Math.abs(trend)}% vs last hour</div>}
    </div>
  );
}

function Dashboard() {
  const { metrics, loading, error } = useFakeMetrics();

  // Always handle all 3 states
  if (loading) return <div style={{ padding: 40, color: "#64748b", fontFamily: "monospace" }}>Loading metrics...</div>;
  if (error) return <div style={{ padding: 40, color: "#ef4444", fontFamily: "monospace" }}>Error: {error.message}</div>;

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2 style={{ color: "#38bdf8", margin: 0, fontSize: 18 }}>⚡ Live Production Dashboard</h2>
        <span style={{ fontSize: 11, color: "#22c55e" }}>● LIVE — updates every 3s</span>
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <MetricCard label="OEE Score" value={metrics.oee} unit="%" trend={2.3} color="#38bdf8" />
        <MetricCard label="Throughput" value={metrics.throughput} unit="u/hr" trend={-1.1} color="#a78bfa" />
        <MetricCard label="Defect Rate" value={metrics.defectRate} unit="%" trend={-0.4} color={metrics.defectRate > 2 ? "#ef4444" : "#22c55e"} />
        <MetricCard label="Uptime" value={metrics.uptime} unit="%" trend={0.8} color="#22c55e" />
        <MetricCard label="Active Machines" value={metrics.activeMachines} unit="" color="#f59e0b" />
        <MetricCard label="Active Alerts" value={metrics.alerts} unit="" color={metrics.alerts > 2 ? "#ef4444" : "#94a3b8"} />
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE 3: MULTI-STEP FORM
// Shows: controlled inputs, validation, step navigation,
// form state aggregation, submit handling
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const STEPS = ["Machine Info", "Parameters", "Review"];

function MultiStepForm() {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    machineName: "", machineType: "", location: "",
    targetOEE: "", cycleTime: "", shiftHours: "8",
  });
  const [errors, setErrors] = useState({});

  // Generic field updater — avoids N separate handlers
  const update = (field) => (e) =>
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!formData.machineName) e.machineName = "Required";
      if (!formData.machineType) e.machineType = "Required";
    }
    if (step === 1) {
      if (!formData.targetOEE || isNaN(formData.targetOEE)) e.targetOEE = "Must be a number";
      if (formData.targetOEE < 0 || formData.targetOEE > 100) e.targetOEE = "Must be 0–100";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep((s) => s + 1); };
  const back = () => setStep((s) => s - 1);
  const submit = () => { if (validate()) { console.log("Submitted:", formData); setSubmitted(true); } };

  const fieldStyle = (name) => ({
    padding: "8px 12px", borderRadius: 6, border: `1px solid ${errors[name] ? "#ef4444" : "#334155"}`,
    background: "#1e293b", color: "#e2e8f0", fontSize: 14, width: "100%", boxSizing: "border-box",
  });

  if (submitted) return (
    <div style={{ padding: 40, textAlign: "center", fontFamily: "monospace", color: "#22c55e" }}>
      ✓ Machine configuration saved!
      <button onClick={() => { setSubmitted(false); setStep(0); setFormData({ machineName: "", machineType: "", location: "", targetOEE: "", cycleTime: "", shiftHours: "8" }); }}
        style={{ ...btnStyle, marginLeft: 16 }}>Add Another</button>
    </div>
  );

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0", maxWidth: 480 }}>
      {/* Step indicator */}
      <div style={{ display: "flex", gap: 0, marginBottom: 28 }}>
        {STEPS.map((label, i) => (
          <div key={i} style={{ flex: 1, textAlign: "center" }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%", margin: "0 auto 6px",
              background: i < step ? "#22c55e" : i === step ? "#38bdf8" : "#334155",
              color: i <= step ? "#0f172a" : "#64748b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700,
            }}>{i < step ? "✓" : i + 1}</div>
            <div style={{ fontSize: 11, color: i === step ? "#38bdf8" : "#64748b" }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Step 0 */}
      {step === 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={labelStyle}>Machine Name *
            <input value={formData.machineName} onChange={update("machineName")} style={fieldStyle("machineName")} placeholder="CNC-Line-A1" />
            {errors.machineName && <span style={errStyle}>{errors.machineName}</span>}
          </label>
          <label style={labelStyle}>Machine Type *
            <select value={formData.machineType} onChange={update("machineType")} style={fieldStyle("machineType")}>
              <option value="">Select type...</option>
              <option>CNC Milling</option><option>Injection Molding</option><option>Assembly</option><option>Packaging</option>
            </select>
            {errors.machineType && <span style={errStyle}>{errors.machineType}</span>}
          </label>
          <label style={labelStyle}>Location
            <input value={formData.location} onChange={update("location")} style={fieldStyle("location")} placeholder="Plant B, Row 3" />
          </label>
        </div>
      )}

      {/* Step 1 */}
      {step === 1 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={labelStyle}>Target OEE (%) *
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

      {/* Step 2: Review */}
      {step === 2 && (
        <div style={{ background: "#1e293b", borderRadius: 8, padding: 16, fontSize: 13 }}>
          <div style={{ color: "#64748b", marginBottom: 12 }}>Review your configuration:</div>
          {Object.entries(formData).filter(([, v]) => v).map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #334155" }}>
              <span style={{ color: "#94a3b8" }}>{k}</span>
              <span style={{ color: "#e2e8f0" }}>{v}</span>
            </div>
          ))}
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button onClick={back} disabled={step === 0} style={btnStyle}>← Back</button>
        {step < STEPS.length - 1
          ? <button onClick={next} style={{ ...btnStyle, background: "#38bdf8", color: "#0f172a" }}>Next →</button>
          : <button onClick={submit} style={{ ...btnStyle, background: "#22c55e", color: "#0f172a" }}>Submit ✓</button>
        }
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE 4: AUTOCOMPLETE / TYPEAHEAD
// Shows: debouncing, async search, keyboard navigation,
// outside-click to close, accessibility (aria-activedescendant)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MACHINES_DB = ["CNC-A1","CNC-A2","CNC-B1","Milling-01","Milling-02","Lathe-01","Lathe-02","Injection-A","Injection-B","Assembly-Line-1","Assembly-Line-2","Packaging-Unit-1"];

function useDebounce(value, delay) {
  // Custom hook: delays updating until user stops typing
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t); // cleanup on each keystroke
  }, [value, delay]);
  return debounced;
}

function Autocomplete({ onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1); // keyboard navigation
  const containerRef = useRef(null);
  const debouncedQuery = useDebounce(query, 200);

  const results = useMemo(
    () => debouncedQuery.length < 1 ? [] : MACHINES_DB.filter((m) => m.toLowerCase().includes(debouncedQuery.toLowerCase())),
    [debouncedQuery]
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (!containerRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleKeyDown = (e) => {
    if (!open) return;
    if (e.key === "ArrowDown") setActiveIdx((i) => Math.min(i + 1, results.length - 1));
    else if (e.key === "ArrowUp") setActiveIdx((i) => Math.max(i - 1, 0));
    else if (e.key === "Enter" && activeIdx >= 0) { setQuery(results[activeIdx]); setOpen(false); onSelect?.(results[activeIdx]); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={containerRef} style={{ position: "relative", width: 320, fontFamily: "monospace" }}>
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActiveIdx(-1); }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search machines..."
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-autocomplete="list"
        style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#e2e8f0", width: "100%", boxSizing: "border-box", fontSize: 14 }}
      />
      {open && results.length > 0 && (
        <ul
          role="listbox"
          style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#1e293b", border: "1px solid #334155", borderRadius: 6, marginTop: 4, listStyle: "none", padding: 4, zIndex: 100, maxHeight: 200, overflowY: "auto" }}
        >
          {results.map((item, i) => (
            <li
              key={item}
              role="option"
              aria-selected={i === activeIdx}
              onMouseDown={() => { setQuery(item); setOpen(false); onSelect?.(item); }}
              style={{ padding: "8px 12px", borderRadius: 4, cursor: "pointer", background: i === activeIdx ? "#334155" : "transparent", color: "#e2e8f0", fontSize: 13 }}
            >
              {/* Highlight matching text */}
              {item.replace(new RegExp(`(${debouncedQuery})`, "gi"), "[$1]").split(/[\[\]]/).map((part, j) =>
                part.toLowerCase() === debouncedQuery.toLowerCase()
                  ? <strong key={j} style={{ color: "#38bdf8" }}>{part}</strong>
                  : part
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE 5: DRAG-AND-DROP PIPELINE BUILDER (no libraries)
// Shows: HTML5 drag API, complex state updates, visual feedback
// This is highly relevant for "data transformation pipelines"
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const INITIAL_PIPELINE = [
  { id: "1", label: "Data Ingestion", color: "#38bdf8" },
  { id: "2", label: "Cleanse & Normalize", color: "#a78bfa" },
  { id: "3", label: "Feature Extraction", color: "#f59e0b" },
  { id: "4", label: "ML Model", color: "#22c55e" },
  { id: "5", label: "Export / Alert", color: "#fb923c" },
];

function PipelineBuilder() {
  const [steps, setSteps] = useState(INITIAL_PIPELINE);
  const dragIdx = useRef(null); // what's being dragged
  const [dragOver, setDragOver] = useState(null);

  const handleDragStart = (i) => { dragIdx.current = i; };
  const handleDragOver = (e, i) => { e.preventDefault(); setDragOver(i); };

  const handleDrop = (i) => {
    if (dragIdx.current === null || dragIdx.current === i) return;
    const next = [...steps];
    const [moved] = next.splice(dragIdx.current, 1);
    next.splice(i, 0, moved);
    setSteps(next);
    dragIdx.current = null;
    setDragOver(null);
  };

  const removeStep = (id) => setSteps((s) => s.filter((step) => step.id !== id));

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", padding: 24, background: "#0f172a", color: "#e2e8f0" }}>
      <h3 style={{ color: "#a78bfa", marginBottom: 16, fontSize: 16 }}>⚡ Pipeline Builder — drag to reorder</h3>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0 }}>
        {steps.map((step, i) => (
          <div key={step.id} style={{ display: "flex", alignItems: "center" }}>
            <div
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragOver={(e) => handleDragOver(e, i)}
              onDrop={() => handleDrop(i)}
              onDragEnd={() => setDragOver(null)}
              style={{
                padding: "10px 16px", borderRadius: 8, background: dragOver === i ? "#334155" : "#1e293b",
                border: `2px solid ${step.color}`, cursor: "grab", fontSize: 13, transition: "all 0.15s",
                opacity: dragIdx.current === i ? 0.4 : 1, userSelect: "none", position: "relative",
              }}
            >
              <span style={{ color: step.color }}>●</span> {step.label}
              <button
                onClick={() => removeStep(step.id)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", marginLeft: 8, fontSize: 14, padding: 0 }}
                title="Remove step"
              >×</button>
            </div>
            {i < steps.length - 1 && <span style={{ color: "#334155", fontSize: 20, margin: "0 4px" }}>→</span>}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, fontSize: 11, color: "#475569" }}>Drag steps to reorder the pipeline</div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN APP: study guide + all templates rendered
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const TABS = ["📊 Data Table", "⚡ Dashboard", "📝 Multi-Step Form", "🔍 Autocomplete", "🔗 Pipeline Builder", "📚 Study Notes"];

const STUDY_NOTES = `
INTERVIEW STRATEGY
──────────────────
1. CLARIFY FIRST (2 min): Ask about data shape, API contract, 
   accessibility needs, browser support. Shows senior thinking.

2. START SIMPLE: Build the base working version, then layer in:
   loading states → error states → empty states → edge cases

3. TALK OUT LOUD: Narrate your decisions. "I'm using useMemo here 
   because this filter runs on every render and the data could be large."

4. KEY PATTERNS TO DEMONSTRATE:
   • Loading / Error / Empty states (always all 3)
   • Controlled inputs with validation
   • useEffect cleanup (intervals, event listeners, fetch aborts)
   • useMemo / useCallback for performance
   • Custom hooks to extract logic
   • Accessibility: aria-labels, keyboard nav, semantic HTML

FOLLOW-UP QUESTIONS (likely)
──────────────────────────────
• "How would you make this work with real API data?" 
  → AbortController, React Query / SWR, optimistic updates

• "How would you optimize for 10,000 rows?"  
  → Virtual scrolling (react-window), pagination, server-side sort/filter

• "How would you test this?"
  → React Testing Library, user-event, mock API handlers (MSW)

• "How would you make this accessible?"
  → aria roles, keyboard nav, focus management, screen reader testing

• "How would you share state between components?"
  → Lift state, Context API, Zustand/Redux for complex cases

COMMON GOTCHAS
──────────────
• Stale closures in useEffect — add deps or use useRef
• Missing cleanup in useEffect — always return cleanup fn
• Mutation of state directly — always spread/copy
• Key prop on lists — use stable IDs, never array index if list can reorder
• Forms: use onSubmit not onClick, preventDefault()
`;

// Shared styles
const btnStyle = { padding: "8px 14px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#94a3b8", cursor: "pointer", fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" };
const labelStyle = { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "#94a3b8" };
const errStyle = { color: "#ef4444", fontSize: 11, marginTop: 2 };

export default function App() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#0f172a", minHeight: "100vh", color: "#e2e8f0" }}>
      {/* Header */}
      <div style={{ background: "#0a0f1e", borderBottom: "1px solid #1e293b", padding: "16px 24px" }}>
        <div style={{ fontSize: 11, color: "#38bdf8", letterSpacing: 3, marginBottom: 4 }}>BASETWO.AI INTERVIEW PREP</div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#e2e8f0" }}>React Component Templates</div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #1e293b", overflowX: "auto" }}>
        {TABS.map((tab, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)}
            style={{
              padding: "12px 18px", background: "none", border: "none", borderBottom: activeTab === i ? "2px solid #38bdf8" : "2px solid transparent",
              color: activeTab === i ? "#38bdf8" : "#64748b", cursor: "pointer", fontSize: 12, whiteSpace: "nowrap", fontFamily: "'IBM Plex Mono', monospace",
            }}
          >{tab}</button>
        ))}
      </div>

      {/* Content */}
      <div>
        {activeTab === 0 && <DataTable />}
        {activeTab === 1 && <Dashboard />}
        {activeTab === 2 && <MultiStepForm />}
        {activeTab === 3 && (
          <div style={{ padding: 24 }}>
            <h3 style={{ color: "#38bdf8", marginBottom: 16, fontSize: 16 }}>🔍 Autocomplete / Typeahead</h3>
            <Autocomplete onSelect={(v) => alert(`Selected: ${v}`)} />
          </div>
        )}
        {activeTab === 4 && <PipelineBuilder />}
        {activeTab === 5 && (
          <pre style={{ padding: 28, fontSize: 12, lineHeight: 1.8, color: "#94a3b8", whiteSpace: "pre-wrap", maxWidth: 720 }}>
            {STUDY_NOTES}
          </pre>
        )}
      </div>
    </div>
  );
}
