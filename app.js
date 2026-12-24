/**
 * Cực Quang Đêm Đông & 15 Đèn Lồng Ước Nguyện → Phong Bì Thư Phát Sáng
 */
(() => {
  "use strict";

  const CONFIG = window.NOEL_CONFIG || {};
  const REQUIRED = Number(CONFIG.requiredLanterns) || 15;
  const music = new window.ChristmasMusic(CONFIG.musicUrl || "");

  const body = document.body;
  const canvas = document.getElementById("auroraCanvas");
  const ctx = canvas.getContext("2d");

  const topTitle = document.getElementById("topTitle");
  const skyHint = document.getElementById("skyHint");
  const envelopeStage = document.getElementById("envelopeStage");
  const openEnvelopeBtn = document.getElementById("openEnvelopeBtn");
  const lanternCounter = document.getElementById("lanternCounter");

  const letterOverlay = document.getElementById("letterOverlay");
  const letterCard = document.getElementById("letterCard");
  const letterTitle = document.getElementById("letterTitle");
  const letterContent = document.getElementById("letterContent");
  const letterStickerWrap = document.getElementById("letterStickerWrap");
  const letterSticker = document.getElementById("letterSticker");
  const letterCloseBtn = document.getElementById("letterCloseBtn");

  const musicPillBtn = document.getElementById("musicPillBtn");
  const musicPillLabel = document.getElementById("musicPillLabel");

  // State
  let phase = "sky"; // sky | letter
  let userPausedMusic = false;
  let releasedCount = 0;
  let envelopeUnlocked = false;
  let typeTimer = null;
  let closeTimer = null;
  let isTyping = false;
  const sentEvents = new Set();

  function getWebhookUrl() {
    const id = (CONFIG.discordWebhookId || "").trim();
    const token = (CONFIG.discordWebhookToken || "").trim();
    if (!id || !token) return "";
    return `https://discord.com/api/webhooks/${id}/${token}`;
  }

  function shouldNotify() {
    if (!getWebhookUrl()) return false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("silent") === "1") return false;
      const host = window.location.hostname;
      const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";
      if (isLocal && params.get("notify") !== "1") return false;
    } catch {
      return false;
    }
    const ua = navigator.userAgent || "";
    if (/bot|crawler|spider|facebookexternalhit|preview|headless/i.test(ua)) return false;
    return true;
  }

  function getDeviceLabel() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "iPhone/iOS";
    if (/Android/i.test(ua)) return "Android";
    return "Máy tính";
  }

  function formatVnTime() {
    try {
      return new Date().toLocaleTimeString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
    } catch {
      return new Date().toLocaleTimeString();
    }
  }

  function notifyMilestone(key, text) {
    if (!shouldNotify() || sentEvents.has(key)) return;
    sentEvents.add(key);
    const url = getWebhookUrl();
    const payload = `${text} — \`${formatVnTime()} · ${getDeviceLabel()}\``;
    try {
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "Đèn Trời Noel ✨",
          content: payload,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore silently
    }
  }

  // Metrics
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let animTime = 0;
  let lastMs = performance.now();

  // Scene Elements
  const stars = [];
  const snow = [];
  const lanterns = [];
  const sparks = [];
  const shootingStars = [];
  const pineTrees = [];
  let nextShootingStar = 3.5;

  function hydrate() {
    if (CONFIG.topTitle) topTitle.textContent = CONFIG.topTitle;
    if (CONFIG.skyHintStart) skyHint.textContent = CONFIG.skyHintStart;
    lanternCounter.textContent = `🏮 0 / ${REQUIRED} đèn`;

    const l = CONFIG.letter || {};
    if (l.title) letterTitle.textContent = l.title;
    if (l.closeButton) letterCloseBtn.textContent = l.closeButton;
    if (l.stickerUrl && letterSticker) letterSticker.src = l.stickerUrl;
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    buildPineHorizon();
  }

  function buildPineHorizon() {
    pineTrees.length = 0;
    const count = Math.ceil(vw / 24) + 4;
    for (let i = 0; i < count; i++) {
      pineTrees.push({
        x: (i / count) * vw + (Math.random() - 0.5) * 18,
        h: 34 + Math.random() * 58,
        w: 18 + Math.random() * 20,
      });
    }
  }

  function createLantern(x, y, scale, wishText = "", isSpecial = false) {
    return {
      x,
      y,
      scale,
      vy: wishText ? -(26 + Math.random() * 8) : -(15 + scale * 16 + Math.random() * 8),
      swayAmp: 7 + Math.random() * 12,
      swaySpeed: 0.6 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      flickerPhase: Math.random() * Math.PI * 2,
      wishText,
      isSpecial,
      alpha: 0.05,
    };
  }

  function initScene() {
    stars.length = 0;
    for (let i = 0; i < 140; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        r: 0.5 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.2,
      });
    }

    snow.length = 0;
    for (let i = 0; i < 75; i++) {
      snow.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.8,
        vy: 0.0003 + Math.random() * 0.00055,
        vx: -0.00018 + Math.random() * 0.00036,
        alpha: 0.22 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }

    lanterns.length = 0;
    for (let i = 0; i < 12; i++) {
      const sc = 0.3 + Math.random() * 0.38;
      const l = createLantern(
        vw * (0.08 + Math.random() * 0.84),
        vh * (0.14 + Math.random() * 0.72),
        sc,
        "",
        false
      );
      l.alpha = 0.82;
      lanterns.push(l);
    }
  }

  function spawnShootingStar() {
    const fromLeft = Math.random() < 0.55;
    const sx = fromLeft ? vw * (0.08 + Math.random() * 0.35) : vw * (0.58 + Math.random() * 0.34);
    const sy = vh * (0.05 + Math.random() * 0.18);
    const speed = 380 + Math.random() * 220;
    const angle = fromLeft ? (0.24 + Math.random() * 0.18) : (Math.PI - 0.24 - Math.random() * 0.18);
    shootingStars.push({
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 75 + Math.random() * 65,
      life: 1,
      decay: 0.95 + Math.random() * 0.35,
    });
  }

  function spawnWarmSparks(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 25 + Math.random() * 82;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        r: 1.1 + Math.random() * 2.1,
        life: 1,
        decay: 0.85 + Math.random() * 0.65,
      });
    }
  }

  function releaseUserLantern(x, y) {
    ensureAutoMusic();
    const wishes = CONFIG.lanternWishes || ["Luôn bình an nha ✨"];
    const text = wishes[releasedCount % wishes.length];
    releasedCount++;

    const clampedY = Math.max(vh * 0.22, Math.min(y, vh * 0.78));
    const lantern = createLantern(x, clampedY, 0.94 + Math.random() * 0.14, text, false);
    lanterns.push(lantern);
    if (lanterns.length > 44) {
      const idx = lanterns.findIndex((item) => !item.wishText);
      if (idx >= 0) lanterns.splice(idx, 1);
    }

    spawnWarmSparks(x, clampedY, 16);

    if (releasedCount === 1) {
      notifyMilestone("first_tap", "🏮 Đã bắt đầu chạm thả chiếc đèn lồng đầu tiên!");
    }

    if (!envelopeUnlocked) {
      const shown = Math.min(releasedCount, REQUIRED);
      lanternCounter.textContent = `🏮 ${shown} / ${REQUIRED} đèn`;

      if (releasedCount < REQUIRED) {
        const left = REQUIRED - releasedCount;
        skyHint.textContent = `Còn ${left} chiếc đèn nữa sẽ có một bất ngờ nhỏ hiện ra ✨`;
        music.playShootingStarPing();
      } else {
        // Đủ đúng 15 cái → Hiện phong bì thư phát sáng!
        envelopeUnlocked = true;
        lanternCounter.textContent = `🏮 ${REQUIRED} / ${REQUIRED} đèn ✨`;
        lanternCounter.classList.add("is-complete");
        skyHint.textContent =
          CONFIG.skyHintDone || "15 chiếc đèn trời đã tỏa sáng — mở phong bì thư dành riêng cho cậu nhé 💌";

        music.playWishBurst();
        spawnShootingStar();
        spawnWarmSparks(vw * 0.5, vh - 120, 42);
        envelopeStage.hidden = false;
        notifyMilestone("unlocked", "✨ Đã thả đủ 15 chiếc đèn lồng — phong bì thư đã hiện!");
      }
    } else {
      lanternCounter.textContent = `🏮 ${releasedCount} đèn ✨`;
      music.playShootingStarPing();
    }
  }

  function setMusicUi(playing) {
    musicPillBtn.classList.toggle("is-playing", playing);
    musicPillBtn.setAttribute("aria-pressed", String(playing));
    musicPillLabel.textContent = playing ? "Pause Music" : "Play Music";
  }

  function ensureAutoMusic() {
    if (!music.isPlaying && !userPausedMusic) {
      setMusicUi(music.start());
    }
  }

  // =========================================================================
  // RENDER: AURORA BOREALIS + SNOWY PINE RIDGE + GLOWING SKY LANTERNS
  // =========================================================================
  function render(nowMs) {
    const dt = Math.min(0.06, Math.max(0.008, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    animTime += dt;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Nền trời Bắc Cực
    const skyG = ctx.createLinearGradient(0, 0, 0, vh);
    skyG.addColorStop(0, "#040917");
    skyG.addColorStop(0.55, "#091830");
    skyG.addColorStop(0.84, "#0d223d");
    skyG.addColorStop(1, "#081426");
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, vw, vh);

    // 2. Ngôi sao lấp lánh & sao băng
    for (const s of stars) {
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(animTime * s.speed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x * vw, s.y * vh, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(236, 246, 255, ${tw * 0.78})`;
      ctx.fill();
    }

    if (animTime >= nextShootingStar) {
      spawnShootingStar();
      nextShootingStar = animTime + 7.0 + Math.random() * 5.0;
    }

    if (shootingStars.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const st = shootingStars[i];
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.life -= st.decay * dt;
        if (st.life <= 0) { shootingStars.splice(i, 1); continue; }
        const mag = Math.hypot(st.vx, st.vy) || 1;
        const tx = st.x - (st.vx / mag) * st.len * st.life;
        const ty = st.y - (st.vy / mag) * st.len * st.life;
        const sg = ctx.createLinearGradient(st.x, st.y, tx, ty);
        sg.addColorStop(0, `rgba(255, 252, 232, ${st.life})`);
        sg.addColorStop(0.4, `rgba(186, 244, 232, ${st.life * 0.55})`);
        sg.addColorStop(1, "rgba(186, 244, 232, 0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = 2.0 * st.life;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Dải cực quang mềm mịn
    drawAuroraRibbons();

    // 4. Đèn lồng giấy ấm áp
    lanterns.sort((a, b) => a.scale - b.scale);
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      l.alpha = Math.min(1, l.alpha + dt * 1.4);
      l.y += l.vy * dt;
      l.x += Math.sin(animTime * l.swaySpeed + l.phase) * l.swayAmp * dt;

      if (l.y < -90) {
        if (l.wishText) {
          lanterns.splice(i, 1);
          continue;
        } else {
          l.y = vh * 0.88 + Math.random() * 40;
          l.x = vw * (0.06 + Math.random() * 0.88);
        }
      }
      drawPaperLantern(l);
    }

    // 5. Dãy đồi tuyết & rừng thông đêm
    drawSnowyPineHorizon();

    // 6. Tuyết nhẹ & tia sáng vàng
    for (const f of snow) {
      f.y += f.vy * (dt * 60);
      f.x += (f.vx + Math.sin(animTime * 0.7 + f.phase) * 0.00018) * (dt * 60);
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(f.x * vw, f.y * vh, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 248, 255, ${f.alpha})`;
      ctx.fill();
    }

    if (sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= sp.decay * dt;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(255, 224, 134, ${sp.life})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  function drawAuroraRibbons() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.filter = "blur(18px)";

    const ribbons = [
      { baseY: vh * 0.25, amp: vh * 0.055, freq: 0.0032, speed: 0.42, height: vh * 0.25, cTop: "56, 189, 248", cMid: "52, 211, 153", alpha: 0.34 },
      { baseY: vh * 0.31, amp: vh * 0.065, freq: 0.0025, speed: -0.32, height: vh * 0.23, cTop: "192, 132, 252", cMid: "74, 222, 180", alpha: 0.28 },
      { baseY: vh * 0.20, amp: vh * 0.045, freq: 0.0041, speed: 0.55, height: vh * 0.19, cTop: "244, 154, 198", cMid: "253, 216, 138", alpha: 0.20 },
    ];

    const segs = 48;
    for (const r of ribbons) {
      const topPts = [];
      const botPts = [];
      for (let i = 0; i <= segs; i++) {
        const x = (i / segs) * vw;
        const wave =
          Math.sin(x * r.freq + animTime * r.speed) * r.amp +
          Math.cos(x * r.freq * 1.9 - animTime * r.speed * 0.7) * (r.amp * 0.42);
        const yCenter = r.baseY + wave;
        const h = r.height * (0.72 + 0.28 * Math.sin(x * 0.0055 + animTime * 0.85));
        topPts.push({ x, y: yCenter - h * 0.55 });
        botPts.push({ x, y: yCenter + h * 0.45 });
      }

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, r.baseY - r.height, 0, r.baseY + r.height);
      grad.addColorStop(0, `rgba(${r.cTop}, 0)`);
      grad.addColorStop(0.32, `rgba(${r.cTop}, ${r.alpha * 0.72})`);
      grad.addColorStop(0.68, `rgba(${r.cMid}, ${r.alpha})`);
      grad.addColorStop(1, `rgba(${r.cMid}, 0)`);

      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.filter = "none";
    ctx.restore();
  }

  function drawPaperLantern(l) {
    const w = 24 * l.scale;
    const h = 32 * l.scale;
    const flicker = 0.88 + 0.12 * Math.sin(animTime * 7.5 + l.flickerPhase);

    ctx.save();
    ctx.translate(l.x, l.y);

    ctx.globalCompositeOperation = "lighter";
    const glowR = w * 2.4 * flicker;
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
    halo.addColorStop(0, `rgba(255, 224, 134, ${0.46 * l.alpha * flicker})`);
    halo.addColorStop(0.45, `rgba(244, 146, 52, ${0.18 * l.alpha})`);
    halo.addColorStop(1, "rgba(244, 146, 52, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, h * 0.5);
    ctx.quadraticCurveTo(-w * 0.62, -h * 0.08, -w * 0.38, -h * 0.48);
    ctx.quadraticCurveTo(0, -h * 0.58, w * 0.38, -h * 0.48);
    ctx.quadraticCurveTo(w * 0.62, -h * 0.08, w * 0.34, h * 0.5);
    ctx.closePath();

    const bodyG = ctx.createRadialGradient(0, h * 0.2, 1, 0, -h * 0.1, h * 0.72);
    bodyG.addColorStop(0, `rgba(255, 250, 214, ${0.98 * l.alpha})`);
    bodyG.addColorStop(0.42, `rgba(255, 192, 86, ${0.92 * l.alpha})`);
    bodyG.addColorStop(0.85, `rgba(218, 98, 42, ${0.88 * l.alpha})`);
    bodyG.addColorStop(1, `rgba(148, 48, 28, ${0.85 * l.alpha})`);
    ctx.fillStyle = bodyG;
    ctx.fill();

    ctx.fillStyle = `rgba(255, 248, 216, ${0.95 * l.alpha * flicker})`;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.44, w * 0.2, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Vẽ chữ chúc theo đèn an toàn trong mép màn hình (không bị cắt chữ trên điện thoại)
    if (l.wishText) {
      const fade = Math.max(0, Math.min(1, (l.y - vh * 0.05) / (vh * 0.22))) * l.alpha;
      if (fade > 0.04) {
        ctx.save();
        ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = "center";
        const tw = ctx.measureText(l.wishText).width;
        const pad = tw / 2 + 16;
        const safeX = Math.max(pad, Math.min(vw - pad, l.x));
        const textY = l.y + h * 0.5 + 20;

        ctx.fillStyle = `rgba(255, 248, 224, ${fade * 0.96})`;
        ctx.shadowColor = "rgba(255, 178, 72, 0.95)";
        ctx.shadowBlur = 12;
        ctx.fillText(l.wishText, safeX, textY);
        ctx.restore();
      }
    }
  }

  function drawSnowyPineHorizon() {
    const horizonY = vh - 58;

    ctx.beginPath();
    ctx.moveTo(0, horizonY + 14);
    ctx.quadraticCurveTo(vw * 0.25, horizonY - 26, vw * 0.52, horizonY + 4);
    ctx.quadraticCurveTo(vw * 0.78, horizonY - 30, vw, horizonY + 8);
    ctx.lineTo(vw, vh);
    ctx.lineTo(0, vh);
    ctx.closePath();
    const hillG = ctx.createLinearGradient(0, horizonY - 25, 0, vh);
    hillG.addColorStop(0, "#10243f");
    hillG.addColorStop(1, "#071122");
    ctx.fillStyle = hillG;
    ctx.fill();

    ctx.fillStyle = "#06101f";
    for (const tr of pineTrees) {
      const base = vh - 26;
      ctx.beginPath();
      ctx.moveTo(tr.x, base - tr.h);
      ctx.lineTo(tr.x - tr.w * 0.55, base);
      ctx.lineTo(tr.x + tr.w * 0.55, base);
      ctx.closePath();
      ctx.fill();
    }

    const snowG = ctx.createLinearGradient(0, vh - 36, 0, vh);
    snowG.addColorStop(0, "rgba(18, 36, 62, 0.92)");
    snowG.addColorStop(1, "rgba(10, 20, 38, 0.98)");
    ctx.fillStyle = snowG;
    ctx.fillRect(0, vh - 32, vw, 34);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sheen = ctx.createRadialGradient(vw * 0.5, vh - 12, 10, vw * 0.5, vh - 12, vw * 0.45);
    sheen.addColorStop(0, "rgba(82, 224, 186, 0.14)");
    sheen.addColorStop(0.55, "rgba(255, 198, 106, 0.08)");
    sheen.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, vh - 36, vw, 38);
    ctx.restore();
  }

  // =========================================================================
  // MỞ PHONG BÌ → BỨC THƯ CHẠY CHỮ TỪNG KÝ TỰ PHÁT SÁNG ẤM
  // =========================================================================
  function openLetter() {
    if (!envelopeUnlocked) return;
    window.clearTimeout(closeTimer);
    ensureAutoMusic();
    phase = "letter";
    body.dataset.phase = "letter";
    music.playWishBurst();

    lanterns.push(createLantern(vw * 0.34, vh * 0.84, 1.05, "", true));
    lanterns.push(createLantern(vw * 0.66, vh * 0.88, 0.95, "", true));

    letterOverlay.hidden = false;
    void letterOverlay.offsetWidth;
    letterOverlay.classList.add("is-open");
    notifyMilestone("open_letter", "💌 Đã bấm mở phong bì đọc bức thư rồi nha!");
    startTypewriter();
  }

  function revealLetterEnding() {
    if (letterStickerWrap && CONFIG.letter?.stickerUrl) {
      letterStickerWrap.classList.add("is-ready");
    }
    letterCloseBtn.classList.add("is-ready");
    notifyMilestone("letter_done", "🐱 Đã đọc hết bức thư tới chú mèo Nam mô A Di Đà Phật rồi!");
    window.setTimeout(() => {
      if (letterCard.scrollHeight > letterCard.clientHeight + 4) {
        letterCard.scrollTop = letterCard.scrollHeight;
      } else {
        letterCard.scrollTop = 0;
      }
    }, 60);
  }

  function finishTypewriter() {
    window.clearTimeout(typeTimer);
    isTyping = false;
    letterContent.textContent = CONFIG.letter?.message || "";
    revealLetterEnding();
  }

  function startTypewriter() {
    const fullText = CONFIG.letter?.message || "";
    window.clearTimeout(typeTimer);
    isTyping = true;
    letterContent.textContent = "";
    if (letterStickerWrap) letterStickerWrap.classList.remove("is-ready");
    letterCloseBtn.classList.remove("is-ready");
    letterCard.scrollTop = 0;

    const chars = Array.from(fullText);
    const baseDelay = Number(CONFIG.letter?.charDelayMs) || 32;
    const textNode = document.createTextNode("");
    const cursor = document.createElement("span");
    cursor.className = "type-cursor";
    letterContent.appendChild(textNode);
    letterContent.appendChild(cursor);

    let idx = 0;
    function tick() {
      if (phase !== "letter") { isTyping = false; return; }
      const ch = chars[idx++];
      textNode.nodeValue += ch;
      letterCard.scrollTop = letterCard.scrollHeight;

      if (idx >= chars.length) {
        cursor.remove();
        isTyping = false;
        revealLetterEnding();
        return;
      }

      let delay = baseDelay;
      if (ch === "\n") delay = baseDelay * 7;
      else if (ch === "." || ch === "!" || ch === "?") delay = baseDelay * 4;
      else if (ch === ",") delay = baseDelay * 2.5;
      typeTimer = window.setTimeout(tick, delay);
    }
    typeTimer = window.setTimeout(tick, 340);
  }

  function closeLetter() {
    window.clearTimeout(typeTimer);
    window.clearTimeout(closeTimer);
    isTyping = false;
    letterOverlay.classList.remove("is-open");
    closeTimer = window.setTimeout(() => {
      letterOverlay.hidden = true;
      phase = "sky";
      body.dataset.phase = "sky";
    }, 340);
  }

  function bindEvents() {
    canvas.addEventListener("pointerdown", (e) => {
      if (phase !== "sky") return;
      releaseUserLantern(e.clientX, e.clientY);
    });

    openEnvelopeBtn.addEventListener("click", openLetter);

    letterCard.addEventListener("click", (e) => {
      if (isTyping && !e.target.closest("button")) finishTypewriter();
    });
    letterCloseBtn.addEventListener("click", closeLetter);
    letterOverlay.addEventListener("click", (e) => {
      if (e.target === letterOverlay && !isTyping) closeLetter();
    });

    musicPillBtn.addEventListener("click", () => {
      const playing = music.toggle();
      userPausedMusic = !playing;
      setMusicUi(playing);
    });

    window.addEventListener("keydown", (e) => {
      if (phase === "letter" && e.key === "Escape") closeLetter();
    });

    window.addEventListener("resize", resize);
  }

  function init() {
    hydrate();
    resize();
    initScene();
    bindEvents();
    requestAnimationFrame(render);

    const sendVisit = () => {
      if (document.visibilityState === "visible") {
        notifyMilestone("visit", "👀 Vừa có người mở link thiệp Noel!");
      }
    };
    window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        sendVisit();
      } else {
        document.addEventListener("visibilitychange", sendVisit, { once: true });
      }
    }, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
