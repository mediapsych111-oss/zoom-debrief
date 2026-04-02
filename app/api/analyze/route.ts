import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { transcript, speakerName } = await req.json();

  if (!transcript?.trim() || !speakerName?.trim()) {
    return NextResponse.json({ error: "Transcript and speaker name are required." }, { status: 400 });
  }

  // Normalize transcript — split on speaker labels so continuous-text formats work too
  // Handles both line-per-speaker and run-together formats
  const normalized = transcript
    .replace(/\[[\d:]+\]/g, "") // strip timestamps like [38:50]
    .replace(/([A-Z][a-zA-Z\s]+):/g, "\n$1:"); // ensure each speaker starts on a new line

  const lines = normalized.split("\n").map((l: string) => l.trim()).filter(Boolean);
  const speakerLines = lines
    .filter((line: string) => {
      const lower = line.toLowerCase();
      const nameLower = speakerName.toLowerCase();
      return lower.startsWith(nameLower + ":") || lower.startsWith(nameLower + " ");
    })
    .map((line: string) => line.replace(new RegExp(`^${speakerName}:?\\s*`, "i"), "").trim())
    .filter(Boolean);

  if (speakerLines.length === 0) {
    return NextResponse.json(
      { error: `No lines found for "${speakerName}" in the transcript. Check that the name matches exactly how it appears.` },
      { status: 400 }
    );
  }

  const speakerText = speakerLines.join("\n");

  const prompt = `You are analyzing the spoken language of one participant in a meeting to identify cognitive biases and distortions. Return JSON only — no markdown, no other text.

Speaker: ${speakerName}
Their lines from the meeting:
"""
${speakerText}
"""

Detect any of these distortions:
- Catastrophizing: magnifying negatives, expecting disaster
- Overgeneralization: "always/never" thinking, sweeping conclusions
- Black-and-white thinking: all-or-nothing, no middle ground
- Mind reading: assuming you know what others think or feel
- Fortune telling: predicting negative outcomes as certain fact
- Emotional reasoning: treating feelings as objective facts
- Personalization: taking undue blame or responsibility
- Labeling: global label instead of describing specific behavior
- Anchoring: over-weighting first information
- Availability bias: judging likelihood by how easily examples come to mind
- Framing effect: swayed by presentation rather than content
- Confirmation bias: seeking info to confirm existing beliefs
- Sunk cost fallacy: continuing due to past investment
- Attribution error: blaming character instead of circumstance

Return this exact JSON:
{
  "distortions": [
    {
      "quote": "exact phrase from their lines",
      "type": "Distortion Name",
      "explanation": "one sentence why this is a distortion",
      "context": "brief note on what was happening in the conversation at this point"
    }
  ],
  "patterns": [
    "pattern observed across multiple statements (e.g. 'tends to catastrophize under deadline pressure')"
  ],
  "summary": "2-3 sentence overall assessment of the thinking patterns present",
  "top_reframe": "the single most important reframe or reflection for this person based on what you saw"
}

If no distortions found: {"distortions": [], "patterns": [], "summary": "No significant distortions detected in this meeting.", "top_reframe": ""}`;

  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      tools: [
        {
          name: "report_distortions",
          description: "Report the cognitive distortions found in the speaker's lines.",
          input_schema: {
            type: "object" as const,
            properties: {
              distortions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    quote: { type: "string", description: "Exact phrase from their lines" },
                    type: { type: "string", description: "Distortion name" },
                    explanation: { type: "string", description: "One sentence why this is a distortion" },
                    context: { type: "string", description: "Brief note on what was happening in the conversation" },
                  },
                  required: ["quote", "type", "explanation", "context"],
                },
              },
              patterns: {
                type: "array",
                items: { type: "string" },
                description: "Patterns observed across multiple statements",
              },
              summary: { type: "string", description: "2-3 sentence overall assessment" },
              top_reframe: { type: "string", description: "Single most important reframe for this person" },
            },
            required: ["distortions", "patterns", "summary", "top_reframe"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "report_distortions" },
      messages: [{ role: "user", content: prompt }],
    });

    const toolUse = message.content.find((b) => b.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") throw new Error("No tool call in response");

    return NextResponse.json(toolUse.input);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Analysis error:", message);
    return NextResponse.json({ error: `Analysis failed: ${message}` }, { status: 500 });
  }
}
