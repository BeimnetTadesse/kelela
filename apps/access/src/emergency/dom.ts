// Tiny DOM helpers. Text is only ever set with textContent, never innerHTML.
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}
export function button(cls: string, text: string, onClick: () => void, key?: string): HTMLButtonElement {
  const b = el('button', cls, text)
  b.type = 'button'
  if (key) b.dataset.key = key
  b.addEventListener('click', onClick)
  return b
}
export const BTN = 'k-btn k-btn-secondary'
export const BTN_PRIMARY = 'k-btn k-btn-primary'
