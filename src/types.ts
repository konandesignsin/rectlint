export type RuleId =
  | 'OVERFLOW_X'
  | 'CLIPPED_TEXT'
  | 'OVERLAP'
  | 'BROKEN_IMAGE'
  | 'INTERCEPTED_CLICK'
  | 'TAP_TARGET'
  | 'LOW_CONTRAST'
  | 'ASPECT_DISTORTION'
  | 'WIDE_MEASURE'
  | 'TINY_TEXT'
  | 'FONT_SOUP'
  | 'MISSING_FOCUS_RING'
  | 'SLOP_COPY';

export type Severity = 'error' | 'warn';

export type ColorScheme = 'light' | 'dark';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutIssue {
  rule: RuleId;
  severity: Severity;
  viewport: number;
  colorScheme: ColorScheme;
  selector: string;
  message: string;
  detail: string;
  delta: string;
  hint: string;
  rect: BoundingBox;
}

export interface ViewportConfig {
  width: number;
  height: number;
  colorScheme: ColorScheme;
}

export interface ScanOptions {
  target: string;
  url: string;
  viewports: number[];
  dark: boolean;
  craft: boolean;
  screenshot: boolean;
  outDir: string;
  agent: boolean;
  json: boolean;
}

export interface ViewportScanSummary {
  width: number;
  height: number;
  colorScheme: ColorScheme;
  errors: number;
  warnings: number;
  durationMs: number;
  screenshotPath?: string;
}

export interface ScanResult {
  target: string;
  url: string;
  timestamp: string;
  durationMs: number;
  passed: boolean;
  errors: number;
  warnings: number;
  viewports: ViewportScanSummary[];
  issues: LayoutIssue[];
  screenshots: string[];
}
