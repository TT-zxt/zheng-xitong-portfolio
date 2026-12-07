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

function showPhoto(card) {
  if (!card || !track.contains(card)) {
    hidePreview();
    return;
  }
  if (previewed === card) return;

  const stage = showcase.getBoundingClientRect();
  const bounds = card.getBoundingClientRect();
  const photo = card.querySelector("img");
  const imageAspect = Number(photo.getAttribute("width")) / Number(photo.getAttribute("height"));
  const maxHeight = stage.height * (stage.width < 420 ? .34 : .39) - 14;
  const width = Math.floor(Math.min(stage.width * .76, maxHeight * imageAspect, 400));
  const onLeft = bounds.left + bounds.width / 2 < stage.left + stage.width / 2;

  preview.style.setProperty("--preview-width", width + "px");
  preview.style.setProperty("--preview-x", (onLeft ? 12 : stage.width - width - 14) + "px");
  preview.style.setProperty("--preview-fade", onLeft ? "to right" : "to left");
  preview.replaceChildren(card.cloneNode(true));
  previewed = card;
  preview.hidden = false;
}

function showHoveredPhoto() {
  showPhoto(pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest(".activity-card"));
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
showcase.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") resetPointer();
});
showcase.addEventListener("click", (event) => {
  if (event.pointerType !== "touch" && event.pointerType !== "pen") return;

  const card = event.target.closest(".activity-card");
  showPhoto(card === previewed ? null : card);
});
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
