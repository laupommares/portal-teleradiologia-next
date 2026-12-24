import { Transform, type Readable } from "node:stream";

export class UploadRejected extends Error {}

type Rules = { maxBytes: number; tooLarge: string; empty: string; check?: (head: Buffer) => string | null; headBytes?: number };

/** Controla el tamaño y los primeros bytes mientras pasa el archivo, sin cargarlo en memoria. */
export function guarded(source: Readable, { maxBytes, tooLarge, empty, check, headBytes = 8 }: Rules): Readable {
  let size = 0;
  let head = Buffer.alloc(0);
  let checked = !check;
  const verify = () => {
    checked = true;
    const message = check!(head);
    return message ? new UploadRejected(message) : null;
  };
  const guard = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length;
      if (size > maxBytes) return done(new UploadRejected(tooLarge));
      if (!checked) {
        head = Buffer.concat([head, chunk]);
        const error = head.length >= headBytes ? verify() : null;
        if (error) return done(error);
      }
      done(null, chunk);
    },
    flush(done) {
      if (!size) return done(new UploadRejected(empty));
      done(checked ? null : verify());
    },
  });
  source.on("error", (error) => guard.destroy(error));
  guard.on("close", () => source.destroy());
  return source.pipe(guard);
}

const SIGNATURES: Record<string, (head: Buffer) => boolean> = {
  pdf: (head) => head.includes("%PDF"),
  jpg: (head) => head.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  png: (head) => head.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  zip: (head) => head.subarray(0, 2).toString("latin1") === "PK",
};

export const matchesExtension = (extension: string, head: Buffer) => SIGNATURES[extension === "jpeg" ? "jpg" : extension]?.(head) ?? false;
