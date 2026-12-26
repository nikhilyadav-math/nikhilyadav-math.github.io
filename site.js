// Menu button on small screens
const side = document.getElementById("side");
const menu = document.getElementById("menu");
function setMenu(open) {
  side.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.addEventListener("click", () => setMenu(!side.classList.contains("open")));
side.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

// Mark the section being read, and show the "back to top" button
const links = [...document.querySelectorAll("nav a:not([hidden])")];
const sections = links.map(a => document.querySelector(a.getAttribute("href")));
function onScroll() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  let current = -1;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
  if (atEnd) current = sections.length - 1;
  links.forEach((a, i) => a.classList.toggle("on", i === current));
  document.getElementById("up").classList.toggle("on", scrollY > innerHeight / 2);
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Slide each block in the first time it is reached
const still = matchMedia("(prefers-reduced-motion: reduce)");
if (!still.matches) {
  const arrive = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove("wait");
      arrive.unobserve(e.target);
    }
  }, { rootMargin: "0px 60px -8% 60px" });
  for (const block of document.querySelectorAll("section > :not(h2):not(hr), .columns > div")) {
    if (block.matches(".columns") || block.getBoundingClientRect().top < innerHeight) continue;
    block.classList.add("slide", "wait");
    if (block.matches(".columns > div:last-child")) block.classList.add("right");
    arrive.observe(block);
  }
}

// Moving network of dots behind the opening card
const canvas = document.getElementById("network");
const pen = canvas.getContext("2d");
const LINK = 150; // dots closer than this are joined by a line
let width, height, dots = [], visible = true;

function resize() {
  const scale = Math.min(devicePixelRatio || 1, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width * scale;
  canvas.height = height * scale;
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  const count = Math.min(90, Math.round((width * height) / 11000));
  dots = Array.from({ length: count }, () => ({
    x: Math.random() * width, y: Math.random() * height,
    dx: Math.random() - 0.5, dy: Math.random() - 0.5, r: 1 + Math.random() * 4,
  }));
  draw();
}

function draw() {
  pen.clearRect(0, 0, width, height);
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const gap = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
      if (gap > LINK) continue;
      pen.strokeStyle = `rgba(0,198,255,${0.6 * (1 - gap / LINK)})`;
      pen.beginPath();
      pen.moveTo(dots[i].x, dots[i].y);
      pen.lineTo(dots[j].x, dots[j].y);
      pen.stroke();
    }
  }
  pen.fillStyle = "rgba(0,0,0,.5)";
  for (const d of dots) {
    pen.beginPath();
    pen.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    pen.fill();
  }
}

function step() {
  if (visible && !still.matches) {
    for (const d of dots) {
      d.x = (d.x + d.dx + width) % width;
      d.y = (d.y + d.dy + height) % height;
    }
    draw();
  }
  requestAnimationFrame(step);
}

const onScreen = new IntersectionObserver(e => { visible = e[0].isIntersecting; });
onScreen.observe(canvas);
addEventListener("resize", resize);
resize();
step();

// Open gallery photos full size, with buttons and arrow keys to move through the activity
const viewer = document.getElementById("viewer");
let set = [], at = 0;
function show(i) {
  at = (i + set.length) % set.length;
  const small = set[at].querySelector("img");
  const big = viewer.querySelector("img");
  big.src = set[at].href;
  big.alt = small.alt;
  viewer.querySelector("figcaption").textContent =
    `${set[at].parentElement.querySelector("figcaption").textContent} (${at + 1} of ${set.length})`;
}
document.getElementById("gallery").addEventListener("click", e => {
  const link = e.target.closest(".photos a");
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  set = [...link.closest(".photos").querySelectorAll("a")];
  show(set.indexOf(link));
  viewer.showModal();
});
viewer.querySelector(".prev").addEventListener("click", () => show(at - 1));
viewer.querySelector(".next-photo").addEventListener("click", () => show(at + 1));
viewer.addEventListener("click", e => {
  if (!e.target.closest("button:not(.close), img, figcaption")) viewer.close();
});
viewer.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") show(at - 1);
  if (e.key === "ArrowRight") show(at + 1);
});
