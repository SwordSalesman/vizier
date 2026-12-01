// One colour per expense category, in the palette's fixed order.
const COLOURS = {
  'household-bills': 'var(--s1)',
  transport: 'var(--s2)',
  groceries: 'var(--s3)',
  subscriptions: 'var(--s4)',
  'personal-bills': 'var(--s5)',
  fun: 'var(--s6)',
  insurance: 'var(--s7)',
}

export const categoryColour = (category) => COLOURS[category] ?? 'var(--muted)'
