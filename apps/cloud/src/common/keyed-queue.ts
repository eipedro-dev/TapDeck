/**
 * Uma tarefa por vez para cada chave. O banco responde pela rede: sem a fila, dois pedidos da mesma
 * conta leriam o mesmo estado e um desfaria o outro. Vale porque a nuvem roda em uma instância só.
 */
export class KeyedQueue {
  private readonly last = new Map<string, Promise<unknown>>();

  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const result = (this.last.get(key) ?? Promise.resolve()).then(task);
    // A próxima espera esta terminar, com ou sem erro.
    const settled = result.catch(() => undefined);
    this.last.set(key, settled);
    void settled.then(() => {
      if (this.last.get(key) === settled) this.last.delete(key);
    });
    return result;
  }
}
