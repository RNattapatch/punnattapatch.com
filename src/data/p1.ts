// Shared P1 class data for /p1/v2 (copied from the v1 page frontmatter; v1 keeps its own copy until v2 replaces it).
// Module names and day split follow class outline v10 (2026-12-10: a space added at the phrase break so the page wraps between phrases, wording unchanged) (knowledge repo output/docs/course-outline-public-p1/OUTLINE-DRAFT-v10-beginner-rename.md).
export const CLASS_NAME_EN = 'Sales System Design with AI Agents';
export const CLASS_NAME_TH = 'สอนออกแบบและสร้างระบบบริหารฝ่ายขายด้วย AI Agent';
export const DATE = 'เสาร์ 30 ถึง อาทิตย์ 31 ม.ค. 2570';
export const DATE_PHRASES = ['เสาร์ 30 ถึง', 'อาทิตย์ 31 ม.ค. 2570'];
export const VENUE = 'โรงแรมแกรนด์ เซ็นเตอร์ พอยต์ เทอร์มินอล 21';
export const VENUE_PHRASES = ['โรงแรมแกรนด์', 'เซ็นเตอร์ พอยต์', 'เทอร์มินอล 21'];
export const VENUE_EN = 'Grande Centre Point Hotel Terminal 21';
if (DATE_PHRASES.join(' ') !== DATE || VENUE_PHRASES.join(' ') !== VENUE) throw new Error('P1 phrases drifted from DATE or VENUE');
// Pun 2026-12-09: the first cohort takes 20 people only.
export const SEATS = 20;
// Countdown + seats (Pun 2026-12-11). SEATS_BOOKED is the one place to change the booked count (/p1 and /link via /p1/status.json): it must always equal the real sign-up count Pun gives (13 on 2026-12-28).
export const SEATS_BOOKED = 13;
export const CLASS_START = '2027-01-30T09:00:00+07:00';
if (!(SEATS_BOOKED >= 0 && SEATS_BOOKED <= SEATS)) throw new Error('P1 SEATS_BOOKED outside 0 to SEATS');
// Cost example locked on the poster: admin salary 20,000 + employer social security 875 a month; AI account 20 USD rounded to 700 baht a month.
export const ADMIN_YEAR = (20000 + 875) * 12;
export const AI_YEAR = 700 * 12;
export const COST_GAP = ADMIN_YEAR - AI_YEAR;
export const COST_RATIO = Math.round(ADMIN_YEAR / AI_YEAR);
if (ADMIN_YEAR !== 250500 || AI_YEAR !== 8400 || COST_GAP !== 242100 || COST_RATIO !== 30) throw new Error('P1 cost example no longer matches the locked poster numbers');
// Pun 2026-12-18: show the gap over the years an admin usually stays, same salary every year (no raise counted, so the number stays conservative).
export const COST_YEARS = 3;
export const COST_GAP_TOTAL = COST_GAP * COST_YEARS;
if (COST_GAP_TOTAL !== 726300) throw new Error('P1 multi-year cost gap drifted');
export const DAY_ONE = 'วันที่ 1 ปูพื้นฐานฝ่ายขาย และออกแบบงานขายจากปัญหาของทีม';
export const DAY_TWO = 'วันที่ 2 ออกแบบระบบก่อน แล้วค่อยให้ AI ลงมือสร้าง';
export const modules = [
  {
    number: '01',
    title: 'การหาจุดติดขัดของเซลล์ หัวหน้า และเจ้าของ',
    learn: 'ผู้เรียนแยกจุดเจ็บของเซลล์ หัวหน้า เจ้าของ และลูกค้า ก่อนกำหนดช่องในระบบ',
    do: 'ผู้เรียนสัมภาษณ์คู่และแปลงจุดเจ็บเป็นข้อมูลที่ต้องเก็บ คนกรอก เวลา และสิ่งที่คนกรอกได้กลับ',
    why: 'ทีมมีเหตุผลใช้ระบบ เพราะทุกช่องช่วยลดงานที่ติดอยู่จริง',
  },
  {
    number: '02',
    title: 'การวางขั้นตอนขาย ที่ทั้งทีมนับเหมือนกัน',
    learn: 'ผู้เรียนกำหนดขั้นดีล จุดอนุมัติ จุดที่ข้อมูลเกิด และทางที่ข้อมูลต้องเข้าระบบ',
    do: 'ผู้เรียนวาดขั้นตอนขายหนึ่งหน้าและลองวางดีลจริง 10 รายการลงในขั้นเดียวกัน',
    why: 'ทุกคนเรียกสถานะดีลเหมือนกัน และหัวหน้าเห็นว่าดีลใดกำลังหลุด',
  },
  {
    number: '03',
    title: 'การเลือกตัวเลข ที่หัวหน้าใช้ติดตามทีมทุกวัน',
    learn: 'ผู้เรียนแยกกิจกรรมที่เซลล์ทำ ออกจากผลลัพธ์ยอดขาย และเลือกตัวเลขนำที่หัวหน้าดูทุกวัน',
    do: 'ผู้เรียนเลือกกิจกรรมที่ต้องบันทึกและกำหนดตัวเลข 3 ถึง 5 ตัวสำหรับรายงานหัวหน้า',
    why: 'หัวหน้าติดตามและโค้ชทีมจากหลักฐาน โดยไม่ต้องไล่ถามทีละคน',
  },
  {
    number: '04',
    title: 'การรวมข้อมูลฝ่ายขายไว้ที่เดียว และตั้งกติกาใช้ AI',
    learn: 'ผู้เรียนรู้ว่าข้อมูลอยู่ที่ไหน ใครถือ ข้อมูลไหนส่งให้ AI ได้ และข้อมูลไหนห้ามออกนอกบริษัท',
    do: 'ผู้เรียนให้ AI อ่านไฟล์ที่ปิดชื่อแล้วหาช่องซ้ำกับช่องหาย วาดแผนที่ข้อมูล และเขียนกติกาใช้ AI ของทีมขาย',
    why: 'ระบบเก็บเฉพาะข้อมูลที่หัวหน้าต้องใช้ และทีมใช้ AI กับข้อมูลลูกค้าได้โดยไม่รั่ว',
  },
  {
    number: '05',
    title: 'การเล่าตัวเลขให้หัวหน้า ลูกค้า และ AI เข้าใจ',
    learn: 'ผู้เรียนใช้หลักหนึ่งภาพ หนึ่งประเด็น หนึ่งการตัดสินใจ และตรวจกราฟที่ทำให้คนเข้าใจผิด',
    do: 'ผู้เรียนเขียนแผนรายงานเช้าหนึ่งหน้าที่หัวหน้าเปิดแล้วรู้ว่าต้องตามใคร',
    why: 'รายงานช่วยให้หัวหน้าตัดสินใจได้ และกลายเป็นใบสั่งงานที่ชัดสำหรับ AI ในวันที่สอง',
  },
  {
    number: '06',
    title: 'การตั้ง AI Agent Office ให้ช่วยทำเอกสารฝ่ายขาย',
    learn: 'ผู้เรียนรู้ว่าผู้ช่วย AI ที่สั่งงานผ่านแชททำงานยังไง แล้วเขียนแฟ้มประจำตัวให้ AI รู้จักฝ่ายขายของบริษัท',
    do: 'ในห้องผมพาทำผ่าน Telegram ต่อกับ Claude หรือ ChatGPT ก็ได้ ส่วนคนที่ใช้ ChatGPT อยู่แล้วเลือกทำผ่าน ChatGPT Dots ได้ แล้วผู้เรียนลองสั่งร่างใบเสนอราคาจากมือถือ',
    why: 'คุณกลับบ้านคืนแรกพร้อมผู้ช่วยที่ทำเอกสารฝ่ายขายได้ และวันที่สองใช้แฟ้มนี้สั่ง AI สร้างระบบต่อได้ทันที',
  },
  {
    number: '07',
    title: 'การมองงานขายเป็นระบบ และออกแบบระบบก่อนสร้าง',
    learn: 'ผู้เรียนรู้ว่าระบบขายมี 3 ชนิด และต้องทำระดับต้องได้ให้ใช้งานได้ก่อนขยับไประดับท้าทาย โดยแผนผังระบบต้องบอกว่าใครใช้ ข้อมูลอยู่ที่ไหน งานไหนระบบทำเอง และใครอนุมัติ',
    do: 'ผู้เรียนแปลงแบบงานขายจากวันแรกเป็นแผนผังระบบบนกระดาษ แล้วเดินด่านตรวจ 5 ข้อกับทีมผู้ช่วยสอนก่อนเริ่มสร้าง',
    why: 'คุณรู้ว่าจะสั่ง AI สร้างอะไรและหยุดที่ระดับไหน ก่อนเสียเวลาสั่งแก้หลายรอบ',
  },
  {
    number: '08',
    title: 'การแปลงแบบระบบ เป็นคำสั่งงานที่ AI ทำตามได้',
    learn: 'ผู้เรียนเขียนแผนงานและสเปกที่ AI ต้องทำตาม ก่อนให้ AI แตะชุดระบบตั้งต้น',
    do: 'ผู้เรียนเขียนใบสั่งงานจากแผนผังระบบ แล้วให้ AI ตอบกลับว่าจะแก้อะไรในชุดตั้งต้นบ้าง',
    why: 'AI ปรับระบบตามแบบ ที่ตกลงไว้ตั้งแต่รอบแรก',
  },
  {
    number: '09',
    title: 'การสร้าง CRM ที่เก็บลูกค้าทุกรายไว้ที่เดียว',
    learn: 'ผู้เรียนออกแบบขั้นดีล ช่องบังคับ สิทธิ์ผู้ใช้ และวิธีย้ายข้อมูลไม่ให้ซ้ำหรือหาย',
    do: 'ผู้เรียนปรับ CRM ตั้งต้น นำเข้าดีล 10 รายการ และตรวจตัวเลขด้วยมือเทียบกับข้อมูลจริง',
    why: 'ข้อมูลลูกค้าอยู่กับบริษัท และคนถัดไปรับช่วงดีลต่อได้',
  },
  {
    number: '10',
    title: 'การสร้างบอท LINE ให้เซลล์บันทึกงานจากมือถือ',
    learn: 'ผู้เรียนแยกข้อความที่เป็นข้อมูลออกจากคำสั่ง และออกแบบการบันทึกที่สั้นและคาดเดาได้',
    do: 'ผู้เรียนพิมพ์ผลเยี่ยมจากมือถือ แล้วตรวจว่ารายการเดียวกันเข้า CRM พร้อมวันติดตาม',
    why: 'เซลล์บันทึกผ่านแอปที่ใช้ทุกวัน และหัวหน้าได้ข้อมูลโดยไม่เพิ่มงานกรอกซ้ำ',
  },
  {
    number: '11',
    title: 'การสร้างรายงานเช้า ที่หัวหน้าเห็นงานต้องตาม',
    learn: 'ผู้เรียนเลือกว่างานใดให้ AI วิเคราะห์ งานใดใช้กติกา และระบบต้องแจ้งอย่างไรเมื่อสรุปไม่ออก',
    do: 'ผู้เรียนสร้างรายงานจากแผนวันแรก หรือให้ผู้ช่วย AI ตัวเดียวกันส่งสรุปเช้าให้หัวหน้า',
    why: 'หัวหน้าเริ่มวันจากงานที่ต้องจัดการ และตัวเลขที่ตรวจที่มาได้',
  },
  {
    number: '12',
    title: 'การตรวจระบบและทำแผนสำรองข้อมูล ก่อนให้ทีมทดลองใช้',
    learn: 'ผู้เรียนเข้าใจสิทธิ์ผู้ใช้ กุญแจระบบ การแยกของทดลอง backup และ PDPA',
    do: 'ผู้เรียนเปิดผู้ตรวจในแชทใหม่ ไล่ checklist ทำระบบให้พังแล้วซ่อม ตั้ง backup และระบุเจ้าของระบบ',
    why: 'ทีมรู้ว่าต้องทำอะไรให้ครบ ก่อนเริ่มใช้กับลูกค้าจริง ระหว่างแผนนำร่อง 30 วัน',
  },
];
export const testimonials = [
  {
    src: '/p1/testimonials/denla-repeat-workshop-v2.jpg',
    width: 840,
    height: 805,
    alt: 'แชตจริงจากโรงเรียนอนุบาลเด่นหล้า: หลังจาก workshop ที่ผ่านมา ทางผู้บริหารและทีมประทับใจมากค่ะ อยากปรึกษาคุณปันเพิ่มเติมเพื่อจัด workshop 1 วันและ 2 วันแยกตามฝ่าย',
    caption: 'โรงเรียนอนุบาลเด่นหล้า หลัง workshop ผู้บริหารขอจัดรอบต่อให้หลายฝ่าย',
  },
  {
    src: '/p1/testimonials/ving-thanks.jpg',
    width: 664,
    height: 546,
    alt: 'แชตจริงจากทีม VING: ขอบคุณน้องปันมากๆ นะคะ สำหรับ 3 วันที่มีคุณภาพมาก พยายามนำสิ่งที่ได้ไปต่อยอดกับงานจริง',
    caption: 'ทีมงาน VING Intertrade หลังคลาส 3 วัน',
  },
  {
    src: '/p1/testimonials/ving-whole-company.jpg',
    width: 664,
    height: 275,
    alt: 'แชตจริงจากทีม VING: อาจารย์ปันสอนถูกใจทีมงานมากครับ Ai แบบทั้งบริษัท',
    caption: 'ทีมงาน VING Intertrade ในกลุ่ม LINE หลังคลาส',
  },
  {
    src: '/p1/testimonials/ving-learner.jpg',
    width: 644,
    height: 176,
    alt: 'แชตจริงจากผู้เรียน: ขอบคุณมากค่ะคุณปัน ได้อะไรเยอะเลยค่ะ',
    caption: 'ผู้เรียนจากทีม VING Intertrade',
  },
  {
    src: '/testimonial/2026-05/review-08.jpg',
    width: 1000,
    height: 1000,
    alt: 'โพสต์ Facebook หลังคลาสในองค์กร: องค์กรที่เติบโตเร็ว ไม่ใช่องค์กรที่เก่งที่สุด แต่คือองค์กรที่เรียนรู้เร็วที่สุด',
    caption: 'โพสต์ Facebook หลังคลาสในองค์กร',
  },
];
export const groupPhotos = [
  { file: 'ai-next-flight', alt: 'ภาพหมู่คุณปันกับผู้เข้าร่วมงาน AI NEXT FLIGHT หน้าจอเวที', tile: 'col-span-2 md:row-span-2', focus: '50% 55%' },
  { file: 'full-room', alt: 'ผู้เรียนนั่งเต็มห้องอบรมพร้อมแล็ปท็อปบนโต๊ะ หันมายิ้มให้กล้องหลังจบคลาส', tile: '', focus: '50% 60%' },
  { file: 'inhouse-class', alt: 'คุณปันยืนหน้าห้องอบรมในองค์กร ทีมงานใส่เสื้อเขียวนั่งเรียนพร้อมแล็ปท็อป', tile: '', focus: '50% 50%' },
  { file: 'seminar-crowd', alt: 'ภาพหมู่ผู้เข้าร่วมสัมมนาเต็มห้องชูมือหลังจบงาน', tile: 'col-span-2', focus: '50% 50%' },
];
