import { allocateImageId, deleteKittyImage, encodeKitty } from "@earendil-works/pi-tui";
import { readFileSync } from "node:fs";

export interface KittyImageRenderOptions {
  widthCells?: number;
  heightCells?: number;
  imageId?: number;
}

const DEFAULT_KITTY_IMAGE_ID = allocateImageId();

function normalizeCellCount(value: number | undefined): number | undefined {
  return value === undefined ? undefined : Math.max(1, Math.trunc(value));
}

export function renderKittyImageLine(imagePath: string, options: KittyImageRenderOptions = {}): string {
  const base64Data = readFileSync(imagePath).toString("base64");
  const imageId = options.imageId ?? DEFAULT_KITTY_IMAGE_ID;
  return deleteKittyImage(imageId) + encodeKitty(base64Data, {
    columns: normalizeCellCount(options.widthCells),
    rows: normalizeCellCount(options.heightCells),
    imageId,
    moveCursor: false,
  });
}
