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
  shellMode?: string;
  path?: string;
}

export interface WardenCustomItem {
  row: WardenStatusRow;
  text: string;
}

export interface WardenStatusCardInput {
  segments: WardenStatusSegments;
  customItems?: WardenCustomItem[];
  extensionStatus?: string;
  activity?: string;
}

const LINE_ONE_ROWS: WardenStatusRow[] = ["identity", "resource"];
const LINE_THREE_ROWS: WardenStatusRow[] = ["project"];
const INFO_SEPARATOR = " ◈ ";
const PROJECT_SEPARATOR = INFO_SEPARATOR;
const EMPTY_EXTENSION_STATUS = "⟡ No MCP servers or extension statuses configured ⟡";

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
  const infoValues = LINE_ONE_ROWS.flatMap((row) => rowValues(input, row));
  const projectValues = LINE_THREE_ROWS.flatMap((row) => rowValues(input, row));
  const extensionStatus = present(input.extensionStatus) ?? EMPTY_EXTENSION_STATUS;
  const activity = present(input.activity);

  return [
    activity ?? "",
    infoValues.join(INFO_SEPARATOR),
    extensionStatus,
    projectValues.join(PROJECT_SEPARATOR),
  ];
}
