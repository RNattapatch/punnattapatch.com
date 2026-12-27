/** /p1 hero headline per Meta ad. First match wins; "|" marks where a line may break on narrow phones and is never shown. */
export type HeroRule = { ads: string[]; lines: string[] };

export const P1_HERO_BY_AD: HeroRule[] = [
  { ads: ['no-wait-owner'], lines: ['เซลล์ปิดดีล|เองได้', 'โดยไม่ต้องรอ|เจ้าของ'] },
  { ads: ['sales-quit', 'life-quit'], lines: ['เซลล์ลาออก', 'แต่ลูกค้า|ต้องไม่หาย'] },
  { ads: ['no-new-hire'], lines: ['เพิ่มยอดขาย', 'โดยไม่ต้อง|จ้างเซลล์เพิ่ม'] },
  { ads: ['100m'], lines: ['ผมปั้นทีมขาย|จากติดลบ', 'จนทำยอด |100 ล้าน|ได้ใน 1 ปี'] },
  { ads: ['life-robot', 'ops-d', 'portrait-gold'], lines: ['เซลล์ควรได้|ใช้เวลาไปขาย', 'ส่วนงาน|หลังบ้าน|ให้ AI ช่วยทำ'] },
  { ads: ['-ops-', 'ngoi', 'life-cameras', 'portrait-blue'], lines: ['คลาส AI |ทำคลิป|มีเยอะแล้ว', 'แต่คลาสนี้|สอน AI |ทำงานขาย'] },
];

// Both functions are printed into an inline script on the page (toString), so they must not use anything from outside their own body.

export function heroLinesForAd(search: string, rules: HeroRule[]): string[] | null {
  const query = new URLSearchParams(search);
  if (query.get('utm_medium') !== 'paid') return null;
  // Same clean-up as paidAdTag, so "P1 Sales Quit" in Ads Manager still matches sales-quit.
  const ad = (query.get('utm_content') || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const rule = rules.find((r) => r.ads.some((name) => ad.includes(name)));
  return rule ? rule.lines : null;
}

export function showHeroLines(lines: string[]): void {
  const h1 = document.getElementById('hero-title')!;
  const className = document.createElement('p');
  className.lang = 'en';
  className.className = 'mt-3 text-balance text-[1.05rem] font-bold leading-[1.35] text-white sm:text-[1.3rem] md:text-[1.5rem] lg:text-[1.75rem]';
  className.textContent = h1.textContent;
  h1.after(className);
  h1.lang = 'th';
  h1.className = 'mt-4 text-[min(1.72rem,7.05vw)] font-bold leading-[1.3] text-white sm:text-[2.5rem] md:text-[2.6rem] lg:text-[3.6rem]';
  h1.replaceChildren(...lines.map((line, i) => {
    const row = document.createElement('span');
    row.className = i === lines.length - 1 ? 'block text-[#FF8A97]' : 'block';
    for (const phrase of line.split('|')) {
      const span = document.createElement('span');
      span.className = 'inline-block whitespace-nowrap';
      span.textContent = phrase.trim();
      row.append(span, phrase.endsWith(' ') ? ' ' : '');
    }
    return row;
  }));
}
