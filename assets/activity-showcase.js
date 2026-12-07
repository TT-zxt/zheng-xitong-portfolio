const showcase = document.querySelector(".activity-showcase");
const track = showcase.querySelector(".activity-track");
const controls = showcase.querySelector(".activity-controls");
const buttons = controls.querySelectorAll("button");
const preview = showcase.querySelector(".activity-preview");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

let drag = null;
let previewed = null;

function hidePreview() {
  preview.hidden = true;
  previewed = null;
}

function showPreview(card) {
  if (previewed === card) return;
  previewed = card;
  const stage = showcase.getBoundingClientRect();
  const bounds = card.getBoundingClientRect();
  const width = Math.min(bounds.width * 1.38, stage.width - 24);
  const left = bounds.left - stage.left + (bounds.width - width) / 2;
  preview.style.setProperty("--preview-width", width + "px");
  preview.style.setProperty("--preview-x", Math.max(10, Math.min(left, stage.width - width - 12)) + "px");
  preview.style.setProperty("--preview-y", Math.max(57, bounds.top - stage.top - 14) + "px");
  preview.replaceChildren(card.cloneNode(true));
  preview.hidden = false;
}

function updateControls() {
  const end = track.scrollWidth - track.clientWidth;
  buttons[0].disabled = track.scrollLeft <= 1;
  buttons[1].disabled = track.scrollLeft >= end - 1;
  if (end <= 1 && controls.contains(document.activeElement)) track.focus();
  controls.hidden = end <= 1;
}

function move(step) {
  const cardWidth = track.firstElementChild.getBoundingClientRect().width;
  const gap = parseFloat(window.getComputedStyle(track).columnGap);
  track.scrollBy({ left: step * (cardWidth + gap), behavior: motionPreference.matches ? "instant" : "smooth" });
}

buttons.forEach((button) => button.addEventListener("click", () => move(Number(button.dataset.step))));
track.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }
});

track.addEventListener("scroll", () => {
  hidePreview();
  updateControls();
}, { passive: true });
window.addEventListener("resize", () => {
  hidePreview();
  updateControls();
});
updateControls();

track.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || drag) return;
  const card = event.target.closest(".activity-card");
  if (card) showPreview(card);
  else hidePreview();
});
track.addEventListener("pointerleave", hidePreview);

track.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  hidePreview();
  drag = { start: event.clientX, scroll: track.scrollLeft, id: event.pointerId };
});
window.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const distance = event.clientX - drag.start;
  if (Math.abs(distance) < 5 && !track.classList.contains("is-dragging")) return;
  if (!track.classList.contains("is-dragging")) {
    track.setPointerCapture(event.pointerId);
    track.classList.add("is-dragging");
  }
  track.scrollLeft = drag.scroll - distance;
});

function endDrag() {
  drag = null;
  track.classList.remove("is-dragging");
}

window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
window.addEventListener("blur", endDrag);
track.addEventListener("dragstart", (event) => event.preventDefault());
