import type { Client, ClientFields } from './client-details';

export class SessionExpiredError extends Error {}
export class ClientNotFoundError extends Error {}
// `message` is the backend's text, which may name the other client (ADR-49); empty when absent
export class DuplicateClientError extends Error {}

async function duplicateMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    return typeof body.message === 'string' ? body.message : '';
  } catch {
    return '';
  }
}

// Turns an error status into an error the screens handle
async function assertOk(response: Response): Promise<void> {
  if (response.ok) return;
  if (response.status === 401) throw new SessionExpiredError();
  if (response.status === 404) throw new ClientNotFoundError();
  if (response.status === 409) throw new DuplicateClientError(await duplicateMessage(response));
  throw new Error(`Request failed with status ${response.status}`);
}

export async function fetchClient(id: string, signal: AbortSignal): Promise<Client> {
  const response = await fetch(`/api/clients/${id}`, { signal, cache: 'no-store' });
  // When loading, the ID from the URL is the only input, so 400 means a malformed ID
  if (response.status === 400) throw new ClientNotFoundError();
  await assertOk(response);
  return (await response.json()) as Client;
}

export async function updateClient(id: string, fields: ClientFields): Promise<Client> {
  const response = await fetch(`/api/clients/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  await assertOk(response);
  return (await response.json()) as Client;
}

export async function deleteClient(id: string): Promise<void> {
  await assertOk(await fetch(`/api/clients/${id}`, { method: 'DELETE' }));
}
