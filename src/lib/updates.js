// Pure helpers for immutable updates to Vizier's data.

/** Return `data` with one person's fields replaced. */
export const patchPerson = (data, id, patch) => ({
  ...data,
  people: data.people.map((p) => (p.id === id ? { ...p, ...patch } : p)),
})

/** Move the item with id `fromId` to the position of the item with id `toId`. */
export function moveItem(items, fromId, toId) {
  const from = items.findIndex((i) => i.id === fromId)
  const to = items.findIndex((i) => i.id === toId)
  if (from < 0 || to < 0 || from === to) return items
  const next = [...items]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

/** Move an item one place up (-1) or down (+1). */
export function shiftItem(items, id, direction) {
  const index = items.findIndex((i) => i.id === id)
  const target = items[index + direction]
  return target ? moveItem(items, id, target.id) : items
}

/**
 * Set one person's share (%) of the scheduled repayment. Everyone else's
 * shares are scaled to fill the rest, so the total stays at 100%.
 */
export function setRepaymentShare(people, id, percent) {
  if (people.length <= 1) return people.map((p) => ({ ...p, repaymentShare: 100 }))
  const value = Math.min(100, Math.max(0, percent))
  const others = people.filter((p) => p.id !== id)
  const othersTotal = others.reduce((sum, p) => sum + (p.repaymentShare || 0), 0)
  const rest = 100 - value
  return people.map((p) => {
    if (p.id === id) return { ...p, repaymentShare: value }
    const scaled = othersTotal > 0 ? ((p.repaymentShare || 0) / othersTotal) * rest : rest / others.length
    return { ...p, repaymentShare: scaled }
  })
}
