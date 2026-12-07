document.querySelectorAll("[data-project-stream]").forEach((figure) => {
  const video = figure.querySelector("video");
  const button = figure.querySelector(".video-start");
  const status = figure.querySelector(".video-status");
  const fallback = video.getAttribute("src");
  const manifest = figure.dataset.projectStream;
  let hls;
  let timer;
  let usingFallback = false;

  function clearTimer() {
    window.clearTimeout(timer);
  }

  function openFallback() {
    if (usingFallback) return;
    usingFallback = true;
    clearTimer();
    const position = video.currentTime;
    if (hls) {
      hls.destroy();
      hls = undefined;
    }
    video.src = fallback;
    if (position > 0) {
      video.addEventListener("loadedmetadata", () => {
        video.currentTime = Math.min(position, video.duration);
      }, { once: true });
    }
    status.textContent = "已切换到省流量版。";
    tryPlay();
  }

  function waitForPlayback() {
    clearTimer();
    if (!usingFallback) timer = window.setTimeout(openFallback, 8500);
  }

  function tryPlay() {
    const playRequest = video.play();
    if (playRequest) {
      playRequest.catch((error) => {
        if (error.name === "NotAllowedError") {
          clearTimer();
          status.textContent = "请点播放器上的播放键继续。";
        } else if (error.name !== "AbortError" && !usingFallback) {
          openFallback();
        }
      });
    }
  }

  video.addEventListener("playing", () => {
    clearTimer();
    status.textContent = "";
  });
  video.addEventListener("pause", clearTimer);
  video.addEventListener("ended", clearTimer);
  video.addEventListener("waiting", () => {
    if (!video.paused) waitForPlayback();
  });
  video.addEventListener("error", () => {
    if (!button.hidden) return;
    if (!usingFallback) {
      openFallback();
    } else {
      status.textContent = "视频加载失败，可点下方「单独打开视频」重试。";
    }
  });

  figure.closest("details")?.addEventListener("toggle", (event) => {
    if (!event.currentTarget.open) {
      clearTimer();
      video.pause();
    }
  });

  button.hidden = false;
  button.addEventListener("click", () => {
    button.hidden = true;
    video.controls = true;
    status.textContent = "正在加载视频…";
    waitForPlayback();

    const nativeHls = video.canPlayType("application/vnd.apple.mpegurl");
    const appleBrowser = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || /Mac/.test(navigator.platform) && /Apple/.test(navigator.vendor);
    if (nativeHls && appleBrowser) {
      video.src = manifest;
      tryPlay();
    } else if (window.Hls && window.Hls.isSupported()) {
      hls = new window.Hls({
        startLevel: 0,
        capLevelToPlayerSize: true,
        testBandwidth: false,
        maxBufferLength: 12,
      });
      video.removeAttribute("src");
      hls.on(window.Hls.Events.MEDIA_ATTACHED, () => {
        hls.loadSource(manifest);
        tryPlay();
      });
      hls.on(window.Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) openFallback();
      });
      hls.attachMedia(video);
    } else if (nativeHls) {
      video.src = manifest;
      tryPlay();
    } else {
      openFallback();
    }
  }, { once: true });
  video.controls = false;
});
