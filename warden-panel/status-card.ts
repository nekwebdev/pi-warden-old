import { WARDEN_SEGMENT_ROWS } from "./segment-map.ts";

export type WardenStatusRow = "identity" | "resource" | "project";

export interface WardenStatusSegments {
  model?: string;
  provider?: string;
  thinking?: string;
  autoCompact?: string;
  context?: string;
  tokens?: string;
  cost?: string;
  git?: string;
  stash?: string;
  bashMode?: string;
  shellMode?: string;
}

export interface WardenCustomItem {
  row: WardenStatusRow;
  text: string;
}

export interface WardenStatusCardInput {
  segments: WardenStatusSegments;
  customItems?: WardenCustomItem[];
  activity?: string;
}

const ROW_ORDER: WardenStatusRow[] = ["identity", "resource", "project"];

function present(value: string | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function rowValues(input: WardenStatusCardInput, row: WardenStatusRow): string[] {
  const segmentValues = WARDEN_SEGMENT_ROWS[row]
    .map((key) => present(input.segments[key]))
    .filter((value): value is string => value !== null);

  const customValues = (input.customItems ?? [])
    .filter((item) => item.row === row)
    .map((item) => present(item.text))
    .filter((value): value is string => value !== null);

  return [...segmentValues, ...customValues];
}

export function renderWardenStatusCard(input: WardenStatusCardInput): string[] {
  const rows = ROW_ORDER
    .map((row) => rowValues(input, row))
    .filter((values) => values.length > 0)
    .map((values) => values.join(" · "));

  const activity = present(input.activity);
  if (activity) rows.push(activity);

  return rows;
}
