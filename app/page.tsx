"use client";

import { useState } from "react";

const PLACEHOLDER = `Paste your meeting transcript here. Works with Zoom, Google Meet, Teams, Otter.ai, or any transcript format.

Example:
Bryan: I just want to be clear — this always happens with this client. Every single time we try to move forward, something falls apart.
Sarah: I think we can still make it work if we adjust the timeline.
Bryan: There's no point. It's never going to close the way we need it to.`;

interface Distortion {
  quote: string;
  type: string;
  explanation: string;
  context: string;
}

interface AnalysisResult {
  distortions: Distortion[];
  patterns: string[];
  summary: string;
  top_reframe: string;
}

export default function Home() {
  const [transcript, setTranscript] = useState("");
  const [speakerName, setSpeakerName] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    if (!transcript.trim() || !speakerName.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, speakerName }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B1A2B] text-white">
      <header className="border-b border-white/10 px-6 py-5">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-xl font-semibold tracking-tight">Meeting Debrief</h1>
          <p className="text-sm text-white/50 mt-0.5">
            See the cognitive patterns in your own words — after every meeting.
          </p>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">

        {/* Speaker name */}
        <section className="space-y-2">
          <label className="block text-sm font-medium text-white/70">
            Your name in the transcript
          </label>
          <input
            type="text"
            value={speakerName}
            onChange={(e) => setSpeakerName(e.target.value)}
            placeholder='e.g. "Bryan" or "Bryan Odom"'
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20"
          />
          <p className="text-xs text-white/30">
            Only your lines will be analyzed — not other speakers.
          </p>
        </section>

        {/* Transcript */}
        <section className="space-y-2">
          <label className="block text-sm font-medium text-white/70">
            Transcript
          </label>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={PLACEHOLDER}
            rows={16}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm text-white placeholder:text-white/20 resize-none focus:outline-none focus:ring-1 focus:ring-white/20 leading-relaxed"
          />
          <div className="flex justify-end">
            <button
              onClick={analyze}
              disabled={loading || !transcript.trim() || !speakerName.trim()}
              className="px-5 py-2 text-sm font-medium bg-[#2B78A6] hover:bg-[#3589ba] disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors"
            >
              {loading ? "Analyzing..." : "Analyze Meeting"}
            </button>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <section className="space-y-4 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-5 space-y-3">
                <div className="h-4 bg-white/10 rounded w-1/3" />
                <div className="h-3 bg-white/10 rounded w-full" />
                <div className="h-3 bg-white/10 rounded w-4/5" />
              </div>
            ))}
          </section>
        )}

        {/* Results */}
        {result && !loading && (
          <section className="space-y-4">

            {/* Summary */}
            <div className="bg-[#0B3C5D]/60 border border-[#2B78A6]/30 rounded-lg px-5 py-4">
              <span className="text-xs text-[#2B78A6] uppercase tracking-wider font-medium block mb-2">
                {result.distortions.length === 0
                  ? "No distortions detected"
                  : `${result.distortions.length} distortion${result.distortions.length !== 1 ? "s" : ""} flagged`}
              </span>
              <p className="text-sm text-white/70 leading-relaxed">{result.summary}</p>
            </div>

            {/* Distortion cards */}
            {result.distortions.map((d, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-xs text-white/30 font-mono mt-0.5 shrink-0">{i + 1}</span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{d.type}</h3>
                    {d.context && (
                      <p className="text-xs text-white/30 mt-0.5">{d.context}</p>
                    )}
                  </div>
                </div>
                <blockquote className="border-l-2 border-[#2B78A6] pl-3 text-sm text-white/60 italic leading-relaxed">
                  &ldquo;{d.quote}&rdquo;
                </blockquote>
                <p className="text-sm text-white/75 leading-relaxed">{d.explanation}</p>
              </div>
            ))}

            {/* Patterns */}
            {result.patterns && result.patterns.length > 0 && (
              <div className="bg-white/[0.04] border border-white/10 rounded-lg px-5 py-4">
                <span className="text-xs text-white/30 uppercase tracking-wider font-medium block mb-2">
                  Patterns in your language
                </span>
                <ul className="space-y-1.5">
                  {result.patterns.map((p, i) => (
                    <li key={i} className="text-sm text-white/70 leading-relaxed">• {p}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Top reframe */}
            {result.top_reframe && (
              <div className="bg-white/[0.04] border border-white/10 rounded-lg px-5 py-4">
                <span className="text-xs text-white/30 uppercase tracking-wider font-medium block mb-2">
                  One thing worth sitting with
                </span>
                <p className="text-sm text-white/80 leading-relaxed">{result.top_reframe}</p>
              </div>
            )}

          </section>
        )}
      </div>
    </main>
  );
}
