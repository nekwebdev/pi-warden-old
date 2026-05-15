export interface KittyImageRenderOptions {
  widthCells?: number;
  heightCells?: number;
}

function encodePath(imagePath: string): string {
  return Buffer.from(imagePath, "utf8").toString("base64");
}

export function renderKittyImageLine(imagePath: string, options: KittyImageRenderOptions = {}): string {
  const dimensions = [
    options.widthCells === undefined ? undefined : `c=${Math.max(1, Math.trunc(options.widthCells))}`,
    options.heightCells === undefined ? undefined : `r=${Math.max(1, Math.trunc(options.heightCells))}`,
  ].filter((value): value is string => value !== undefined);
  const control = ["f=100", "t=f", "a=T", ...dimensions].join(",");
  return `\x1b_G${control};${encodePath(imagePath)}\x1b\\`;
}
