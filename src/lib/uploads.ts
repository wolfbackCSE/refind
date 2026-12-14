import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_IMAGES, MAX_IMAGE_BYTES } from "@/lib/constants";

/** Stored OUTSIDE /public so files are only reachable through /api/files/[name]. */
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

const ALLOWED = {
  jpg: { mime: ["image/jpeg"], ext: ["jpg", "jpeg"] },
  png: { mime: ["image/png"], ext: ["png"] },
  webp: { mime: ["image/webp"], ext: ["webp"] },
} as const;

/** Detect the real image type from magic bytes (never trust the client). */
function sniff(buf: Buffer): keyof typeof ALLOWED | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

export const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export type UploadResult = { files: string[]; error?: string };

/** Validate (count, size, extension, declared MIME, magic bytes) and persist. */
export async function saveImages(entries: FormDataEntryValue[]): Promise<UploadResult> {
  const files = entries.filter((e): e is File => typeof e !== "string" && e.size > 0);
  if (files.length > MAX_IMAGES) return { files: [], error: `You can upload at most ${MAX_IMAGES} images.` };

  const prepared: { buf: Buffer; kind: keyof typeof ALLOWED }[] = [];
  for (const f of files) {
    if (f.size > MAX_IMAGE_BYTES) return { files: [], error: `"${f.name}" is larger than 5 MB.` };
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    const buf = Buffer.from(await f.arrayBuffer());
    const kind = sniff(buf);
    if (!kind) return { files: [], error: `"${f.name}" is not a valid JPG, PNG or WEBP image.` };
    const rule = ALLOWED[kind];
    if (!(rule.ext as readonly string[]).includes(ext) || !(rule.mime as readonly string[]).includes(f.type)) {
      return { files: [], error: `"${f.name}" has a mismatched file type or extension.` };
    }
    prepared.push({ buf, kind });
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const saved: string[] = [];
  for (const p of prepared) {
    const name = `${randomBytes(16).toString("hex")}.${p.kind}`;
    await writeFile(path.join(UPLOAD_DIR, name), p.buf);
    saved.push(name);
  }
  return { files: saved };
}
