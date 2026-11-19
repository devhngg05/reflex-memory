export type ClassDictionary = Record<string, boolean | undefined | null>;

export type ClassValue =
  | string
  | number
  | bigint
  | boolean
  | ClassDictionary
  | ClassValue[]
  | null
  | undefined;

function collectTokens(input: ClassValue, out: string[]): void {
  if (!input && input !== 0) {
    return;
  }

  if (typeof input === "string") {
    const parts = input.trim().split(/\s+/);
    for (const part of parts) {
      if (part) out.push(part);
    }
    return;
  }

  if (typeof input === "number" || typeof input === "bigint") {
    out.push(String(input));
    return;
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      collectTokens(item, out);
    }
    return;
  }

  if (typeof input === "object") {
    for (const [key, enabled] of Object.entries(input)) {
      if (enabled) {
        collectTokens(key, out);
      }
    }
  }
}

function splitVariantPrefix(token: string): { variant: string; utility: string } {
  let bracketDepth = 0;
  let lastColonIndex = -1;

  for (let i = 0; i < token.length; i += 1) {
    const ch = token[i];
    if (ch === "[") {
      bracketDepth += 1;
    } else if (ch === "]" && bracketDepth > 0) {
      bracketDepth -= 1;
    } else if (ch === ":" && bracketDepth === 0) {
      lastColonIndex = i;
    }
  }

  if (lastColonIndex === -1) {
    return { variant: "", utility: token };
  }

  return {
    variant: token.slice(0, lastColonIndex + 1),
    utility: token.slice(lastColonIndex + 1),
  };
}

const DISPLAY_UTILITIES = new Set([
  "block",
  "inline-block",
  "inline",
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
  "hidden",
  "contents",
  "table",
  "inline-table",
]);

const POSITION_UTILITIES = new Set([
  "static",
  "fixed",
  "absolute",
  "relative",
  "sticky",
]);

function getUtilityConflictKey(rawUtility: string): string | null {
  const utility = rawUtility.startsWith("!") ? rawUtility.slice(1) : rawUtility;

  if (DISPLAY_UTILITIES.has(utility)) return "display";
  if (POSITION_UTILITIES.has(utility)) return "position";

  if (/^p-(.+)$/.test(utility)) return "p";
  if (/^px-(.+)$/.test(utility)) return "px";
  if (/^py-(.+)$/.test(utility)) return "py";
  if (/^pt-(.+)$/.test(utility)) return "pt";
  if (/^pr-(.+)$/.test(utility)) return "pr";
  if (/^pb-(.+)$/.test(utility)) return "pb";
  if (/^pl-(.+)$/.test(utility)) return "pl";

  if (/^-?m-(.+)$/.test(utility)) return "m";
  if (/^-?mx-(.+)$/.test(utility)) return "mx";
  if (/^-?my-(.+)$/.test(utility)) return "my";
  if (/^-?mt-(.+)$/.test(utility)) return "mt";
  if (/^-?mr-(.+)$/.test(utility)) return "mr";
  if (/^-?mb-(.+)$/.test(utility)) return "mb";
  if (/^-?ml-(.+)$/.test(utility)) return "ml";

  if (/^gap-x-(.+)$/.test(utility)) return "gap-x";
  if (/^gap-y-(.+)$/.test(utility)) return "gap-y";
  if (/^gap-(.+)$/.test(utility)) return "gap";

  if (/^w-(.+)$/.test(utility)) return "w";
  if (/^min-w-(.+)$/.test(utility)) return "min-w";
  if (/^max-w-(.+)$/.test(utility)) return "max-w";
  if (/^h-(.+)$/.test(utility)) return "h";
  if (/^min-h-(.+)$/.test(utility)) return "min-h";
  if (/^max-h-(.+)$/.test(utility)) return "max-h";
  if (/^size-(.+)$/.test(utility)) return "size";

  if (utility === "rounded" || /^rounded-(none|xs|sm|md|lg|xl|2xl|3xl|4xl|full|\[.+\])$/.test(utility)) {
    return "rounded";
  }

  if (/^text-(xs|sm|base|lg|xl|[2-9]xl|\[[\d.]+(px|rem|em|%)\])$/.test(utility)) {
    return "font-size";
  }
  if (/^text-(left|center|right|justify|start|end)$/.test(utility)) {
    return "text-align";
  }
  if (/^text-(wrap|nowrap|balance|pretty)$/.test(utility)) {
    return "text-wrap";
  }
  if (/^text-(ellipsis|clip)$/.test(utility)) {
    return "text-overflow";
  }
  if (/^text-(.+)$/.test(utility)) {
    return "text-color";
  }

  if (/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(utility)) {
    return "font-weight";
  }
  if (/^font-(sans|serif|mono)$/.test(utility)) {
    return "font-family";
  }
  if (/^leading-(.+)$/.test(utility)) return "leading";
  if (/^tracking-(.+)$/.test(utility)) return "tracking";

  if (
    /^bg-(.+)$/.test(utility) &&
    !/^bg-(none|auto|cover|contain|bottom|center|left|right|top|repeat|no-repeat|repeat-x|repeat-y|fixed|local|scroll|clip-.+|origin-.+|linear-.+|radial.*|conic.*)$/.test(
      utility,
    )
  ) {
    return "bg-color";
  }

  if (utility === "border" || /^border-(0|2|4|8)$/.test(utility)) {
    return "border-w";
  }
  const borderDirMatch = /^border-([trblxy])(?:-(0|2|4|8))?$/.exec(utility);
  if (borderDirMatch) {
    return `border-w-${borderDirMatch[1]}`;
  }
  if (/^border-(solid|dashed|dotted|double|hidden|none)$/.test(utility)) {
    return "border-style";
  }
  if (/^border-(.+)$/.test(utility)) {
    return "border-color";
  }

  if (utility === "shadow" || /^shadow-(2xs|xs|sm|md|lg|xl|2xl|inner|none)$/.test(utility)) {
    return "shadow";
  }

  if (/^opacity-(.+)$/.test(utility)) return "opacity";
  if (/^-?z-(.+)$/.test(utility)) return "z";
  if (/^justify-(.+)$/.test(utility)) return "justify";
  if (/^items-(.+)$/.test(utility)) return "items";
  if (/^flex-(row|row-reverse|col|col-reverse)$/.test(utility)) return "flex-dir";
  if (/^flex-(wrap|wrap-reverse|nowrap)$/.test(utility)) return "flex-wrap";
  if (/^overflow-(auto|hidden|clip|visible|scroll)$/.test(utility)) return "overflow";
  if (/^overflow-x-(auto|hidden|clip|visible|scroll)$/.test(utility)) return "overflow-x";
  if (/^overflow-y-(auto|hidden|clip|visible|scroll)$/.test(utility)) return "overflow-y";
  if (/^cursor-(.+)$/.test(utility)) return "cursor";
  if (/^resize(?:-(none|x|y))?$/.test(utility)) return "resize";

  return null;
}

/**
 * Gộp danh sách class Tailwind CSS an toàn (thuần TypeScript, không phụ thuộc package ngoài).
 * Khử trùng lặp và ưu tiên class truyền sau khi xung đột cùng nhóm thuộc tính & variant.
 */
export function cn(...inputs: ClassValue[]): string {
  const rawTokens: string[] = [];
  for (const input of inputs) {
    collectTokens(input, rawTokens);
  }

  if (rawTokens.length <= 1) {
    return rawTokens[0] ?? "";
  }

  const seenExact = new Set<string>();
  const seenGroup = new Set<string>();
  const resolvedReversed: string[] = [];

  for (let i = rawTokens.length - 1; i >= 0; i -= 1) {
    const token = rawTokens[i];
    if (seenExact.has(token)) {
      continue;
    }

    const { variant, utility } = splitVariantPrefix(token);
    const groupKey = getUtilityConflictKey(utility);
    if (groupKey !== null) {
      const scopedGroupKey = `${variant}${groupKey}`;
      if (seenGroup.has(scopedGroupKey)) {
        continue;
      }
      seenGroup.add(scopedGroupKey);
    }

    seenExact.add(token);
    resolvedReversed.push(token);
  }

  resolvedReversed.reverse();
  return resolvedReversed.join(" ");
}
