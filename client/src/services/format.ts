const dateFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => `${formatDate(iso)} · ${formatTime(iso)}`;
export const formatPrice = (n: number) => money.format(n);

// Lightweight CSS-only artwork: each event gets a gradient + pattern by id.
const THEMES = ['theme-sunset', 'theme-ocean', 'theme-violet', 'theme-forest', 'theme-ember'];
export const themeFor = (id: number) => THEMES[id % THEMES.length]!;
