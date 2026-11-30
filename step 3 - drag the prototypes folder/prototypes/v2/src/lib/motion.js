export const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const dur = (ms) => (reduced ? 0 : ms);
