// Things a Thai business owner can picture, for turning a baht gap into "what you could buy with it" (Pun 2026-12-18).
// Every price is a real Thai price with its source, or an estimate Pun set himself; re-check before reusing a year later.
// Names use " / " between phrases (Phrases component) so Thai never breaks mid-word.
// Thai copy puts the item first and the quantity after it ("iPhone 18 Pro Max 13 เครื่อง"), never the English order.
// Photos: Pexels (free licence, no credit needed), ids in the comments.
// shortcut: prices are typed in by hand, re-check them when Apple, Toyota, Suki Teenoi, Anthropic or OpenAI change Thai or USD prices.
export const CHECKED = 'ธ.ค. 2569';
// Same rounding as the P1 poster: 20 USD = 700 baht.
export const USD_THB = 35;

// contain: show the whole product on a plain tile of that colour instead of cropping it.
export const EQUIVALENTS = {
  // sanook.com/auto/97427 and car250.com/toyota-yaris-ativ-1-2l.html: 1.2 Premium Luxury 709,000, the top petrol trim; Pun 2026-12-18 wants the card to say only ตัวท็อป (HEV GR Sport 779,000 is over the 3-year gap). Photo: Toyota press image of the Yaris Ativ GR Sport, sent by Pun 2026-12-18.
  car: { name: 'Yaris Ativ / ตัวท็อป', note: '', unit: 'คัน', price: 709000, img: '/p1/buys/toyota-yaris-ativ.webp', alt: 'รถ Toyota Yaris Ativ สีแดง', contain: '#fff' },
  // Pun 2026-12-18: count a Japan trip as 50,000 baht a person (his own round estimate, not a tour price). Pexels 15829427.
  japan: { name: 'ทริปเที่ยวญี่ปุ่น', note: '', unit: 'คน', price: 50000, img: '/p1/buys/japan-fuji.webp', alt: 'เจดีย์ชูเรโตะกับภูเขาไฟฟูจิ ประเทศญี่ปุ่น' },
  // techoffside.com/2026/10/apple-macbook-pro-14-m6-launch-price-thailand and istudio.store/products/14-inch-macbook-pro-m6-mhwt4th-a: 14-inch M6 from 69,900 (Pun 2026-12-18: owners picture a MacBook Pro better than a Mac Studio). Photo: Apple product image sent by Pun.
  mac: { name: 'MacBook Pro 14 นิ้ว / ชิป M6', note: '', unit: 'เครื่อง', price: 69900, img: '/p1/buys/macbook-pro.webp', alt: 'MacBook Pro สองเครื่องวางซ้อนกัน', contain: '#F5F5F7' },
  // thairath.co.th/money/tech_innovation/tech_companies/2958637 and iphone-droid.net/iphone-duo-foldable-launched-thailand-price: iPhone Duo 256GB from 79,900 (Pun 2026-12-18 swapped it in for iPhone 18 Pro Max). Photo: Apple product image sent by Pun.
  iphone: { name: 'iPhone Duo', note: 'เอาไว้รัน AI พร้อมกัน / 2 หน้าสบายๆ', unit: 'เครื่อง', price: 79900, img: '/p1/buys/iphone-duo.webp', alt: 'มือสองข้างถือ iPhone Duo จอพับกางออก' },
  // Claude Max and ChatGPT Pro top plans are both 200 USD a month (checked 2026-12-18, nxcode.io and layer3labs.io comparisons). Pexels 16094048.
  aiTop: { name: 'Claude หรือ ChatGPT / แพ็กเกจตัวท็อป', note: '', unit: 'คน', price: 200 * USD_THB, img: '/p1/buys/ai-at-work.webp', alt: 'พนักงานนั่งทำงานกับ AI บนแล็ปท็อป' },
  // prachachat.net/business/news-2072849: standard branches 279 baht net a person (refill drinks included) from 1 Oct 2569. Photo + logo sent by Pun 2026-12-18 (his fun card).
  suki: { name: 'สุกี้ตี๋น้อย', note: '', unit: 'มื้อ', price: 279, img: '/p1/buys/suki-teenoi.webp', alt: 'ชุดสุกี้ชาบูเต็มโต๊ะ มีโลโก้สุกี้ตี๋น้อยตรงกลาง' },
} as const;

// How many whole items the amount buys, rounded down so the claim is always true.
export const howMany = (amount: number, price: number) => Math.floor(amount / price);
