/** One small key-value store on IndexedDB: photos do not fit in localStorage. */
const DB = 'agrohands-field-sales'
const STORE = 'kv'
let opening

const open = () => {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => { opening = undefined; reject(request.error) }
  })
  return opening
}
const run = async (mode, work) => {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const request = work(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}
export const kvGet = (key) => run('readonly', (store) => store.get(key))
export const kvSet = (key, value) => run('readwrite', (store) => store.put(value, key))
export const kvDelete = (key) => run('readwrite', (store) => store.delete(key))
