"use client";

import { useMemo, useState } from "react";

const SAMPLE_DATA = [
  "A->B",
  "A->C",
  "B->D",
  "C->E",
  "E->F",
  "X->Y",
  "Y->Z",
  "Z->X",
  "P->Q",
  "Q->R",
  "G->H",
  "G->H",
  "G->I",
  "hello",
  "1->2",
  "A->"
].join("\n");

const parseTextToData = (text) =>
  text
    .split(/\r?\n|,/)
    .map((entry) => entry.trim());

const stringifyJson = (value) => JSON.stringify(value, null, 2);
const DEFAULT_API_BASE_URL = "http://localhost:3001";

const normalizeApiBaseUrl = (rawValue) => {
  if (typeof rawValue !== "string") {
    return DEFAULT_API_BASE_URL;
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return DEFAULT_API_BASE_URL;
  }

  const withoutTrailingSlash = trimmed.replace(/\/+$/, "");
  const normalized = withoutTrailingSlash.replace(/\/bfhl$/i, "");

  return normalized || DEFAULT_API_BASE_URL;
};

export default function HomePage() {
  const [rawInput, setRawInput] = useState(SAMPLE_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const apiBaseUrl = useMemo(
    () => normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
    []
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = parseTextToData(rawInput);
      const response = await fetch(`${apiBaseUrl}/bfhl`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ data })
      });

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("API returned a non-JSON response.");
      }

      if (!response.ok) {
        throw new Error(payload?.error || "API request failed.");
      }

      setResult(payload);
    } catch (submitError) {
      setResult(null);
      setError(submitError instanceof Error ? submitError.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  const handleUseSample = () => {
    setRawInput(SAMPLE_DATA);
  };

  return (
    <main>
      <header className="page-header">
        <p className="kicker">Round 1 SRM Challenge</p>
        <h1>BFHL Hierarchy Analyzer</h1>
        <p>
          Submit edge relations, inspect parsed hierarchy groups, and review invalid / duplicate
          entries with evaluator-ready API output.
        </p>
      </header>

      <section className="layout-grid">
        <article className="card">
          <h2>Input Edges</h2>
          <p className="input-helper">
            Enter one edge per line (or comma-separated), e.g. <code>A-&gt;B</code>.
          </p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="edge-input" className="input-helper">
              Node list
            </label>
            <textarea
              id="edge-input"
              name="edges"
              value={rawInput}
              onChange={(event) => setRawInput(event.target.value)}
              placeholder="A->B&#10;A->C&#10;B->D"
              aria-describedby="edge-input-help"
              required
            />
            <div id="edge-input-help" className="input-helper">
              Trimming is applied before submission.
            </div>
            <div className="actions">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? "Processing..." : "Submit to /bfhl"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleUseSample}
                disabled={loading}
              >
                Use sample
              </button>
            </div>
          </form>
          {error ? (
            <div className="error-banner" role="alert" aria-live="polite">
              {error}
            </div>
          ) : null}
        </article>

        <article className="card">
          <h2>API Response</h2>
          <p className="input-helper">
            Full response JSON is shown first, followed by the implemented parsed view.
          </p>

          <section className="response-panel" aria-label="Live API response">
            <h3>Response</h3>
            {result ? (
              <pre>{stringifyJson(result)}</pre>
            ) : (
              <div className="placeholder">No response yet. Submit input to preview runtime output.</div>
            )}
          </section>

          <section className="implemented-view" aria-label="Implemented parsed response view">
            <h3>Implemented Parsed View</h3>
            {!result ? (
              <div className="placeholder">
                No response yet. Submit input to render hierarchies, summary, and metadata.
              </div>
            ) : (
              <>
                <div className="identity">
                  <div className="identity-row">
                    <span className="identity-label">user_id</span>
                    <span className="identity-value">{result.user_id}</span>
                  </div>
                  <div className="identity-row">
                    <span className="identity-label">email_id</span>
                    <span className="identity-value">{result.email_id}</span>
                  </div>
                  <div className="identity-row">
                    <span className="identity-label">college_roll_number</span>
                    <span className="identity-value">{result.college_roll_number}</span>
                  </div>
                </div>

                <div className="summary-grid">
                  <div className="metric">
                    <div className="label">Total Trees</div>
                    <div className="value">{result.summary?.total_trees ?? 0}</div>
                  </div>
                  <div className="metric">
                    <div className="label">Total Cycles</div>
                    <div className="value">{result.summary?.total_cycles ?? 0}</div>
                  </div>
                  <div className="metric">
                    <div className="label">Largest Tree Root</div>
                    <div className="value">{result.summary?.largest_tree_root || "-"}</div>
                  </div>
                </div>

                <div className="badge-list" aria-label="Invalid entries">
                  {(result.invalid_entries || []).map((entry, index) => (
                    <span className="badge" key={`invalid-${entry}-${index}`}>
                      invalid: {entry}
                    </span>
                  ))}
                  {(result.duplicate_edges || []).map((entry, index) => (
                    <span className="badge" key={`dup-${entry}-${index}`}>
                      duplicate: {entry}
                    </span>
                  ))}
                  {(result.invalid_entries || []).length === 0 &&
                  (result.duplicate_edges || []).length === 0 ? (
                    <span className="badge">No invalid or duplicate edges</span>
                  ) : null}
                </div>

                <div className="tree-grid">
                  {(result.hierarchies || []).map((hierarchy) => (
                    <div key={hierarchy.root} className="tree-card">
                      <div className="tree-head">
                        <div className="tree-title">Root: {hierarchy.root}</div>
                        {hierarchy.has_cycle ? (
                          <div className="tree-meta cycle-flag">Cycle detected</div>
                        ) : (
                          <div className="tree-meta">Depth: {hierarchy.depth}</div>
                        )}
                      </div>
                      <pre>{stringifyJson(hierarchy.tree)}</pre>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </article>
      </section>
    </main>
  );
}

