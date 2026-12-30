/** /p1 headline under the class name, per Meta ad. First match wins; "|" marks where a line may break on narrow phones and is never shown. */
export type HeroRule = { ads: string[]; lines: string[] };

export const P1_HERO_BY_AD: HeroRule[] = [
  // New Year 2027 campaign, ad names ny27-<hook>-<meat>-<style>. These stay first: "speed" or "day" must never fall through to an older rule.
  { ads: ['ny27-target'], lines: ['ทุกปีใหม่|เราตั้งเป้าใหม่', 'แต่วิธีขาย|เคยเปลี่ยน|บ้างไหม'] },
  { ads: ['ny27-chase'], lines: ['ปี 2027 |จะเลิกตามบี้|เซลล์เอง', 'แต่ปีที่แล้ว|ก็พูดแบบนี้?'] },
  { ads: ['ny27-speed'], lines: ['ถ้าอยากให้ทีม|ติดสปีด |ปี 2027', 'ต้องให้เซลล์|เลิกทำอะไรก่อน'] },
  { ads: ['no-wait-owner'], lines: ['เซลล์ปิดดีล|เองได้', 'โดยไม่ต้องรอ|เจ้าของ'] },
  { ads: ['sales-quit', 'life-quit'], lines: ['เซลล์ลาออก', 'แต่ลูกค้า|ต้องไม่หาย'] },
  { ads: ['no-new-hire'], lines: ['เพิ่มยอดขาย', 'โดยไม่ต้อง|จ้างเซลล์เพิ่ม'] },
  { ads: ['100m'], lines: ['ผมปั้นทีมขาย|จากติดลบ', 'จนทำยอด |100 ล้าน|ได้ใน 1 ปี'] },
  { ads: ['life-robot', 'ops-d', 'portrait-gold'], lines: ['เซลล์ควรได้|ใช้เวลาไปขาย', 'ส่วนงาน|หลังบ้าน|ให้ AI ช่วยทำ'] },
  { ads: ['-ops-', 'ngoi', 'life-cameras', 'portrait-blue'], lines: ['คลาส AI |ทำคลิป|มีเยอะแล้ว', 'แต่คลาสนี้|สอน AI |ทำงานขาย'] },
];

// These functions are printed into an inline script on the page (toString), so they must not use anything from outside their own body.

export function heroLinesForAd(search: string, rules: HeroRule[]): string[] | null {
  const query = new URLSearchParams(search);
  if (query.get('utm_medium') !== 'paid') return null;
  // Same clean-up as paidAdTag, so "P1 Sales Quit" in Ads Manager still matches sales-quit.
  const ad = (query.get('utm_content') || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const rule = rules.find((r) => r.ads.some((name) => ad.includes(name)));
  return rule ? rule.lines : null;
}

/** The New Year block and gold badge show only to visitors of that campaign (utm_campaign=p1-ny27); ?ny27=1 is the preview link. */
export function isNewYearVisit(search: string): boolean {
  const query = new URLSearchParams(search);
  return query.get('ny27') === '1' || (query.get('utm_campaign') || '').toLowerCase().startsWith('p1-ny27');
}

/** Pun 2026-12-31: the class name stays the biggest text on the page; the ad headline follows right under it, one size down. */
export function showHeroLines(lines: string[]): void {
  const head = document.createElement('p');
  head.dataset.heroAdLines = '';
  head.className = 'mt-4 text-[min(1.38rem,5.7vw)] font-bold leading-[1.35] text-white sm:text-[2rem] lg:text-[2.6rem]';
  head.append(...lines.map((line, i) => {
    const row = document.createElement('span');
    row.className = i === lines.length - 1 ? 'block text-[#F5E6C8]' : 'block';
    for (const phrase of line.split('|')) {
      const span = document.createElement('span');
      span.className = 'inline-block whitespace-nowrap';
      span.textContent = phrase.trim();
      row.append(span, phrase.endsWith(' ') ? ' ' : '');
    }
    return row;
  }));
  document.getElementById('hero-title')!.after(head);
}
