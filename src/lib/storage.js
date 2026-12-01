// Persists Vizier's data in the browser's localStorage, under the key 'vizier'.
//
// The stored value is the data's JSON, XOR-scrambled with KEY and base64-encoded, so financial
// details can't be read at a glance by anyone (or any script) browsing localStorage. This is
// obfuscation, not encryption: KEY is right here in the source, so anyone determined can reverse it.

const STORAGE_KEY = 'vizier'
const KEY = new TextEncoder().encode('the-grand-vizier-keeps-the-books')

const xor = (bytes) => bytes.map((b, i) => b ^ KEY[i % KEY.length])

export const encode = (data) =>
  btoa(Array.from(xor(new TextEncoder().encode(JSON.stringify(data))), (b) => String.fromCharCode(b)).join(''))

export const decode = (text) =>
  JSON.parse(new TextDecoder().decode(xor(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)))))

/** Saved data, or null if there is none (or it can't be read). */
export function load() {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    return text && decode(text)
  } catch {
    return null
  }
}

/** Throws if storage is full or blocked. */
export const save = (data) => localStorage.setItem(STORAGE_KEY, encode(data))
