const cards = [...document.querySelectorAll("article")],
  tabs = [...document.querySelectorAll("[data-filter]")],
  input = document.querySelector("input");
let zone = "",
  timer;
function clean(s) {
  return s
    .toLowerCase()
    .replace(/[آأإ]/g, "ا")
    .replace(/[ڤ]/g, "ف")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (v) => "٠١٢٣٤٥٦٧٨٩".indexOf(v))
    .replace(/[^a-z0-9ء-ي]/g, "");
}
function filter() {
  let count = 0;
  for (const a of cards) {
    a.hidden =
      (zone !== "" && zone !== a.dataset.zone) ||
      !clean(a.dataset.search).includes(clean(input.value));
    if (!a.hidden) count++;
  }
  document.querySelector("#empty").hidden = count !== 0;
  document.querySelector("#counter").textContent =
    count === 0
      ? "لا نتائج"
      : count === 1
        ? "موقع واحد"
        : count === 2
          ? "موقعان"
          : count.toLocaleString("ar-SA-u-nu-arab") + " مواقع";
}
for (const tab of tabs)
  tab.onclick = () => {
    zone = tab.dataset.filter;
    tabs.forEach((t) => t.setAttribute("aria-pressed", tab === t));
    filter();
  };
document.querySelector("#reset").onclick = () => {
  input.value = "";
  tabs[0].click();
  input.focus();
};
input.oninput = filter;
document.querySelector(".filterbar").hidden = false;
document.querySelectorAll("[data-url]").forEach(
  (b) =>
    (b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.url);
        const note = document.querySelector(".note");
        note.textContent =
          "نُسخ رابط " + b.closest("article").querySelector("h3").textContent;
        note.hidden = false;
        clearTimeout(timer);
        timer = setTimeout(() => (note.hidden = true), 2500);
      } catch {
        window.prompt("انسخ الرابط", b.dataset.url);
      }
    }),
);
