// IndexedDB keeps photos outside the small localStorage quota.
let db;
export async function localRegister(data) {
  if (!db)
    db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("KopiKita", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("register");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return new Promise((resolve, reject) => {
    const tx = db.transaction("register", data ? "readwrite" : "readonly");
    const register = tx.objectStore("register");
    const request = data
      ? register.put(data, "current")
      : register.get("current");
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
