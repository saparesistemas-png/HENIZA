/**
 * Cloudflare R2 private object storage using the S3-compatible API.
 * No public bucket or public object URL is used. Credentials are environment-only.
 */
import crypto from 'node:crypto';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

type R2Config = {
  endpoint: URL;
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
  return {
    endpoint: new URL(`https://${accountId}.r2.cloudflarestorage.com`),
    bucket,
    accessKeyId,
    secretAccessKey,
  };
}

export function isPrivatePhotoStorageConfigured(): boolean {
  return config() !== null;
}

function sha256(value: Buffer | string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hmac(key: Buffer | string, value: string): Buffer {
  return crypto.createHmac('sha256', key).update(value, 'utf8').digest();
}

function awsEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
    '%' + char.charCodeAt(0).toString(16).toUpperCase()
  );
}

function objectPath(bucket: string, key: string): string {
  return '/' + [bucket, ...key.split('/')].map(awsEncode).join('/');
}

function objectKey(workshopId: string, caseId: string, photoId: string): string {
  const digest = (value: string) => sha256(value).slice(0, 32);
  return `private/workshops/${digest(workshopId)}/cases/${digest(caseId)}/photos/${digest(photoId)}.jpg`;
}

function signingKey(secret: string, date: string): Buffer {
  const dateKey = hmac('AWS4' + secret, date);
  const regionKey = hmac(dateKey, 'auto');
  const serviceKey = hmac(regionKey, 's3');
  return hmac(serviceKey, 'aws4_request');
}

function timestamp(): { amzDate: string; date: string } {
  const iso = new Date().toISOString().replace(/[:-]|.d{3}/g, '');
  return { amzDate: iso, date: iso.slice(0, 8) };
}

function signedRequestHeaders(
  cfg: R2Config,
  method: 'PUT' | 'HEAD',
  key: string,
  bodyHash: string,
  contentType?: string
): Record<string, string> {
  const { amzDate, date } = timestamp();
  const host = cfg.endpoint.host;
  const uri = objectPath(cfg.bucket, key);
  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': amzDate,
  };
  if (contentType) headers['content-type'] = contentType;
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers).sort()
    .map((name) => `${name}:${headers[name].trim()}\n`).join('');
  const canonicalRequest = [
    method, uri, '', canonicalHeaders, signedHeaders, bodyHash,
  ].join('\n');
  const scope = `${date}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest),
  ].join('\n');
  const signature = crypto.createHmac('sha256', signingKey(cfg.secretAccessKey, date))
    .update(stringToSign, 'utf8').digest('hex');
  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const output: Record<string, string> = {
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': amzDate,
    Authorization: authorization,
  };
  if (contentType) output['content-type'] = contentType;
  return output;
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
  const digest = sha256(input.bytes);
  const uri = objectPath(cfg.bucket, key);
  const url = new URL(uri, cfg.endpoint);
  const headers = signedRequestHeaders(cfg, 'PUT', key, digest, 'image/jpeg');
  const response = await fetch(url, {
    method: 'PUT',
    headers,
    body: new Uint8Array(input.bytes),
  });
  if (!response.ok) {
    throw new Error(`PRIVATE_PHOTO_STORAGE_HTTP_${response.status}`);
  }
  return { key, bytes: input.bytes.length, sha256: digest };
}

export function createPrivatePhotoReadUrl(input: {
  workshopId: string;
  caseId: string;
  photoId: string;
  expiresInSeconds?: number;
}): { url: string; expiresAt: string } {
  const cfg = config();
  if (!cfg) throw new Error('PRIVATE_PHOTO_STORAGE_NOT_CONFIGURED');
  if (!input.workshopId || !input.caseId || !input.photoId) throw new Error('PHOTO_IDENTITY_INVALID');

  const key = objectKey(input.workshopId, input.caseId, input.photoId);
  const { amzDate, date } = timestamp();
  const scope = `${date}/auto/s3/aws4_request`;
  const expires = Math.max(30, Math.min(900, Math.floor(input.expiresInSeconds || 120)));
  const credential = `${cfg.accessKeyId}/${scope}`;
  const params: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', credential],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expires)],
    ['X-Amz-SignedHeaders', 'host'],
  ];
  const canonicalQuery = params
    .map(([k, v]) => [awsEncode(k), awsEncode(v)] as const)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  const uri = objectPath(cfg.bucket, key);
  const canonicalRequest = [
    'GET', uri, canonicalQuery, `host:${cfg.endpoint.host}\n`, 'host', 'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = [
    'AWS4-HMAC-SHA256', amzDate, scope, sha256(canonicalRequest),
  ].join('\n');
  const signature = crypto.createHmac('sha256', signingKey(cfg.secretAccessKey, date))
    .update(stringToSign, 'utf8').digest('hex');
  const url = new URL(uri, cfg.endpoint);
  url.search = canonicalQuery + '&X-Amz-Signature=' + signature;
  return {
    url: url.toString(),
    expiresAt: new Date(Date.now() + expires * 1000).toISOString(),
  };
}
