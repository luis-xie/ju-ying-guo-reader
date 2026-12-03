const STORAGE_KEY = "juyingguo-reader-v1";
const viewport = document.getElementById("readerViewport");
const bookText = document.getElementById("bookText");
const sectionName = document.getElementById("sectionName");
const pageNumber = document.getElementById("pageNumber");
const sectionNumber = document.getElementById("sectionNumber");
const prevButton = document.getElementById("prevButton");
const nextButton = document.getElementById("nextButton");
const overlay = document.getElementById("overlay");
const tocPanel = document.getElementById("tocPanel");
const settingsPanel = document.getElementById("settingsPanel");
let sections = [];
let sectionIndex = 0;
let pageIndex = 0;
let pageCount = 1;
let fontSize = 19;
let theme = "paper";

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      sectionIndex, pageIndex, pageCount,
      fraction: pageCount > 1 ? pageIndex / (pageCount - 1) : 0,
      width: viewport.clientWidth, height: viewport.clientHeight,
      fontSize, theme,
    }));
  } catch { /* Reading remains available when storage is disabled. */ }
}

function updatePage() {
  const width = viewport.clientWidth;
  viewport.scrollLeft = pageIndex * width;
  pageNumber.textContent = `第 ${pageIndex + 1} / ${pageCount} 页`;
  sectionNumber.textContent = `第 ${sectionIndex + 1} / ${sections.length} 节`;
  sectionName.textContent = sections[sectionIndex].title;
  prevButton.disabled = sectionIndex === 0 && pageIndex === 0;
  nextButton.disabled = sectionIndex === sections.length - 1 && pageIndex === pageCount - 1;
  document.querySelectorAll("#tocList button").forEach((button, index) => {
    button.setAttribute("aria-current", String(index === sectionIndex));
  });
  saveProgress();
}

function measurePages() {
  const width = viewport.clientWidth;
  if (!width) return;
  bookText.style.setProperty("--page-width", `${width}px`);
  pageCount = Math.max(1, Math.ceil((bookText.scrollWidth - 1) / width));
}

function renderSection(index, position = 0, exactPage = false) {
  sectionIndex = Math.max(0, Math.min(index, sections.length - 1));
  bookText.replaceChildren();
  const section = sections[sectionIndex];
  const title = document.createElement("h1");
  title.className = "section-title";
  title.textContent = section.title;
  bookText.append(title);
  const fragment = document.createDocumentFragment();
  for (const paragraph of section.paragraphs) {
    const element = document.createElement("p");
    element.textContent = paragraph;
    fragment.append(element);
  }
  bookText.append(fragment);
  viewport.scrollLeft = 0;
  measurePages();
  pageIndex = exactPage ? Math.min(Math.max(0, position), pageCount - 1)
    : Math.round(Math.max(0, Math.min(1, position)) * (pageCount - 1));
  updatePage();
}

function turn(delta) {
  const next = pageIndex + delta;
  if (next >= 0 && next < pageCount) {
    pageIndex = next;
    updatePage();
  } else if (next < 0 && sectionIndex > 0) {
    renderSection(sectionIndex - 1, 1);
  } else if (next >= pageCount && sectionIndex < sections.length - 1) {
    renderSection(sectionIndex + 1, 0);
  }
}

function closePanels() {
  overlay.hidden = true;
  tocPanel.hidden = true;
  settingsPanel.hidden = true;
}

function openPanel(panel) {
  closePanels();
  overlay.hidden = false;
  panel.hidden = false;
  panel.querySelector("button").focus();
}

function setFont(size) {
  const fraction = pageCount > 1 ? pageIndex / (pageCount - 1) : 0;
  fontSize = Math.max(16, Math.min(26, size));
  document.documentElement.style.setProperty("--font-size", `${fontSize}px`);
  document.getElementById("fontValue").textContent = `${fontSize}px`;
  measurePages();
  pageIndex = Math.round(fraction * (pageCount - 1));
  updatePage();
}

function setTheme(value) {
  theme = ["paper", "white", "night"].includes(value) ? value : "paper";
  document.body.dataset.theme = theme;
  document.querySelectorAll("[data-theme]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.theme === theme));
  });
  saveProgress();
}

prevButton.addEventListener("click", () => turn(-1));
nextButton.addEventListener("click", () => turn(1));
document.getElementById("tapLeft").addEventListener("click", () => turn(-1));
document.getElementById("tapRight").addEventListener("click", () => turn(1));
document.getElementById("tocButton").addEventListener("click", () => openPanel(tocPanel));
document.getElementById("settingsButton").addEventListener("click", () => openPanel(settingsPanel));
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closePanels));
overlay.addEventListener("click", closePanels);
document.getElementById("fontDown").addEventListener("click", () => setFont(fontSize - 1));
document.getElementById("fontUp").addEventListener("click", () => setFont(fontSize + 1));
document.querySelectorAll(".theme-chip").forEach(button => button.addEventListener("click", () => setTheme(button.dataset.theme)));

document.addEventListener("keydown", event => {
  if (event.key === "Escape") { closePanels(); return; }
  if (!tocPanel.hidden || !settingsPanel.hidden) return;
  if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); turn(1); }
  if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); turn(-1); }
});

let touchX = null;
let touchY = null;
viewport.addEventListener("touchstart", event => {
  touchX = event.changedTouches[0].clientX;
  touchY = event.changedTouches[0].clientY;
}, { passive:true });
viewport.addEventListener("touchend", event => {
  if (touchX === null) return;
  const dx = event.changedTouches[0].clientX - touchX;
  const dy = event.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1);
  touchX = touchY = null;
}, { passive:true });

let resizeTimer;
new ResizeObserver(() => {
  if (!sections.length) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const fraction = pageCount > 1 ? pageIndex / (pageCount - 1) : 0;
    measurePages();
    pageIndex = Math.round(fraction * (pageCount - 1));
    updatePage();
  }, 120);
}).observe(viewport);

async function start() {
  try {
    const response = await fetch("book.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const book = await response.json();
    sections = book.sections;
    const toc = document.getElementById("tocList");
    sections.forEach((section, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = section.title;
      button.addEventListener("click", () => { renderSection(index, 0); closePanels(); });
      toc.append(button);
    });
    const saved = readSaved();
    fontSize = Math.max(16, Math.min(26, Number(saved.fontSize) || 19));
    document.documentElement.style.setProperty("--font-size", `${fontSize}px`);
    document.getElementById("fontValue").textContent = `${fontSize}px`;
    setTheme(saved.theme);
    const section = Math.max(0, Math.min(sections.length - 1, Number(saved.sectionIndex) || 0));
    const sameLayout = saved.width === viewport.clientWidth && saved.height === viewport.clientHeight;
    renderSection(section, sameLayout ? Number(saved.pageIndex) || 0 : Number(saved.fraction) || 0, sameLayout);
  } catch (error) {
    sectionName.textContent = "无法加载正文";
    bookText.textContent = `正文加载失败：${error.message}。请通过网站地址打开，而不是直接双击 HTML 文件。`;
  }
}
start();
