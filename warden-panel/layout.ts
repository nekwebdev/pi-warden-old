export interface WardenPanelLayoutInput {
  width: number;
  avatarWidth: number;
  avatarLines: string[];
  statusRows: string[];
}

const SEPARATOR = "│";
const MIN_SPLIT_STATUS_WIDTH = 8;

function visibleWidth(text: string): number {
  return text.replace(/\x1b\[[0-9;]*m/g, "").length;
}

function truncateToWidth(text: string, width: number): string {
  if (width <= 0) return "";
  if (visibleWidth(text) <= width) return text;
  if (width === 1) return "…";
  return text.slice(0, width - 1) + "…";
}

function isImageProtocolLine(text: string): boolean {
  return text.includes("\x1b_G") || text.includes("\x1b]1337;File=");
}

function padOrTruncate(text: string, width: number): string {
  if (isImageProtocolLine(text)) return text + " ".repeat(width);
  const truncated = truncateToWidth(text, width);
  const pad = Math.max(0, width - visibleWidth(truncated));
  return truncated + " ".repeat(pad);
}

export function renderWardenPanelLayout(input: WardenPanelLayoutInput): string[] {
  const width = Math.max(0, input.width);
  const avatarWidth = Math.max(0, input.avatarWidth);
  const splitOverhead = 3;
  const statusWidth = width - avatarWidth - splitOverhead;

  if (statusWidth < MIN_SPLIT_STATUS_WIDTH) {
    return input.statusRows.map((row) => truncateToWidth(row, width));
  }

  const rowCount = Math.max(input.avatarLines.length, input.statusRows.length);
  const rows: string[] = [];

  for (let index = 0; index < rowCount; index += 1) {
    const avatar = padOrTruncate(input.avatarLines[index] ?? "", avatarWidth);
    const status = truncateToWidth(input.statusRows[index] ?? "", statusWidth);
    rows.push(`${avatar} ${SEPARATOR} ${status}`);
  }

  return rows;
}
