// Things a Thai business owner can picture, for turning a baht gap into "what you could buy with it" (Pun 2026-12-18).
// Every price must be a real Thai retail price with a source and the date it was checked; re-check before reusing a year later.
// shortcut: prices are typed in by hand, re-check them when Apple or Toyota publish new Thai prices.
export const CHECKED = 'ธ.ค. 2569';
export const EQUIVALENTS = [
  { key: 'car', name: 'Toyota Yaris Ativ', unit: 'คัน', price: 569000, source: 'https://www.sanook.com/auto/97427/' },
  { key: 'mac', name: 'Mac Studio M5 Ultra', unit: 'เครื่อง', price: 199900, source: 'https://www.istudio.store/products/mac-studio-mhl74th-a' },
  { key: 'iphone', name: 'iPhone 18 Pro Max', unit: 'เครื่อง', price: 52900, source: 'https://www.siamphone.com/spec/apple/apple-iphone-18-pro-max' },
] as const;

// How many whole items the amount buys, rounded down so the claim is always true.
export const howMany = (amount: number, price: number) => Math.floor(amount / price);
