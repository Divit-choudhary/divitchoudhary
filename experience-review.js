(() => {
  const dataElement = document.querySelector("#career-data");
  const bookshelf = document.querySelector("#career-books");
  const dialog = document.querySelector("#chapter-dialog");
  const dialogContent = document.querySelector("#chapter-dialog-content");
  const closeButton = dialog?.querySelector(".dialog-close");
  const liveRegion = document.querySelector("#archive-live");
  const section = document.querySelector("#experience");
  const bookshelfStage = document.querySelector(".bookshelf-stage");
  if (!dataElement || !bookshelf || !dialog || !dialogContent || !closeButton || !section || !bookshelfStage) return;

  const chapters = JSON.parse(dataElement.textContent);
  const networkNodes = [...document.querySelectorAll(".network-nodes circle")];
  const bookButtons = [];
  let lastTrigger = null;
  let activeChapterIndex = -1;
  const positionBookPreview = (button, preview) => {
    document.body.append(preview);
    preview.classList.add("is-floating", "is-visible");
    preview.style.left = "12px";
    const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0;
    const safeTop = Math.max(16, headerBottom + 12);
    preview.style.top = `${safeTop}px`;

    const bookRect = button.getBoundingClientRect();
    const previewRect = preview.getBoundingClientRect();
    const safeBottom = window.innerHeight - 16;
    const above = bookRect.top - previewRect.height - 14;
    const below = bookRect.bottom + 14;
    let top = above;
    if (above < safeTop) {
      top = below + previewRect.height <= safeBottom
        ? below
        : Math.max(safeTop, Math.min((safeTop + safeBottom - previewRect.height) / 2, safeBottom - previewRect.height));
    }
    const left = Math.max(12, Math.min(bookRect.left + bookRect.width / 2 - previewRect.width / 2, window.innerWidth - previewRect.width - 12));
    preview.style.left = `${left}px`;
    preview.style.top = `${top}px`;
  };
  const restoreBookPreview = (button, preview) => {
    preview.classList.remove("is-floating", "is-visible");
    preview.style.removeProperty("left");
    preview.style.removeProperty("top");
    button.append(preview);
  };

  const element = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  };

  const nameObject = document.querySelector("#review-hero-object");
  if (nameObject) {
    const mobileHeroLayout = window.matchMedia("(max-width: 700px)");
    const fullNameLabel = nameObject.getAttribute("aria-label");
    const syncHeroEditorMode = () => {
      const compact = mobileHeroLayout.matches;
      nameObject.tabIndex = compact ? -1 : 0;
      nameObject.setAttribute("aria-label", compact ? "Creative visual designer" : fullNameLabel);
    };
    syncHeroEditorMode();
    mobileHeroLayout.addEventListener?.("change", syncHeroEditorMode);
    let offsetX = 0;
    let offsetY = 0;
    let scale = 1;
    let drag = null;
    const updateNameTransform = () => {
      nameObject.style.setProperty("--name-x", `${offsetX}px`);
      nameObject.style.setProperty("--name-y", `${offsetY}px`);
      nameObject.style.setProperty("--name-scale", scale.toFixed(2));
    };
    const resizeName = direction => {
      scale = Math.max(.82, Math.min(1.28, scale + direction * .08));
      updateNameTransform();
    };

    nameObject.addEventListener("pointerdown", event => {
      if (mobileHeroLayout.matches || event.button !== 0 || event.target.closest("button")) return;
      drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, offsetX, offsetY };
      nameObject.setPointerCapture(event.pointerId);
      nameObject.focus({ preventScroll: true });
      nameObject.classList.add("is-selected");
      event.preventDefault();
    });
    nameObject.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const xLimit = Math.min(180, window.innerWidth * .2);
      const yLimit = Math.min(90, window.innerHeight * .12);
      offsetX = Math.max(-xLimit, Math.min(xLimit, drag.offsetX + event.clientX - drag.x));
      offsetY = Math.max(-yLimit, Math.min(yLimit, drag.offsetY + event.clientY - drag.y));
      updateNameTransform();
    });
    const finishNameDrag = event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag = null;
      nameObject.classList.remove("is-selected");
    };
    nameObject.addEventListener("pointerup", finishNameDrag);
    nameObject.addEventListener("pointercancel", finishNameDrag);
    nameObject.addEventListener("keydown", event => {
      if (mobileHeroLayout.matches || event.target !== nameObject) return;
      const moveStep = event.shiftKey ? 18 : 7;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        offsetX += event.key === "ArrowLeft" ? -moveStep : event.key === "ArrowRight" ? moveStep : 0;
        offsetY += event.key === "ArrowUp" ? -moveStep : event.key === "ArrowDown" ? moveStep : 0;
        const xLimit = Math.min(180, window.innerWidth * .2);
        const yLimit = Math.min(90, window.innerHeight * .12);
        offsetX = Math.max(-xLimit, Math.min(xLimit, offsetX));
        offsetY = Math.max(-yLimit, Math.min(yLimit, offsetY));
        updateNameTransform();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        resizeName(1);
      } else if (event.key === "-") {
        event.preventDefault();
        resizeName(-1);
      }
    });
    document.querySelectorAll("[data-name-scale]").forEach(button => {
      button.addEventListener("click", () => resizeName(Number(button.dataset.nameScale)));
    });
    document.querySelector("[data-name-reset]")?.addEventListener("click", () => {
      offsetX = 0;
      offsetY = 0;
      scale = 1;
      updateNameTransform();
      nameObject.classList.remove("is-selected");
    });
  }

  const makeList = (items, className) => {
    const list = element("ul", className);
    items.forEach(item => list.append(element("li", "", item)));
    return list;
  };

  const addDetailSection = (parent, title, items, className) => {
    if (!items?.length) return;
    const group = element("section", "chapter-detail-section");
    group.append(element("h4", "", title), makeList(items, className));
    parent.append(group);
  };

  const makeScienceArt = () => {
    const art = element("div", "chapter-project-art chapter-science-art");
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = '<svg viewBox="0 0 520 360" fill="none"><path d="M257 302c-1-70 3-129-5-228M252 189c-58-15-91-52-93-105 52 3 94 36 97 98M255 144c35-49 74-65 119-54-8 48-49 81-116 78M253 231c-37-9-62-29-73-60 40-4 72 13 81 50M254 205c29-31 58-39 87-29-13 32-41 49-85 44" stroke="currentColor" stroke-width="2"/><path d="M250 299h87M247 313h124M251 327h55" stroke="currentColor" stroke-width="1" opacity=".42"/><circle cx="256" cy="67" r="152" stroke="currentColor" stroke-width="1" stroke-dasharray="2 7" opacity=".32"/><path d="M256 20v12M256 100v12M177 67h12M322 67h12" stroke="currentColor" stroke-width="1" opacity=".56"/><circle cx="256" cy="67" r="4" fill="currentColor"/></svg>';
    return art;
  };

  const makeProject = project => {
    if (!project) return null;
    const link = element("a", "chapter-project");
    link.href = project.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `View ${project.title} on Behance, opens in a new tab`);

    let art;
    if (project.visual === "image") {
      art = element("div", "chapter-project-art");
      const image = element("img");
      image.src = project.image;
      image.alt = project.imageAlt;
      if (project.imageFit) image.dataset.fit = project.imageFit;
      image.loading = "lazy";
      image.decoding = "async";
      art.append(image);
    } else if (project.visual === "science") {
      art = makeScienceArt();
    } else {
      art = element("div", "chapter-project-art chapter-project-art--leena");
      art.append(element("span", "chapter-leena-word", "leena"));
      const mark = element("sup", "");
      mark.textContent = "®";
      art.querySelector(".chapter-leena-word").append(mark);
      art.setAttribute("aria-hidden", "true");
    }

    link.append(
      art,
      element("span", "chapter-project-kind", project.kind),
      element("h3", "chapter-project-title", project.title),
      element("p", "chapter-project-caption", project.caption),
      element("span", "chapter-project-arrow", "OPEN PROJECT ↗")
    );
    return link;
  };

  const renderDialog = (chapter, index) => {
    dialogContent.replaceChildren();
    const overline = element("p", "chapter-overline", `CAREER CHAPTER / ${String(index + 1).padStart(2, "0")} OF ${String(chapters.length).padStart(2, "0")}`);
    const grid = element("div", "chapter-dialog-grid");
    const intro = element("div", "chapter-dialog-intro");
    const facts = element("div", "chapter-dialog-facts");

    intro.append(
      element("p", "chapter-period", chapter.period),
      element("h2", "", chapter.company),
      element("p", "chapter-role", chapter.role)
    );
    const roleDetail = element("section", "chapter-role-detail");
    roleDetail.append(
      element("h4", "", "ROLE / RESPONSIBILITIES"),
      element("p", "chapter-narrative", chapter.narrative)
    );
    facts.append(roleDetail);
    addDetailSection(facts, "RELEVANT SKILLS", chapter.skills, "chapter-skills");
    addDetailSection(facts, "KEY OUTCOMES", chapter.outcomes, "chapter-outcome-list");
    const project = makeProject(chapter.project);
    if (project) facts.append(project);
    if (chapter.project?.relatedLink) {
      const relatedLink = element("a", "chapter-related-link", chapter.project.relatedLink.label);
      relatedLink.href = chapter.project.relatedLink.href;
      relatedLink.target = "_blank";
      relatedLink.rel = "noopener noreferrer";
      relatedLink.setAttribute("aria-label", `View ${chapter.project.relatedLink.label.toLowerCase()} on Behance, opens in a new tab`);
      facts.append(relatedLink);
    }
    grid.append(intro, facts);
    dialogContent.append(overline, grid);
    dialog.setAttribute("aria-labelledby", "chapter-dialog-title");
    const title = dialogContent.querySelector(".chapter-dialog-intro h2");
    title.id = "chapter-dialog-title";
  };

  const selectChapter = (index, triggerDialog = false, fromScroll = false) => {
    const chapter = chapters[index];
    if (!chapter) return;
    const changed = index !== activeChapterIndex;
    if (!changed && !triggerDialog) return;
    activeChapterIndex = index;
    if (!fromScroll) {
      document.documentElement.style.setProperty("--chapter-progress", (index / Math.max(1, chapters.length - 1)).toFixed(3));
    }

    bookButtons.forEach((button, buttonIndex) => {
      button.classList.toggle("is-selected", index === buttonIndex);
      button.setAttribute("aria-expanded", String(triggerDialog && index === buttonIndex));
      if (index === buttonIndex) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    networkNodes.forEach((node, nodeIndex) => node.classList.toggle("is-active", index === nodeIndex));
    liveRegion.textContent = `CHAPTER ${String(index + 1).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")} · ${chapter.company}`;

    if (triggerDialog) {
      lastTrigger = bookButtons[index];
      renderDialog(chapter, index);
      dialog.showModal();
    } else if (fromScroll && changed && window.matchMedia("(max-width: 900px)").matches) {
      bookButtons[index].scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    }
  };

  chapters.forEach((chapter, index) => {
    const item = element("li", "career-book-item");
    const button = element("button", "career-book");
    const spineLabel = chapter.spineCompany || chapter.company;
    const spineName = element("span", "book-company", spineLabel);
    const spineFontSize = window.matchMedia("(max-width: 900px)").matches
      ? 15
      : Math.max(12, Math.min(16, 220 / Math.max(1, spineLabel.length)));
    spineName.style.fontSize = `${spineFontSize}px`;
    button.type = "button";
    button.dataset.cover = chapter.cover || "paper";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", `${chapter.company}. ${chapter.role}. ${chapter.period}. Open chapter details.`);

    button.append(
      element("span", "book-index", `${String(index + 1).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`),
      spineName,
      element("span", "book-period", chapter.spinePeriod),
      element("span", "book-preview")
    );
    const preview = button.querySelector(".book-preview");
    preview.append(
      element("span", "book-preview-kicker", "ROLE / RESPONSIBILITY"),
      element("strong", "book-preview-role-title", chapter.role),
      element("span", "book-preview-action", "CLICK TO READ CHAPTER")
    );

    button.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") positionBookPreview(button, preview);
    });
    button.addEventListener("pointerleave", () => restoreBookPreview(button, preview));
    button.addEventListener("focus", () => {
      selectChapter(index);
      positionBookPreview(button, preview);
    });
    button.addEventListener("blur", () => restoreBookPreview(button, preview));
    button.addEventListener("click", () => {
      restoreBookPreview(button, preview);
      selectChapter(index, true);
    });
    button.addEventListener("keydown", event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + direction + chapters.length) % chapters.length;
      bookButtons[nextIndex].focus();
    });
    item.append(button);
    bookshelf.append(item);
    bookButtons.push(button);
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    bookButtons.forEach(button => button.setAttribute("aria-expanded", "false"));
    lastTrigger?.focus({ preventScroll: true });
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pinExperienceSection = window.matchMedia("(min-width: 1251px)").matches;
  const enableChapterScrollSequence = window.matchMedia("(min-width: 901px)").matches;
  const updateNetwork = () => {
    if (window.ScrollTrigger?.getById("career-bookshelf-sequence")) return;
    const rect = section.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight * 0.76)));
    document.documentElement.style.setProperty("--chapter-progress", progress.toFixed(3));
  };

  if (reducedMotion) {
    document.documentElement.style.setProperty("--chapter-progress", "1");
  } else {
    document.documentElement.classList.add("has-career-progress");
    let frame = 0;
    const queueUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateNetwork();
      });
    };
    window.addEventListener("scroll", queueUpdate, { passive: true });
    window.addEventListener("resize", queueUpdate, { passive: true });
    updateNetwork();
  }

  selectChapter(0);
  if (!reducedMotion && enableChapterScrollSequence && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.getById("career-bookshelf-sequence")?.kill(true);
    bookshelf.classList.add("is-scroll-sequence");
    if (pinExperienceSection) section.classList.add("is-scroll-story");
    else bookshelfStage.classList.add("is-scroll-story");
    window.ScrollTrigger.create({
      id: "career-bookshelf-sequence",
      trigger: pinExperienceSection ? section : bookshelfStage,
      start: () => {
        const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 88;
        return `top top+=${headerHeight + 14}`;
      },
      end: () => `+=${Math.round(window.innerHeight * (chapters.length - 1))}`,
      pin: pinExperienceSection ? section : bookshelfStage,
      pinSpacing: true,
      scrub: .3,
      snap: {
        snapTo: 1 / Math.max(1, chapters.length - 1),
        delay: .06,
        duration: .24,
        ease: "power1.inOut"
      },
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: self => {
        document.documentElement.style.setProperty("--chapter-progress", self.progress.toFixed(3));
        selectChapter(Math.round(self.progress * (chapters.length - 1)), false, true);
      },
      onRefresh: self => {
        document.documentElement.style.setProperty("--chapter-progress", self.progress.toFixed(3));
        selectChapter(Math.round(self.progress * (chapters.length - 1)), false, true);
      }
    });
  }
})();
