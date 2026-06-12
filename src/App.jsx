import { useState, useRef, useCallback } from "react";

const API = "http://localhost:5003/api";

const CONDITIONS = [
  "Diabetes",
  "Hypertension",
  "Obesity",
  "Heart_Disease",
  "Anemia",
  "Osteoporosis",
];

const GRADE_COLOR = {
  "A": "#22c55e",
  "B": "#eab308",
  "C": "#f97316",
  "D": "#ef4444",
};

function getGradeLetter(grade = "") {
  return grade.charAt(0) || "?";
}

export default function App() {
  const [image, setImage]             = useState(null);       // File object
  const [preview, setPreview]         = useState(null);       // data URL
  const [conditions, setConditions]   = useState([]);
  const [loading, setLoading]         = useState(false);
  const [result, setResult]           = useState(null);
  const [error, setError]             = useState(null);
  const [dragging, setDragging]       = useState(false);
  const fileRef                       = useRef();

  /* ── file helpers ─────────────────────────────────────── */
  const loadFile = (file) => {
    if (!file) return;
    setImage(file);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const onFileChange  = (e) => loadFile(e.target.files[0]);
  const onDrop        = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    loadFile(e.dataTransfer.files[0]);
  }, []);

  /* ── condition toggle ─────────────────────────────────── */
  const toggleCondition = (c) =>
    setConditions((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );

  /* ── analyse ──────────────────────────────────────────── */
  const analyse = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const fd = new FormData();
    fd.append("image", image);
    fd.append("conditions", JSON.stringify(conditions));

    try {
      const res = await fetch(`${API}/analyze`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── render ───────────────────────────────────────────── */
  return (
    <div style={styles.root}>
      {/* ── header ── */}
      <header style={styles.header}>
        <div style={styles.logo}>🥗</div>
        <div>
          <h1 style={styles.h1}>NutritionCoach</h1>
          <p style={styles.sub}>Snap your plate · Get instant nutrition insights</p>
        </div>
      </header>

      <main style={styles.main}>
        {/* ── left column ── */}
        <div style={styles.col}>

          {/* drop zone */}
          <div
            style={{ ...styles.dropzone, ...(dragging ? styles.dropzoneActive : {}) }}
            onClick={() => fileRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            {preview ? (
              <img src={preview} alt="preview" style={styles.preview} />
            ) : (
              <div style={styles.dropHint}>
                <span style={styles.dropIcon}>📷</span>
                <p style={styles.dropText}>Drop a food photo here</p>
                <p style={styles.dropSub}>or click to browse · jpg / png / webp</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={onFileChange}
            />
          </div>

          {/* conditions */}
          <div style={styles.card}>
            <p style={styles.cardLabel}>Health conditions (optional)</p>
            <div style={styles.chips}>
              {CONDITIONS.map((c) => {
                const active = conditions.includes(c);
                return (
                  <button
                    key={c}
                    onClick={() => toggleCondition(c)}
                    style={{ ...styles.chip, ...(active ? styles.chipActive : {}) }}
                  >
                    {active ? "✓ " : ""}{c.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* analyse button */}
          <button
            onClick={analyse}
            disabled={!image || loading}
            style={{ ...styles.btn, ...(!image || loading ? styles.btnDisabled : {}) }}
          >
            {loading ? "Analysing…" : "Analyse Plate"}
          </button>

          {error && <div style={styles.errorBox}>⚠ {error}</div>}
        </div>

        {/* ── right column — results ── */}
        <div style={styles.col}>
          {!result && !loading && (
            <div style={styles.emptyState}>
              <span style={{ fontSize: 48 }}>🍽️</span>
              <p style={styles.emptyText}>Your results will appear here</p>
            </div>
          )}

          {loading && (
            <div style={styles.emptyState}>
              <div style={styles.spinner} />
              <p style={styles.emptyText}>Running YOLO detection…</p>
            </div>
          )}

          {result && (
            <>
              {/* score */}
              <div style={styles.scoreCard}>
                <div>
                  <p style={styles.scoreLabel}>Nutrition Score</p>
                  <p style={styles.scoreGrade}>{result.score.grade}</p>
                </div>
                <div
                  style={{
                    ...styles.scoreBadge,
                    background: GRADE_COLOR[getGradeLetter(result.score.grade)] + "22",
                    color: GRADE_COLOR[getGradeLetter(result.score.grade)],
                    borderColor: GRADE_COLOR[getGradeLetter(result.score.grade)] + "55",
                  }}
                >
                  {result.score.value}
                </div>
              </div>

              {/* score breakdown */}
              <div style={styles.card}>
                <p style={styles.cardLabel}>Score breakdown</p>
                {Object.entries(result.score.breakdown).map(([k, v]) => (
                  <div key={k} style={styles.barRow}>
                    <span style={styles.barKey}>{k.replace(/_/g, " ")}</span>
                    <div style={styles.barTrack}>
                      <div style={{ ...styles.barFill, width: `${(v / 20) * 100}%` }} />
                    </div>
                    <span style={styles.barVal}>{v}/20</span>
                  </div>
                ))}
              </div>

              {/* totals */}
              <div style={styles.card}>
                <p style={styles.cardLabel}>Total nutrition</p>
                <div style={styles.macroGrid}>
                  {[
                    ["Calories",  result.totals.calories,  "kcal"],
                    ["Protein",   result.totals.protein_g,  "g"],
                    ["Carbs",     result.totals.carbs_g,    "g"],
                    ["Fat",       result.totals.fat_g,      "g"],
                    ["Fiber",     result.totals.fiber_g,    "g"],
                    ["Sodium",    result.totals.sodium_mg,  "mg"],
                    ["Calcium",   result.totals.calcium_mg, "mg"],
                    ["Iron",      result.totals.iron_mg,    "mg"],
                  ].map(([label, val, unit]) => (
                    <div key={label} style={styles.macroCell}>
                      <span style={styles.macroVal}>{val}</span>
                      <span style={styles.macroUnit}>{unit}</span>
                      <span style={styles.macroLabel}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* detected foods */}
              <div style={styles.card}>
                <p style={styles.cardLabel}>
                  Detected foods ({result.detected_foods.length})
                </p>
                {result.detected_foods.length === 0 && (
                  <p style={styles.mutedText}>No foods detected — try a clearer photo.</p>
                )}
                {result.detected_foods.map((f, i) => (
                  <div key={i} style={styles.foodRow}>
                    <div style={styles.foodLeft}>
                      <span style={styles.foodName}>{f.matched_to || f.food}</span>
                      {f.food !== f.matched_to && (
                        <span style={styles.foodRaw}> ({f.food})</span>
                      )}
                      <div style={styles.foodMeta}>
                        {f.quantity_g}g · {f.confidence}% conf · {f.box_ratio_pct}% frame
                      </div>
                    </div>
                    <div style={styles.foodRight}>
                      <span style={styles.foodCal}>{f.calories}</span>
                      <span style={styles.foodCalLabel}>kcal</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* flags */}
              {result.flagged.length > 0 && (
                <div style={{ ...styles.card, ...styles.flagCard }}>
                  <p style={{ ...styles.cardLabel, color: "#ef4444" }}>
                    ⚠ Restriction flags
                  </p>
                  {result.flagged.map((f, i) => (
                    <p key={i} style={styles.flagItem}>
                      ❌ <b>{f.food}</b> — avoid for {f.disease}
                    </p>
                  ))}
                </div>
              )}

              {/* recommendations */}
              {result.recommendations.length > 0 && (
                <div style={styles.card}>
                  <p style={styles.cardLabel}>Recommendations</p>
                  {result.recommendations.map((r, i) => (
                    <p key={i} style={styles.recItem}>{r}</p>
                  ))}
                </div>
              )}

              {/* AI summary */}
              {result.ai_summary && (
                <div style={{ ...styles.card, ...styles.summaryCard }}>
                  <p style={styles.cardLabel}>🤖 AI Dietitian says</p>
                  <p style={styles.summaryText}>{result.ai_summary}</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

/* ── styles ──────────────────────────────────────────────── */
const styles = {
  root: {
    minHeight: "100vh",
    background: "#0f1117",
    color: "#e8e8e8",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    padding: "0 0 60px",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "28px 40px 20px",
    borderBottom: "1px solid #1e2130",
  },
  logo: { fontSize: 36 },
  h1: {
    margin: 0,
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: "-0.5px",
    color: "#f0f0f0",
  },
  sub: { margin: "2px 0 0", fontSize: 13, color: "#6b7280" },
  main: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 24,
    maxWidth: 1100,
    margin: "28px auto 0",
    padding: "0 24px",
  },
  col: { display: "flex", flexDirection: "column", gap: 16 },

  /* drop zone */
  dropzone: {
    border: "2px dashed #2a2f45",
    borderRadius: 14,
    minHeight: 240,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    overflow: "hidden",
    transition: "border-color .2s, background .2s",
    background: "#13161f",
  },
  dropzoneActive: { borderColor: "#6366f1", background: "#1a1d2e" },
  dropHint: { textAlign: "center", padding: 32 },
  dropIcon: { fontSize: 40, display: "block", marginBottom: 10 },
  dropText: { margin: 0, fontSize: 15, fontWeight: 600, color: "#c9cad4" },
  dropSub: { margin: "6px 0 0", fontSize: 12, color: "#505568" },
  preview: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    maxHeight: 320,
    display: "block",
  },

  /* card */
  card: {
    background: "#13161f",
    border: "1px solid #1e2130",
    borderRadius: 12,
    padding: "16px 18px",
  },
  cardLabel: {
    margin: "0 0 12px",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#555c7a",
  },

  /* chips */
  chips: { display: "flex", flexWrap: "wrap", gap: 8 },
  chip: {
    padding: "5px 12px",
    borderRadius: 20,
    border: "1px solid #252a3a",
    background: "transparent",
    color: "#8890aa",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
    transition: "all .15s",
  },
  chipActive: {
    background: "#1e2340",
    borderColor: "#6366f1",
    color: "#a5b4fc",
  },

  /* button */
  btn: {
    padding: "13px 0",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: "0.02em",
    transition: "opacity .15s",
  },
  btnDisabled: { opacity: 0.4, cursor: "not-allowed" },

  errorBox: {
    background: "#1e0f0f",
    border: "1px solid #7f1d1d",
    color: "#fca5a5",
    borderRadius: 8,
    padding: "10px 14px",
    fontSize: 13,
  },

  /* empty / loading */
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 240,
    gap: 14,
    background: "#13161f",
    borderRadius: 14,
    border: "1px dashed #1e2130",
  },
  emptyText: { margin: 0, color: "#3d4460", fontSize: 14 },
  spinner: {
    width: 36,
    height: 36,
    border: "3px solid #1e2130",
    borderTop: "3px solid #6366f1",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },

  /* score */
  scoreCard: {
    background: "#13161f",
    border: "1px solid #1e2130",
    borderRadius: 12,
    padding: "16px 18px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scoreLabel: { margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#555c7a" },
  scoreGrade: { margin: "4px 0 0", fontSize: 16, fontWeight: 600, color: "#d1d5e8" },
  scoreBadge: {
    fontSize: 32,
    fontWeight: 800,
    width: 72,
    height: 72,
    borderRadius: 12,
    border: "1px solid",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    letterSpacing: "-1px",
  },

  /* bars */
  barRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 },
  barKey: { width: 130, fontSize: 12, color: "#8890aa", textTransform: "capitalize", flexShrink: 0 },
  barTrack: { flex: 1, height: 6, background: "#1e2130", borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", background: "linear-gradient(90deg,#6366f1,#8b5cf6)", borderRadius: 4, transition: "width .5s ease" },
  barVal: { fontSize: 12, color: "#555c7a", width: 36, textAlign: "right" },

  /* macro grid */
  macroGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 10,
  },
  macroCell: {
    background: "#0d1018",
    borderRadius: 8,
    padding: "10px 8px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  macroVal: { fontSize: 18, fontWeight: 700, color: "#d1d5e8" },
  macroUnit: { fontSize: 10, color: "#6366f1", fontWeight: 600 },
  macroLabel: { fontSize: 10, color: "#505568", marginTop: 2 },

  /* food rows */
  foodRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: "8px 0",
    borderBottom: "1px solid #1a1e2d",
  },
  foodLeft: { flex: 1 },
  foodName: { fontSize: 14, fontWeight: 600, color: "#c9cad4" },
  foodRaw: { fontSize: 12, color: "#555c7a" },
  foodMeta: { fontSize: 11, color: "#404660", marginTop: 3 },
  foodRight: { display: "flex", flexDirection: "column", alignItems: "flex-end" },
  foodCal: { fontSize: 16, fontWeight: 700, color: "#a5b4fc" },
  foodCalLabel: { fontSize: 10, color: "#555c7a" },

  /* flags */
  flagCard: { borderColor: "#7f1d1d", background: "#130e0e" },
  flagItem: { margin: "4px 0", fontSize: 13, color: "#fca5a5" },

  /* recommendations */
  recItem: {
    margin: "0 0 8px",
    fontSize: 13,
    color: "#9ca3b0",
    lineHeight: 1.6,
    paddingLeft: 4,
    borderLeft: "2px solid #2a2f45",
  },

  /* summary */
  summaryCard: { borderColor: "#1e2f45", background: "#0e141f" },
  summaryText: { margin: 0, fontSize: 14, color: "#9dafc5", lineHeight: 1.7 },
  mutedText: { margin: 0, fontSize: 13, color: "#404660" },
};

/* inject spinner keyframe */
const style = document.createElement("style");
style.textContent = "@keyframes spin { to { transform: rotate(360deg); } }";
document.head.appendChild(style);