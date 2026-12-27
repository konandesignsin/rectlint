import type { ColorScheme, LayoutIssue } from './types.js';

export interface CheckContext {
  viewportWidth: number;
  colorScheme: ColorScheme;
  craft?: boolean;
}

/**
 * Self-contained browser-side layout check engine passed to `page.evaluate`.
 * All helpers live strictly inside this function so bundling never breaks serialization.
 */
export function runLayoutChecks(ctx: CheckContext): LayoutIssue[] {
  const { viewportWidth, colorScheme, craft = false } = ctx;
  const innerWidth = window.innerWidth;
  const issues: LayoutIssue[] = [];

  const NON_VISUAL_TAGS = new Set([
    'HEAD',
    'TITLE',
    'META',
    'LINK',
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'BASE',
  ]);

  const OVERLAP_SKIP_TAGS = new Set([
    'HEAD',
    'TITLE',
    'META',
    'LINK',
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'BR',
    'WBR',
    'HR',
    'SOURCE',
    'TRACK',
    'OPTION',
    'OPTGROUP',
  ]);

  const CONTRAST_SKIP_TAGS = new Set([
    'HEAD',
    'TITLE',
    'META',
    'LINK',
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'OPTION',
    'OPTGROUP',
    'SELECT',
    'TEXTAREA',
    'INPUT',
  ]);

  const SR_CLASS_NAMES = [
    'sr-only',
    'visually-hidden',
    'screen-reader-text',
    'screen-reader-only',
    'a11y-hidden',
  ];

  const visibilityCache = new WeakMap<Element, boolean>();
  const srCache = new WeakMap<Element, boolean>();

  function isOverflowHidden(value: string): boolean {
    return value === 'hidden' || value === 'clip';
  }

  function isOverflowClippingX(value: string): boolean {
    return value === 'hidden' || value === 'clip' || value === 'auto' || value === 'scroll';
  }

  function isSafeId(id: string): boolean {
    return /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(id);
  }

  function buildSelector(el: Element): string {
    const parts: string[] = [];
    let current: Element | null = el;
    let depth = 0;

    while (current && current.nodeType === 1 && depth < 4) {
      const tag = current.tagName.toLowerCase();
      if (tag === 'html') {
        if (parts.length === 0) parts.push('html');
        break;
      }

      if (current.id && isSafeId(current.id)) {
        parts.unshift(`${tag}#${current.id}`);
        break;
      }

      let part = tag;
      if (current.classList.length > 0) {
        const classes = Array.from(current.classList)
          .filter((c) => /^[a-zA-Z0-9_-]{1,32}$/.test(c))
          .slice(0, 2);
        if (classes.length > 0) {
          part += '.' + classes.join('.');
        }
      }

      if (tag !== 'body' && current.parentElement) {
        const siblings = Array.from(current.parentElement.children).filter(
          (child) => child.tagName === current!.tagName
        );
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          part += `:nth-of-type(${index})`;
        }
      }

      parts.unshift(part);
      if (tag === 'body') break;
      current = current.parentElement;
      depth += 1;
    }

    return parts.join(' > ');
  }

  function toDocRect(rect: DOMRect | { left: number; top: number; width: number; height: number }) {
    return {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.max(1, Math.round(rect.width)),
      height: Math.max(1, Math.round(rect.height)),
    };
  }

  function isEffectivelyVisible(el: Element): boolean {
    const cached = visibilityCache.get(el);
    if (cached !== undefined) return cached;

    if (NON_VISUAL_TAGS.has(el.tagName)) {
      visibilityCache.set(el, false);
      return false;
    }

    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.visibility === 'collapse' ||
      parseFloat(style.opacity || '1') <= 0
    ) {
      visibilityCache.set(el, false);
      return false;
    }

    const parent = el.parentElement;
    if (parent && parent.tagName !== 'HTML') {
      if (!isEffectivelyVisible(parent)) {
        visibilityCache.set(el, false);
        return false;
      }
    }

    visibilityCache.set(el, true);
    return true;
  }

  function isVisuallyHidden(el: Element): boolean {
    const cached = srCache.get(el);
    if (cached !== undefined) return cached;

    for (const cls of SR_CLASS_NAMES) {
      if (el.classList.contains(cls)) {
        srCache.set(el, true);
        return true;
      }
    }

    const style = window.getComputedStyle(el);
    const clip = (style.clip || '').replace(/\s+/g, '');
    const clipPath = (style.clipPath || '').replace(/\s+/g, '');
    if (
      clip === 'rect(0px,0px,0px,0px)' ||
      clip === 'rect(0,0,0,0)' ||
      clipPath === 'inset(50%)' ||
      clipPath === 'inset(100%)'
    ) {
      srCache.set(el, true);
      return true;
    }

    if (
      (style.position === 'absolute' || style.position === 'fixed') &&
      (isOverflowHidden(style.overflowX) || isOverflowHidden(style.overflowY))
    ) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 2 && rect.height <= 2) {
        srCache.set(el, true);
        return true;
      }
    }

    const parent = el.parentElement;
    if (parent && parent.tagName !== 'BODY' && parent.tagName !== 'HTML') {
      if (isVisuallyHidden(parent)) {
        srCache.set(el, true);
        return true;
      }
    }

    srCache.set(el, false);
    return false;
  }

  function hasDirectNonEmptyText(el: Element): Text[] {
    const textNodes: Text[] = [];
    for (let i = 0; i < el.childNodes.length; i += 1) {
      const node = el.childNodes[i];
      if (node.nodeType === 3 && (node.nodeValue || '').trim().length > 0) {
        textNodes.push(node as Text);
      }
    }
    return textNodes;
  }

  function isClippedHorizontallyByAncestor(el: Element): boolean {
    let parent = el.parentElement;
    while (parent && parent.tagName !== 'HTML') {
      const style = window.getComputedStyle(parent);
      if (isOverflowClippingX(style.overflowX)) {
        const parentRect = parent.getBoundingClientRect();
        if (parentRect.right <= innerWidth + 1) {
          return true;
        }
      }
      parent = parent.parentElement;
    }
    return false;
  }

  function parseCssColor(raw: string): { r: number; g: number; b: number; a: number } | null {
    const input = raw.trim().toLowerCase();
    if (!input || input === 'transparent') {
      return { r: 0, g: 0, b: 0, a: 0 };
    }

    // rgb(...) / rgba(...) — comma or space separated
    const rgbMatch = input.match(/^rgba?\(([^)]+)\)$/);
    if (rgbMatch) {
      const body = rgbMatch[1].trim();
      const slashParts = body.split('/');
      const colorPart = slashParts[0].trim();
      const channels = colorPart.includes(',')
        ? colorPart.split(',').map((s) => s.trim())
        : colorPart.split(/\s+/).filter(Boolean);
      if (channels.length < 3) return null;

      const parseChannel = (val: string): number => {
        if (val.endsWith('%')) return (parseFloat(val) / 100) * 255;
        return parseFloat(val);
      };
      const r = Math.min(255, Math.max(0, parseChannel(channels[0])));
      const g = Math.min(255, Math.max(0, parseChannel(channels[1])));
      const b = Math.min(255, Math.max(0, parseChannel(channels[2])));

      let a = 1;
      if (slashParts.length > 1) {
        const rawA = slashParts[1].trim();
        a = rawA.endsWith('%') ? parseFloat(rawA) / 100 : parseFloat(rawA);
      } else if (channels.length >= 4) {
        const rawA = channels[3].trim();
        a = rawA.endsWith('%') ? parseFloat(rawA) / 100 : parseFloat(rawA);
      }

      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null;
      return { r, g, b, a: Math.min(1, Math.max(0, a)) };
    }

    // color(srgb r g b / a)
    const srgbMatch = input.match(/^color\(\s*srgb\s+([^)]+)\)$/);
    if (srgbMatch) {
      const body = srgbMatch[1].trim();
      const slashParts = body.split('/');
      const channels = slashParts[0].trim().split(/\s+/).filter(Boolean);
      if (channels.length < 3) return null;
      const r = Math.min(255, Math.max(0, parseFloat(channels[0]) * 255));
      const g = Math.min(255, Math.max(0, parseFloat(channels[1]) * 255));
      const b = Math.min(255, Math.max(0, parseFloat(channels[2]) * 255));
      let a = 1;
      if (slashParts.length > 1) {
        const rawA = slashParts[1].trim();
        a = rawA.endsWith('%') ? parseFloat(rawA) / 100 : parseFloat(rawA);
      }
      if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null;
      return { r, g, b, a: Math.min(1, Math.max(0, a)) };
    }

    return null;
  }

  function blendOver(
    src: { r: number; g: number; b: number; a: number },
    dst: { r: number; g: number; b: number }
  ): { r: number; g: number; b: number } {
    const a = src.a;
    return {
      r: src.r * a + dst.r * (1 - a),
      g: src.g * a + dst.g * (1 - a),
      b: src.b * a + dst.b * (1 - a),
    };
  }

  function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
    const toLinear = (c: number) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  }

  function contrastRatio(
    a: { r: number; g: number; b: number },
    b: { r: number; g: number; b: number }
  ): number {
    const l1 = relativeLuminance(a);
    const l2 = relativeLuminance(b);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function toHex(rgb: { r: number; g: number; b: number }): string {
    const part = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
    return `#${part(rgb.r)}${part(rgb.g)}${part(rgb.b)}`;
  }

  function getEffectiveBackground(el: Element): { r: number; g: number; b: number } | null {
    const layers: Array<{ r: number; g: number; b: number; a: number }> = [];
    let current: Element | null = el;
    let base: { r: number; g: number; b: number } | null = null;

    while (current) {
      const style = window.getComputedStyle(current);
      if (style.backgroundImage && style.backgroundImage !== 'none') {
        // Skip contrast checks when any layer between text and opaque bg paints a gradient/image.
        return null;
      }

      const bg = parseCssColor(style.backgroundColor);
      if (bg && bg.a > 0) {
        const nodeOpacity = Math.min(1, Math.max(0, parseFloat(style.opacity || '1')));
        const effectiveAlpha = bg.a * nodeOpacity;
        if (effectiveAlpha >= 0.999) {
          base = { r: bg.r, g: bg.g, b: bg.b };
          break;
        }
        layers.push({ r: bg.r, g: bg.g, b: bg.b, a: effectiveAlpha });
      }

      current = current.parentElement;
    }

    if (!base) {
      const rootScheme = window.getComputedStyle(document.documentElement).colorScheme || '';
      const isDarkCanvas = colorScheme === 'dark' && rootScheme.includes('dark');
      base = isDarkCanvas ? { r: 18, g: 18, b: 18 } : { r: 255, g: 255, b: 255 };
    }

    let result = base;
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      result = blendOver(layers[i], result);
    }
    return result;
  }

  const allElements = Array.from(document.querySelectorAll('*'));

  // 1. OVERFLOW_X (error)
  const docScrollWidth = document.documentElement.scrollWidth;
  if (docScrollWidth > innerWidth + 1) {
    interface OverflowCandidate {
      el: Element;
      rect: DOMRect;
      overflowPx: number;
    }

    const candidates: OverflowCandidate[] = [];
    for (const el of allElements) {
      if (el.tagName === 'HTML' || el.tagName === 'BODY') continue;
      if (el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName.toLowerCase() !== 'svg') {
        continue;
      }
      if (!isEffectivelyVisible(el)) continue;

      const style = window.getComputedStyle(el);
      if (style.position === 'fixed') continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.right <= innerWidth + 1) continue;
      if (isClippedHorizontallyByAncestor(el)) continue;

      candidates.push({
        el,
        rect,
        overflowPx: rect.right - innerWidth,
      });
    }

    // Keep shallowest root offenders so children inside a wide container aren't duplicated.
    const candidateMap = new Map<Element, OverflowCandidate>();
    for (const c of candidates) {
      candidateMap.set(c.el, c);
    }

    const roots = candidates.filter((candidate) => {
      let parent = candidate.el.parentElement;
      while (parent && parent.tagName !== 'BODY' && parent.tagName !== 'HTML') {
        const parentCand = candidateMap.get(parent);
        if (parentCand && candidate.rect.right <= parentCand.rect.right + 1) {
          return false;
        }
        parent = parent.parentElement;
      }
      return true;
    });

    roots.sort((a, b) => b.overflowPx - a.overflowPx);
    const topOffenders = roots.slice(0, 5);

    if (topOffenders.length > 0) {
      for (const item of topOffenders) {
        const px = Math.round(item.overflowPx);
        issues.push({
          rule: 'OVERFLOW_X',
          severity: 'error',
          viewport: viewportWidth,
          colorScheme,
          selector: buildSelector(item.el),
          message: `Element extends ${px}px past the right edge of the ${viewportWidth}px viewport.`,
          detail: `right=${Math.round(item.rect.right)}px > viewport=${innerWidth}px (doc scrollWidth=${docScrollWidth}px)`,
          delta: `+${px}px`,
          hint: 'Use max-width: 100%, remove fixed width/min-width, or wrap in overflow-x: auto',
          rect: toDocRect(item.rect),
        });
      }
    } else {
      const px = Math.round(docScrollWidth - innerWidth);
      issues.push({
        rule: 'OVERFLOW_X',
        severity: 'error',
        viewport: viewportWidth,
        colorScheme,
        selector: 'html',
        message: `Document overflows horizontally by ${px}px.`,
        detail: `scrollWidth=${docScrollWidth}px > innerWidth=${innerWidth}px`,
        delta: `+${px}px`,
        hint: 'Inspect root min-width/padding or wide flex/grid children',
        rect: { x: 0, y: 0, width: docScrollWidth, height: Math.max(1, Math.round(document.documentElement.scrollHeight)) },
      });
    }
  }

  // 2. CLIPPED_TEXT (error)
  for (const el of allElements) {
    if (el.tagName === 'HTML' || el.tagName === 'BODY') continue;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.tagName === 'OPTION') {
      continue;
    }
    if (!isEffectivelyVisible(el)) continue;
    if (isVisuallyHidden(el)) continue;

    const style = window.getComputedStyle(el);
    const clipsX = isOverflowHidden(style.overflowX);
    const clipsY = isOverflowHidden(style.overflowY);
    if (!clipsX && !clipsY) continue;

    // Ignore intentional truncation / clamping.
    if (style.textOverflow === 'ellipsis') continue;
    const webkitLineClamp = style.getPropertyValue('-webkit-line-clamp').trim();
    if (webkitLineClamp && webkitLineClamp !== 'none' && webkitLineClamp !== '0') continue;

    const textIndent = parseFloat(style.textIndent || '0');
    if (textIndent < -100) continue;

    const textNodes = hasDirectNonEmptyText(el);
    if (textNodes.length === 0) continue;

    const elRect = el.getBoundingClientRect();
    if (elRect.width <= 2 || elRect.height <= 2) continue;

    const clipLeft = elRect.left + parseFloat(style.borderLeftWidth || '0');
    const clipRight = elRect.right - parseFloat(style.borderRightWidth || '0');
    const clipTop = elRect.top + parseFloat(style.borderTopWidth || '0');
    const clipBottom = elRect.bottom - parseFloat(style.borderBottomWidth || '0');
    if (clipRight - clipLeft <= 2 || clipBottom - clipTop <= 2) continue;

    let maxOverflow = 0;
    let axis = '';
    const range = document.createRange();

    for (const node of textNodes) {
      range.selectNodeContents(node);
      const tRect = range.getBoundingClientRect();
      if (tRect.width === 0 && tRect.height === 0) continue;

      if (clipsX) {
        const rightOver = tRect.right - clipRight;
        const leftOver = clipLeft - tRect.left;
        const overX = Math.max(rightOver, leftOver);
        if (overX > maxOverflow) {
          maxOverflow = overX;
          axis = 'horizontal';
        }
      }

      if (clipsY) {
        const bottomOver = tRect.bottom - clipBottom;
        const topOver = clipTop - tRect.top;
        const overY = Math.max(bottomOver, topOver);
        if (overY > maxOverflow) {
          maxOverflow = overY;
          axis = 'vertical';
        }
      }
    }

    if (maxOverflow > 3) {
      const px = Math.round(maxOverflow);
      issues.push({
        rule: 'CLIPPED_TEXT',
        severity: 'error',
        viewport: viewportWidth,
        colorScheme,
        selector: buildSelector(el),
        message: `Direct text is clipped (${axis}) by ${px}px inside overflow: ${clipsX ? style.overflowX : style.overflowY}.`,
        detail: `${axis} overflow ${px}px > 3px threshold (box ${Math.round(elRect.width)}x${Math.round(elRect.height)}px)`,
        delta: `+${px}px`,
        hint: 'Allow wrapping, increase container size, or add text-overflow: ellipsis if intentional',
        rect: toDocRect(elRect),
      });
    }
  }

  // 3. OVERLAP (error)
  function maxRectOverlap(
    rectsA: DOMRect[],
    rectsB: DOMRect[]
  ): { x: number; y: number } {
    let bestX = 0;
    let bestY = 0;
    let bestArea = 0;
    for (const a of rectsA) {
      if (a.width <= 0 || a.height <= 0) continue;
      for (const b of rectsB) {
        if (b.width <= 0 || b.height <= 0) continue;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 6 && oy > 6 && ox * oy > bestArea) {
          bestX = ox;
          bestY = oy;
          bestArea = ox * oy;
        }
      }
    }
    return { x: bestX, y: bestY };
  }

  for (const parent of allElements) {
    if (parent.tagName === 'HTML' || NON_VISUAL_TAGS.has(parent.tagName)) continue;
    if (parent.namespaceURI === 'http://www.w3.org/2000/svg') continue;
    if (parent.children.length < 2) continue;
    if (!isEffectivelyVisible(parent)) continue;

    interface SiblingBox {
      el: Element;
      rect: DOMRect;
      clientRects: DOMRect[];
      isInline: boolean;
    }

    const siblings: SiblingBox[] = [];
    for (let i = 0; i < parent.children.length; i += 1) {
      const child = parent.children[i];
      if (OVERLAP_SKIP_TAGS.has(child.tagName)) continue;
      if (child.tagName === 'INPUT' && (child as HTMLInputElement).type === 'hidden') continue;
      if (!isEffectivelyVisible(child)) continue;
      if (isVisuallyHidden(child)) continue;

      const style = window.getComputedStyle(child);
      if (
        style.position === 'absolute' ||
        style.position === 'fixed' ||
        style.position === 'sticky'
      ) {
        continue;
      }
      if (style.pointerEvents === 'none') continue;

      const rect = child.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const isInline = style.display === 'inline';
      const clientRects = isInline ? Array.from(child.getClientRects()) : [rect];
      siblings.push({ el: child, rect, clientRects, isInline });
    }

    for (let i = 0; i < siblings.length; i += 1) {
      for (let j = i + 1; j < siblings.length; j += 1) {
        const a = siblings[i];
        const b = siblings[j];
        const overlap =
          a.isInline || b.isInline
            ? maxRectOverlap(a.clientRects, b.clientRects)
            : maxRectOverlap([a.rect], [b.rect]);

        if (overlap.x > 6 && overlap.y > 6) {
          const ox = Math.round(overlap.x);
          const oy = Math.round(overlap.y);
          const selA = buildSelector(a.el);
          const selB = buildSelector(b.el);
          issues.push({
            rule: 'OVERLAP',
            severity: 'error',
            viewport: viewportWidth,
            colorScheme,
            selector: selB,
            message: `Sibling elements overlap by ${ox}x${oy}px.`,
            detail: `${selA} collides with ${selB} (${ox}x${oy}px > 6px)`,
            delta: `${ox}x${oy}px`,
            hint: 'Remove negative margin, fix grid placement, or increase spacing between siblings',
            rect: toDocRect(b.rect),
          });
        }
      }
    }
  }

  // 4. BROKEN_IMAGE (error)
  const images = Array.from(document.querySelectorAll('img'));
  for (const img of images) {
    if (!img.complete || img.naturalWidth !== 0) continue;
    if (!isEffectivelyVisible(img)) continue;
    if (isVisuallyHidden(img)) continue;

    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    const src = img.getAttribute('src') || '(empty src)';
    const shortSrc = src.length > 64 ? src.slice(0, 61) + '...' : src;
    issues.push({
      rule: 'BROKEN_IMAGE',
      severity: 'error',
      viewport: viewportWidth,
      colorScheme,
      selector: buildSelector(img),
      message: `Image failed to load (${shortSrc}).`,
      detail: `src="${shortSrc}" naturalWidth=0`,
      delta: '0x0 natural',
      hint: 'Verify the image path/URL responds cleanly or provide a fallback',
      rect: toDocRect(rect),
    });
  }

  // 5. TAP_TARGET (warn, viewport <= 480px only)
  if (viewportWidth <= 480) {
    const interactiveEls = Array.from(
      document.querySelectorAll('button, a, input, select, textarea, [role="button"]')
    );

    for (const el of interactiveEls) {
      if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'hidden') continue;
      if (el.hasAttribute('hidden')) continue;
      if (!isEffectivelyVisible(el)) continue;
      if (isVisuallyHidden(el)) continue;

      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      // Ignore inline <a> links inside <p> or <li>.
      if (el.tagName === 'A' && style.display === 'inline' && el.closest('p, li') !== null) {
        continue;
      }

      // Skip checkbox/radio wrapped inside a sufficiently large <label>.
      if (el.tagName === 'INPUT') {
        const inputType = (el as HTMLInputElement).type;
        if (inputType === 'checkbox' || inputType === 'radio') {
          let label: Element | null = el.closest('label');
          if (!label && el.id && isSafeId(el.id)) {
            label = document.querySelector(`label[for="${el.id}"]`);
          }
          if (label) {
            const labelRect = label.getBoundingClientRect();
            if (labelRect.width >= 39.5 && labelRect.height >= 39.5) continue;
          }
        }
      }

      if (rect.width < 39.5 || rect.height < 39.5) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        issues.push({
          rule: 'TAP_TARGET',
          severity: 'warn',
          viewport: viewportWidth,
          colorScheme,
          selector: buildSelector(el),
          message: `Interactive target is ${w}x${h}px (minimum 40x40px on mobile).`,
          detail: `size ${w}x${h}px < 40x40px`,
          delta: `${w}x${h}px`,
          hint: 'Increase width/height or padding to at least 40x40px',
          rect: toDocRect(rect),
        });
      }
    }
  }

  // 6. LOW_CONTRAST (warn)
  for (const el of allElements) {
    if (el.tagName === 'HTML' || el.tagName === 'BODY') continue;
    if (CONTRAST_SKIP_TAGS.has(el.tagName)) continue;
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') continue;
    if (!isEffectivelyVisible(el)) continue;
    if (isVisuallyHidden(el)) continue;
    if (el.closest('[disabled], [aria-disabled="true"]')) continue;

    const textNodes = hasDirectNonEmptyText(el);
    if (textNodes.length === 0) continue;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    const style = window.getComputedStyle(el);
    const fgParsed = parseCssColor(style.color);
    if (!fgParsed || fgParsed.a <= 0.01) continue;

    const bgEffective = getEffectiveBackground(el);
    if (!bgEffective) continue;

    const fgEffective = fgParsed.a < 0.999 ? blendOver(fgParsed, bgEffective) : fgParsed;
    const ratio = contrastRatio(fgEffective, bgEffective);

    const fontSize = parseFloat(style.fontSize || '16');
    const rawWeight = style.fontWeight;
    const fontWeight = rawWeight === 'bold' ? 700 : rawWeight === 'normal' ? 400 : parseInt(rawWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const threshold = isLarge ? 3.0 : 4.5;

    if (ratio < threshold) {
      const ratioStr = ratio.toFixed(2);
      const minStr = threshold.toFixed(1);
      issues.push({
        rule: 'LOW_CONTRAST',
        severity: 'warn',
        viewport: viewportWidth,
        colorScheme,
        selector: buildSelector(el),
        message: `Text contrast ${ratioStr}:1 is below WCAG AA (${minStr}:1).`,
        detail: `${toHex(fgEffective)} on ${toHex(bgEffective)} (${ratioStr}:1 < ${minStr}:1)`,
        delta: `${ratioStr}:1`,
        hint: `Adjust text or background color to achieve >= ${minStr}:1 contrast`,
        rect: toDocRect(rect),
      });
    }
  }

  // 7. INTERCEPTED_CLICK (error)
  const clickTargetSelector =
    'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]';
  const clickTargets = Array.from(document.querySelectorAll(clickTargetSelector));
  for (const el of clickTargets) {
    if (el.hasAttribute('hidden')) continue;
    if (el.matches(':disabled')) continue;
    if (!isEffectivelyVisible(el)) continue;
    if (isVisuallyHidden(el)) continue;

    const style = window.getComputedStyle(el);
    if (style.pointerEvents === 'none') continue;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    let hitRect: DOMRect = rect;
    if (style.display === 'inline') {
      const clientRects = Array.from(el.getClientRects()).filter(
        (r) => r.width > 0 && r.height > 0
      );
      if (clientRects.length > 1) {
        const inViewport = clientRects.find((r) => {
          const rcx = r.left + r.width / 2;
          const rcy = r.top + r.height / 2;
          return rcx >= 0 && rcx < innerWidth && rcy >= 0 && rcy < window.innerHeight;
        });
        if (!inViewport) continue;
        hitRect = inViewport;
      }
    }

    const cx = hitRect.left + hitRect.width / 2;
    const cy = hitRect.top + hitRect.height / 2;
    if (cx < 0 || cx >= innerWidth || cy < 0 || cy >= window.innerHeight) continue;

    // Skip controls whose center is clipped outside an ancestor overflow/scroll box.
    let clippedByAncestor = false;
    let ancestor = el.parentElement;
    while (ancestor && ancestor.tagName !== 'HTML' && ancestor.tagName !== 'BODY') {
      const aStyle = window.getComputedStyle(ancestor);
      const clipsX = isOverflowClippingX(aStyle.overflowX);
      const clipsY = isOverflowClippingX(aStyle.overflowY);
      if (clipsX || clipsY) {
        const aRect = ancestor.getBoundingClientRect();
        if (
          (clipsX && (cx < aRect.left || cx > aRect.right)) ||
          (clipsY && (cy < aRect.top || cy > aRect.bottom))
        ) {
          clippedByAncestor = true;
          break;
        }
      }
      ancestor = ancestor.parentElement;
    }
    if (clippedByAncestor) continue;

    const hit = document.elementFromPoint(cx, cy);
    if (hit) {
      if (hit === el || el.contains(hit)) continue;
      if (hit.tagName === 'LABEL' && hit.contains(el)) continue;
      if (
        hit.tagName === 'LABEL' &&
        el.id &&
        isSafeId(el.id) &&
        hit.getAttribute('for') === el.id
      ) {
        continue;
      }
      if (window.getComputedStyle(hit).pointerEvents === 'none') continue;
    }

    const selTarget = buildSelector(el);
    const blockerSel = hit ? buildSelector(hit) : 'null';
    const rx = Math.round(cx);
    const ry = Math.round(cy);

    issues.push({
      rule: 'INTERCEPTED_CLICK',
      severity: 'error',
      viewport: viewportWidth,
      colorScheme,
      selector: selTarget,
      message: hit
        ? `Click target center is intercepted by ${blockerSel}.`
        : `Click target center hit null at (${rx},${ry}).`,
      detail: hit
        ? `${selTarget} blocked by ${blockerSel} at (${rx},${ry})`
        : `${selTarget} hit null at (${rx},${ry})`,
      delta: hit ? 'blocked' : 'null',
      hint: 'Adjust z-index, reposition the overlapping element, or add pointer-events: none to decorative overlays',
      rect: toDocRect(hitRect),
    });
  }

  // 8. ASPECT_DISTORTION (warn)
  for (const img of images) {
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) continue;
    if (!isEffectivelyVisible(img)) continue;
    if (isVisuallyHidden(img)) continue;

    const rect = img.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 24) continue;

    const objectFit = window.getComputedStyle(img).objectFit;
    if (objectFit === 'cover' || objectFit === 'contain' || objectFit === 'scale-down') {
      continue;
    }

    const naturalRatio = img.naturalWidth / img.naturalHeight;
    const renderedRatio = rect.width / rect.height;
    const ratioDelta = Math.max(naturalRatio / renderedRatio, renderedRatio / naturalRatio) - 1;
    if (ratioDelta > 0.2) {
      const pct = Math.round(ratioDelta * 100);
      issues.push({
        rule: 'ASPECT_DISTORTION',
        severity: 'warn',
        viewport: viewportWidth,
        colorScheme,
        selector: buildSelector(img),
        message: `Image aspect ratio is distorted by ${pct}% (${naturalRatio.toFixed(2)}:1 natural vs ${renderedRatio.toFixed(2)}:1 rendered).`,
        detail: `natural ${naturalRatio.toFixed(2)}:1 (${img.naturalWidth}x${img.naturalHeight}) vs rendered ${renderedRatio.toFixed(2)}:1 (${Math.round(rect.width)}x${Math.round(rect.height)}px)`,
        delta: `+${pct}%`,
        hint: 'Add object-fit: cover/contain or adjust width/height to preserve natural aspect ratio',
        rect: toDocRect(rect),
      });
    }
  }

  // Opt-in anti-slop craft checks (--craft)
  if (craft) {
    // 9. WIDE_MEASURE (warn, desktop >= 1024px only)
    if (viewportWidth >= 1024) {
      const paragraphs = Array.from(document.querySelectorAll('p'));
      for (const p of paragraphs) {
        if (!isEffectivelyVisible(p)) continue;
        if (isVisuallyHidden(p)) continue;

        const text = (p.textContent || '').replace(/\s+/g, ' ').trim();
        if (text.length < 120) continue;

        const rect = p.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        const style = window.getComputedStyle(p);
        const fontSize = parseFloat(style.fontSize || '16');
        if (fontSize <= 0) continue;

        const contentWidth =
          rect.width -
          parseFloat(style.paddingLeft || '0') -
          parseFloat(style.paddingRight || '0') -
          parseFloat(style.borderLeftWidth || '0') -
          parseFloat(style.borderRightWidth || '0');
        const chApprox = fontSize * 0.55;
        const thresholdPx = chApprox * 85;

        if (contentWidth > thresholdPx) {
          const estCh = Math.round(contentWidth / chApprox);
          issues.push({
            rule: 'WIDE_MEASURE',
            severity: 'warn',
            viewport: viewportWidth,
            colorScheme,
            selector: buildSelector(p),
            message: `Paragraph line measure (~${estCh}ch) exceeds 85ch on ${viewportWidth}px desktop.`,
            detail: `width ${Math.round(contentWidth)}px (~${estCh}ch > 85ch threshold, ${text.length} chars)`,
            delta: `~${estCh}ch`,
            hint: 'Constrain prose width with max-width: 65ch (recommended 45-75ch)',
            rect: toDocRect(rect),
          });
        }
      }
    }

    // 10. TINY_TEXT (warn)
    const BADGE_CLASS_RE = /(?:^|[-_])(badge|pill|chip|tag|kicker|eyebrow)(?:$|[-_])/i;
    function isCraftBadgeOrCode(el: Element): boolean {
      if (el.closest('sup, sub, code, pre, kbd, samp, [role="status"]')) return true;
      let current: Element | null = el;
      let depth = 0;
      while (current && current.tagName !== 'BODY' && depth < 3) {
        for (let i = 0; i < current.classList.length; i += 1) {
          if (BADGE_CLASS_RE.test(current.classList[i])) return true;
        }
        current = current.parentElement;
        depth += 1;
      }
      return false;
    }

    const bodyTextEls = Array.from(document.querySelectorAll('p, li, td, dd'));
    for (const el of bodyTextEls) {
      if (!isEffectivelyVisible(el)) continue;
      if (isVisuallyHidden(el)) continue;
      if (isCraftBadgeOrCode(el)) continue;

      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const words = text.split(/\s+/).filter(Boolean);
      if (words.length < 2) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const style = window.getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize || '16');
      if (fontSize <= 0) continue;

      if (fontSize < 11.95) {
        const sizeStr = Number.isInteger(fontSize) ? `${fontSize}px` : `${fontSize.toFixed(1)}px`;
        issues.push({
          rule: 'TINY_TEXT',
          severity: 'warn',
          viewport: viewportWidth,
          colorScheme,
          selector: buildSelector(el),
          message: `Body text font-size (${sizeStr}) is below 12px minimum.`,
          detail: `font-size ${sizeStr} < 12px (${words.length} words)`,
          delta: sizeStr,
          hint: 'Increase body text font-size to at least 12px (14-16px recommended)',
          rect: toDocRect(rect),
        });
        continue;
      }

      if (el.tagName === 'P') {
        const contentHeight =
          rect.height -
          parseFloat(style.paddingTop || '0') -
          parseFloat(style.paddingBottom || '0') -
          parseFloat(style.borderTopWidth || '0') -
          parseFloat(style.borderBottomWidth || '0');
        if (contentHeight > fontSize * 1.8 && style.lineHeight !== 'normal') {
          const lineHeightPx = parseFloat(style.lineHeight);
          if (!Number.isNaN(lineHeightPx) && lineHeightPx > 0) {
            const ratio = lineHeightPx / fontSize;
            if (ratio < 1.25) {
              const ratioStr = ratio.toFixed(2);
              issues.push({
                rule: 'TINY_TEXT',
                severity: 'warn',
                viewport: viewportWidth,
                colorScheme,
                selector: buildSelector(el),
                message: `Multi-line paragraph line-height (${ratioStr}) is below 1.25.`,
                detail: `line-height ${ratioStr} (${lineHeightPx.toFixed(1)}px / ${fontSize.toFixed(1)}px) < 1.25`,
                delta: `${ratioStr}x`,
                hint: 'Increase paragraph line-height to 1.5-1.65 for comfortable reading',
                rect: toDocRect(rect),
              });
            }
          }
        }
      }
    }

    // 11. FONT_SOUP (warn, once per viewport if > 3 distinct primary font families)
    const fontFamilies = new Set<string>();
    for (const el of allElements) {
      if (el.tagName === 'HTML' || el.tagName === 'BODY') continue;
      if (CONTRAST_SKIP_TAGS.has(el.tagName)) continue;
      if (el.namespaceURI === 'http://www.w3.org/2000/svg') continue;
      if (!isEffectivelyVisible(el)) continue;
      if (isVisuallyHidden(el)) continue;
      if (hasDirectNonEmptyText(el).length === 0) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const rawFamily = window.getComputedStyle(el).fontFamily || '';
      const primary = (rawFamily.split(',')[0] || '')
        .trim()
        .replace(/^['"]+|['"]+$/g, '')
        .toLowerCase();
      if (primary) {
        fontFamilies.add(primary);
      }
    }

    if (fontFamilies.size > 3) {
      const sortedFonts = Array.from(fontFamilies).sort();
      issues.push({
        rule: 'FONT_SOUP',
        severity: 'warn',
        viewport: viewportWidth,
        colorScheme,
        selector: 'body',
        message: `Page uses ${sortedFonts.length} distinct primary font families (recommended <= 3).`,
        detail: `${sortedFonts.length} distinct families (> 3): ${sortedFonts.join(', ')}`,
        delta: `${sortedFonts.length} fonts`,
        hint: 'Consolidate to 1-2 display/UI families plus at most 1 monospace family',
        rect: { x: 4, y: 4, width: Math.max(4, innerWidth - 8), height: 48 },
      });
    }

    // 12. MISSING_FOCUS_RING (warn, up to 25 visible interactive controls)
    const prevScrollX = window.scrollX;
    const prevScrollY = window.scrollY;
    const prevActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTargets = Array.from(
      document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea')
    );

    try {
      let checkedCount = 0;
      for (const el of focusTargets) {
        if (checkedCount >= 25) break;
        if (!(el instanceof HTMLElement)) continue;
        if (el.hasAttribute('hidden')) continue;
        if (el.matches(':disabled')) continue;
        if (!isEffectivelyVisible(el)) continue;
        if (isVisuallyHidden(el)) continue;

        const restStyle = window.getComputedStyle(el);
        if (restStyle.pointerEvents === 'none') continue;

        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        if (document.activeElement === el) {
          el.blur();
        }

        const restAfterBlur = window.getComputedStyle(el);
        const restOutlineStyle = restAfterBlur.outlineStyle;
        const restOutlineWidth = restAfterBlur.outlineWidth;
        const restBoxShadow = restAfterBlur.boxShadow;
        const restBorderColor = restAfterBlur.borderColor;

        el.focus({ preventScroll: true });
        checkedCount += 1;

        const focusStyle = window.getComputedStyle(el);
        const focusOutlineWidthPx = parseFloat(focusStyle.outlineWidth || '0');
        const outlineSuppressed =
          focusStyle.outlineStyle === 'none' ||
          focusStyle.outlineStyle === 'hidden' ||
          focusOutlineWidthPx <= 0;
        const hasFocusDelta =
          focusStyle.outlineStyle !== restOutlineStyle ||
          focusStyle.outlineWidth !== restOutlineWidth ||
          focusStyle.boxShadow !== restBoxShadow ||
          focusStyle.borderColor !== restBorderColor;

        el.blur();

        if (outlineSuppressed && !hasFocusDelta) {
          issues.push({
            rule: 'MISSING_FOCUS_RING',
            severity: 'warn',
            viewport: viewportWidth,
            colorScheme,
            selector: buildSelector(el),
            message: 'Interactive element suppresses focus outline with no visual focus indicator.',
            detail: `outline: ${focusStyle.outlineStyle} ${focusStyle.outlineWidth} with no box-shadow or border-color change on focus`,
            delta: 'no ring',
            hint: 'Add a visible :focus-visible outline (>= 3:1 contrast) or distinct box-shadow/border-color',
            rect: toDocRect(rect),
          });
        }
      }
    } finally {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (
        prevActive &&
        prevActive !== document.body &&
        prevActive !== document.documentElement &&
        prevActive.isConnected
      ) {
        prevActive.focus({ preventScroll: true });
      }
      if (window.scrollX !== prevScrollX || window.scrollY !== prevScrollY) {
        window.scrollTo(prevScrollX, prevScrollY);
      }
    }

    // 13. SLOP_COPY (warn)
    const SLOP_PHRASES = [
      'lorem ipsum',
      'acme corp',
      'supercharge your',
      'elevate your',
      'unlock the power of',
      'revolutionize your',
      'seamless experience',
    ];
    const copyEls = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6, p'));
    for (const el of copyEls) {
      if (!isEffectivelyVisible(el)) continue;
      if (isVisuallyHidden(el)) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const lower = text.toLowerCase();

      for (const phrase of SLOP_PHRASES) {
        if (lower.includes(phrase)) {
          issues.push({
            rule: 'SLOP_COPY',
            severity: 'warn',
            viewport: viewportWidth,
            colorScheme,
            selector: buildSelector(el),
            message: `Placeholder or cliché phrase detected ("${phrase}").`,
            detail: `matched "${phrase}" in <${el.tagName.toLowerCase()}>`,
            delta: `"${phrase}"`,
            hint: 'Replace placeholder or generic AI filler with specific, plain-English copy',
            rect: toDocRect(rect),
          });
        }
      }
    }
  }

  return issues;
}

/**
 * Self-contained DOM overlay injector for annotated full-page screenshots.
 */
export function annotateIssues(issues: LayoutIssue[]): void {
  const existing = document.getElementById('__rectlint_overlay__');
  if (existing) existing.remove();

  if (issues.length === 0) return;

  const docWidth = Math.max(document.documentElement.scrollWidth, window.innerWidth);
  const docHeight = Math.max(document.documentElement.scrollHeight, window.innerHeight);

  const overlay = document.createElement('div');
  overlay.id = '__rectlint_overlay__';
  overlay.style.cssText = [
    'position: absolute',
    'top: 0',
    'left: 0',
    `width: ${docWidth}px`,
    `height: ${docHeight}px`,
    'pointer-events: none',
    'z-index: 2147483647',
    'overflow: visible',
    'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  ].join(';');

  for (let i = 0; i < issues.length; i += 1) {
    const issue = issues[i];
    const isError = issue.severity === 'error';
    const stroke = isError ? '#dc2626' : '#d97706';
    const fill = isError ? 'rgba(220, 38, 38, 0.08)' : 'rgba(217, 119, 6, 0.10)';
    const labelTextColor = '#ffffff';

    const box = document.createElement('div');
    const x = Math.max(1, Math.min(issue.rect.x, docWidth - 2));
    const y = Math.max(1, Math.min(issue.rect.y, docHeight - 2));
    const w = Math.max(4, issue.rect.width);
    const h = Math.max(4, issue.rect.height);

    box.style.cssText = [
      'position: absolute',
      `left: ${x}px`,
      `top: ${y}px`,
      `width: ${w}px`,
      `height: ${h}px`,
      `border: 2px solid ${stroke}`,
      `background: ${fill}`,
      'box-sizing: border-box',
      'border-radius: 2px',
      'pointer-events: none',
    ].join(';');

    const tag = document.createElement('div');
    tag.textContent = `#${i + 1} ${issue.rule}`;
    const placeInsideTop = y < 22;
    const labelLeft = Math.max(0, Math.min(x, docWidth - 190)) - x;
    tag.style.cssText = [
      'position: absolute',
      `top: ${placeInsideTop ? '2px' : '-20px'}`,
      `left: ${labelLeft}px`,
      `background: ${stroke}`,
      `color: ${labelTextColor}`,
      'font-size: 11px',
      'font-weight: 700',
      'line-height: 16px',
      'padding: 1px 6px',
      'border-radius: 2px',
      'white-space: nowrap',
      'letter-spacing: 0.02em',
      'box-shadow: 0 1px 2px rgba(0,0,0,0.25)',
      'pointer-events: none',
    ].join(';');

    box.appendChild(tag);
    overlay.appendChild(box);
  }

  document.body.appendChild(overlay);
}
