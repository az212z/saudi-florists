"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const store = document.body.dataset;
const tiles = $$("article"),
  pictures = tiles.map((t) => ({
    name: t.querySelector(".caption").textContent,
    src: t.querySelector("img").getAttribute("src"),
    url: t.querySelector(".origin").href,
  }));
let offset = 0,
  active = 0,
  favoritesOnly = false,
  category = "",
  timer;
const references = new Set(),
  saved = new Set(),
  cacheKey = "florist:" + store.key;
const viewer = $("#zoom"),
  burger = $("#burger"),
  nav = $("#navigation");
const pressed = (el, value) => el.setAttribute("aria-pressed", String(value));
const toggle = (set, n) => (set.has(n) ? set.delete(n) : set.add(n));
function toast(text) {
  clearTimeout(timer);
  $(".toast").textContent = text;
  $(".toast").hidden = false;
  timer = setTimeout(() => ($(".toast").hidden = true), 2700);
}
function menu(open = false) {
  nav.classList.toggle("visible", open);
  burger.setAttribute("aria-expanded", open);
}
burger.onclick = () => {
  const next = !nav.classList.contains("visible");
  menu(next);
  if (next) nav.querySelector("a").focus();
};
document.addEventListener("click", (e) => {
  if (!burger.contains(e.target)) menu();
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) menu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("visible")) {
    menu();
    burger.focus();
  }
});
$$("dialog").forEach((d) => {
  d.querySelector(".close").onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      d.close();
  };
});
try {
  const old = JSON.parse(localStorage.getItem(cacheKey) || "[]");
  if (Array.isArray(old))
    old
      .filter((x) => Number.isInteger(x) && pictures[x])
      .forEach((x) => saved.add(x));
} catch {}
function render() {
  const text = favoritesOnly ? "عرض الكل" : "المفضلة";
  $(".favs span").textContent = text;
  $(".favs b").textContent = saved.size;
  $(".favs").setAttribute("aria-label", text + " " + saved.size);
  pressed($(".favs"), favoritesOnly);
  $$(".filters button").forEach((b) =>
    pressed(b, !favoritesOnly && category === b.dataset.cat),
  );
  $(".portfolio").classList.toggle("filtered", favoritesOnly || !!category);
  tiles.forEach((t, i) => {
    const v = saved.has(i),
      btn = t.querySelector(".save");
    pressed(btn, v);
    btn.setAttribute(
      "aria-label",
      (v ? "إزالة من المفضلة " : "حفظ ") + pictures[i].name,
    );
    t.hidden = favoritesOnly
      ? !v
      : category !== "" && t.dataset.cat !== category;
  });
  $(".empty").hidden = !favoritesOnly || !!saved.size;
  pressed($("#saveLarge"), saved.has(active));
  $("#add").textContent = references.has(active)
    ? "عرض اختياري"
    : references.size === 3
      ? "استبدل آخر صورة"
      : "اختر للطلب";
}
function save(i) {
  toggle(saved, i);
  try {
    localStorage.setItem(cacheKey, JSON.stringify([...saved]));
  } catch {}
  render();
}
function filter(cat = "", flag = false) {
  favoritesOnly = flag;
  category = cat;
  render();
}
$$(".filters button").forEach((b) => (b.onclick = () => filter(b.dataset.cat)));
$(".favs").onclick = () => filter("", !favoritesOnly);
$("#all").onclick = () => {
  filter();
  $(".filters button").focus();
};
$$("[data-fav]").forEach((b) => (b.onclick = () => save(+b.dataset.fav)));
$("#saveLarge").onclick = () => save(active);
render();
function openItem(i) {
  active = (i + pictures.length) % pictures.length;
  const item = pictures[active];
  $("#large").src = item.src;
  $("#large").alt = item.name;
  $("#artTitle").textContent = item.name;
  $("#photoLink").href = item.url;
  render();
  if (!viewer.open) viewer.showModal();
}
$$("[data-open]").forEach((b) => (b.onclick = () => openItem(+b.dataset.open)));
$$("[data-turn]").forEach(
  (b) => (b.onclick = () => openItem(active + Number(b.dataset.turn))),
);
viewer.onkeydown = (e) => {
  if (e.key === "ArrowLeft") openItem(active + 1);
  if (e.key === "ArrowRight") openItem(active - 1);
};
function advance(delta) {
  offset = (offset + delta + pictures.length) % pictures.length;
  $$(".hero-photo").forEach((el, n) => {
    const i = (offset + n) % pictures.length;
    el.dataset.open = i;
    el.querySelector("img").src = pictures[i].src;
    el.setAttribute("aria-label", "تكبير " + pictures[i].name);
  });
  $(".progress b").textContent = String(offset + 1).padStart(2, "0");
}
$$("[data-step]").forEach((b) => (b.onclick = () => advance(+b.dataset.step)));
function swipe(el, go) {
  let x = 0,
    y = 0;
  el.addEventListener(
    "touchstart",
    (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - x,
        dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
        go(Math.sign(dx));
    },
    { passive: true },
  );
}
swipe($(".lightbox"), (n) => openItem(active + n));
swipe($(".artwork"), advance);
function renderRefs() {
  const box = $("#references");
  box.replaceChildren();
  for (const i of references) {
    const b = document.createElement("button"),
      img = new Image();
    b.type = "button";
    b.setAttribute("aria-label", "حذف " + pictures[i].name);
    img.src = pictures[i].src;
    img.alt = "";
    b.append(img, document.createTextNode(pictures[i].name));
    b.onclick = () => {
      references.delete(i);
      renderRefs();
      render();
    };
    box.appendChild(b);
  }
  $(".chosen").hidden = references.size === 0;
}
$("#add").onclick = () => {
  if (!references.has(active) && references.size === 3)
    references.delete([...references].at(-1));
  references.add(active);
  viewer.close();
  renderRefs();
  location.hash = "order";
  $("#order").scrollIntoView({ block: "start" });
  $("#references button").focus({ preventScroll: true });
};
$$("[data-job]").forEach(
  (a) =>
    (a.onclick = () => {
      const r = $$(".chips input")[+a.dataset.job];
      r.checked = true;
      r.dispatchEvent(new Event("change"));
    }),
);
$$("[data-share]").forEach(
  (b) =>
    (b.onclick = () => {
      $("#share [role=status]").textContent = "";
      $("#share").showModal();
    }),
);
$$("[data-copy]").forEach(
  (b) =>
    (b.onclick = async () => {
      const el = document.getElementById(b.dataset.copy),
        notice = b.closest("dialog").querySelector("[role=status]");
      try {
        await navigator.clipboard.writeText(el.value);
        notice.textContent = "تم النسخ.";
      } catch {
        el.focus();
        el.select();
        notice.textContent = "النص محدّد، اختر نسخ من جهازك.";
      }
    }),
);
const form = $("#builder"),
  msg = $("#message"),
  send = $("#send");
const dateKey = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
$("#when").min = dateKey();
$("#when").onfocus = () => ($("#when").min = dateKey());
function reviewLink() {
  const message = msg.value.trim();
  send.setAttribute("aria-disabled", String(!message));
  if (message) send.href = store.phone + "?text=" + encodeURIComponent(message);
  else send.removeAttribute("href");
  $("#review [role=status]").textContent = "";
}
form.onsubmit = (e) => {
  e.preventDefault();
  $("#when").min = dateKey();
  if (!form.reportValidity()) return;
  const lines = ["السلام عليكم " + store.name + "، عندي استفسار عن طلب."];
  for (const [k, v] of new FormData(form))
    if (v.trim()) lines.push(k + " — " + v.trim());
  for (const i of references)
    lines.push("من أعمالكم، " + pictures[i].name, pictures[i].url);
  lines.push("ممكن تأكيد التوفر والسعر؟");
  msg.value = lines.join("\n");
  reviewLink();
  $("#review").showModal();
};
msg.oninput = reviewLink;
const wish = $("#wish"),
  person = $("#person"),
  dedication = $("#inscription"),
  signature = $("#signature"),
  sample = dedication.textContent;
function greeting() {
  const custom = store.key === "bakatri";
  const line = wish.value.trim().replace(/\s+/g, " "),
    name = person.value.trim().replace(/\s+/g, " ");
  dedication.textContent = custom ? name || sample : line || sample;
  signature.textContent = custom ? line : name;
}
wish.oninput = person.oninput = greeting;
greeting();
function typeset(ctx, txt, y, maxSize, width, lines, face) {
  if (!txt) return;
  let rows;
  for (let px = maxSize; px >= 18; px -= 2) {
    ctx.font = face.replace("SIZE", String(px));
    rows = [""];
    for (const token of txt.split(" ")) {
      const current = rows[rows.length - 1],
        combined = (current + " " + token).trim();
      if (ctx.measureText(combined).width <= width)
        rows[rows.length - 1] = combined;
      else rows.push(token);
    }
    if (
      rows.length <= lines &&
      rows.every((r) => ctx.measureText(r).width <= width)
    ) {
      rows.forEach((r, i) =>
        ctx.fillText(
          r,
          600,
          y + (i - (rows.length - 1) / 2) * px * 1.38,
          width,
        ),
      );
      return;
    }
  }
  const chunks = txt.match(/.{1,31}/gu) || [];
  ctx.font = "400 34px Text";
  chunks.forEach((r, i) =>
    ctx.fillText(r, 600, y + (i - (chunks.length - 1) / 2) * 46, width),
  );
}
$("#download").onclick = async () => {
  try {
    await document.fonts.ready;
    greeting();
    const art = document.createElement("canvas");
    art.width = 1200;
    art.height = 850;
    const c = art.getContext("2d"),
      vars = getComputedStyle(document.documentElement);
    const tint = vars.getPropertyValue("--tint").trim(),
      ink = vars.getPropertyValue("--accent").trim();
    c.fillStyle = tint;
    c.fillRect(0, 0, 1200, 850);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = 1.8;
    c.strokeRect(36, 36, 1128, 778);
    c.lineWidth = 0.85;
    c.strokeRect(46, 46, 1108, 758);
    const logo = $(".paper svg").cloneNode(true);
    logo.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    logo.setAttribute("width", "170");
    logo.setAttribute("height", "170");
    logo.setAttribute("color", ink);
    const pic = new Image();
    pic.src =
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(logo.outerHTML);
    try {
      await pic.decode();
      c.drawImage(pic, 531, 98, 138, 138);
    } catch {}
    c.textAlign = "center";
    c.direction = "rtl";
    c.textBaseline = "middle";
    typeset(
      c,
      dedication.textContent,
      signature.textContent ? 375 : 421,
      80,
      930,
      3,
      "700 SIZEpx Title",
    );
    typeset(c, signature.textContent, 580, 39, 930, 2, "400 SIZEpx Text");
    c.beginPath();
    c.moveTo(519, 686);
    c.lineTo(681, 686);
    c.stroke();
    c.font = "500 32px Text";
    c.fillText(store.name, 600, 739);
    const a = document.createElement("a");
    a.href = art.toDataURL("image/png");
    a.download = store.key + "-greeting.png";
    document.body.append(a);
    a.click();
    a.remove();
  } catch {
    toast("تعذّر حفظ البطاقة. جرّب متصفحًا آخر.");
  }
};
