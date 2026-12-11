/**
 * Cloudflare R2 private object storage using the official AWS S3 SDK.
 * No public bucket or public object URL is used. Credentials are environment-only.
 */
import crypto from 'node:crypto';
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

type R2Config = {
  accountId: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

function config(): R2Config | null {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const bucket = (process.env.R2_BUCKET_NAME || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || '';
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) return null;
  return { accountId, bucket, accessKeyId, secretAccessKey };
}

let cachedClient: { fingerprint: string; client: S3Client } | null = null;

// Vercel's function type pass does not expose the inherited Smithy send() member
// on S3Client, although the runtime SDK client implements it. Keep the cast
// localized and constrain the supported command types.
type S3ClientCommandSender = {
  send(command: PutObjectCommand | HeadObjectCommand): Promise<unknown>;
};

function sendS3Command(client: S3Client, command: PutObjectCommand | HeadObjectCommand): Promise<unknown> {
  return (client as unknown as S3ClientCommandSender).send(command);
}

function clientFor(cfg: R2Config): S3Client {
  const fingerprint = crypto.createHash('sha256')
    .update([cfg.accountId, cfg.bucket, cfg.accessKeyId, cfg.secretAccessKey].join(':'))
    .digest('hex');
  if (cachedClient?.fingerprint === fingerprint) return cachedClient.client;
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
    maxAttempts: 2,
  });
  cachedClient = { fingerprint, client };
  return client;
}

export function isPrivatePhotoStorageConfigured(): boolean {
  return config() !== null;
}

function objectKey(workshopId: string, caseId: string, photoId: string): string {
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest('hex').slice(0, 32);
  return `private/workshops/${digest(workshopId)}/cases/${digest(caseId)}/photos/${digest(photoId)}.jpg`;
}

export async function storePrivatePhoto(input: {
  workshopId: string;
  caseId: string;
  photoId: string;
  bytes: Buffer;
}): Promise<{ key: string; bytes: number; sha256: string }> {
  const cfg = config();
  if (!cfg) throw new Error('PRIVATE_PHOTO_STORAGE_NOT_CONFIGURED');
  if (!input.workshopId || !input.caseId || !input.photoId) throw new Error('PHOTO_IDENTITY_INVALID');
  if (!Buffer.isBuffer(input.bytes) || input.bytes.length < 1024 || input.bytes.length > MAX_PHOTO_BYTES) {
    throw new Error('PHOTO_SIZE_INVALID');
  }
  if (input.bytes[0] !== 0xff || input.bytes[1] !== 0xd8 || input.bytes[2] !== 0xff) {
    throw new Error('PHOTO_JPEG_INVALID');
  }

  const key = objectKey(input.workshopId, input.caseId, input.photoId);
  const digest = crypto.createHash('sha256').update(input.bytes).digest('hex');
  await sendS3Command(clientFor(cfg), new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    Body: input.bytes,
    ContentType: 'image/jpeg',
    CacheControl: 'private, no-store, max-age=0',
    Metadata: {
      'workshop-hash': crypto.createHash('sha256').update(input.workshopId).digest('hex'),
      'case-hash': crypto.createHash('sha256').update(input.caseId).digest('hex'),
      'photo-hash': crypto.createHash('sha256').update(input.photoId).digest('hex'),
      'sha256': digest,
    },
  }));
  return { key, bytes: input.bytes.length, sha256: digest };
}

export async function createPrivatePhotoReadUrl(input: {
  workshopId: string;
  caseId: string;
  photoId: string;
  expiresInSeconds?: number;
}): Promise<{ url: string; expiresAt: string }> {
  const cfg = config();
  if (!cfg) throw new Error('PRIVATE_PHOTO_STORAGE_NOT_CONFIGURED');
  if (!input.workshopId || !input.caseId || !input.photoId) throw new Error('PHOTO_IDENTITY_INVALID');

  const expires = Math.max(30, Math.min(900, Math.floor(input.expiresInSeconds || 120)));
  const key = objectKey(input.workshopId, input.caseId, input.photoId);
  const client = clientFor(cfg);
  try {
    await sendS3Command(client, new HeadObjectCommand({ Bucket: cfg.bucket, Key: key }));
  } catch (error) {
    const detail = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (detail?.name === 'NotFound' || detail?.name === 'NoSuchKey' || detail?.$metadata?.httpStatusCode === 404) {
      throw new Error('PRIVATE_PHOTO_NOT_FOUND');
    }
    throw error;
  }
  const command = new GetObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ResponseContentType: 'image/jpeg',
    ResponseCacheControl: 'private, no-store, max-age=0',
  });
  const url = await getSignedUrl(client, command, { expiresIn: expires });
  return { url, expiresAt: new Date(Date.now() + expires * 1000).toISOString() };
}
