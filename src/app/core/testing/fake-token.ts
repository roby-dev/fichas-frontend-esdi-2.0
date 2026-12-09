interface FakeTokenPayload {
  exp?: number;
  roles?: string[];
  email?: string;
  mustChangePassword?: boolean;
}

/**
 * Construye un JWT sin firma válida que AuthService puede decodificar en las pruebas.
 */
export function fakeToken(payload: FakeTokenPayload = {}): string {
  const body = {
    email: 'user@example.com',
    roles: ['user'],
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...payload,
  };
  return `header.${btoa(JSON.stringify(body))}.signature`;
}
