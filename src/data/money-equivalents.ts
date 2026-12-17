// Things a Thai business owner can picture, for turning a baht gap into "what you could buy with it" (Pun 2026-12-18).
// Every price is a real Thai price with its source, or an estimate Pun set himself; re-check before reusing a year later.
// Names use " / " between phrases (Phrases component) so Thai never breaks mid-word.
// Thai copy puts the item first and the quantity after it ("iPhone 18 Pro Max 13 เครื่อง"), never the English order.
// Photos: Pexels (free licence, no credit needed), ids in the comments.
// shortcut: prices are typed in by hand, re-check them when Apple, Toyota, Anthropic or OpenAI change Thai or USD prices.
export const CHECKED = 'ธ.ค. 2569';
// Same rounding as the P1 poster: 20 USD = 700 baht.
export const USD_THB = 35;

export const EQUIVALENTS = {
  // sanook.com/auto/97427 and car250.com/toyota-yaris-ativ-1-2l.html: 1.2 Premium Luxury 709,000 (top petrol trim; HEV GR Sport 779,000 is over the 3-year gap). Photo: Toyota press image of the Yaris Ativ GR Sport, sent by Pun 2026-12-18.
  car: { name: 'Yaris Ativ / ตัวท็อป / เครื่องเบนซิน', note: '', unit: 'คัน', price: 709000, img: '/p1/buys/toyota-yaris-ativ.webp', alt: 'รถ Toyota Yaris Ativ สีแดง', contain: true },
  // Pun 2026-12-18: count a Japan trip as 50,000 baht a person (his own round estimate, not a tour price). Pexels 15829427.
  japan: { name: 'ทริปเที่ยวญี่ปุ่น', note: '', unit: 'คน', price: 50000, img: '/p1/buys/japan-fuji.webp', alt: 'เจดีย์ชูเรโตะกับภูเขาไฟฟูจิ ประเทศญี่ปุ่น' },
  // istudio.store/products/mac-studio-mhl74th-a and flashfly.net/wp/511714: M5 Ultra 96GB/1TB 199,900. Pexels 18024481.
  mac: { name: 'Mac Studio / ชิปตัวท็อป / M5 Ultra', note: 'รัน Local AI / ได้ลื่นๆ', unit: 'เครื่อง', price: 199900, img: '/p1/buys/mac-studio.webp', alt: 'Mac Studio วางใต้จอบนโต๊ะทำงานสีขาว' },
  // siamphone.com/spec/apple/apple-iphone-18-pro-max and thansettakij.com/technology/668590: 256GB 52,900. Pexels 25913051.
  iphone: { name: 'iPhone 18 Pro Max', note: 'เอาไว้ถ่าย / คอนเทนต์สวยๆ', unit: 'เครื่อง', price: 52900, img: '/p1/buys/iphone-filming.webp', alt: 'iPhone ติดชุดอุปกรณ์ถ่ายวิดีโอบนขาตั้ง' },
  // Claude Max and ChatGPT Pro top plans are both 200 USD a month (checked 2026-12-18, nxcode.io and layer3labs.io comparisons). Pexels 16094048.
  aiTop: { name: 'Claude หรือ ChatGPT / แพ็กเกจตัวท็อป', note: '', unit: 'คน', price: 200 * USD_THB, img: '/p1/buys/ai-at-work.webp', alt: 'พนักงานนั่งทำงานกับ AI บนแล็ปท็อป' },
} as const;

// How many whole items the amount buys, rounded down so the claim is always true.
export const howMany = (amount: number, price: number) => Math.floor(amount / price);
