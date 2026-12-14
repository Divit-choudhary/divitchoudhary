(() => {
  const hero = document.querySelector(".hero");
  const title = document.querySelector("#hero-title");
  const canvas = document.querySelector("#hero-particle-canvas");
  const context = canvas?.getContext("2d", { alpha: true });
  if (!hero || !title || !canvas || !context) return;

  const body = document.body;
  const letters = [...title.querySelectorAll(":scope > .hero-letter")];
  if (!letters.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
  const pointer = { active: false, letterIndex: -1, gust: 0, waveAge: 0 };
  const spotlight = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  const particles = [];
  const buckets = Array.from({ length: 6 }, () => []);
  const illuminated = [];
  const quoteText = document.querySelector(".hero-manifesto-text");
  const designQuotes = [
    "Good design makes complexity feel simple.",
    "Every pixel has a purpose.",
    "Design is thinking made visible.",
    "Less noise. More meaning.",
    "Ideas deserve better visuals.",
    "Make it clear. Make it matter.",
    "Curiosity is a creative advantage.",
    "Visuals speak before words do.",
    "Design with intention; break with convention."
  ];
  let quoteIndex = 0;
  let quoteTimer = 0;
  let quoteTransitionTimer = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let previousTime = 0;
  let scrollProgress = 0;
  let inView = true;
  let paper = "#f0eee8";
  let blue = "#4261f5";
  let spotlightColor = "#ffffff";

  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = (start, end, value) => {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };
  const random = seed => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  const refreshPalette = () => {
    const style = getComputedStyle(body);
    paper = style.getPropertyValue("--paper").trim() || paper;
    blue = style.getPropertyValue("--blue").trim() || blue;
    spotlightColor = style.getPropertyValue("--pointer-color").trim() || blue;
  };

  const rebuild = () => {
    const titleRect = title.getBoundingClientRect();
    const step = lowPower ? 5.6 : coarsePointer.matches ? 5.35 : 4.95;
    particles.length = 0;
    buckets.forEach(bucket => { bucket.length = 0; });
    let seed = 1;

    letters.forEach((letter, letterIndex) => {
      const rect = letter.getBoundingClientRect();
      const style = getComputedStyle(letter);
      const fontSize = Number.parseFloat(style.fontSize) || 120;
      const font = `${style.fontStyle} ${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
      const text = letter.textContent.trim();
      if (!text) return;

      const sample = document.createElement("canvas");
      const sampleContext = sample.getContext("2d", { willReadFrequently: true });
      if (!sampleContext) return;
      sampleContext.font = font;
      const metrics = sampleContext.measureText(text);
      const padding = Math.ceil(fontSize * .12);
      sample.width = Math.ceil(Math.max(metrics.width, rect.width) + padding * 2);
      sample.height = Math.ceil(Math.max(rect.height, fontSize * 1.08));
      sampleContext.clearRect(0, 0, sample.width, sample.height);
      sampleContext.font = font;
      sampleContext.fillStyle = "#fff";
      sampleContext.textAlign = "center";
      sampleContext.textBaseline = "alphabetic";
      const baseline = (sample.height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) * .5;
      sampleContext.fillText(text, sample.width * .5, baseline);
      const pixels = sampleContext.getImageData(0, 0, sample.width, sample.height).data;
      const localLeft = rect.left - titleRect.left + (rect.width - sample.width) * .5;
      const localTop = rect.top - titleRect.top + (rect.height - sample.height) * .5;

      for (let y = 1; y < sample.height - 1; y += step) {
        for (let x = 1; x < sample.width - 1; x += step) {
          const alpha = pixels[(Math.floor(y) * sample.width + Math.floor(x)) * 4 + 3];
          if (alpha < 105) continue;
          const accent = random(seed + 91) > .944;
          const opacityBin = Math.floor(random(seed + 107) * 3);
          const bucket = (accent ? 3 : 0) + opacityBin;
          const jitterX = (random(seed + 181) - .5) * .55;
          const jitterY = (random(seed + 193) - .5) * .55;
          const particle = {
            localX: localLeft + x + jitterX,
            localY: localTop + y + jitterY,
            x: titleRect.left + localLeft + x + jitterX,
            y: titleRect.top + localTop + y + jitterY,
            vx: 0,
            vy: 0,
            radius: (.7 + random(seed + 31) * .58) * (.85 + .15 * alpha / 255),
            scatterX: (random(seed + 77) * 2 - 1) * 128,
            scatterY: (random(seed + 89) * 2 - 1) * 96,
            accent,
            letterIndex,
            bucket,
            light: 0
          };
          particles.push(particle);
          buckets[bucket].push(particle);
          seed++;
        }
      }
    });

    if (particles.length) body.classList.add("hero-particles-ready");
  };

  const updateScroll = () => {
    const rect = hero.getBoundingClientRect();
    scrollProgress = clamp(-rect.top / Math.max(1, rect.height));
    const transition = reducedMotion.matches ? 0 : smooth(.18, .86, scrollProgress);
    const spotlightFade = reducedMotion.matches ? 1 : 1 - smooth(.16, .72, scrollProgress) * .9;
    hero.style.setProperty("--hero-transition", String(transition));
    hero.style.setProperty("--hero-spotlight-opacity", String(spotlightFade));
    body.classList.toggle("hero-particle-bridge", !reducedMotion.matches && scrollProgress > .38 && scrollProgress < .87);
    requestFrame();
  };

  const draw = (time, staticPass = false) => {
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    buckets.forEach(bucket => { bucket.length = 0; });
    illuminated.length = 0;

    const titleRect = title.getBoundingClientRect();
    const heroRect = hero.getBoundingClientRect();
    const frameScale = previousTime ? Math.min(1.6, Math.max(.55, (time - previousTime) / 16.667)) : 1;
    previousTime = time || previousTime;
    const interactionRadius = coarsePointer.matches ? 96 : 120;
    const interactionRadiusSquared = interactionRadius * interactionRadius;
    const spotlightRadius = coarsePointer.matches ? 135 : 165;
    const spotlightRadiusSquared = spotlightRadius * spotlightRadius;
    const detach = reducedMotion.matches ? 0 : smooth(.18, .42, scrollProgress);
    const flow = reducedMotion.matches ? 0 : smooth(.42, .68, scrollProgress);
    const dissolve = reducedMotion.matches ? 0 : smooth(.66, .86, scrollProgress);
    const responseEase = pointer.active && !reducedMotion.matches ? smooth(3, 12, pointer.waveAge) : 0;
    const activeAmount = responseEase * (1 - smooth(.12, .42, scrollProgress));
    const spotlightStrength = spotlight.active ? 1 - smooth(.16, .72, scrollProgress) * .9 : 0;
    const pointerEase = 1 - Math.pow(.78, frameScale);
    if (spotlight.active) {
      spotlight.x += (spotlight.targetX - spotlight.x) * pointerEase;
      spotlight.y += (spotlight.targetY - spotlight.y) * pointerEase;
    }
    pointer.gust += (activeAmount - pointer.gust) * (1 - Math.pow(.86, frameScale));
    if (pointer.active) pointer.waveAge += frameScale;
    const neighborProgress = clamp((pointer.waveAge - 12) / 30);
    let moving = (pointer.active && !reducedMotion.matches) || pointer.gust > .01;
    const destinationY = heroRect.bottom + height * .08;

    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      const baseX = titleRect.left + particle.localX;
      const baseY = titleRect.top + particle.localY;
      let letterIntensity = 0;
      let forceX = 0;
      let forceY = 0;
      let mousePushX = 0;

      if (particle.letterIndex === pointer.letterIndex) letterIntensity = pointer.gust;
      else if (particle.letterIndex === pointer.letterIndex - 1) letterIntensity = pointer.gust * neighborProgress;

      if (activeAmount > 0 && particle.letterIndex === pointer.letterIndex) {
        const dx = particle.x - spotlight.x;
        const dy = particle.y - spotlight.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < interactionRadiusSquared) {
          const distance = Math.sqrt(distanceSquared) || .01;
          const falloff = 1 - distance / interactionRadius;
          const force = falloff * falloff * 1.1;
          forceX = dx / distance * force;
          forceY = dy / distance * force;
        }
        mousePushX = -72;
      }

      const detachedX = baseX + particle.scatterX * .08 * detach;
      const detachedY = baseY + particle.scatterY * .08 * detach;
      const flowingX = baseX + particle.scatterX * .1;
      const flowingY = destinationY + particle.scatterY * .14;
      let targetX = baseX + (particle.scatterX + (particle.letterIndex === pointer.letterIndex ? -72 : -38) + mousePushX) * letterIntensity;
      let targetY = baseY + particle.scatterY * letterIntensity;
      targetX = targetX * (1 - detach) + detachedX * detach;
      targetY = targetY * (1 - detach) + detachedY * detach;
      targetX = targetX * (1 - flow) + flowingX * flow;
      targetY = targetY * (1 - flow) + flowingY * flow;

      if (!staticPass && !reducedMotion.matches) {
        particle.vx = (particle.vx + (targetX - particle.x) * .04 + forceX) * Math.pow(.87, frameScale);
        particle.vy = (particle.vy + (targetY - particle.y) * .04 + forceY) * Math.pow(.87, frameScale);
        particle.x += particle.vx * frameScale;
        particle.y += particle.vy * frameScale;
        if (Math.abs(particle.vx) > .035 || Math.abs(particle.vy) > .035 || Math.abs(targetX - particle.x) > .08 || Math.abs(targetY - particle.y) > .08) moving = true;
      } else if (staticPass) {
        particle.x = targetX;
        particle.y = targetY;
      }

      buckets[particle.bucket].push(particle);
      if (spotlightStrength > .01) {
        const dx = particle.x - spotlight.x;
        const dy = particle.y - spotlight.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < spotlightRadiusSquared) {
          particle.light = (1 - Math.sqrt(distanceSquared) / spotlightRadius) * spotlightStrength;
          if (particle.light > .06) illuminated.push(particle);
        } else particle.light = 0;
      } else particle.light = 0;
    }

    context.globalAlpha = 1 - dissolve;
    for (let i = 0; i < buckets.length; i++) {
      const bucket = buckets[i];
      if (!bucket.length) continue;
      context.beginPath();
      for (let j = 0; j < bucket.length; j++) {
        const particle = bucket[j];
        const radius = particle.radius * (1.45 + particle.light * .1);
        context.moveTo(particle.x + radius, particle.y);
        context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      }
      const opacityBin = i % 3;
      const accent = i >= 3;
      context.fillStyle = accent ? blue : paper;
      context.globalAlpha = (1 - dissolve) * (accent ? [.22, .29, .36][opacityBin] : [.24, .32, .4][opacityBin]);
      context.fill();

      context.beginPath();
      for (let j = 0; j < bucket.length; j++) {
        const particle = bucket[j];
        const radius = particle.radius * (1 + particle.light * .14);
        context.moveTo(particle.x + radius, particle.y);
        context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      }
      context.globalAlpha = (1 - dissolve) * (accent ? [.68, .78, .9][opacityBin] : [.82, .9, .98][opacityBin]);
      context.fill();
    }

    if (illuminated.length && dissolve < 1) {
      context.beginPath();
      for (let i = 0; i < illuminated.length; i++) {
        const particle = illuminated[i];
        const radius = particle.radius * 2.25;
        context.moveTo(particle.x + radius, particle.y);
        context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      }
      context.fillStyle = spotlightColor;
      context.globalAlpha = .14 * (1 - dissolve);
      context.fill();

      context.beginPath();
      for (let i = 0; i < illuminated.length; i++) {
        const particle = illuminated[i];
        const radius = particle.radius * (1.12 + particle.light * .18);
        context.moveTo(particle.x + radius, particle.y);
        context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      }
      context.globalAlpha = .32 * (1 - dissolve);
      context.fill();
    }
    context.globalAlpha = 1;
    return moving;
  };

  const tick = time => {
    raf = 0;
    if (!inView || document.hidden) return;
    if (draw(time, reducedMotion.matches) && !reducedMotion.matches) raf = requestAnimationFrame(tick);
  };

  const requestFrame = () => {
    if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick);
  };

  const stopQuoteRotation = () => {
    window.clearTimeout(quoteTimer);
    window.clearTimeout(quoteTransitionTimer);
    quoteTimer = 0;
    quoteTransitionTimer = 0;
    quoteText?.classList.remove("is-changing");
  };

  const scheduleQuoteRotation = () => {
    window.clearTimeout(quoteTimer);
    quoteTimer = 0;
    if (!quoteText || reducedMotion.matches || document.hidden || !inView) return;
    quoteTimer = window.setTimeout(() => {
      quoteText.classList.add("is-changing");
      quoteTransitionTimer = window.setTimeout(() => {
        quoteIndex = (quoteIndex + 1) % designQuotes.length;
        quoteText.textContent = designQuotes[quoteIndex];
        requestAnimationFrame(() => quoteText.classList.remove("is-changing"));
        scheduleQuoteRotation();
      }, 680);
    }, 4600);
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.15 : 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuild();
    draw(performance.now(), true);
    requestFrame();
  };

  const setPointerTarget = event => {
    const element = event.target instanceof Element ? event.target : null;
    const letter = element?.closest(".hero-letter");
    const letterIndex = letters.indexOf(letter);
    const firstSpot = !spotlight.active;
    spotlight.targetX = event.clientX;
    spotlight.targetY = event.clientY;
    if (firstSpot) {
      spotlight.x = event.clientX;
      spotlight.y = event.clientY;
    }
    spotlight.active = true;
    if (coarsePointer.matches) {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      hero.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      hero.dataset.illuminated = "true";
    }

    if (letterIndex < 0) {
      pointer.active = false;
    } else {
      if (!pointer.active || pointer.letterIndex !== letterIndex) pointer.waveAge = 0;
      pointer.letterIndex = letterIndex;
      pointer.active = true;
    }
    requestFrame();
  };

  if (canvas.parentElement !== body) body.appendChild(canvas);
  refreshPalette();
  resize();
  updateScroll();
  scheduleQuoteRotation();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", updateScroll, { passive: true });
  hero.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" && event.buttons === 0) return;
    setPointerTarget(event);
  }, { passive: true });
  hero.addEventListener("pointerdown", event => {
    setPointerTarget(event);
  }, { passive: true });
  hero.addEventListener("pointerup", event => {
    if (event.pointerType !== "mouse") {
      pointer.active = false;
      spotlight.active = false;
      if (coarsePointer.matches) hero.dataset.illuminated = "false";
    }
    requestFrame();
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
    spotlight.active = false;
    if (coarsePointer.matches) hero.dataset.illuminated = "false";
    requestFrame();
  }, { passive: true });

  if (document.fonts?.ready) document.fonts.ready.then(resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(title);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) stopQuoteRotation();
      else scheduleQuoteRotation();
      if (!inView && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else requestFrame();
    }, { threshold: .01 });
    observer.observe(hero);
  }
  const paletteObserver = new MutationObserver(refreshPalette);
  paletteObserver.observe(body, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      stopQuoteRotation();
    } else {
      previousTime = 0;
      requestFrame();
      scheduleQuoteRotation();
    }
  });
  reducedMotion.addEventListener?.("change", () => {
    resize();
    if (reducedMotion.matches) stopQuoteRotation();
    else scheduleQuoteRotation();
  });
  coarsePointer.addEventListener?.("change", resize);
})();
