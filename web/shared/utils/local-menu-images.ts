const databaseName = "restaumanager-menu-images";
const databaseVersion = 1;
const objectStoreName = "images";
const imagePrefix = "local-photo:";
export const localMenuImageIndexKey = "restaumanager.menu-images.index.v1";
export const localMenuImageTotalBytesKey = "restaumanager.menu-images.total-bytes.v1";
export const localMenuImagesUpdatedEvent = "restaumanager:menu-images-updated";

type StoredImage = {
  blob: Blob;
  name: string;
  type: string;
  size: number;
};

export type LocalMenuImageIndexEntry = {
  id: string;
  name: string;
  type: string;
  size: number;
};

let databasePromise: Promise<IDBDatabase> | undefined;
const objectUrls = new Map<string, string>();

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Le stockage local des photos n'est pas disponible dans ce navigateur."));
  }
  if (databasePromise) {
    return databasePromise;
  }

  const pending: Promise<IDBDatabase> = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(objectStoreName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("La base locale des photos n'a pas pu être ouverte."));
    request.onblocked = () => reject(new Error("La mise à jour du stockage des photos est bloquée par un autre onglet."));
  }).catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  databasePromise = pending;
  return pending;
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("L'opération photo a échoué."));
    transaction.onabort = () => reject(transaction.error ?? new Error("L'opération photo a été interrompue."));
  });
}

function readIndex(): LocalMenuImageIndexEntry[] {
  const raw = localStorage.getItem(localMenuImageIndexKey);
  if (!raw) {
    return [];
  }
  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.name === "string" &&
        typeof entry.type === "string" &&
        Number.isSafeInteger(entry.size),
    )
  ) {
    throw new Error("L'index local des photos est illisible. Les images existantes n'ont pas été modifiées.");
  }
  return parsed;
}

function dispatchUpdated() {
  window.dispatchEvent(new Event(localMenuImagesUpdatedEvent));
}

async function deleteStoredImage(id: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(objectStoreName, "readwrite");
  transaction.objectStore(objectStoreName).delete(id);
  await transactionComplete(transaction);
}

export function isLocalMenuImagePath(path: string): boolean {
  return path.startsWith(imagePrefix);
}

export function localMenuImageIndex(): LocalMenuImageIndexEntry[] {
  return readIndex();
}

export async function saveLocalMenuImages(files: File[]): Promise<string[]> {
  if (files.length === 0) {
    return [];
  }
  const ids = files.map(() => crypto.randomUUID());
  const database = await openDatabase();
  const transaction = database.transaction(objectStoreName, "readwrite");
  const store = transaction.objectStore(objectStoreName);
  files.forEach((file, index) => {
    store.put(
      { blob: file, name: file.name, type: file.type, size: file.size } satisfies StoredImage,
      ids[index],
    );
  });
  await transactionComplete(transaction);

  let previousIndex: string | null = null;
  let previousBytes: string | null = null;
  let indexCaptured = false;
  let bytesCaptured = false;
  try {
    previousIndex = localStorage.getItem(localMenuImageIndexKey);
    indexCaptured = true;
    previousBytes = localStorage.getItem(localMenuImageTotalBytesKey);
    bytesCaptured = true;
    const index = readIndex();
    const storedBytes = Number(previousBytes ?? 0);
    if (!Number.isSafeInteger(storedBytes) || storedBytes < 0) {
      throw new Error("Le compteur des photos locales est illisible.");
    }
    localStorage.setItem(
      localMenuImageIndexKey,
      JSON.stringify([
        ...index,
        ...files.map((file, position) => ({
          id: ids[position],
          name: file.name,
          type: file.type,
          size: file.size,
        })),
      ]),
    );
    const totalBytes = storedBytes + files.reduce((total, file) => total + file.size, 0);
    localStorage.setItem(localMenuImageTotalBytesKey, String(totalBytes));
    dispatchUpdated();
  } catch (error) {
    try {
      if (indexCaptured) {
        if (previousIndex === null) {
          localStorage.removeItem(localMenuImageIndexKey);
        } else {
          localStorage.setItem(localMenuImageIndexKey, previousIndex);
        }
      }
      if (bytesCaptured) {
        if (previousBytes === null) {
          localStorage.removeItem(localMenuImageTotalBytesKey);
        } else {
          localStorage.setItem(localMenuImageTotalBytesKey, previousBytes);
        }
      }
    } catch (rollbackError) {
      await Promise.all(ids.map(deleteStoredImage));
      throw new AggregateError([error, rollbackError], "L'index des photos n'a pas pu être rétabli.");
    }
    await Promise.all(ids.map(deleteStoredImage));
    throw error;
  }

  return ids.map((id) => `${imagePrefix}${id}`);
}

export async function resolveLocalMenuImagePath(path: string): Promise<string> {
  if (!isLocalMenuImagePath(path)) {
    return path;
  }

  const id = path.slice(imagePrefix.length);
  const cachedUrl = objectUrls.get(id);
  if (cachedUrl) {
    return cachedUrl;
  }

  const database = await openDatabase();
  const transaction = database.transaction(objectStoreName, "readonly");
  const request = transaction.objectStore(objectStoreName).get(id) as IDBRequest<StoredImage | undefined>;
  const storedImage = await new Promise<StoredImage | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("La photo locale n'a pas pu être lue."));
  });
  if (!storedImage) {
    throw new Error("Cette photo n'est plus disponible sur cet appareil.");
  }

  const url = URL.createObjectURL(storedImage.blob);
  objectUrls.set(id, url);
  return url;
}

export async function exportLocalMenuImages(): Promise<
  Array<LocalMenuImageIndexEntry & { dataUrl: string }>
> {
  const index = readIndex();
  if (index.length === 0) {
    return [];
  }

  const database = await openDatabase();
  const transaction = database.transaction(objectStoreName, "readonly");
  const store = transaction.objectStore(objectStoreName);
  const images = await Promise.all(
    index.map(
      (entry) =>
        new Promise<StoredImage>((resolve, reject) => {
          const request = store.get(entry.id) as IDBRequest<StoredImage | undefined>;
          request.onsuccess = () => {
            if (request.result) {
              resolve(request.result);
            } else {
              reject(new Error(`La photo « ${entry.name} » manque dans le stockage local.`));
            }
          };
          request.onerror = () => reject(request.error ?? new Error(`La photo « ${entry.name} » n'a pas pu être exportée.`));
        }),
    ),
  );
  await transactionComplete(transaction);

  return Promise.all(
    images.map(async (image, indexPosition) => {
      const bytes = new Uint8Array(await image.blob.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      const metadata = index[indexPosition];
      return {
        ...metadata,
        dataUrl: `data:${image.type};base64,${btoa(binary)}`,
      };
    }),
  );
}

export async function clearLocalMenuImages(): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(objectStoreName, "readwrite");
  transaction.objectStore(objectStoreName).clear();
  await transactionComplete(transaction);
  localStorage.removeItem(localMenuImageIndexKey);
  localStorage.removeItem(localMenuImageTotalBytesKey);
  for (const url of objectUrls.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrls.clear();
  dispatchUpdated();
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const url of objectUrls.values()) {
      URL.revokeObjectURL(url);
    }
    objectUrls.clear();
    databasePromise?.then((database) => database.close());
    databasePromise = undefined;
  });
}
