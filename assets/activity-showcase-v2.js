const showcase = document.querySelector(".activity-showcase");
const track = showcase.querySelector(".activity-track");
const preview = showcase.querySelector(".activity-preview");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

let drag = null;
let pointer = null;
let previewed = null;
let frame = 0;
let previousFrame = 0;
let scrollPosition = 0;

function hidePreview() {
  preview.hidden = true;
  previewed = null;
}

function showHoveredPhoto() {
  const card = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest(".activity-card");
  if (!card || !track.contains(card)) {
    hidePreview();
    return;
  }
  if (previewed === card) return;

  const stage = showcase.getBoundingClientRect();
  const bounds = card.getBoundingClientRect();
  const width = Math.min(bounds.width * 1.48, 275, stage.width - 24);
  const center = bounds.left + bounds.width / 2 - stage.left;
  const shift = center < stage.width / 2 ? -18 : 18;
  preview.style.setProperty("--preview-width", width + "px");
  preview.style.setProperty("--preview-x", Math.max(10, Math.min(center - width / 2 + shift, stage.width - width - 12)) + "px");
  preview.style.setProperty("--preview-y", Math.max(44, bounds.top - stage.top - 18) + "px");
  preview.replaceChildren(card.cloneNode(true));
  previewed = card;
  preview.hidden = false;
}

function edgeSpeed() {
  if (!pointer || drag || motionPreference.matches) return 0;

  const { left, right, width } = showcase.getBoundingClientRect();
  const band = Math.min(76, width * .16);
  const end = track.scrollWidth - track.clientWidth;
  if (track.scrollLeft > 0 && pointer.x < left + band) {
    return -Math.min(1, (left + band - pointer.x) / band);
  }
  if (track.scrollLeft < end - 1 && pointer.x > right - band) {
    return Math.min(1, (pointer.x - right + band) / band);
  }
  return 0;
}

function scrollAtEdge(now) {
  frame = 0;
  const speed = edgeSpeed();
  if (!speed) {
    showHoveredPhoto();
    return;
  }
  const elapsed = Math.min(now - previousFrame, 32);
  const end = track.scrollWidth - track.clientWidth;
  scrollPosition = Math.max(0, Math.min(end, scrollPosition + speed * .55 * elapsed));
  track.scrollLeft = scrollPosition;
  previousFrame = now;
  frame = requestAnimationFrame(scrollAtEdge);
}

function stopEdgeScroll() {
  cancelAnimationFrame(frame);
  frame = 0;
}

function resetPointer() {
  pointer = null;
  stopEdgeScroll();
  hidePreview();
}

showcase.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || drag) return;

  pointer = { x: event.clientX, y: event.clientY };
  if (edgeSpeed()) {
    hidePreview();
    if (!frame) {
      scrollPosition = track.scrollLeft;
      previousFrame = performance.now();
      frame = requestAnimationFrame(scrollAtEdge);
    }
  } else {
    stopEdgeScroll();
    showHoveredPhoto();
  }
});
showcase.addEventListener("pointerleave", resetPointer);
window.addEventListener("resize", resetPointer);
motionPreference.addEventListener("change", resetPointer);

track.addEventListener("scroll", hidePreview, { passive: true });
track.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  resetPointer();
  const cardWidth = track.firstElementChild.getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(track).columnGap);
  const direction = event.key === "ArrowLeft" ? -1 : 1;
  track.scrollBy({ left: direction * (cardWidth + gap), behavior: motionPreference.matches ? "instant" : "smooth" });
});

track.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  resetPointer();
  drag = { start: event.clientX, scroll: track.scrollLeft, id: event.pointerId };
});

window.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const distance = event.clientX - drag.start;
  if (!track.classList.contains("is-dragging")) {
    if (Math.abs(distance) < 5) return;
    track.setPointerCapture(event.pointerId);
    track.classList.add("is-dragging");
  }
  track.scrollLeft = drag.scroll - distance;
});

function endDrag(event) {
  if (event.pointerId !== undefined && event.pointerId !== drag?.id) return;
  drag = null;
  track.classList.remove("is-dragging");
}

window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
window.addEventListener("blur", (event) => {
  endDrag(event);
  resetPointer();
});
track.addEventListener("lostpointercapture", endDrag);
track.addEventListener("dragstart", (event) => event.preventDefault());
