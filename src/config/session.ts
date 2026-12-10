import { AsyncLocalStorage } from 'async_hooks';
import {
  EntitySubscriberInterface,
  EventSubscriber,
  FindOptionsWhere,
  InsertEvent,
  IsNull,
} from 'typeorm';
import { InternalError } from '../errors/appError';


const sessionStore = new AsyncLocalStorage<string>();

export function runWithSession<T>(sessionId: string, fn: () => T): T {
  return sessionStore.run(sessionId, fn);
}

export function currentSessionId(): string | undefined {
  return sessionStore.getStore();
}

export function getSessionId(): string {
  const sessionId = currentSessionId();
  if (!sessionId) {
    throw new InternalError('No session context');
  }
  return sessionId;
}

export function sessionWhere<T extends object>(
  where: FindOptionsWhere<T>,
): FindOptionsWhere<T>[] {
  const sessionId = getSessionId();
  return [
    { ...where, sessionId },
    { ...where, sessionId: IsNull() },
  ] as FindOptionsWhere<T>[];
}

export function sessionOwnedWhere<T extends { sessionId?: string }>(
  where: FindOptionsWhere<T>,
): FindOptionsWhere<T> {
  return { ...where, sessionId: getSessionId() };
}

export function verifyOwnership<T extends { sessionId?: string }>(
  entity: T,
): void {
  const sessionId = getSessionId();
  if (entity.sessionId !== sessionId) {
    throw new InternalError('Entity does not belong to the current session');
  }
}

export function sessionScope(alias: string): string {
  const quotedAlias = `"${alias}"`;
  return `(${quotedAlias}."sessionId" = :sessionId OR ${quotedAlias}."sessionId" IS NULL)`;
}

export function sessionOwnedScope(alias: string): string {
  const quotedAlias = `"${alias}"`;
  return `${quotedAlias}."sessionId" = :sessionId`;
}

@EventSubscriber()
export class SessionSubscriber implements EntitySubscriberInterface {
  listenTo() {
    return Object;
  }

  beforeInsert(event: InsertEvent<any>) {
    const sessionId = currentSessionId();
    if (sessionId && event.metadata.findColumnWithPropertyName('sessionId')) {
      event.entity.sessionId = sessionId;
    }
  }
}
