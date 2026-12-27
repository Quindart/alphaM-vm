export const tip = (text: string, side?: 'left' | 'right') => ({
  'data-tip': text,
  'aria-description': text,
  ...(side ? { 'data-side': side } : {}),
});
