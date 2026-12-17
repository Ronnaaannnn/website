(() => {
  "use strict";

  const POEM_LINES = [
    "You're like a little cat,",
    "a bit shorter than me,",
    "and I wrote this song just for you."
  ];

  const appShell = document.getElementById("appShell");
  const petalLayer = document.getElementById("petalLayer");
  const pawLayer = document.getElementById("pawLayer");
  const hudChapter = document.getElementById("hudChapter");
  const soundBtn = document.getElementById("soundBtn");
  const soundIconOn = document.getElementById("soundIconOn");
  const soundIconOff = document.getElementById("soundIconOff");
  const soundLabel = document.getElementById("soundLabel");
  const bgSong = document.getElementById("bgSong");

  const storyScroll = document.getElementById("storyScroll");
  const gameScreens = document.getElementById("gameScreens");

  /* Spotify Player Elements */
  const spotifyCard = document.getElementById("spotifyCard");
  const spotifyPlayBtn = document.getElementById("spotifyPlayBtn");
  const playGlyph = document.getElementById("playGlyph");
  const pauseGlyph = document.getElementById("pauseGlyph");
  const songSeek = document.getElementById("songSeek");
  const songCurrentTime = document.getElementById("songCurrentTime");
  const songDuration = document.getElementById("songDuration");
  const restartSongBtn = document.getElementById("restartSongBtn");
  const skipToLetterBtn = document.getElementById("skipToLetterBtn");
  const spotifyLikeBtn = document.getElementById("spotifyLikeBtn");
  const scrollDownPill = document.getElementById("scrollDownPill");

  /* Letter Section Elements */
  const openEnvelopeBtn = document.getElementById("openEnvelopeBtn");
  const envelopeFlap = document.getElementById("envelopeFlap");
  const waxSeal = document.getElementById("waxSeal");
  const envelopeHint = document.getElementById("envelopeHint");
  const openedLetterCard = document.getElementById("openedLetterCard");
  const scrollToQuestionBtn = document.getElementById("scrollToQuestionBtn");

  /* Question & Games Intro Elements */
  const questionCard = document.getElementById("questionCard");
  const choicePlayground = document.getElementById("choicePlayground");
  const yesBtn = document.getElementById("yesBtn");
  const noBtn = document.getElementById("noBtn");
  const dodgeNote = document.getElementById("dodgeNote");
  const yesBloomBanner = document.getElementById("yesBloomBanner");
  const yesToGamesBtn = document.getElementById("yesToGamesBtn");
  const launchGamesBtn = document.getElementById("launchGamesBtn");

  /* Overlay Elements */
  const revealOverlay = document.getElementById("revealOverlay");
  const revealCard = document.getElementById("revealCard");
  const revealBadgeImg = document.getElementById("revealBadgeImg");
  const revealTitle = document.getElementById("revealTitle");
  const poemStack = document.getElementById("poemStack");
  const revealNextBtn = document.getElementById("revealNextBtn");

  let isMuted = false;
  let audioCtx = null;
  let inGameMode = false;
  let currentScreenId = "screen-level1";
  let lastPawTime = 0;
  let lastPawX = -999;
  let lastPawY = -999;
  let pawSide = 1;
  let envelopeOpened = false;
  let isSeeking = false;

  /* ==================== HELPERS: HAPTICS & AUDIO ==================== */
  function haptic(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playChime(freq = 587.33, duration = 0.22, gainVal = 0.055) {
    if (isMuted) return;
    try {
      ensureAudioCtx();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  function playWinChord() {
    if (isMuted) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playChime(f, 0.36, 0.05), idx * 75);
    });
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function syncPlayerUI() {
    const playing = !bgSong.paused && !bgSong.ended;
    spotifyCard.classList.toggle("is-playing", playing);
    playGlyph.style.display = playing ? "none" : "block";
    pauseGlyph.style.display = playing ? "block" : "none";
    spotifyPlayBtn.setAttribute("aria-label", playing ? "Pause song" : "Play song");
  }

  function updateSeekVisual(pct) {
    const p = Math.max(0, Math.min(100, pct));
    songSeek.style.background = `linear-gradient(90deg, #f5b9c9 0%, #f5b9c9 ${p}%, rgba(255, 249, 242, 0.22) ${p}%)`;
  }

  function startSong() {
    bgSong.volume = 0.85;
    bgSong.muted = isMuted;
    const playPromise = bgSong.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then(syncPlayerUI).catch(() => {
        if (!bgSong.src.endsWith("Song.mp3")) {
          bgSong.src = "Song.mp3";
          bgSong.play().then(syncPlayerUI).catch(() => {});
        }
      });
    } else {
      syncPlayerUI();
    }
  }

  function updateSoundUI() {
    soundBtn.classList.toggle("muted", isMuted);
    soundIconOn.style.display = isMuted ? "none" : "block";
    soundIconOff.style.display = isMuted ? "block" : "none";
    soundLabel.textContent = isMuted ? "Muted" : "Sound On";
    bgSong.muted = isMuted;
    syncPlayerUI();
  }

  soundBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    updateSoundUI();
    haptic(12);
    if (!isMuted) playChime(659.25, 0.16, 0.045);
  });

  bgSong.addEventListener("play", syncPlayerUI);
  bgSong.addEventListener("pause", syncPlayerUI);
  bgSong.addEventListener("loadedmetadata", () => {
    if (isFinite(bgSong.duration)) {
      songDuration.textContent = formatTime(bgSong.duration);
    }
  });
  bgSong.addEventListener("timeupdate", () => {
    if (isSeeking || !isFinite(bgSong.duration) || bgSong.duration <= 0) return;
    const pct = (bgSong.currentTime / bgSong.duration) * 100;
    songSeek.value = String(pct);
    updateSeekVisual(pct);
    songCurrentTime.textContent = formatTime(bgSong.currentTime);
    songDuration.textContent = formatTime(bgSong.duration);
  });

  /* ==================== SPOTIFY FIRST PAGE ==================== */
  spotifyPlayBtn.addEventListener("click", () => {
    haptic(18);
    if (bgSong.paused) {
      if (isMuted) {
        isMuted = false;
        updateSoundUI();
      }
      startSong();
    } else {
      bgSong.pause();
      syncPlayerUI();
    }
  });

  restartSongBtn.addEventListener("click", () => {
    haptic(12);
    bgSong.currentTime = 0;
    updateSeekVisual(0);
    songSeek.value = "0";
    songCurrentTime.textContent = "0:00";
    if (bgSong.paused) startSong();
  });

  skipToLetterBtn.addEventListener("click", () => {
    haptic(12);
    document.getElementById("sec-letter").scrollIntoView({ behavior: "smooth" });
  });

  songSeek.addEventListener("input", () => {
    isSeeking = true;
    const pct = Number(songSeek.value);
    updateSeekVisual(pct);
    if (isFinite(bgSong.duration) && bgSong.duration > 0) {
      songCurrentTime.textContent = formatTime((pct / 100) * bgSong.duration);
    }
  });

  songSeek.addEventListener("change", () => {
    if (isFinite(bgSong.duration) && bgSong.duration > 0) {
      bgSong.currentTime = (Number(songSeek.value) / 100) * bgSong.duration;
    }
    isSeeking = false;
  });

  spotifyLikeBtn.addEventListener("click", () => {
    const liked = spotifyLikeBtn.classList.toggle("liked");
    haptic(15);
    if (liked) {
      playChime(783.99, 0.18, 0.045);
      const r = spotifyLikeBtn.getBoundingClientRect();
      const s = appShell.getBoundingClientRect();
      spawnPetal(r.top - s.top, r.left - s.left);
    }
  });

  gsap.to(scrollDownPill, {
    y: 4,
    duration: 1.1,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });

  scrollDownPill.addEventListener("click", () => {
    haptic(10);
    document.getElementById("sec-letter").scrollIntoView({ behavior: "smooth" });
  });

  /* ==================== AMBIENT PETALS & PAW TRAILS ==================== */
  function createPetalSVG(color) {
    return `<svg viewBox="0 0 20 24" width="100%" height="100%">
      <path d="M10 1C15 5 18 11 16 17C14 21 10 23 10 23C10 23 6 21 4 17C2 11 5 5 10 1Z" fill="${color}"/>
    </svg>`;
  }

  const PETAL_COLORS = ["#f4bac8", "#e88da3", "#fbd7e0", "#c94c6d", "#f9e3e8"];

  function spawnPetal(startY = -28, burstX = null) {
    const el = document.createElement("div");
    el.className = "falling-petal";
    const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
    el.innerHTML = createPetalSVG(color);

    const w = appShell.clientWidth || 360;
    const h = appShell.clientHeight || 640;
    const x = burstX !== null ? burstX : Math.random() * w;
    const scale = 0.65 + Math.random() * 0.65;
    el.style.left = `${x}px`;
    el.style.top = `${startY}px`;
    el.style.transform = `scale(${scale})`;
    petalLayer.appendChild(el);

    const drift = (Math.random() - 0.5) * 90;
    const duration = 5.5 + Math.random() * 4.5;
    gsap.to(el, {
      y: h - startY + 40,
      x: drift,
      rotation: (Math.random() - 0.5) * 320,
      opacity: 0.15 + Math.random() * 0.5,
      duration,
      ease: "sine.inOut",
      onComplete: () => el.remove()
    });
  }

  function startAmbientPetals() {
    for (let i = 0; i < 6; i++) {
      spawnPetal(Math.random() * 400);
    }
    setInterval(() => {
      if (petalLayer.childElementCount < 16) {
        spawnPetal(-24);
      }
    }, 950);
  }

  function spawnPaw(x, y, angleDeg = 0) {
    const paw = document.createElement("div");
    paw.className = "paw-print";
    paw.style.left = `${x - 10}px`;
    paw.style.top = `${y - 10}px`;
    paw.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="rgba(178, 51, 85, 0.34)">
      <ellipse cx="12" cy="15.5" rx="4.4" ry="3.8"/>
      <circle cx="6.5" cy="10" r="1.9"/>
      <circle cx="10.2" cy="7.5" r="1.9"/>
      <circle cx="14.2" cy="7.5" r="1.9"/>
      <circle cx="17.6" cy="10" r="1.9"/>
    </svg>`;
    pawLayer.appendChild(paw);

    gsap.fromTo(
      paw,
      { scale: 0.65, rotation: angleDeg, opacity: 0.85 },
      {
        scale: 1.05,
        opacity: 0,
        duration: 1.25,
        ease: "power1.out",
        onComplete: () => paw.remove()
      }
    );
  }

  appShell.addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - lastPawTime < 110) return;
    const rect = appShell.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - lastPawX;
    const dy = y - lastPawY;
    if (dx * dx + dy * dy < 1600) return;
    lastPawTime = now;
    lastPawX = x;
    lastPawY = y;
    pawSide *= -1;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    spawnPaw(x + pawSide * 5, y, isFinite(angle) ? angle : 0);
  });

  /* ==================== SCROLL HUD TRACKING ==================== */
  const STORY_SECTIONS = [
    { id: "sec-spotify", label: "Song" },
    { id: "sec-letter", label: "Letter" },
    { id: "sec-question", label: "Answer" },
    { id: "sec-games", label: "Games" }
  ];

  storyScroll.addEventListener("scroll", () => {
    if (inGameMode) return;
    const scrollTop = storyScroll.scrollTop;
    const viewH = storyScroll.clientHeight || 640;
    const idx = Math.max(0, Math.min(STORY_SECTIONS.length - 1, Math.round(scrollTop / viewH)));
    hudChapter.textContent = STORY_SECTIONS[idx].label;
  });

  /* ==================== SECTION 2: SEALED ENVELOPE ==================== */
  gsap.to(waxSeal, {
    scale: 1.07,
    duration: 1.1,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });

  openEnvelopeBtn.addEventListener("click", () => {
    if (envelopeOpened) return;
    envelopeOpened = true;
    haptic([20, 30, 35]);
    if (bgSong.paused && !isMuted) {
      startSong();
    }
    playWinChord();

    const tl = gsap.timeline();
    tl.to(waxSeal, { scale: 1.25, opacity: 0, duration: 0.25, ease: "back.in(1.6)" })
      .to(envelopeFlap, { rotateX: 175, duration: 0.45, ease: "power2.inOut" }, "-=0.08")
      .to(envelopeHint, { opacity: 0, height: 0, margin: 0, padding: 0, duration: 0.25 }, "-=0.2");

    for (let i = 0; i < 7; i++) {
      setTimeout(() => spawnPetal(180 + Math.random() * 80, 100 + Math.random() * 160), i * 55);
    }

    setTimeout(() => {
      openEnvelopeBtn.style.display = "none";
      envelopeHint.style.display = "none";
      openedLetterCard.classList.add("visible");
      gsap.fromTo(
        openedLetterCard,
        { scale: 0.88, opacity: 0, y: 16 },
        { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.6)" }
      );
    }, 520);
  });

  scrollToQuestionBtn.addEventListener("click", () => {
    haptic(12);
    document.getElementById("sec-question").scrollIntoView({ behavior: "smooth" });
  });

  /* ==================== SECTION 3: QUESTION & TELEPORTING NO ==================== */
  const DODGE_NOTES = [
    "Hehe, too quick! 🐾",
    "That button is shy~",
    "Wait, try the pink one ♡",
    "Even the kitty says Yes!",
    "No is hiding in the garden 🌷"
  ];
  let dodgeCount = 0;

  function teleportNoButton(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const pgW = choicePlayground.clientWidth;
    const pgH = choicePlayground.clientHeight;
    const noW = noBtn.offsetWidth || 96;
    const noH = noBtn.offsetHeight || 44;
    const margin = 8;

    const maxX = Math.max(margin, pgW - noW - margin);
    const maxY = Math.max(margin, pgH - noH - margin);

    const pgRect = choicePlayground.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();
    const noRect = noBtn.getBoundingClientRect();
    const curX = noRect.left - pgRect.left;
    const curY = noRect.top - pgRect.top;

    const shellRect = appShell.getBoundingClientRect();
    spawnPaw(
      noRect.left - shellRect.left + noW / 2,
      noRect.top - shellRect.top + noH / 2,
      (Math.random() - 0.5) * 40
    );

    const yesLeft = yesRect.left - pgRect.left - 8;
    const yesRight = yesRect.right - pgRect.left + 8;
    const yesTop = yesRect.top - pgRect.top - 8;
    const yesBottom = yesRect.bottom - pgRect.top + 8;

    let nextX = maxX;
    let nextY = maxY;

    for (let attempt = 0; attempt < 40; attempt++) {
      const candX = margin + Math.random() * (maxX - margin);
      const candY = margin + Math.random() * (maxY - margin);
      const overlapsYes =
        candX < yesRight &&
        candX + noW > yesLeft &&
        candY < yesBottom &&
        candY + noH > yesTop;
      const dist = Math.hypot(candX - curX, candY - curY);

      if (!overlapsYes && dist > 62) {
        nextX = candX;
        nextY = candY;
        break;
      }
      if (!overlapsYes) {
        nextX = candX;
        nextY = candY;
      }
    }

    nextX = Math.max(margin, Math.min(maxX, nextX));
    nextY = Math.max(margin, Math.min(maxY, nextY));

    noBtn.classList.add("teleported");
    noBtn.style.left = `${Math.round(nextX)}px`;
    noBtn.style.top = `${Math.round(nextY)}px`;

    dodgeNote.textContent = DODGE_NOTES[dodgeCount % DODGE_NOTES.length];
    dodgeCount += 1;
    haptic(12);
    playChime(740, 0.1, 0.03);
  }

  noBtn.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") teleportNoButton(e);
  });
  noBtn.addEventListener("pointerdown", teleportNoButton);
  noBtn.addEventListener("click", teleportNoButton);

  function triggerCelebrationConfetti() {
    if (typeof window.confetti !== "function") return;
    const colors = ["#b23355", "#f7d2dc", "#fff9f2", "#86a082", "#d6a96b"];
    window.confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 }, colors });
    setTimeout(() => {
      window.confetti({ particleCount: 45, angle: 60, spread: 58, origin: { x: 0.1, y: 0.65 }, colors });
      window.confetti({ particleCount: 45, angle: 120, spread: 58, origin: { x: 0.9, y: 0.65 }, colors });
    }, 260);
  }

  yesBtn.addEventListener("click", () => {
    haptic([40, 40, 80, 40, 120]);
    playWinChord();
    if (bgSong.paused && !isMuted) startSong();
    triggerCelebrationConfetti();
    for (let i = 0; i < 12; i++) {
      setTimeout(() => spawnPetal(-20, Math.random() * (appShell.clientWidth || 360)), i * 85);
    }

    questionCard.style.display = "none";
    yesBloomBanner.classList.add("visible");
    gsap.fromTo(
      yesBloomBanner,
      { scale: 0.86, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.55, ease: "back.out(1.7)" }
    );
    gsap.fromTo(
      yesBloomBanner.querySelectorAll(".mini-bloom"),
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.5, stagger: 0.12, delay: 0.15, ease: "back.out(2)" }
    );
  });

  /* ==================== ENTERING & NAVIGATING GAMES ==================== */
  function fillHeart(index) {
    const heart = document.querySelector(`.progress-heart[data-heart="${index}"]`);
    if (!heart) return;
    heart.classList.add("filled");
    gsap.fromTo(heart, { scale: 0.7 }, {
      scale: 1.2,
      duration: 0.45,
      ease: "back.out(2.2)",
      onComplete: () => gsap.to(heart, { scale: 1.08, duration: 0.2 })
    });
  }

  function resetHearts() {
    document.querySelectorAll(".progress-heart").forEach((h) => h.classList.remove("filled"));
  }

  const CHAPTER_LABELS = {
    "screen-level1": "I / III",
    "screen-level2": "II / III",
    "screen-level3": "III / III",
    "screen-finale": "Ours ♡"
  };

  function goToGameScreen(nextId, onEntered) {
    stopLevel1();
    stopLevel3();

    const prevEl = document.getElementById(currentScreenId);
    const nextEl = document.getElementById(nextId);
    currentScreenId = nextId;
    hudChapter.textContent = CHAPTER_LABELS[nextId] || "";

    if (prevEl && prevEl !== nextEl) {
      gsap.to(prevEl, {
        opacity: 0,
        y: -14,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          prevEl.classList.remove("active");
          gsap.set(prevEl, { clearProps: "transform" });
        }
      });
    }

    nextEl.classList.add("active");
    gsap.fromTo(
      nextEl,
      { opacity: 0, y: 18 },
      {
        opacity: 1,
        y: 0,
        duration: 0.42,
        delay: prevEl && prevEl !== nextEl ? 0.14 : 0,
        ease: "power2.out",
        onComplete: () => {
          gsap.set(nextEl, { clearProps: "transform" });
          if (onEntered) onEntered();
        }
      }
    );
  }

  function enterGamesArcade() {
    haptic(18);
    if (bgSong.paused && !isMuted) startSong();
    inGameMode = true;
    resetHearts();
    storyScroll.classList.remove("active");
    gameScreens.classList.add("active");
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    currentScreenId = "screen-level1";
    goToGameScreen("screen-level1", startLevel1);
  }

  yesToGamesBtn.addEventListener("click", enterGamesArcade);
  launchGamesBtn.addEventListener("click", enterGamesArcade);

  function showReveal(unlockedCount, badgeSrc, nextScreenId, onContinue) {
    fillHeart(unlockedCount);
    playWinChord();
    haptic([25, 35, 45]);

    revealBadgeImg.src = badgeSrc;
    revealTitle.textContent = unlockedCount === 3 ? "All 3 Hearts Collected ♡" : `Heart ${unlockedCount} of 3`;
    poemStack.innerHTML = "";
    for (let i = 0; i < unlockedCount; i++) {
      const p = document.createElement("p");
      p.className = i === unlockedCount - 1 ? "poem-line fresh" : "poem-line";
      p.textContent = POEM_LINES[i];
      poemStack.appendChild(p);
    }

    revealNextBtn.textContent = unlockedCount === 3 ? "Open Grand Finale →" : "Next Game →";
    revealOverlay.classList.add("active");

    gsap.fromTo(revealOverlay, { opacity: 0 }, { opacity: 1, duration: 0.28 });
    gsap.fromTo(revealCard, { scale: 0.86, y: 20 }, { scale: 1, y: 0, duration: 0.42, ease: "back.out(1.7)" });

    revealNextBtn.onclick = () => {
      haptic(15);
      playChime(659.25, 0.15, 0.04);
      gsap.to(revealOverlay, {
        opacity: 0,
        duration: 0.22,
        onComplete: () => {
          revealOverlay.classList.remove("active");
          goToGameScreen(nextScreenId, onContinue);
        }
      });
    };
  }

  /* ==================== LEVEL 1: CATCH 10 ROSES ==================== */
  const catchArena = document.getElementById("catchArena");
  const catcherCat = document.getElementById("catcherCat");
  const roseCountText = document.getElementById("roseCountText");
  const roseMeterFill = document.getElementById("roseMeterFill");
  const dragGuide = document.getElementById("dragGuide");

  const TARGET_ROSES = 10;
  let caughtRoses = 0;
  let level1Active = false;
  let level1Completed = false;
  let catX = 120;
  let catTargetX = 120;
  let lastCatPawX = 120;
  let activeRoses = [];
  let roseSpawnTimer = null;
  let level1Raf = null;
  let lastFrameTime = 0;
  let isDraggingCat = false;

  function setCatPosition(x) {
    const arenaW = catchArena.clientWidth || 328;
    const catW = catcherCat.offsetWidth || 96;
    catTargetX = Math.max(4, Math.min(arenaW - catW - 4, x));
  }

  function moveCatFromClientX(clientX) {
    const rect = catchArena.getBoundingClientRect();
    const catW = catcherCat.offsetWidth || 96;
    setCatPosition(clientX - rect.left - catW / 2);
  }

  catchArena.addEventListener("pointerdown", (e) => {
    if (!level1Active) return;
    isDraggingCat = true;
    dragGuide.style.opacity = "0";
    try { catchArena.setPointerCapture(e.pointerId); } catch (_) {}
    moveCatFromClientX(e.clientX);
  });

  catchArena.addEventListener("pointermove", (e) => {
    if (!level1Active) return;
    if (isDraggingCat || e.pointerType === "mouse") {
      moveCatFromClientX(e.clientX);
    }
  });

  catchArena.addEventListener("pointerup", () => {
    isDraggingCat = false;
  });

  window.addEventListener("keydown", (e) => {
    if (!level1Active) return;
    if (e.key === "ArrowLeft") setCatPosition(catTargetX - 28);
    if (e.key === "ArrowRight") setCatPosition(catTargetX + 28);
  });

  function spawnFallingRose() {
    if (!level1Active || level1Completed) return;
    const arenaW = catchArena.clientWidth || 328;
    const size = 50;
    const el = document.createElement("div");
    el.className = "falling-rose";
    el.innerHTML = `<img src="assets/rose-flower.png" alt="Rose">`;
    const x = 14 + Math.random() * Math.max(40, arenaW - size - 28);
    el.style.transform = `translate3d(${x}px, -54px, 0)`;
    catchArena.appendChild(el);

    activeRoses.push({
      el,
      baseX: x,
      x,
      y: -54,
      speed: 96 + Math.random() * 44,
      swayAmp: 12 + Math.random() * 14,
      swayFreq: 1.8 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      rot: (Math.random() - 0.5) * 28
    });
  }

  function showCatchPop(x, y) {
    const pop = document.createElement("div");
    pop.className = "catch-pop";
    pop.textContent = "+1 ♡";
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    catchArena.appendChild(pop);
    gsap.fromTo(
      pop,
      { y: 0, scale: 0.7, opacity: 1 },
      { y: -34, scale: 1.2, opacity: 0, duration: 0.65, ease: "power2.out", onComplete: () => pop.remove() }
    );
  }

  function updateRoseUI() {
    roseCountText.textContent = `${caughtRoses} / ${TARGET_ROSES}`;
    roseMeterFill.style.width = `${(caughtRoses / TARGET_ROSES) * 100}%`;
  }

  function level1Loop(ts) {
    if (!level1Active) return;
    if (!lastFrameTime) lastFrameTime = ts;
    const dt = Math.min(0.05, (ts - lastFrameTime) / 1000);
    lastFrameTime = ts;

    const diff = catTargetX - catX;
    catX += diff * Math.min(1, dt * 16);
    const tilt = Math.max(-9, Math.min(9, diff * 0.28));
    catcherCat.style.transform = `translate3d(${catX}px, 0, 0) rotate(${tilt}deg)`;

    if (Math.abs(catX - lastCatPawX) > 38) {
      lastCatPawX = catX;
      const arenaRect = catchArena.getBoundingClientRect();
      const shellRect = appShell.getBoundingClientRect();
      const px = arenaRect.left - shellRect.left + catX + 46;
      const py = arenaRect.bottom - shellRect.top - 22;
      spawnPaw(px, py, diff > 0 ? 75 : -75);
    }

    const arenaH = catchArena.clientHeight || 420;
    const catW = catcherCat.offsetWidth || 96;
    const catH = catcherCat.offsetHeight || 102;
    const catTop = arenaH - 24 - catH;
    const catchLeft = catX + 10;
    const catchRight = catX + catW - 4;
    const catchTop = catTop + 4;
    const catchBottom = arenaH - 20;

    for (let i = activeRoses.length - 1; i >= 0; i--) {
      const r = activeRoses[i];
      r.y += r.speed * dt;
      r.phase += r.swayFreq * dt;
      r.x = r.baseX + Math.sin(r.phase) * r.swayAmp;
      r.el.style.transform = `translate3d(${r.x}px, ${r.y}px, 0) rotate(${r.rot + Math.sin(r.phase) * 10}deg)`;

      const rx = r.x + 25;
      const ry = r.y + 25;
      if (!level1Completed && rx >= catchLeft && rx <= catchRight && ry >= catchTop && ry <= catchBottom) {
        r.el.remove();
        activeRoses.splice(i, 1);
        caughtRoses += 1;
        updateRoseUI();
        showCatchPop(r.x + 8, r.y);
        haptic(16);
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
        playChime(notes[caughtRoses % notes.length], 0.18, 0.05);
        gsap.fromTo(catcherCat, { scale: 1.09 }, { scale: 1, duration: 0.28, ease: "back.out(2)" });

        if (caughtRoses >= TARGET_ROSES) {
          level1Completed = true;
          stopLevel1();
          setTimeout(() => {
            showReveal(1, "assets/rose-flower.png", "screen-level2", startLevel2);
          }, 360);
          return;
        }
        continue;
      }

      if (r.y > arenaH + 30) {
        r.el.remove();
        activeRoses.splice(i, 1);
      }
    }

    level1Raf = requestAnimationFrame(level1Loop);
  }

  function startLevel1() {
    stopLevel1();
    caughtRoses = 0;
    level1Completed = false;
    level1Active = true;
    dragGuide.style.opacity = "1";
    updateRoseUI();

    const arenaW = catchArena.clientWidth || 328;
    const catW = catcherCat.offsetWidth || 96;
    catX = (arenaW - catW) / 2;
    catTargetX = catX;
    lastCatPawX = catX;
    catcherCat.style.transform = `translate3d(${catX}px, 0, 0)`;

    spawnFallingRose();
    roseSpawnTimer = setInterval(spawnFallingRose, 820);
    lastFrameTime = 0;
    level1Raf = requestAnimationFrame(level1Loop);
  }

  function stopLevel1() {
    level1Active = false;
    isDraggingCat = false;
    if (roseSpawnTimer) {
      clearInterval(roseSpawnTimer);
      roseSpawnTimer = null;
    }
    if (level1Raf) {
      cancelAnimationFrame(level1Raf);
      level1Raf = null;
    }
    activeRoses.forEach((r) => r.el.remove());
    activeRoses = [];
  }

  /* ==================== LEVEL 2: MEMORY MATCH ==================== */
  const memoryGrid = document.getElementById("memoryGrid");
  const pairCountText = document.getElementById("pairCountText");
  const pairMeterFill = document.getElementById("pairMeterFill");

  const CARD_TYPES = [
    { id: "catcher", label: "Kitty", img: "assets/cat-catcher.png", round: false },
    { id: "peeking", label: "Shy Cat", img: "assets/cat-peeking.png", round: false },
    { id: "lily", label: "White Lily", img: "assets/white-lily.png", round: false },
    { id: "rose", label: "Red Rose", img: "assets/rose-flower.png", round: false },
    { id: "bush", label: "Bloom", img: "assets/garden-bush.png", round: false },
    { id: "cuddle", label: "Cuddle", img: "assets/cats-cuddle.jpg", round: true }
  ];

  let flippedCards = [];
  let matchedPairs = 0;
  let lockBoard = false;

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function updatePairUI() {
    pairCountText.textContent = `${matchedPairs} / ${CARD_TYPES.length} Pairs`;
    pairMeterFill.style.width = `${(matchedPairs / CARD_TYPES.length) * 100}%`;
  }

  function startLevel2() {
    flippedCards = [];
    matchedPairs = 0;
    lockBoard = false;
    updatePairUI();
    memoryGrid.innerHTML = "";

    const deck = shuffle([...CARD_TYPES, ...CARD_TYPES]);
    deck.forEach((card, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "memory-card";
      btn.dataset.cardId = card.id;
      btn.setAttribute("aria-label", `Garden card ${idx + 1}`);
      btn.innerHTML = `
        <div class="memory-card-inner">
          <div class="memory-face memory-back">
            <div class="memory-back-emblem">♡</div>
          </div>
          <div class="memory-face memory-front">
            <img src="${card.img}" alt="${card.label}" class="${card.round ? "round-art" : ""}">
            <span class="memory-label">${card.label}</span>
          </div>
        </div>
      `;

      btn.addEventListener("click", () => handleCardFlip(btn));
      memoryGrid.appendChild(btn);
    });

    gsap.fromTo(
      memoryGrid.children,
      { scale: 0.85, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.35, stagger: 0.03, ease: "back.out(1.4)" }
    );
  }

  function handleCardFlip(cardEl) {
    if (lockBoard || cardEl.classList.contains("flipped") || cardEl.classList.contains("matched")) {
      return;
    }

    cardEl.classList.add("flipped");
    flippedCards.push(cardEl);
    haptic(10);
    playChime(587.33, 0.12, 0.035);

    if (flippedCards.length < 2) return;

    const [first, second] = flippedCards;
    const isMatch = first.dataset.cardId === second.dataset.cardId;

    if (isMatch) {
      first.classList.add("matched");
      second.classList.add("matched");
      flippedCards = [];
      matchedPairs += 1;
      updatePairUI();
      haptic([16, 24, 24]);
      playChime(783.99, 0.24, 0.055);
      gsap.fromTo([first, second], { scale: 1.08 }, { scale: 1, duration: 0.32, ease: "back.out(2)" });

      if (matchedPairs === CARD_TYPES.length) {
        setTimeout(() => {
          showReveal(2, "assets/white-lily.png", "screen-level3", startLevel3);
        }, 480);
      }
    } else {
      lockBoard = true;
      setTimeout(() => {
        first.classList.remove("flipped");
        second.classList.remove("flipped");
        flippedCards = [];
        lockBoard = false;
      }, 650);
    }
  }

  /* ==================== LEVEL 3: PEEKING CAT (5 TAPS) ==================== */
  const bushSpots = Array.from(document.querySelectorAll(".bush-spot"));
  const peekCountText = document.getElementById("peekCountText");
  const peekMeterFill = document.getElementById("peekMeterFill");
  const meadowToast = document.getElementById("meadowToast");

  const TARGET_PEEKS = 5;
  let peekCount = 0;
  let level3Active = false;
  let activeBushIndex = -1;
  let peekTimer = null;
  let peekCooldown = false;

  function updatePeekUI() {
    peekCountText.textContent = `${peekCount} / ${TARGET_PEEKS} Boops`;
    peekMeterFill.style.width = `${(peekCount / TARGET_PEEKS) * 100}%`;
  }

  function clearAllBushes() {
    bushSpots.forEach((spot) => spot.classList.remove("peeking"));
  }

  function scheduleNextPeek(delayMs = 340) {
    if (!level3Active) return;
    if (peekTimer) clearTimeout(peekTimer);
    peekTimer = setTimeout(() => {
      if (!level3Active) return;
      clearAllBushes();
      let nextIdx = Math.floor(Math.random() * bushSpots.length);
      if (nextIdx === activeBushIndex) {
        nextIdx = (nextIdx + 1 + Math.floor(Math.random() * 2)) % bushSpots.length;
      }
      activeBushIndex = nextIdx;
      peekCooldown = false;
      const spot = bushSpots[nextIdx];
      spot.classList.add("peeking");

      peekTimer = setTimeout(() => {
        if (!level3Active || peekCooldown) return;
        spot.classList.remove("peeking");
        scheduleNextPeek(340);
      }, 2600);
    }, delayMs);
  }

  bushSpots.forEach((spot) => {
    const btn = spot.querySelector(".peek-cat-btn");
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!level3Active || peekCooldown || !spot.classList.contains("peeking")) return;
      peekCooldown = true;
      if (peekTimer) clearTimeout(peekTimer);

      peekCount += 1;
      updatePeekUI();
      haptic(22);
      const notes = [587.33, 659.25, 783.99, 880.0, 1046.5];
      playChime(notes[Math.min(notes.length - 1, peekCount - 1)], 0.24, 0.055);

      meadowToast.textContent = peekCount === TARGET_PEEKS ? "You found me! ♡" : `Boop! (${peekCount}/${TARGET_PEEKS}) ♡`;
      gsap.killTweensOf(meadowToast);
      gsap.fromTo(meadowToast, { opacity: 0, y: 8 }, {
        opacity: 1,
        y: 0,
        duration: 0.22,
        onComplete: () => gsap.to(meadowToast, { opacity: 0, delay: 0.65, duration: 0.25 })
      });

      const rect = spot.getBoundingClientRect();
      const shellRect = appShell.getBoundingClientRect();
      spawnPetal(rect.top - shellRect.top + 30, rect.left - shellRect.left + rect.width / 2);

      spot.classList.remove("peeking");

      if (peekCount >= TARGET_PEEKS) {
        stopLevel3();
        setTimeout(() => {
          showReveal(3, "assets/cat-peeking.png", "screen-finale", initFinaleScreen);
        }, 380);
      } else {
        scheduleNextPeek(380);
      }
    });
  });

  function startLevel3() {
    stopLevel3();
    peekCount = 0;
    activeBushIndex = -1;
    level3Active = true;
    updatePeekUI();
    scheduleNextPeek(240);
  }

  function stopLevel3() {
    level3Active = false;
    if (peekTimer) {
      clearTimeout(peekTimer);
      peekTimer = null;
    }
    clearAllBushes();
  }

  /* ==================== GRAND FINALE & RESET ==================== */
  const cuddleMedallion = document.getElementById("cuddleMedallion");
  const bloomFlowers = document.querySelectorAll(".bloom-flower");
  const replayBtn = document.getElementById("replayBtn");

  function initFinaleScreen() {
    triggerCelebrationConfetti();
    for (let i = 0; i < 14; i++) {
      setTimeout(() => spawnPetal(-20, Math.random() * (appShell.clientWidth || 360)), i * 85);
    }
    gsap.fromTo(
      cuddleMedallion,
      { scale: 0.65, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.7)" }
    );
    gsap.fromTo(
      bloomFlowers,
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.52, stagger: 0.1, delay: 0.15, ease: "back.out(2.2)" }
    );
  }

  replayBtn.addEventListener("click", () => {
    haptic(15);
    stopLevel1();
    stopLevel3();
    inGameMode = false;
    gameScreens.classList.remove("active");
    storyScroll.classList.add("active");
    storyScroll.scrollTo({ top: 0, behavior: "auto" });
    hudChapter.textContent = "Song";
  });

  startAmbientPetals();
})();
