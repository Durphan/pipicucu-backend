import { IsNull } from 'typeorm';
import { sessionMiddleware } from '../../src/middlewares/sessionMiddleware';
import {
  getSessionId,
  runWithSession,
  sessionOwnedWhere,
  sessionWhere,
  sessionScope,
  verifyOwnership,
} from '../../src/config/session';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mockRes = () => {
  const res: any = {};
  res.cookie = jest.fn().mockReturnValue(res);
  return res;
};

describe('sessionMiddleware', () => {
  it('getSessionId lanza un error cuando no hay contexto de sesión', () => {
    expect(() => getSessionId()).toThrow('No session context');
  });

  it('crea una cookie firmada nueva y atiende la petición en esa sesión', () => {
    const req: any = { signedCookies: {} };
    const res = mockRes();
    let seen: string | undefined;

    sessionMiddleware()(req, res, () => {
      seen = getSessionId();
    });

    expect(res.cookie).toHaveBeenCalledTimes(1);
    const [name, value, options] = res.cookie.mock.calls[0];
    expect(name).toBe('demo-session');
    expect(value).toMatch(UUID_RE);
    expect(options).toMatchObject({ signed: true, httpOnly: true });
    expect(seen).toBe(value);
  });

  it('reutiliza una cookie firmada válida sin volver a emitirla', () => {
    const sessionId = '4c9e6a5e-6f0f-4a3e-9a1e-9b1f0d2c7a11';
    const req: any = { signedCookies: { 'demo-session': sessionId } };
    const res = mockRes();
    let seen: string | undefined;

    sessionMiddleware()(req, res, () => {
      seen = getSessionId();
    });

    expect(res.cookie).not.toHaveBeenCalled();
    expect(seen).toBe(sessionId);
  });

  it('descarta una cookie inválida o no-uuid y emite una nueva', () => {
    for (const invalid of [false, 'not-a-uuid', 42]) {
      const req: any = { signedCookies: { 'demo-session': invalid } };
      const res = mockRes();

      sessionMiddleware()(req, res, jest.fn());

      expect(res.cookie).toHaveBeenCalledTimes(1);
      expect(res.cookie.mock.calls[0][1]).toMatch(UUID_RE);
    }
  });

  it('sessionWhere combina la sesión actual con las filas heredadas NULL', () => {
    const req: any = { signedCookies: {} };
    const res = mockRes();
    let result: any;

    sessionMiddleware()(req, res, () => {
      result = sessionWhere({ id: 7 });
    });

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ id: 7, sessionId: res.cookie.mock.calls[0][1] });
    expect(result[1].id).toBe(7);
    expect(result[1].sessionId).toEqual(IsNull());
  });

  it('sessionScope agrega el predicado de sesión a un alias de tabla', () => {
    expect(sessionScope('o')).toBe(
      '("o"."sessionId" = :sessionId OR "o"."sessionId" IS NULL)',
    );
  });

  it('sessionOwnedWhere limita la mutación a la sesión actual', () => {
    const where = runWithSession('session-a', () =>
      sessionOwnedWhere<{ id: number; sessionId?: string }>({ id: 7 }),
    );

    expect(where).toEqual({ id: 7, sessionId: 'session-a' });
  });

  it('verifyOwnership rechaza filas compartidas o de otra sesión', () => {
    runWithSession('session-a', () => {
      expect(() => verifyOwnership({ sessionId: 'session-b' })).toThrow(
        'Entity does not belong to the current session',
      );
      expect(() => verifyOwnership({ sessionId: undefined })).toThrow(
        'Entity does not belong to the current session',
      );
      expect(() => verifyOwnership({ sessionId: 'session-a' })).not.toThrow();
    });
  });
});
