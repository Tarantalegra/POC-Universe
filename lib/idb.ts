// Аудіо в браузері: шматки запису або вибраний файл, доки нотатка не готова.
const DB = "ltn_audio";
const STORE = "chunks";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: ["job", "seq"] });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

const range = (job: string) => IDBKeyRange.bound([job, 0], [job, Number.MAX_SAFE_INTEGER]);

// Просимо браузер не стирати аудіо, коли бракує місця. Відмова нічого не змінює.
export function keepStorage() {
  navigator.storage?.persist?.().catch(() => {});
}

export const saveChunk = (job: string, seq: number, data: Blob) => run("readwrite", (s) => s.put({ job, seq, data }));

export async function readAudio(job: string, type: string): Promise<Blob> {
  const rows = (await run("readonly", (s) => s.getAll(range(job)))) as { data: Blob }[];
  return new Blob(rows.map((r) => r.data), { type });
}

export const deleteAudio = (job: string) => run("readwrite", (s) => s.delete(range(job)));
export const clearAudio = () => run("readwrite", (s) => s.clear());
