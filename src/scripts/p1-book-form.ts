// Book Now form for /p1 pages: save the booking through the same lead pipe as /booking, then hand over to Pun's Stripe Payment Link.
import { makeReference, submitLeadFallback } from './lead-fallback';

const WEBHOOK = 'https://form-hook.punnattapatch.com/webhook/intake-form-v2';
const form = document.querySelector<HTMLFormElement>('#p1-book-form');
const error = document.querySelector<HTMLElement>('#p1-book-error');
const done = document.querySelector<HTMLElement>('#p1-book-done');
const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  if (String(data.get('honeypot-name') || '').trim()) return;
  const text = (key: string) => String(data.get(key) || '').trim();
  const paymentLink = form.dataset.paymentLink || '';
  const reference = makeReference('P1');
  const now = new Date().toISOString();
  const query = new URLSearchParams(window.location.search);
  const email = text('email');
  const payload: Record<string, unknown> = {
    name: text('name'),
    company: text('company'),
    phone: text('phone').replace(/[\s()-]/g, ''),
    email,
    consent: 'on',
    source: 'website-p1',
    source_page: 'p1',
    booking_type: 'p1-public-class',
    comment: [
      'Book Now คลาส P1 รุ่นแรก (30 ถึง 31 ม.ค. 2570)',
      paymentLink ? 'ส่งต่อไปหน้าชำระเงิน Stripe แล้ว' : 'ยังไม่มีลิงก์ Stripe ต้องส่งขั้นตอนชำระให้ลูกค้าเอง',
    ].join(' / '),
    utm_source: query.get('utm_source') || '',
    utm_medium: query.get('utm_medium') || '',
    utm_campaign: query.get('utm_campaign') || '',
    utm_content: query.get('utm_content') || '',
    utm_term: query.get('utm_term') || '',
    submittedAt: now,
    submitted_at: now,
    path: `${window.location.pathname}${window.location.search}`,
    referrer: document.referrer,
    _meta: { reference, page: window.location.pathname, user_agent: navigator.userAgent, referrer: document.referrer || '' },
  };

  if (submit) { submit.disabled = true; submit.textContent = 'กำลังส่ง...'; }
  error?.classList.add('hidden');

  let sent = false;
  try {
    const response = await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true });
    sent = response.ok;
  } catch (err) {
    console.error('[p1-book] form-hook post failed', err);
  }
  if (!sent) sent = await submitLeadFallback(payload, reference);

  if (!sent) {
    // The error stays until the next try, so nobody leaves thinking the booking went through.
    if (error) {
      error.textContent = `ระบบรับข้อมูลขัดข้องชั่วคราว ข้อมูลยังไม่ถึงผม ข้อมูลที่กรอกไว้ยังอยู่ กดส่งซ้ำได้ หรือทัก LINE ด้านล่างพร้อมเลขอ้างอิง ${reference} ครับ`;
      error.classList.remove('hidden');
      error.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (submit) { submit.disabled = false; submit.textContent = submit.dataset.submitLabel || 'Book Now'; }
    return;
  }

  try {
    // Lead = third tracking goal next to Contact (LINE) and FormStart (Book Now click).
    (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq?.('track', 'Lead', { content_name: 'p1-book-now', content_ids: ['public-p1-bootcamp'] });
  } catch {}

  if (paymentLink) {
    const checkout = new URL(paymentLink);
    if (email) checkout.searchParams.set('prefilled_email', email);
    checkout.searchParams.set('client_reference_id', reference);
    window.location.href = checkout.toString();
    return;
  }

  if (submit) submit.textContent = 'ส่งข้อมูลจองแล้ว';
  if (done) {
    done.textContent = `ได้รับข้อมูลจองแล้วครับ เลขอ้างอิง ${reference} ผมจะติดต่อกลับเพื่อส่งขั้นตอนชำระเงินและยืนยันที่นั่งให้ครับ`;
    done.classList.remove('hidden');
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});
