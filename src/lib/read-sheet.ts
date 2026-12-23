/**
 * Reads the first sheet of an .xlsx or .csv file into rows of text, in the browser, with nothing but built-in APIs.
 * Used for files that come from outside; it only ever reads text and never runs or keeps anything from the file.
 */
const MAX_UNZIPPED = 40 * 1024 * 1024;

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const reader = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_UNZIPPED) throw new Error("too big");
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Opens a zip and returns a reader for its files. */
function unzip(buf: ArrayBuffer): (name: string) => Promise<string | null> {
  const v = new DataView(buf);
  const bytes = new Uint8Array(buf);
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const count = v.getUint16(end + 10, true);
  let p = v.getUint32(end + 16, true);
  const files = new Map<string, { method: number; size: number; at: number }>();
  for (let i = 0; i < count && v.getUint32(p, true) === 0x02014b50; i++) {
    const nameLen = v.getUint16(p + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    files.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async (name) => {
    const f = files.get(name);
    if (!f) return null;
    const start = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true);
    const raw = bytes.subarray(start, start + f.size);
    return new TextDecoder().decode(f.method === 0 ? raw : await inflate(raw));
  };
}

const xml = (s: string) => new DOMParser().parseFromString(s, "application/xml");
const all = (n: Document | Element, tag: string) => Array.from(n.getElementsByTagNameNS("*", tag));
/** text of a cell / shared string, without the phonetic hints some files carry */
const textOf = (n: Element) => all(n, "t").filter((t) => t.parentElement?.localName !== "rPh").map((t) => t.textContent ?? "").join("");

function column(ref: string): number {
  let n = 0;
  for (const c of ref.replace(/[^A-Z]/g, "")) n = n * 26 + c.charCodeAt(0) - 64;
  return n - 1;
}

async function readXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const file = unzip(buf);
  const book = xml((await file("xl/workbook.xml")) ?? "");
  const rels = xml((await file("xl/_rels/workbook.xml.rels")) ?? "");
  const first = all(book, "sheet")[0];
  const rid = first?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ?? first?.getAttribute("r:id");
  const target = all(rels, "Relationship").find((r) => r.getAttribute("Id") === rid)?.getAttribute("Target") ?? "worksheets/sheet1.xml";
  const sheet = await file(target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  if (!sheet) throw new Error("no sheet");
  const sharedXml = await file("xl/sharedStrings.xml");
  const shared = sharedXml ? all(xml(sharedXml), "si").map(textOf) : [];

  const rows: string[][] = [];
  for (const row of all(xml(sheet), "row").slice(0, 20_000)) {
    const out: string[] = [];
    let next = 0;
    for (const c of all(row, "c")) {
      const ref = c.getAttribute("r");
      const col = ref ? column(ref) : next;
      next = col + 1;
      if (col < 0 || col > 200) continue;
      const type = c.getAttribute("t");
      const raw = all(c, "v")[0]?.textContent ?? "";
      while (out.length < col) out.push("");
      out[col] = type === "inlineStr" ? textOf(c) : type === "s" ? shared[Number(raw)] ?? "" : !type && /e/i.test(raw) && Number.isFinite(Number(raw)) ? String(Number(raw)) : raw;
    }
    rows.push(out);
  }
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ""));
}

export function parseCsv(input: string): string[][] {
  const s = input.replace(/^\uFEFF/, "");
  const line = s.slice(0, s.search(/\r?\n|$/));
  const sep = [",", ";", "\t"].reduce((a, b) => (line.split(b).length > line.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      rows.push([...row, cell.replace(/\r$/, "")]);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

export async function readSheet(file: File): Promise<string[][]> {
  if (file.size > 15 * 1024 * 1024) throw new Error("too big");
  const buf = await file.arrayBuffer();
  const isZip = new Uint8Array(buf, 0, Math.min(2, buf.byteLength)).join() === "80,75";
  return isZip ? readXlsx(buf) : parseCsv(new TextDecoder().decode(buf));
}
