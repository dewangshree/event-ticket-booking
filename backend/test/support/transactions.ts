import { Prisma } from '@prisma/client';
import { TestContext } from './test-app';

type TransactionCallback = (tx: Prisma.TransactionClient) => Promise<unknown>;
type InteractiveTransaction = (fn: TransactionCallback, options?: unknown) => Promise<unknown>;

/**
 * Makes `model.method` reject inside the next interactive transaction(s), to prove that
 * writes made earlier in the same transaction are rolled back. Restore with
 * `jest.restoreAllMocks()`.
 */
export function failInsideTransaction(
  ctx: TestContext,
  model: 'booking' | 'event',
  method: string,
): void {
  const original = ctx.prisma.$transaction.bind(ctx.prisma) as InteractiveTransaction;

  const sabotage = (tx: Prisma.TransactionClient): Prisma.TransactionClient =>
    new Proxy(tx, {
      get(target, property, receiver): unknown {
        const value: unknown = Reflect.get(target, property, receiver);
        if (property !== model) return value;
        return new Proxy(value as object, {
          get(delegate, name, delegateReceiver): unknown {
            if (name === method) {
              return () => Promise.reject(new Error(`Simulated failure in ${model}.${method}`));
            }
            return Reflect.get(delegate, name, delegateReceiver);
          },
        });
      },
    });

  const replacement: InteractiveTransaction = (fn, options) =>
    original((tx) => fn(sabotage(tx)), options);

  jest.spyOn(ctx.prisma, '$transaction').mockImplementation(replacement);
}
