import type { Readable } from "node:stream";

import { CopyObjectCommand, CreateBucketCommand, DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, HeadBucketCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

import { env } from "./env";
import { sha256 } from "./rate-limit";

const store = globalThis as unknown as { portalS3?: S3Client };

function s3(): S3Client {
  const { S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY } = env();
  return (store.portalS3 ??= new S3Client({
    endpoint: S3_ENDPOINT,
    region: S3_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: S3_ACCESS_KEY, secretAccessKey: S3_SECRET_KEY },
  }));
}

const Bucket = () => env().S3_BUCKET;

/** Toda ruta empieza por la empresa. El identificador del paciente va como hash. */
export const paths = {
  batch: (clinicId: number, uuid: string) => `uploads/clinic_${clinicId}/batch_${uuid}/`,
  patient: (clinicId: number, patientId: string) => `studies/clinic_${clinicId}/patients/${sha256(`${clinicId}:${patientId}`)}/`,
  attachments: (clinicId: number, studyId: number) => `attachments/clinic_${clinicId}/study_${studyId}/`,
};

export async function ensureBucket() {
  try {
    await s3().send(new HeadBucketCommand({ Bucket: Bucket() }));
  } catch (error) {
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404) throw error;
    await s3().send(new CreateBucketCommand({ Bucket: Bucket() }));
  }
}

export async function putStream(key: string, body: Readable | Buffer, contentType: string, signal?: AbortSignal) {
  const upload = new Upload({ client: s3(), params: { Bucket: Bucket(), Key: key, Body: body, ContentType: contentType } });
  signal?.addEventListener("abort", () => void upload.abort(), { once: true });
  await upload.done();
}

export async function getStream(key: string): Promise<{ body: Readable; size: number }> {
  const object = await s3().send(new GetObjectCommand({ Bucket: Bucket(), Key: key }));
  return { body: object.Body as Readable, size: object.ContentLength ?? 0 };
}

/** Primeros bytes del archivo, para leer etiquetas sin descargarlo entero. */
export async function getHead(key: string, bytes: number): Promise<Buffer> {
  const object = await s3().send(new GetObjectCommand({ Bucket: Bucket(), Key: key, Range: `bytes=0-${bytes - 1}` }));
  return Buffer.from(await object.Body!.transformToByteArray());
}

/** Carpetas de subida con la fecha de su archivo más reciente. */
export async function uploadFolders(): Promise<{ prefix: string; clinicId: number; uuid: string; latest: Date }[]> {
  const folders = new Map<string, { prefix: string; clinicId: number; uuid: string; latest: Date }>();
  let token: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: Bucket(), Prefix: "uploads/", ContinuationToken: token }));
    for (const item of page.Contents ?? []) {
      const match = /^(uploads\/clinic_(\d+)\/batch_([0-9a-f-]{36})\/)/.exec(item.Key!);
      if (!match) continue;
      const latest = item.LastModified ?? new Date();
      const known = folders.get(match[1]!);
      if (!known || known.latest < latest) folders.set(match[1]!, { prefix: match[1]!, clinicId: Number(match[2]), uuid: match[3]!, latest });
    }
    token = page.NextContinuationToken;
  } while (token);
  return [...folders.values()];
}

/** Rutas en orden alfabético. `limit` evita recorrer todo cuando alcanza con saber si hay algo. */
export async function list(prefix: string, limit = Infinity): Promise<string[]> {
  const keys: string[] = [];
  let token: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: Bucket(), Prefix: prefix, ContinuationToken: token, MaxKeys: Math.min(limit, 1000) }));
    keys.push(...(page.Contents ?? []).map((item) => item.Key!));
    token = page.NextContinuationToken;
  } while (token && keys.length < limit);
  return keys.slice(0, limit);
}

export async function copy(from: string, to: string) {
  await s3().send(new CopyObjectCommand({ Bucket: Bucket(), CopySource: `${Bucket()}/${from.split("/").map(encodeURIComponent).join("/")}`, Key: to }));
}

export async function remove(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: Bucket(), Key: key }));
}

export async function removePrefix(prefix: string) {
  if (!/^(uploads|studies|attachments)\/clinic_\d+\/.+\/$/.test(prefix)) throw new Error("Prefijo de almacenamiento no válido");
  const keys = await list(prefix);
  for (let i = 0; i < keys.length; i += 1000) {
    const result = await s3().send(new DeleteObjectsCommand({ Bucket: Bucket(), Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true } }));
    if (result.Errors?.length) throw new Error("No se pudieron eliminar todos los archivos");
  }
}
