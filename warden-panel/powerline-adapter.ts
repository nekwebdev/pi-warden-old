import type { StatusLineSegmentId } from "../types.ts";
import type { WardenCustomItem, WardenStatusCardInput, WardenStatusRow, WardenStatusSegments } from "./status-card.ts";

export interface RenderedPowerlineSegment {
  id: StatusLineSegmentId;
  content: string;
  visible: boolean;
}

export interface PowerlineAdapterInput {
  renderedSegments: RenderedPowerlineSegment[];
  activity?: string;
}

const ANSI_PATTERN = /\x1b\[[0-9;]*m/g;

const DIRECT_SEGMENT_FIELDS: Partial<Record<StatusLineSegmentId, keyof WardenStatusSegments>> = {
  model: "model",
  thinking: "thinking",
  context_pct: "context",
  context_total: "context",
  cost: "cost",
  git: "git",
  shell_mode: "shellMode",
};

const TOKEN_SEGMENTS = new Set<StatusLineSegmentId>([
  "token_in",
  "token_out",
  "token_total",
  "cache_read",
  "cache_write",
]);

const CUSTOM_ITEM_ROWS: Partial<Record<StatusLineSegmentId, WardenStatusRow>> = {
  hostname: "identity",
  session: "identity",
  path: "project",
  subagents: "project",
  time: "resource",
  time_spent: "resource",
  extension_statuses: "resource",
};

function cleanRenderedText(content: string): string | null {
  const cleaned = content.replace(ANSI_PATTERN, "").trim();
  return cleaned ? cleaned : null;
}

function appendSegment(segments: WardenStatusSegments, field: keyof WardenStatusSegments, text: string): void {
  const existing = segments[field];
  segments[field] = existing ? `${existing} · ${text}` : text;
}

function customRowFor(id: StatusLineSegmentId): WardenStatusRow {
  if (id.startsWith("custom:")) return "project";
  return CUSTOM_ITEM_ROWS[id] ?? "project";
}

export function adaptPowerlineSegmentsToWardenStatus(input: PowerlineAdapterInput): WardenStatusCardInput {
  const segments: WardenStatusSegments = {};
  const customItems: WardenCustomItem[] = [];

  for (const segment of input.renderedSegments) {
    if (!segment.visible) continue;

    const text = cleanRenderedText(segment.content);
    if (!text) continue;

    if (TOKEN_SEGMENTS.has(segment.id)) {
      appendSegment(segments, "tokens", text);
      continue;
    }

    const directField = DIRECT_SEGMENT_FIELDS[segment.id];
    if (directField) {
      appendSegment(segments, directField, text);
      continue;
    }

    customItems.push({ row: customRowFor(segment.id), text });
  }

  return {
    segments,
    customItems,
    ...(cleanRenderedText(input.activity ?? "") ? { activity: cleanRenderedText(input.activity ?? "") ?? undefined } : {}),
  };
}
