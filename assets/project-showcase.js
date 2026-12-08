(() => {
  const projectSection = document.querySelector("#projects");
  const projects = [...projectSection.querySelectorAll("details.project")];
  const projectChoices = [...projectSection.querySelectorAll(".project-choice")];

  function syncProjectChoices() {
    projects.forEach((project, index) => {
      if (project.open) projectChoices[index].setAttribute("aria-current", "true");
      else projectChoices[index].removeAttribute("aria-current");
    });
  }

  function openProject(project) {
    projects.forEach((item) => { item.open = item === project; });
    syncProjectChoices();
  }

  function projectFromHash() {
    const target = document.getElementById(location.hash.slice(1));
    return target?.closest("details.project");
  }

  projectChoices.forEach((choice, index) => {
    choice.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      openProject(projects[index]);
    });
  });
  projects.forEach((project) => project.addEventListener("toggle", syncProjectChoices));
  window.addEventListener("hashchange", () => {
    const project = projectFromHash();
    if (project) openProject(project);
  });

  const initialProject = projectFromHash();
  if (initialProject) {
    openProject(initialProject);
    document.getElementById(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
  } else {
    syncProjectChoices();
  }

  const viewer = document.querySelector(".project-viewer");
  const viewerImage = viewer.querySelector("img");
  const viewerTitle = viewer.querySelector(".project-viewer-title");
  const viewerCaption = viewer.querySelector(".project-viewer-caption");
  const viewerNav = viewer.querySelector(".project-viewer-nav");
  const viewerCount = viewer.querySelector(".project-viewer-count");
  let opener = null;
  let gallery = [];
  let photoIndex = 0;
  let swipe = null;

  function showPhoto(index) {
    photoIndex = (index + gallery.length) % gallery.length;
    const link = gallery[photoIndex];
    viewerImage.alt = link.querySelector("img").alt;
    viewerImage.src = link.href;
    viewerCaption.textContent = link.closest("figure").querySelector("figcaption").textContent;
    viewerCount.textContent = (photoIndex + 1) + " / " + gallery.length;
  }

  projectSection.addEventListener("click", (event) => {
    const link = event.target.closest(".project-image");
    if (!link || !viewer.showModal || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    gallery = [...link.closest(".project-gallery").querySelectorAll(".project-image")];
    viewerTitle.textContent = link.closest(".project").querySelector("h3").textContent;
    viewerNav.hidden = gallery.length < 2;
    showPhoto(gallery.indexOf(link));
    viewer.showModal();
  });

  viewerNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-photo-step]");
    if (button) showPhoto(photoIndex + Number(button.dataset.photoStep));
  });

  viewer.addEventListener("keydown", (event) => {
    if (gallery.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    showPhoto(photoIndex + (event.key === "ArrowLeft" ? -1 : 1));
  });

  viewerImage.addEventListener("pointerdown", (event) => {
    if (gallery.length > 1 && event.isPrimary && event.pointerType === "touch") {
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  viewerImage.addEventListener("pointerup", (event) => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) showPhoto(photoIndex + (dx < 0 ? 1 : -1));
  });
  viewerImage.addEventListener("pointercancel", () => { swipe = null; });

  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    viewerImage.removeAttribute("src");
    swipe = null;
    opener?.focus({ preventScroll: true });
    opener = null;
  });
})();
