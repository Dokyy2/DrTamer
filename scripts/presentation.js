const $ = selector => document.querySelector(selector);

const els = {
  splash: $("#introSplash"),
  deck: $("#deck"),
  startBtn: $("#startBtn"),
  pauseBtn: $("#pauseBtn"),
  replayBtn: $("#replayBtn"),
  voiceInput: $("#voiceInput"),
  audio: $("#voiceOver"),
  timecode: $("#timecode"),
  sceneTitle: $("#sceneTitle"),
  subtitle: $("#subtitleText"),
  assistantScene: $("#assistantScene"),
  platformScene: $("#platformScene"),
  adminScene: $("#adminScene"),
  finalScene: $("#finalScene"),
  assistantFrame: $("#assistantFrame"),
  platformFrame: $("#platformFrame"),
  adminPreview: $("#adminPreview"),
  questionMark: $("#questionMark"),
  personaScene: $("#personaScene"),
  cursor: $("#cinemaCursor"),
  focusHalo: $("#focusHalo"),
  serviceRibbon: $("#serviceRibbon"),
  screensScene: $("#screensScene"),
  screenImage: $("#screenImage"),
  screenAction: $("#screenAction"),
  listenBadge: $("#listenBadge"),
  soundNotice: $("#soundNotice"),
  assistantSplashScene: $("#assistantSplashScene"),
  platformSplashScene: $("#platformSplashScene"),
  adminTextCard: $("#adminTextCard"),
  adminText: $("#adminText")
};

const PRESENTATION_DURATION = 182;
const SYNC_DELAY_SECONDS = 0;
const serviceScreens = [
  "assets/image/01 تسجيل الميلاد.png",
  "assets/image/02 تسجيل الوفاه.png",
  "assets/image/03 التطعيمات .png",
  "assets/image/04 العطلات والاجازات.png",
  "assets/image/05 شريط التنبيهات .png"
];
let startedAt = 0;
let pausedAt = 0;
let rafId = null;
let isPlaying = false;
let activeStep = null;
let audioAvailable = false;

const timeline = [
  scene(0, "افتتاح", () => {
    cleanStage();
    showAssistant("camera-close");
    silenceAssistantFrame();
    setSubtitle("");
  }),
  scene(10, "إغلاق رسائل المساعد", () => {
    showAssistant("camera-close");
    dismissAssistantPopups();
    silenceAssistantFrame();
  }),
  scene(22, "السؤال", () => {
    cleanStage();
    showQuestion();
  }),
  scene(24, "فتح المساعد", () => {
    cleanStage();
    showAssistant();
    dismissAssistantPopups();
    silenceAssistantFrame();
  }),
  scene(30, "حركة كاميرا داخل المساعد", () => {
    cleanStage();
    showAssistant("camera-close");
    smoothAssistantScroll(180);
  }),
  scene(37, "الأطراف الثلاثة", () => {
    cleanStage();
    showPersonas(false);
  }),
  scene(41, "المواطن", () => {
    showPersonas(true);
  }),
  scene(46, "تحميل المساعد بالكامل", () => {
    cleanStage();
    showAssistant();
    dismissAssistantPopups();
    silenceAssistantFrame();
    smoothAssistantScroll(620);
  }),
  scene(49, "سبلاش المساعد", () => {
    cleanStage();
    showAssistantSplash();
  }),
  scene(57, "لقطة تسجيل الميلاد", () => {
    cleanStage();
    showScreen(0);
  }),
  scene(62, "لقطة الوفيات", () => showScreen(1)),
  scene(66, "لقطة التطعيمات", () => showScreen(2)),
  scene(70, "ميزة الاستماع", () => {
    showScreen(0);
    showListenBadge();
    focusHalo(35, 24, 230, 82);
  }),
  scene(76, "لقطة الإجازات", () => {
    showScreen(3);
    showListenBadge();
  }),
  scene(80, "داخل مربع المساعد", () => {
    showScreen(4);
    showListenBadge();
  }),
  scene(88, "سبلاش منصة الخدمات", () => {
    cleanStage();
    showPlatformSplash();
  }),
  scene(93, "تنبيهات صحية", () => {
    showScreen(4);
  }),
  scene(104, "منصة الخدمات الصحية", () => {
    cleanStage();
    showPlatform("camera-close");
    platformScrollTo(0);
  }),
  scene(111, "استعراض المنصة", () => {
    showPlatform();
    platformScrollTo(720);
  }),
  scene(118, "تفاصيل المنصة", () => {
    showPlatform("camera-close");
    platformScrollTo(1420);
  }),
  scene(123, "انتقال", () => {
    cleanStage();
    showAssistantLogoTransition();
  }),
  scene(126, "منصة المتابعة الإدارية", () => {
    cleanStage();
    showAdmin();
    showAdminText("أما المرحلة الثالثة... فهي منصة المتابعة الإدارية.");
  }),
  scene(134, "المتابعة الإدارية", () => {
    showAdmin();
    showAdminText("تحويل البيانات الإدارية التي يتم تبادلها شهرياً بين المكاتب والإدارة إلى بيانات رقمية محدثة.");
  }),
  scene(145, "دعم القرار", () => {
    showAdmin();
    showAdminText("بدل المكاتبات الورقية، تصبح المعلومات متاحة بصورة منظمة تساعد الإدارة على المتابعة واتخاذ القرار بشكل أسرع.");
    els.adminPreview.scrollTo({ top: 260, behavior: "smooth" });
  }),
  scene(155, "النهاية", () => {
    cleanStage();
    showFinal();
  }),
  scene(168, "الخاتمة", () => {
    showFinal(true);
  }),
  scene(182, "استخدام حر", () => {
    unlockFinal();
  })
].sort((a, b) => a.at - b.at);

function scene(at, title, action) {
  return { at, title, action };
}

const Camera = {
  activate(site, mode = "") {
    resetSites();
    site.classList.add("active");
    if (mode) site.classList.add(mode);
  },
  finalLayout() {
    resetSites();
    els.assistantScene.classList.add("peek-left");
    els.platformScene.classList.add("peek-center");
    els.adminScene.classList.add("peek-right");
  }
};

function boot() {
  setTimeout(() => {
    els.splash.classList.add("is-hidden");
    els.deck.classList.remove("is-locked");
    showSoundNotice(true, "ابدأ العرض من هنا مع فتح الصوت");
  }, 2200);

  els.startBtn.addEventListener("click", startPresentation);
  els.pauseBtn.addEventListener("click", togglePause);
  els.replayBtn.addEventListener("click", replay);
  els.voiceInput?.addEventListener("change", loadVoiceFile);

  document.querySelectorAll("[data-focus-site]").forEach(button => {
    button.addEventListener("click", () => focusFinalSite(button.dataset.focusSite));
  });

  document.querySelectorAll("[data-open-url]").forEach(button => {
    button.addEventListener("click", () => window.open(button.dataset.openUrl, "_blank", "noopener,noreferrer"));
  });

  els.screenAction?.addEventListener("click", () => window.open("https://dokyy2.github.io/smart-assistant/", "_blank", "noopener,noreferrer"));

  [els.assistantScene, els.platformScene].forEach((scene, index) => {
    scene.addEventListener("click", () => {
      if (!els.finalScene.classList.contains("active")) return;
      const url = index === 0 ? "https://dokyy2.github.io/smart-assistant/" : "https://dokyy2.github.io/waili-health-platform/";
      window.open(url, "_blank", "noopener,noreferrer");
    });
  });

  els.audio.addEventListener("loadedmetadata", () => {
    audioAvailable = Number.isFinite(els.audio.duration) && els.audio.duration > 0;
  });

  els.audio.addEventListener("ended", unlockFinal);
}

function startPresentation() {
  if (isPlaying) {
    syncAndPlayAudio();
    return;
  }

  activeStep = null;
  pausedAt = 0;
  isPlaying = true;
  els.startBtn.classList.add("is-playing");
  startedAt = performance.now();
  cleanStage();
  updateClock(0);

  els.audio.play()
    .then(() => {
      audioAvailable = true;
      showSoundNotice(false);
    })
    .catch(() => {
      audioAvailable = false;
      showSoundNotice(true, "اضغط تشغيل إذا لم يبدأ الصوت تلقائيًا");
    })
    .finally(tick);
}

function syncAndPlayAudio() {
  const elapsed = Math.max(0, (performance.now() - startedAt) / 1000);
  try {
    els.audio.currentTime = Math.min(elapsed, els.audio.duration || elapsed);
  } catch {}

  els.audio.play()
    .then(() => {
      audioAvailable = true;
      showSoundNotice(false);
    })
    .catch(() => showSoundNotice(true, "اضغط تشغيل مرة أخرى أو تأكد من فتح الصوت"));
}

function togglePause() {
  if (!isPlaying) return;

  if (pausedAt) {
    startedAt += performance.now() - pausedAt;
    pausedAt = 0;
    els.pauseBtn.textContent = "Ⅱ";
    if (audioAvailable) els.audio.play().catch(() => {});
    tick();
    return;
  }

  pausedAt = performance.now();
  cancelAnimationFrame(rafId);
  els.audio.pause();
  els.pauseBtn.textContent = "▶";
}

function replay() {
  cancelAnimationFrame(rafId);
  els.audio.pause();
  els.audio.currentTime = 0;
  activeStep = null;
  isPlaying = false;
  els.startBtn.classList.remove("is-playing");
  pausedAt = 0;
  cleanStage();
  updateClock(0);
  setTimeout(startPresentation, 80);
}

function loadVoiceFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  els.audio.src = URL.createObjectURL(file);
  els.audio.load();
}

function tick() {
  if (!isPlaying || pausedAt) return;

  const seconds = audioAvailable
    ? els.audio.currentTime
    : (performance.now() - startedAt) / 1000;

  updateClock(seconds);
  runTimeline(Math.max(0, seconds - SYNC_DELAY_SECONDS));

  if (!audioAvailable && seconds >= PRESENTATION_DURATION) {
    unlockFinal();
    return;
  }

  rafId = requestAnimationFrame(tick);
}

function runTimeline(seconds) {
  const next = [...timeline].reverse().find(item => seconds >= item.at);
  if (!next || next === activeStep) return;

  activeStep = next;
  if (els.sceneTitle) els.sceneTitle.textContent = next.title;
  next.action();
}

function updateClock(seconds) {
  const min = Math.floor(seconds / 60).toString().padStart(2, "0");
  const sec = Math.floor(seconds % 60).toString().padStart(2, "0");
  els.timecode.textContent = `${min}:${sec}`;
}

function setSubtitle(text) {
  els.subtitle.textContent = text;
  els.subtitle.parentElement.classList.toggle("is-muted", !text);
}

function cleanStage() {
  resetSites();
  els.questionMark.classList.remove("active");
  els.personaScene.classList.remove("active", "citizen-only");
  els.cursor.classList.remove("active", "clicking");
  els.focusHalo.classList.remove("active");
  els.serviceRibbon.classList.remove("active");
  els.screensScene.classList.remove("active");
  els.listenBadge.classList.remove("active");
  els.assistantSplashScene.classList.remove("active");
  els.platformSplashScene.classList.remove("active");
  els.adminTextCard.classList.remove("active");
  els.finalScene.classList.remove("active", "with-signature");
  setSubtitle("");
}

function resetSites() {
  [els.assistantScene, els.platformScene, els.adminScene].forEach(scene => {
    scene.classList.remove("active", "camera-close", "camera-service", "peek-left", "peek-center", "peek-right");
    scene.style.pointerEvents = "";
  });
}

function showAssistant(mode = "") {
  Camera.activate(els.assistantScene, mode);
}

function showPlatform(mode = "") {
  Camera.activate(els.platformScene, mode);
}

function showAdmin() {
  Camera.activate(els.adminScene, "camera-close");
}

function showQuestion() {
  els.questionMark.classList.add("active");
}

function showPersonas(citizenOnly) {
  els.personaScene.classList.add("active");
  els.personaScene.classList.toggle("citizen-only", citizenOnly);
}

function showServiceRibbon() {
  els.serviceRibbon.classList.add("active");
}

function showScreen(index) {
  resetSites();
  els.assistantSplashScene.classList.remove("active");
  els.platformSplashScene.classList.remove("active");
  const src = serviceScreens[index] || serviceScreens[0];
  if (els.screenImage.getAttribute("src") !== src) {
    els.screenImage.src = src;
  }
  els.screensScene.classList.add("active");
}

function showListenBadge() {
  els.listenBadge.classList.add("active");
}

function showAssistantSplash() {
  resetSites();
  els.screensScene.classList.remove("active");
  els.listenBadge.classList.remove("active");
  els.platformSplashScene.classList.remove("active");
  els.assistantSplashScene.classList.add("active");
}

function showPlatformSplash() {
  resetSites();
  els.screensScene.classList.remove("active");
  els.listenBadge.classList.remove("active");
  els.assistantSplashScene.classList.remove("active");
  els.platformSplashScene.classList.add("active");
}

function showAdminText(text) {
  els.adminText.textContent = text;
  els.adminTextCard.classList.add("active");
}

function showAssistantLogoTransition() {
  showAssistant("camera-close");
  focusHalo(50, 40, 190, 190);
}

function showFinal(includeText = false) {
  Camera.finalLayout();
  els.questionMark.classList.remove("active");
  els.personaScene.classList.remove("active", "citizen-only");
  els.cursor.classList.remove("active", "clicking");
  els.focusHalo.classList.remove("active");
  els.serviceRibbon.classList.remove("active");
  els.screensScene.classList.remove("active");
  els.listenBadge.classList.remove("active");
  els.assistantSplashScene.classList.remove("active");
  els.platformSplashScene.classList.remove("active");
  els.adminTextCard.classList.remove("active");
  els.finalScene.classList.add("active");
  if (includeText) {
    els.finalScene.classList.add("with-signature");
  } else {
    els.finalScene.classList.remove("with-signature");
  }
}

function unlockFinal() {
  isPlaying = false;
  els.startBtn.classList.remove("is-playing");
  cancelAnimationFrame(rafId);
  showFinal(true);
  [els.assistantScene, els.platformScene, els.adminScene].forEach(scene => {
    scene.style.pointerEvents = "auto";
  });
}

function focusFinalSite(id) {
  cleanStage();
  Camera.activate(els[id], "camera-close");
}

function moveCursor(x, y, click = false) {
  els.cursor.style.left = `${x}%`;
  els.cursor.style.top = `${y}%`;
  els.cursor.classList.add("active");
  els.cursor.classList.toggle("clicking", click);
  if (click) {
    setTimeout(() => els.cursor.classList.remove("clicking"), 320);
  }
}

function focusHalo(x, y, width = 180, height = 72) {
  els.focusHalo.style.left = `${x}%`;
  els.focusHalo.style.top = `${y}%`;
  els.focusHalo.style.width = `${width}px`;
  els.focusHalo.style.height = `${height}px`;
  els.focusHalo.classList.add("active");
}

function focusAssistantService(serviceName) {
  showAssistant("camera-service");
  const doc = getFrameDocument(els.assistantFrame);
  if (!doc) return;
  const target = findButtonByText(doc, serviceName);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  focusHalo(50, 52, 260, 96);
}

function assistantClickService(serviceName) {
  const doc = getFrameDocument(els.assistantFrame);
  if (!doc) return;
  const target = findButtonByText(doc, serviceName);
  if (target) target.click();
}

function assistantClickSpeak() {
  const doc = getFrameDocument(els.assistantFrame);
  if (!doc) return;
  const speak = doc.querySelector(".speak-action");
  if (speak) speak.click();
}

function dismissAssistantPopups() {
  const doc = getFrameDocument(els.assistantFrame);
  if (!doc) return;
  const labels = ["لاحقًا", "لا، شكرًا", "لا شكراً", "لا شكرا", "استمع", "اسمع", "سماع", "×"];
  [...doc.querySelectorAll("button")].forEach(button => {
    const text = button.textContent.trim();
    if (labels.some(label => text.includes(label))) button.click();
  });
}

function silenceAssistantFrame() {
  const doc = getFrameDocument(els.assistantFrame);
  const win = els.assistantFrame.contentWindow;
  try {
    win?.speechSynthesis?.cancel();
    doc?.querySelectorAll("audio, video").forEach(media => {
      media.pause();
      media.muted = true;
      media.currentTime = 0;
    });
  } catch {}
}

function showSoundNotice(show = true, text = "افتح الصوت لمتابعة العرض") {
  els.soundNotice.lastChild.textContent = text;
  els.soundNotice.classList.toggle("active", show);
  if (show) {
    window.clearTimeout(showSoundNotice.timer);
    showSoundNotice.timer = window.setTimeout(() => els.soundNotice.classList.remove("active"), 5200);
  }
}

function smoothAssistantScroll(top) {
  const win = els.assistantFrame.contentWindow;
  try {
    win?.scrollTo({ top, behavior: "smooth" });
  } catch {
    const doc = getFrameDocument(els.assistantFrame);
    doc?.documentElement?.scrollTo?.({ top, behavior: "smooth" });
  }
}

function platformScrollTo(top, behavior = "smooth") {
  const win = els.platformFrame.contentWindow;
  try {
    win?.scrollTo({ top, behavior });
  } catch {
    const doc = getFrameDocument(els.platformFrame);
    doc?.documentElement?.scrollTo?.({ top, behavior });
  }
}

function findButtonByText(doc, text) {
  return [...doc.querySelectorAll("[data-service], button")]
    .find(element => {
      const data = element.getAttribute("data-service") || "";
      const label = element.textContent || "";
      return data.includes(text) || label.includes(text);
    });
}

function getFrameDocument(frame) {
  try {
    return frame.contentDocument || frame.contentWindow?.document || null;
  } catch {
    return null;
  }
}

boot();
