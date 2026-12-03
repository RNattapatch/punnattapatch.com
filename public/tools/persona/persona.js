(function () {
  "use strict";

  var STORAGE_KEY = "pun-persona-generator-v1";
  var STORAGE_BACKUP_KEY = STORAGE_KEY + "-backup";
  var PERSONA_TEXT_KEYS = ["name", "business", "quote", "context", "decision", "outcome", "trigger", "concern", "criteria", "budget", "channel"];
  var params = new URLSearchParams(window.location.search);
  var className = params.get("class") === "denla" ? "denla" : "general";
  var IN_APP = /\bLine\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent);

  var fields = [
    { key: "context", label: className === "denla" ? "บริบทของครอบครัว" : "บริบทของลูกค้า" },
    { key: "decision", label: "คนที่มีส่วนตัดสินใจ" },
    { key: "outcome", label: "ผลที่อยากเห็น" },
    { key: "trigger", label: "เหตุที่เริ่มหาและกำหนดเวลา" },
    { key: "concern", label: "สิ่งที่กังวลและประสบการณ์เดิม" },
    { key: "criteria", label: "เกณฑ์เลือกและหลักฐานที่ต้องเห็น" },
    { key: "budget", label: "งบและข้อจำกัด" },
    { key: "channel", label: "ช่องทางและวิธีคุยที่เขาชอบ" }
  ];
  var exportLimits = {
    name: 70,
    business: 70,
    quote: 110,
    context: 180,
    decision: 180,
    outcome: 180,
    trigger: 180,
    concern: 180,
    criteria: 180,
    budget: 180,
    channel: 180
  };

  var examples = {
    denla: {
      name: "พ่อแม่ที่ห่วงว่าลูกยังเล็ก",
      business: "โรงเรียนอนุบาลเด่นหล้า",
      quote: "น้องยังติดแม่มาก รอปีหน้าดีกว่าไหมคะ",
      context: "พ่อแม่ทำงานทั้งคู่ คุณยายช่วยเลี้ยง น้องอายุขวบกว่า",
      decision: "คุณแม่เป็นคนเลือก แต่คุณยายต้องเห็นด้วย",
      outcome: "น้องกล้าเล่นกับเพื่อน กินและนอนได้เอง",
      trigger: "คุณยายเริ่มเลี้ยงไม่ไหว อยากให้เริ่มก่อนเปิดเทอมหน้า",
      concern: "น้องร้องไห้หนักตอนฝากเนอสเซอรี่ครั้งก่อน",
      criteria: "ครูต่อเด็ก ห้องนอน และเห็นช่วงปรับตัวของน้องคนอื่นจริง",
      budget: "อยู่ในงบถ้าไม่ต้องจ่ายค่ารถเพิ่ม ต้องรับน้องก่อน 5 โมงเย็น",
      channel: "ทักไลน์ตอนกลางคืน ชอบดูรูปมากกว่าอ่านข้อความยาว"
    },
    general: {
      name: "เจ้าของโรงงานที่ขอใบเสนอราคาหลายเจ้า",
      business: "โรงงานผลิตชิ้นส่วนอุตสาหกรรม",
      quote: "ขอราคาไปเทียบอีกสองเจ้าก่อนนะครับ",
      context: "เจ้าของโรงงานรับงานผลิตตามแบบ และกำลังเพิ่มผู้ขายสำรองสำหรับชิ้นส่วนที่สั่งทุกเดือน",
      decision: "เจ้าของอนุมัติงบ ผู้จัดการฝ่ายผลิตเช็กสเปก และฝ่ายจัดซื้อรวบรวมราคา",
      outcome: "โรงงานส่งงานให้ลูกค้าได้ตรงเวลา โดยของเสียและงานแก้ไม่เพิ่ม",
      trigger: "ผู้ขายเดิมส่งช้าสองรอบ และลูกค้ารายใหญ่ต้องการล็อตทดลองภายในเดือนนี้",
      concern: "เขาเคยเลือกเจ้าที่ราคาต่ำ แต่ชิ้นงานไม่ตรงแบบและต้องเสียเวลาคัดของใหม่",
      criteria: "ตัวอย่างชิ้นงาน รายงานตรวจคุณภาพ ระยะเวลาส่ง และรายชื่อลูกค้าอุตสาหกรรมเดียวกัน",
      budget: "ราคาต่อชิ้นต้องอยู่ในต้นทุนของงานนี้ และผู้ขายต้องรับคำสั่งขั้นต่ำตามยอดจริง",
      channel: "ส่งสเปกและใบเสนอราคาทางอีเมล แล้วสรุปประเด็นตัดสินใจในไลน์ช่วงบ่าย"
    }
  };

  var dom = {
    form: document.getElementById("persona-form"),
    list: document.getElementById("persona-list"),
    pageTitle: document.getElementById("page-title"),
    contextLabel: document.getElementById("context-label"),
    exampleLabel: document.getElementById("example-label"),
    saveState: document.getElementById("save-state"),
    actionStatus: document.getElementById("action-status"),
    exportCard: document.getElementById("export-card"),
    printSheet: document.getElementById("print-sheet"),
    deleteDialog: document.getElementById("delete-dialog"),
    imageFallback: document.getElementById("image-fallback"),
    imageFallbackPreview: document.getElementById("image-fallback-preview")
  };

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "persona-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function emptyPersona() {
    return {
      id: makeId(),
      name: "",
      business: "",
      quote: "",
      context: "",
      decision: "",
      outcome: "",
      trigger: "",
      concern: "",
      criteria: "",
      budget: "",
      channel: "",
      isExample: false,
      updatedAt: Date.now()
    };
  }

  function normalizePersona(candidate, usedIds) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
    var persona = emptyPersona();
    var candidateId = typeof candidate.id === "string" ? candidate.id.trim() : "";
    if (candidateId && !usedIds.has(candidateId)) persona.id = candidateId;
    while (usedIds.has(persona.id)) persona.id = makeId();
    usedIds.add(persona.id);
    PERSONA_TEXT_KEYS.forEach(function (key) {
      persona[key] = typeof candidate[key] === "string" ? candidate[key] : "";
    });
    persona.isExample = candidate.isExample === true;
    persona.updatedAt = typeof candidate.updatedAt === "number" && Number.isFinite(candidate.updatedAt) ? candidate.updatedAt : Date.now();
    return persona;
  }

  function loadState() {
    var raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      var unavailable = emptyPersona();
      console.warn("Persona storage is unavailable", error);
      return {
        state: { personas: [unavailable], activeId: unavailable.id },
        writeOnStartup: false,
        rawToBackup: null,
        message: "เบราว์เซอร์นี้ไม่อนุญาตให้เซฟข้อมูล คุณควรคัดลอกข้อความก่อนปิดหน้า"
      };
    }
    if (raw === null) {
      var initial = emptyPersona();
      return {
        state: { personas: [initial], activeId: initial.id },
        writeOnStartup: true,
        rawToBackup: null,
        message: "ข้อมูลทุกช่องเซฟในเครื่องนี้อัตโนมัติ"
      };
    }
    try {
      var saved = JSON.parse(raw);
      if (saved && Array.isArray(saved.personas)) {
        var usedIds = new Set();
        var personas = saved.personas.map(function (persona) {
          return normalizePersona(persona, usedIds);
        }).filter(Boolean);
        if (personas.length) {
          var activeExists = personas.some(function (persona) { return persona.id === saved.activeId; });
          var normalizedState = { personas: personas, activeId: activeExists ? saved.activeId : personas[0].id };
          var needsMigration = JSON.stringify(normalizedState) !== JSON.stringify(saved);
          return {
            state: normalizedState,
            writeOnStartup: needsMigration,
            rawToBackup: needsMigration ? raw : null,
            message: needsMigration ? "กู้คำตอบเดิมและปรับรูปแบบข้อมูลให้แล้ว" : "ข้อมูลทุกช่องเซฟในเครื่องนี้อัตโนมัติ"
          };
        }
      }
    } catch (error) {
      console.warn("Persona storage could not be read", error);
    }
    var first = emptyPersona();
    return {
      state: { personas: [first], activeId: first.id },
      writeOnStartup: false,
      rawToBackup: raw,
      message: "พบข้อมูลเดิมที่อ่านไม่ได้ ระบบยังไม่เขียนทับ คุณเริ่มกรอกใหม่ได้และระบบจะเก็บข้อมูลเดิมสำรองไว้"
    };
  }

  var loadResult = loadState();
  var state = loadResult.state;
  var rawToBackup = loadResult.rawToBackup;

  function activePersona() {
    return state.personas.find(function (persona) { return persona.id === state.activeId; }) || state.personas[0];
  }

  function persist(message) {
    try {
      if (rawToBackup !== null && localStorage.getItem(STORAGE_BACKUP_KEY) === null) {
        localStorage.setItem(STORAGE_BACKUP_KEY, rawToBackup);
      }
      rawToBackup = null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      dom.saveState.textContent = message || "เซฟในเครื่องนี้แล้ว";
    } catch (error) {
      dom.saveState.textContent = "เบราว์เซอร์นี้ไม่อนุญาตให้เซฟข้อมูล คุณควรคัดลอกข้อความก่อนปิดหน้า";
      console.error(error);
    }
  }

  function displayName(persona, index) {
    return persona.name.trim() || "Persona " + (index + 1);
  }

  function renderList() {
    dom.list.textContent = "";
    state.personas.forEach(function (persona, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "persona-tab";
      button.dataset.personaItem = persona.id;
      button.setAttribute("aria-current", persona.id === state.activeId ? "true" : "false");
      button.setAttribute("aria-label", "เปิด " + displayName(persona, index));

      var number = document.createElement("span");
      number.className = "number-mark";
      number.setAttribute("aria-hidden", "true");
      number.textContent = String(index + 1);

      var copy = document.createElement("span");
      copy.className = "min-w-0";
      var name = document.createElement("span");
      name.className = "block truncate font-display text-base font-semibold";
      name.textContent = displayName(persona, index);
      var status = document.createElement("span");
      status.className = "block text-sm text-brand-muted";
      status.textContent = persona.id === state.activeId ? "กำลังแก้ Persona นี้" : "แตะเพื่อเปิด";
      copy.append(name, status);
      button.append(number, copy);
      button.addEventListener("click", function () {
        state.activeId = persona.id;
        persist("เปิด " + displayName(persona, index) + " แล้ว");
        render();
        document.getElementById("persona-name").focus();
      });
      dom.list.append(button);
    });
  }

  function setFormValues() {
    var persona = activePersona();
    dom.form.querySelectorAll("[data-key]").forEach(function (input) {
      input.value = persona[input.dataset.key] || "";
    });
    dom.exampleLabel.classList.toggle("hidden", !persona.isExample);
  }

  function outputValue(persona, key, fallback) {
    var value = String(persona[key] || "").trim();
    return value || fallback;
  }

  function buildOutputGrid(container, kind) {
    var persona = activePersona();
    container.textContent = "";
    fields.forEach(function (field, index) {
      var section = document.createElement("section");
      section.className = kind === "print" ? "print-field" : "export-field";
      var title = document.createElement("h2");
      if (kind !== "print") title = document.createElement("h3");
      title.textContent = (index + 1) + "  " + field.label;
      var text = document.createElement("p");
      text.textContent = outputValue(persona, field.key, "ยังไม่ได้กรอก");
      section.append(title, text);
      container.append(section);
    });
  }

  function renderOutputCards() {
    var persona = activePersona();
    var denseHeader = String(persona.name || "").length + String(persona.business || "").length > 90;
    dom.exportCard.classList.toggle("dense-header", denseHeader);
    dom.printSheet.classList.toggle("dense-header", denseHeader);
    document.querySelector('[data-output="mode"]').textContent = className === "denla" ? "คลาส ทีม Admission อนุบาลเด่นหล้า" : "Persona ลูกค้า";
    document.querySelector('[data-output="name"]').textContent = outputValue(persona, "name", "Persona ของฉัน");
    document.querySelector('[data-output="business"]').textContent = outputValue(persona, "business", "ธุรกิจของคุณ");
    document.querySelector('[data-output="quote"]').textContent = "“" + outputValue(persona, "quote", "คำพูดของลูกค้าจะอยู่ตรงนี้") + "”";
    document.querySelector('[data-output="example"]').textContent = persona.isExample ? "ตัวอย่างสมมติ" : "";
    document.querySelector('[data-print="name"]').textContent = outputValue(persona, "name", "Persona ของฉัน");
    document.querySelector('[data-print="business"]').textContent = outputValue(persona, "business", "ธุรกิจของคุณ");
    document.querySelector('[data-print="quote"]').textContent = "“" + outputValue(persona, "quote", "คำพูดของลูกค้าจะอยู่ตรงนี้") + "”";
    document.querySelector('[data-print="example"]').textContent = persona.isExample ? "ตัวอย่างสมมติ" : "";
    buildOutputGrid(document.querySelector('[data-output-grid="export"]'), "export");
    buildOutputGrid(document.querySelector('[data-output-grid="print"]'), "print");
  }

  function render() {
    renderList();
    setFormValues();
    renderOutputCards();
  }

  function addPersona() {
    var persona = emptyPersona();
    state.personas.push(persona);
    state.activeId = persona.id;
    persist("เพิ่ม Persona ใหม่แล้ว");
    render();
    document.getElementById("persona-name").focus();
  }

  function hasPersonaContent(persona) {
    return PERSONA_TEXT_KEYS.some(function (key) {
      return typeof persona[key] === "string" && persona[key].trim();
    });
  }

  function fillExample() {
    var persona = activePersona();
    var keptExisting = hasPersonaContent(persona) && !persona.isExample;
    if (keptExisting) {
      persona = emptyPersona();
      state.personas.push(persona);
      state.activeId = persona.id;
    }
    Object.assign(persona, examples[className], { isExample: true, updatedAt: Date.now() });
    persist(keptExisting ? "เก็บ Persona เดิมไว้ แล้วเพิ่มตัวอย่างเป็น Persona ใหม่" : "เติมตัวอย่างสมมติแล้ว คุณแก้ทุกช่องต่อได้เลย");
    dom.actionStatus.textContent = keptExisting ? "ระบบเก็บคำตอบเดิมไว้ แล้วเปิดตัวอย่างใน Persona ใหม่" : "ระบบเติมตัวอย่างสมมติให้ Persona นี้แล้ว";
    render();
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dom.form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function deletePersona() {
    var currentId = state.activeId;
    state.personas = state.personas.filter(function (persona) { return persona.id !== currentId; });
    if (!state.personas.length) state.personas.push(emptyPersona());
    state.activeId = state.personas[0].id;
    persist("ลบ Persona แล้ว");
    dom.actionStatus.textContent = "ระบบลบ Persona จากเครื่องนี้แล้ว";
    dom.deleteDialog.close();
    render();
  }

  function textVersion() {
    var persona = activePersona();
    var lines = [
      "ชื่อเรียก Persona: " + outputValue(persona, "name", "ยังไม่ได้กรอก"),
      "ธุรกิจของคุณ: " + outputValue(persona, "business", "ยังไม่ได้กรอก"),
      "คำพูดที่ลูกค้าแบบนี้พูดบ่อย: “" + outputValue(persona, "quote", "ยังไม่ได้กรอก") + "”"
    ];
    fields.forEach(function (field, index) {
      lines.push((index + 1) + ". " + field.label + ": " + outputValue(persona, field.key, "ยังไม่ได้กรอก"));
    });
    lines.push("@pun_nattapatch  ปั้นทีมขาย × AI");
    return lines.join("\n\n");
  }

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    var copied = document.execCommand("copy");
    area.remove();
    return copied;
  }

  async function copyText() {
    var text = textVersion();
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else if (!legacyCopy(text)) throw new Error("copy failed");
      dom.actionStatus.textContent = "คัดลอกข้อความ Persona แล้ว";
    } catch (error) {
      dom.actionStatus.textContent = "เบราว์เซอร์นี้คัดลอกอัตโนมัติไม่ได้ คุณเลือกข้อความจากการ์ดแล้วคัดลอกได้เลย";
    }
  }

  function safeFilename(value) {
    return String(value || "persona").trim().replace(/[^\w\u0E00-\u0E7F-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "persona";
  }

  function exportValidationIssue() {
    var persona = activePersona();
    var labels = {
      name: "ชื่อเรียก Persona",
      business: "ธุรกิจของคุณ",
      quote: "คำพูดที่ลูกค้าแบบนี้พูดบ่อย"
    };
    fields.forEach(function (field) { labels[field.key] = field.label; });
    return Object.keys(exportLimits).map(function (key) {
      return {
        key: key,
        label: labels[key],
        limit: exportLimits[key],
        length: String(persona[key] || "").length
      };
    }).find(function (item) { return item.length > item.limit; });
  }

  function canExportCompleteCard() {
    var issue = exportValidationIssue();
    if (!issue) return true;
    dom.actionStatus.textContent = issue.label + " ยาวเกินพื้นที่การ์ด กรุณาย่อให้ไม่เกิน " + issue.limit + " ตัวอักษร ข้อมูลเดิมยังเซฟอยู่ในเครื่องนี้";
    var input = dom.form.querySelector('[data-key="' + issue.key + '"]');
    if (input) input.focus({ preventScroll: false });
    return false;
  }

  function writeImagePopup(popup, dataUrl) {
    popup.document.open();
    popup.document.write(
      '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>บันทึกรูป Persona</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Prompt:wght@600&family=Sarabun:wght@400;600&display=swap" rel="stylesheet">' +
      '<style>body{margin:0;padding:20px;background:#F7F5F0;color:#072B4E;font-family:"Sarabun",sans-serif;text-align:center}p{font-family:"Prompt",sans-serif;font-size:20px;font-weight:600}img{display:block;width:100%;height:auto;max-width:540px;margin:16px auto;border-radius:12px}</style></head>' +
      '<body><p>กดค้างที่รูปเพื่อบันทึก</p><img alt="ภาพ Persona ที่พร้อมบันทึก" src="' + dataUrl + '"></body></html>'
    );
    popup.document.close();
  }

  var exportAvatarDataUrl = "";

  async function ensureExportAvatarDataUrl() {
    if (exportAvatarDataUrl) return exportAvatarDataUrl;
    var avatar = dom.exportCard.querySelector(".export-avatar");
    if (!avatar) throw new Error("avatar missing");
    var response = await fetch(avatar.src, { cache: "force-cache" });
    if (!response.ok) throw new Error("avatar unavailable");
    var blob = await response.blob();
    exportAvatarDataUrl = await new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.addEventListener("load", function () { resolve(reader.result); });
      reader.addEventListener("error", reject);
      reader.readAsDataURL(blob);
    });
    return exportAvatarDataUrl;
  }

  function loadImage(source) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.addEventListener("load", function () { resolve(image); });
      image.addEventListener("error", reject);
      image.src = source;
    });
  }

  async function compositeExportAvatar(cardDataUrl, avatarDataUrl) {
    var images = await Promise.all([loadImage(cardDataUrl), loadImage(avatarDataUrl)]);
    var cardImage = images[0];
    var avatarImage = images[1];
    var canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    var context = canvas.getContext("2d");
    if (!context) throw new Error("canvas unavailable");
    context.drawImage(cardImage, 0, 0, 1080, 1350);

    var targetX = 930;
    var targetY = 62;
    var targetSize = 84;
    var sourceSize = Math.min(avatarImage.naturalWidth, avatarImage.naturalHeight);
    var sourceX = (avatarImage.naturalWidth-sourceSize) / 2;
    var sourceY = (avatarImage.naturalHeight-sourceSize) / 2;
    context.save();
    context.beginPath();
    context.arc(targetX + targetSize / 2, targetY + targetSize / 2, targetSize / 2, 0, Math.PI * 2);
    context.clip();
    context.drawImage(avatarImage, sourceX, sourceY, sourceSize, sourceSize, targetX, targetY, targetSize, targetSize);
    context.restore();
    return canvas.toDataURL("image/png");
  }

  async function saveImage() {
    if (!canExportCompleteCard()) return;
    var popup = null;
    if (IN_APP) {
      popup = window.open("", "_blank");
      if (popup) popup.document.write('<p style="font-family:sans-serif;padding:20px">กำลังเตรียมรูป Persona</p>');
    }
    dom.actionStatus.textContent = "กำลังเตรียมรูป Persona";
    dom.imageFallback.classList.add("hidden");
    renderOutputCards();

    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      var avatarDataUrl = await ensureExportAvatarDataUrl();
      if (!window.htmlToImage || typeof window.htmlToImage.toPng !== "function") throw new Error("image library unavailable");
      var dataUrl = await window.htmlToImage.toPng(dom.exportCard, {
        width: 1080,
        height: 1350,
        pixelRatio: 1,
        backgroundColor: "#F7F5F0",
        cacheBust: true
      });
      dataUrl = await compositeExportAvatar(dataUrl, avatarDataUrl);

      if (IN_APP) {
        if (popup) writeImagePopup(popup, dataUrl);
        else {
          dom.imageFallbackPreview.src = dataUrl;
          dom.imageFallback.classList.remove("hidden");
          dom.imageFallback.scrollIntoView({ block: "center" });
        }
        dom.actionStatus.textContent = "รูปพร้อมแล้ว กดค้างที่รูปเพื่อบันทึก";
        return;
      }

      var link = document.createElement("a");
      link.download = "persona-" + safeFilename(activePersona().name) + ".png";
      link.href = dataUrl;
      document.body.append(link);
      link.click();
      link.remove();
      dom.actionStatus.textContent = "เซฟรูป Persona แล้ว";
    } catch (error) {
      if (popup) popup.close();
      dom.actionStatus.textContent = "ระบบสร้างรูปไม่สำเร็จ กรุณาลองอีกครั้งหลังอินเทอร์เน็ตพร้อม";
      console.error(error);
    }
  }

  function savePdf() {
    if (!canExportCompleteCard()) return;
    renderOutputCards();
    if (IN_APP || typeof window.print !== "function") {
      dom.actionStatus.textContent = "เบราว์เซอร์ในแอปนี้บันทึก PDF ไม่ได้ คุณเซฟเป็นรูปแทน หรือเปิดหน้านี้ใน Chrome หรือ Safari";
      return;
    }
    dom.actionStatus.textContent = "เลือกบันทึกเป็น PDF ในหน้าต่างพิมพ์ได้เลย";
    window.print();
  }

  dom.form.addEventListener("input", function (event) {
    var input = event.target.closest("[data-key]");
    if (!input) return;
    var persona = activePersona();
    persona[input.dataset.key] = input.value;
    persona.isExample = false;
    persona.updatedAt = Date.now();
    state.personas = state.personas.map(function (item) { return item.id === persona.id ? persona : item; });
    persist("เซฟในเครื่องนี้แล้ว");
    if (input.dataset.key === "name") renderList();
    dom.exampleLabel.classList.add("hidden");
    renderOutputCards();
  });
  dom.form.addEventListener("submit", function (event) { event.preventDefault(); });

  document.getElementById("add-persona").addEventListener("click", addPersona);
  document.getElementById("fill-example").addEventListener("click", fillExample);
  document.getElementById("copy-text").addEventListener("click", copyText);
  document.getElementById("save-image").addEventListener("click", saveImage);
  document.getElementById("save-pdf").addEventListener("click", savePdf);
  document.getElementById("delete-persona").addEventListener("click", function () { dom.deleteDialog.showModal(); });
  document.getElementById("cancel-delete").addEventListener("click", function () { dom.deleteDialog.close(); });
  document.getElementById("confirm-delete").addEventListener("click", deletePersona);

  if (className === "denla") {
    dom.pageTitle.textContent = "คลาส ทีม Admission อนุบาลเด่นหล้า";
    dom.contextLabel.textContent = "บริบทของครอบครัว";
    document.title = "Persona สำหรับทีม Admission อนุบาลเด่นหล้า | ปัน ณัฐพัชร์";
  }

  render();
  if (loadResult.writeOnStartup) persist(loadResult.message);
  else dom.saveState.textContent = loadResult.message;
})();
