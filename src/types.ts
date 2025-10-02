export interface DmcColor {
  name: string;
  dmc: string;
  hex: string;
}

export interface SavedPattern {
  id: string;
  createdAt: number;
  previewDataUrl: string;
  originalImageDataUrl: string;
  gridSize: number;
  threshold: number;
  fillShape: 'circle' | 'square';
  outlineOffset: number;
  selectedColor: DmcColor;
}
