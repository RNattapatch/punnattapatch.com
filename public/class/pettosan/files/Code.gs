// CRM คลาส AI Agent วันที่ 1 KJ Trading: กลางบ้านรับคำขอจากหน้าเว็บ ตรวจข้อมูล แล้วเขียนลง Google Sheet
// ชีตต้องมี 2 แท็บ: customers (customer_id company contact phone category product_id)
// และ products (product_id name unit price) หัวตารางอยู่แถวแรก
const CATEGORIES = ["ลูกค้าใหม่", "ลูกค้าซื้อซ้ำ"];

function doGet() {
  return HtmlService.createHtmlOutputFromFile("index")
    .setTitle("CRM รายชื่อลูกค้า")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function getData() {
  return { customers: readRows("customers"), products: readRows("products") };
}

function addCustomer(input) {
  const products = readRows("products");
  const company = requiredText(input.company, "ชื่อบริษัท");
  const contact = requiredText(input.contact, "ชื่อผู้ติดต่อ");
  const phone = requiredText(input.phone, "เบอร์โทร");
  if (CATEGORIES.indexOf(input.category) === -1) throw new Error("หมวดลูกค้าต้องเป็น ลูกค้าใหม่ หรือ ลูกค้าซื้อซ้ำ");
  if (!products.some(function (p) { return p.product_id === input.product_id; })) throw new Error("ไม่พบรหัสสินค้า " + input.product_id);
  const id = nextId(readRows("customers"), "customer_id", "C-");
  sheet("customers").appendRow([id, company, contact, phone, input.category, input.product_id]);
  return getData();
}

function addProduct(input) {
  const name = requiredText(input.name, "ชื่อสินค้า");
  const unit = requiredText(input.unit, "หน่วย");
  const price = Number(input.price);
  if (!(price > 0)) throw new Error("ราคาต้องเป็นตัวเลขมากกว่า 0");
  const id = nextId(readRows("products"), "product_id", "P-");
  sheet("products").appendRow([id, name, unit, price]);
  return getData();
}

function readRows(name) {
  const values = sheet(name).getDataRange().getValues();
  const headers = values[0];
  return values.slice(1).filter(function (row) { return row[0] !== ""; }).map(function (row) {
    const item = {};
    headers.forEach(function (h, i) { item[h] = row[i]; });
    return item;
  });
}

function sheet(name) {
  const found = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!found) throw new Error("ไม่พบแท็บ " + name + " ในชีต");
  return found;
}

function requiredText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new Error("กรุณากรอก" + label);
  return text;
}

function nextId(rows, field, prefix) {
  const max = rows.reduce(function (m, r) { return Math.max(m, Number(String(r[field]).replace(prefix, "")) || 0); }, 0);
  return prefix + String(max + 1).padStart(3, "0");
}

// ทดลองรันในหน้า Apps Script ก่อน Deploy: กดเลือก testAddProduct แล้วกด เรียกใช้
function testAddProduct() {
  Logger.log(addProduct({ name: "ทรายแมวถ่านทดสอบ 10 ลิตร", unit: "ถุง", price: 179 }).products.length);
}
