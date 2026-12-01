import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../../src/server/app.js';
import { createDatabase } from '../../src/server/db/database.js';

export interface TestServer {
  baseUrl: string;
  db: ReturnType<typeof createDatabase>;
  close(): Promise<void>;
}

export async function startTestServer(dbPath = ':memory:'): Promise<TestServer> {
  const db = createDatabase(dbPath);
  const app = createApp(db);
  const server: Server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1');
    instance.once('listening', () => resolve(instance));
    instance.once('error', reject);
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    db,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      db.close();
    },
  };
}

export async function requestJson<T = unknown>(
  baseUrl: string,
  path: string,
  init?: RequestInit,
): Promise<{ response: Response; body: T | null }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) return { response, body: null };
  const contentType = response.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json') ? (await response.json()) as T : null;
  return { response, body };
}

export function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}
