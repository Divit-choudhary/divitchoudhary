(() => {
  const body = document.body;
  const themeButton = document.querySelector('.theme-toggle');
  const themeLabel = document.querySelector('.theme-label');
  const themeMark = document.querySelector('.theme-mark');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const menuButton = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useScrollTrigger = !reduceMotion && Boolean(window.gsap && window.ScrollTrigger);
  if (useScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    ['hero-letter-scatter', 'career-route'].forEach(id => window.ScrollTrigger.getById(id)?.kill(true));
  }

  const forceDefaultTheme = body.dataset.themeDefault === 'night';
  const savedTheme = forceDefaultTheme ? null : localStorage.getItem('divit-theme');
  if (savedTheme === 'day' || savedTheme === 'night') body.dataset.theme = savedTheme;
  const updateThemeControl = () => {
    const day = body.dataset.theme === 'day';
    themeButton.setAttribute('aria-pressed', String(day));
    themeButton.setAttribute('aria-label', `Switch to ${day ? 'dark' : 'light'} theme`);
    themeLabel.textContent = day ? 'DAY' : 'INK';
    themeMark.textContent = day ? '☼' : '◐';
    themeColor.content = day ? '#fcfcfa' : '#171918';
  };
  updateThemeControl();
  themeButton.addEventListener('click', () => {
    body.dataset.theme = body.dataset.theme === 'day' ? 'night' : 'day';
    if (!forceDefaultTheme) localStorage.setItem('divit-theme', body.dataset.theme);
    updateThemeControl();
  });

  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.inert = !open;
    body.classList.toggle('menu-open', open);
  }
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuButton.focus({ preventScroll: true });
    }
  });
  setMenu(false);

  const projectExplorer = document.querySelector('[data-project-explorer]');
  if (projectExplorer) {
    const projectTabs = [...projectExplorer.querySelectorAll('[role="tab"]')];
    const projectPanels = [...projectExplorer.querySelectorAll('[data-project-card]')];
    if (projectTabs.length && projectTabs.length === projectPanels.length) {
      let activeProject = -1;

      const selectProject = (index, moveFocus = false, animate = true) => {
        const nextProject = (index + projectTabs.length) % projectTabs.length;
        if (nextProject === activeProject) {
          if (moveFocus) projectTabs[activeProject].focus();
          return;
        }
        activeProject = nextProject;
        projectPanels.forEach((panel, panelIndex) => {
          const active = panelIndex === activeProject;
          panel.classList.toggle('is-active', active);
          panel.classList.remove('is-entering');
          panel.setAttribute('aria-hidden', String(!active));
          panel.inert = !active;
          panel.tabIndex = active ? 0 : -1;
          if (!active) panel.querySelectorAll('details[open]').forEach(detail => { detail.open = false; });
          else if (animate) {
            panel.classList.add('is-entering');
            requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.remove('is-entering')));
          }

          const tab = projectTabs[panelIndex];
          tab.setAttribute('aria-selected', String(active));
          tab.tabIndex = active ? 0 : -1;
        });
        if (moveFocus) projectTabs[activeProject].focus();
      };

      projectTabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectProject(index));
        tab.addEventListener('pointerenter', event => {
          if (event.pointerType === 'mouse') selectProject(index);
        });
        tab.addEventListener('focus', () => selectProject(index, false, false));
        tab.addEventListener('keydown', event => {
          let nextIndex = activeProject;
          if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex++;
          else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex--;
          else if (event.key === 'Home') nextIndex = 0;
          else if (event.key === 'End') nextIndex = projectTabs.length - 1;
          else return;
          event.preventDefault();
          selectProject(nextIndex, true);
        });
      });

      selectProject(0);
    }
  }

  const impactSection = document.querySelector('.impact');
  const impactCards = impactSection ? [...impactSection.querySelectorAll('[data-impact-card]')] : [];
  if (impactSection) {
    impactSection.classList.add('impact-interactive');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)');
    let activeImpactCard = null;

    const selectImpactCard = card => {
      if (card === activeImpactCard) return;
      if (activeImpactCard) {
        activeImpactCard.classList.remove('is-expanded');
        activeImpactCard.querySelector('.impact-description')?.setAttribute('aria-hidden', 'true');
      }
      activeImpactCard = card;
      if (activeImpactCard) {
        activeImpactCard.classList.add('is-expanded');
        activeImpactCard.querySelector('.impact-description')?.setAttribute('aria-hidden', 'false');
      }
    };

    impactCards.forEach((card, index) => {
      const description = card.querySelector('.impact-description');
      if (description) {
        description.id ||= `impact-description-${index + 1}`;
        description.setAttribute('aria-hidden', 'true');
        card.setAttribute('aria-controls', description.id);
      }
      card.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') selectImpactCard(card);
      });
      card.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && !card.matches(':focus-visible')) selectImpactCard(null);
      });
      card.addEventListener('focusin', () => {
        if (finePointer.matches) selectImpactCard(card);
      });
      card.addEventListener('focusout', event => {
        if (!card.contains(event.relatedTarget)) {
          if (finePointer.matches && card.matches(':hover')) selectImpactCard(card);
          else selectImpactCard(null);
        }
      });
      card.addEventListener('click', () => {
        if (coarsePointer.matches) selectImpactCard(activeImpactCard === card ? null : card);
      });
    });
  }

  if (impactSection && !reduceMotion && 'IntersectionObserver' in window) {
    const numberFormat = new Intl.NumberFormat('en-US');
    impactSection.classList.add('impact-has-motion');
    const impactObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        impactObserver.unobserve(card);
        card.classList.add('is-visible');
        const number = card.querySelector('[data-impact-number]');
        if (!number) return;
        const endValue = Number(number.dataset.value);
        const suffix = number.dataset.suffix || '';
        const startedAt = performance.now();
        const duration = 1050;
        const animateNumber = now => {
          const progress = Math.min(1, (now - startedAt) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          number.textContent = `${numberFormat.format(Math.round(endValue * eased))}${suffix}`;
          if (progress < 1) requestAnimationFrame(animateNumber);
          else number.textContent = `${numberFormat.format(endValue)}${suffix}`;
        };
        requestAnimationFrame(animateNumber);
      });
    }, { threshold: .16, rootMargin: '0px 0px -6% 0px' });
    impactCards.forEach(card => impactObserver.observe(card));
  }

  const sections = [...document.querySelectorAll('#home, #about, #experience, #contact')];
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => link.classList.toggle('is-active', link.hash === `#${entry.target.id}`));
      });
    }, { rootMargin: '-40% 0px -45% 0px' });
    sections.forEach(section => navObserver.observe(section));
  }

  const skillButtons = [...document.querySelectorAll('.skill-option')];
  const trendLine = document.querySelector('.trend-line');
  if (skillButtons.length && trendLine) {
    const chart = document.querySelector('.trend-graph');
    const title = document.querySelector('#trend-title');
    const period = document.querySelector('#trend-period');
    const status = document.querySelector('#trend-status');
    const levelLabel = document.querySelector('#trend-level');
    const countLabel = document.querySelector('#trend-count');
    const description = document.querySelector('#trend-svg-desc');
    const point = document.querySelector('.trend-point');
    const startLine = document.querySelector('.trend-start-line');
    const yearGrid = document.querySelector('.trend-year-grid');
    const yearLabels = document.querySelector('.trend-year-labels');
    const yGrid = document.querySelector('.trend-grid');
    const yLabels = document.querySelector('.trend-y-labels');
    const currentYear = new Date().getFullYear();
    const graphLeft = 104;
    const graphRight = 620;
    const graphTop = 42;
    const graphBottom = 260;
    const graphHeight = graphBottom - graphTop;
    const sampleCount = 25;
    const curves = {
      steady: t => (1 - Math.exp(-2.2 * t)) / (1 - Math.exp(-2.2)),
      early: t => (1 - Math.exp(-4.6 * t)) / (1 - Math.exp(-4.6)),
      late: t => Math.pow(t, 1.45),
      wave: t => Math.max(0, Math.min(1, t + .12 * Math.sin(t * Math.PI * 2))),
      surge: t => (1 - Math.exp(-3.3 * t)) / (1 - Math.exp(-3.3))
    };
    const svgNode = (name, attributes) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
      return node;
    };
    const timelineFor = button => {
      const startYear = Number(button.dataset.start);
      const endYear = Math.min(Number(button.dataset.end) || currentYear, currentYear);
      const hasStartMonth = Boolean(button.dataset.startMonth);
      const hasEndMonth = Boolean(button.dataset.endMonth);
      const startMonth = Number(button.dataset.startMonth) || 1;
      const endMonth = Number(button.dataset.endMonth) || 12;
      return {
        startYear,
        endYear,
        hasStartMonth,
        hasEndMonth,
        startMonth,
        endMonth,
        startValue: startYear + (hasStartMonth ? (startMonth - 1) / 12 : 0),
        endValue: endYear + (hasEndMonth ? (endMonth - 1) / 12 : 0)
      };
    };
    const xForValue = (value, startValue, endValue) => {
      const span = Math.max(.05, endValue - startValue);
      return graphLeft + ((value - startValue) / span) * (graphRight - graphLeft);
    };
    const formatMonth = month => new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(2020, month - 1, 1)).toUpperCase();
    const drawXAxis = timeline => {
      const { startYear, endYear, hasStartMonth, hasEndMonth, startMonth, endMonth, startValue, endValue } = timeline;
      yearGrid.replaceChildren();
      yearLabels.replaceChildren();
      let ticks;
      if (startYear === endYear && hasStartMonth && hasEndMonth) {
        ticks = [
          { value: startValue, label: formatMonth(startMonth), anchor: 'start' },
          { value: (startValue + endValue) / 2, label: String(startYear), anchor: 'middle' },
          { value: endValue, label: formatMonth(endMonth), anchor: 'end' }
        ];
      } else {
        const span = endYear - startYear;
        const step = span <= 3 ? 1 : span <= 7 ? 2 : 3;
        const years = [];
        for (let year = startYear; year < endYear; year += step) years.push(year);
        years.push(endYear);
        ticks = [...new Set(years)].map((year, index, all) => ({
          value: year,
          label: String(year),
          anchor: index === 0 ? 'start' : index === all.length - 1 ? 'end' : 'middle'
        }));
      }
      ticks.forEach(tick => {
        const x = xForValue(tick.value, startValue, endValue);
        yearGrid.append(svgNode('line', { x1: x.toFixed(2), y1: 32, x2: x.toFixed(2), y2: 264 }));
        const label = svgNode('text', { x: x.toFixed(2), y: 294, 'text-anchor': tick.anchor });
        label.textContent = tick.label;
        yearLabels.append(label);
      });
      chart.querySelector('#trend-svg-title').textContent = `Skill experience trend, ${startYear} to ${endYear}`;
    };
    const drawYAxis = yMax => {
      yGrid.replaceChildren();
      yLabels.replaceChildren();
      for (let index = 0; index <= 4; index += 1) {
        const proportion = index / 4;
        const y = graphTop + graphHeight * proportion;
        const value = Math.round(yMax * (1 - proportion));
        yGrid.append(svgNode('line', { x1: graphLeft, y1: y, x2: graphRight, y2: y }));
        const label = svgNode('text', { x: graphLeft - 11, y: y + 3, 'text-anchor': 'end' });
        label.textContent = String(value);
        yLabels.append(label);
      }
    };
    const makePoints = (button, timeline, yMax) => {
      const level = Number(button.dataset.level) / 100;
      const curve = curves[button.dataset.curve] || curves.steady;
      const skillHash = [...button.dataset.skill].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) % 61, 7);
      const curveBias = .72 + skillHash / 100;
      return Array.from({ length: sampleCount }, (_, index) => {
        const t = index / (sampleCount - 1);
        const experience = .12 + (level - .12) * curve(Math.pow(t, curveBias));
        const year = timeline.startValue + (timeline.endValue - timeline.startValue) * t;
        return {
          x: xForValue(year, timeline.startValue, timeline.endValue),
          y: graphBottom - (experience * 100 / yMax) * graphHeight,
          year
        };
      });
    };
    const pathFromPoints = points => {
      if (points.length < 2) return '';
      let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
      for (let index = 0; index < points.length - 1; index += 1) {
        const previous = points[Math.max(0, index - 1)];
        const current = points[index];
        const next = points[index + 1];
        const after = points[Math.min(points.length - 1, index + 2)];
        const c1x = current.x + (next.x - previous.x) / 6;
        const c1y = current.y + (next.y - previous.y) / 6;
        const c2x = next.x - (after.x - current.x) / 6;
        const c2y = next.y - (after.y - current.y) / 6;
        path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
      }
      return path;
    };
    let activeSkill = null;
    let renderedPoints = [];
    let animationFrame = 0;
    const drawPoints = points => {
      trendLine.setAttribute('d', pathFromPoints(points));
      const end = points[points.length - 1];
      point.setAttribute('cx', end.x.toFixed(2));
      point.setAttribute('cy', end.y.toFixed(2));
      renderedPoints = points;
    };
    const selectSkill = button => {
      if (button === activeSkill) return;
      activeSkill = button;
      const index = skillButtons.indexOf(button) + 1;
      const timeline = timelineFor(button);
      const { startYear, endYear, hasStartMonth, hasEndMonth, startMonth, endMonth } = timeline;
      const estimatedLevel = Number(button.dataset.level);
      const yMax = Math.min(100, Math.max(20, Math.ceil(estimatedLevel / 20) * 20));
      const nextPoints = makePoints(button, timeline, yMax);
      skillButtons.forEach(item => {
        const selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      title.textContent = button.dataset.skill;
      period.textContent = startYear === endYear && hasStartMonth && hasEndMonth
        ? `${formatMonth(startMonth)} — ${formatMonth(endMonth)} ${endYear}`
        : `${startYear} — ${endYear}`;
      status.textContent = endYear >= currentYear ? 'CURRENT' : 'ENDED';
      levelLabel.textContent = `${estimatedLevel >= 90 ? 'ADVANCED' : estimatedLevel >= 80 ? 'STRONG' : 'APPLIED'} / EST.`;
      countLabel.textContent = String(index).padStart(2, '0');
      description.textContent = `${button.dataset.skill}: estimated practice curve from ${period.textContent}. The curve is an editorial estimate based on résumé role history.`;
      drawXAxis(timeline);
      drawYAxis(yMax);
      const startX = graphLeft;
      startLine.setAttribute('x1', startX.toFixed(2));
      startLine.setAttribute('x2', startX.toFixed(2));

      if (animationFrame) cancelAnimationFrame(animationFrame);
      if (!renderedPoints.length || reduceMotion) {
        drawPoints(nextPoints);
        return;
      }
      const fromPoints = renderedPoints.map(({ x, y }) => ({ x, y }));
      const startedAt = performance.now();
      const animateCurve = now => {
        const progress = Math.min(1, (now - startedAt) / 520);
        const eased = 1 - Math.pow(1 - progress, 3);
        const points = nextPoints.map((target, pointIndex) => ({
          x: fromPoints[pointIndex].x + (target.x - fromPoints[pointIndex].x) * eased,
          y: fromPoints[pointIndex].y + (target.y - fromPoints[pointIndex].y) * eased
        }));
        drawPoints(points);
        if (progress < 1) animationFrame = requestAnimationFrame(animateCurve);
        else animationFrame = 0;
      };
      animationFrame = requestAnimationFrame(animateCurve);
    };
    skillButtons.forEach(button => {
      button.addEventListener('pointerenter', () => selectSkill(button));
      button.addEventListener('focus', () => selectSkill(button));
      button.addEventListener('click', () => selectSkill(button));
    });
    selectSkill(skillButtons.find(button => button.classList.contains('is-selected')) || skillButtons[0]);
  }

  const hero = document.querySelector('.hero');
  const heroLetters = [...document.querySelectorAll('.review-name-letter')];

  const experienceStage = document.querySelector('.experience-stage');
  const experienceHeading = document.querySelector('.experience-heading');
  const experienceCards = [...document.querySelectorAll('.experience-card')];
  const railStops = [...document.querySelectorAll('.rail-stop')];
  const railCurrentCompany = document.querySelector('.rail-current-company');
  let activeExperience = -1;
  const showExperience = index => {
    if (index === activeExperience) return;
    activeExperience = index;
    experienceCards.forEach((card, cardIndex) => card.classList.toggle('is-active', cardIndex === index));
    railStops.forEach((stop, stopIndex) => {
      const button = stop.querySelector('button');
      stop.classList.toggle('is-active', stopIndex === index);
      if (stopIndex === index) stop.setAttribute('aria-current', 'step');
      else stop.removeAttribute('aria-current');
      button.setAttribute('aria-pressed', String(stopIndex === index));
    });
    experienceStage.style.setProperty('--road-progress', String(index / Math.max(1, experienceCards.length - 1)));
    if (railCurrentCompany) railCurrentCompany.textContent = railStops[index]?.querySelector('.rail-company')?.textContent || '';
  };
  if (experienceStage && experienceCards.length) showExperience(0);
  if (useScrollTrigger && experienceStage && experienceHeading) {
    experienceStage.classList.add('is-scroll-story');
    window.ScrollTrigger.create({
      id: 'career-route',
      trigger: experienceHeading,
      start: () => {
        const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 76;
        const stageGap = parseFloat(getComputedStyle(experienceStage).marginTop) || 48;
        const headingBottom = experienceHeading.getBoundingClientRect().bottom + window.scrollY;
        return Math.max(0, Math.round(headingBottom - (headerHeight - stageGap)));
      },
      end: () => `+=${Math.round(window.innerHeight * (experienceCards.length - .5))}`,
      pin: experienceStage,
      pinSpacing: true,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: self => {
        const index = Math.round(self.progress * (experienceCards.length - 1));
        showExperience(index);
        experienceStage.style.setProperty('--road-progress', String(self.progress));
      },
      onRefresh: self => {
        showExperience(Math.round(self.progress * (experienceCards.length - 1)));
        experienceStage.style.setProperty('--road-progress', String(self.progress));
      }
    });
  }
  railStops.forEach(stop => {
    stop.querySelector('button').addEventListener('click', () => showExperience(Number(stop.dataset.index)));
  });

  const noteCards = [...document.querySelectorAll('.note-card')];
  const notePickers = [...document.querySelectorAll('.note-picker')];
  const notePlate = document.querySelector('#deck-count');
  if (noteCards.length && notePickers.length && notePlate) {
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    let activeNoteIndex = -1;
    const openNoteCard = (card, open) => {
      card.classList.toggle('is-open', open);
      const toggle = card.querySelector('.card-toggle');
      const reveal = card.querySelector('.thought-unfold');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.cue-label').textContent = open ? 'Close the thought' : 'Open the thought';
      reveal.setAttribute('aria-hidden', String(!open));
      reveal.inert = !open;
    };
    const selectNote = index => {
      if (!Number.isInteger(index) || index < 0 || index >= noteCards.length || index === activeNoteIndex) return;
      activeNoteIndex = index;
      noteCards.forEach((card, cardIndex) => {
        const selected = cardIndex === index;
        card.classList.toggle('is-active', selected);
        card.inert = !selected;
        card.setAttribute('aria-hidden', String(!selected));
        card.style.setProperty('--layer', String(Math.abs(cardIndex - index)));
        card.style.zIndex = String(7 - Math.abs(cardIndex - index));
        card._pinned = false;
        card._suppressHover = false;
        openNoteCard(card, false);
      });
      notePickers.forEach((picker, pickerIndex) => picker.setAttribute('aria-pressed', String(pickerIndex === index)));
      notePlate.textContent = `PLATE / ${String(index + 1).padStart(2, '0')}`;
    };
    notePickers.forEach((picker, index) => {
      picker.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'touch') selectNote(index);
      });
      picker.addEventListener('focus', () => selectNote(index));
      picker.addEventListener('click', () => selectNote(index));
    });
    noteCards.forEach((card, index) => {
      const toggle = card.querySelector('.card-toggle');
      const togglePinned = () => {
        if (card._pinned) {
          card._pinned = false;
          card._suppressHover = true;
          openNoteCard(card, false);
        } else {
          card._pinned = true;
          openNoteCard(card, true);
        }
      };
      card.addEventListener('pointerenter', () => {
        if (finePointerQuery.matches && index === activeNoteIndex && !card._suppressHover) openNoteCard(card, true);
      });
      card.addEventListener('pointerleave', () => {
        card._suppressHover = false;
        if (finePointerQuery.matches && index === activeNoteIndex && !card._pinned && !card.contains(document.activeElement)) openNoteCard(card, false);
      });
      toggle.addEventListener('focus', () => {
        if (index === activeNoteIndex) openNoteCard(card, true);
      });
      toggle.addEventListener('blur', () => {
        if (index === activeNoteIndex && !card.matches(':hover') && !card._pinned) openNoteCard(card, false);
      });
      card.addEventListener('click', event => {
        if (index === activeNoteIndex && !event.target.closest('.card-toggle')) togglePinned();
      });
      toggle.addEventListener('click', togglePinned);
    });
    selectNote(0);
  }

  const cursor = document.querySelector('.cursor');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let heroLetterCenters = [];
  const measureHeroLetters = () => {
    heroLetterCenters = heroLetters.map(letter => {
      const rect = letter.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
  };
  if (finePointer && cursor) {
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let cursorX = pointerX;
    let cursorY = pointerY;
    cursor.style.transform = `translate(${cursorX}px, ${cursorY}px) translate(-50%, -50%)`;
    body.classList.add('has-pointer');
    let cursorFrame = 0;
    let heroIlluminated = false;
    const measureLetters = measureHeroLetters;
    const resetLetterScatter = () => heroLetters.forEach(letter => {
      letter.style.setProperty('--pointer-x', '0px');
      letter.style.setProperty('--pointer-y', '0px');
      letter.style.setProperty('--pointer-rotate', '0deg');
    });
    const updateLetterScatter = () => {
      const pointerTarget = document.elementFromPoint(cursorX, cursorY);
      if (reduceMotion || !heroIlluminated || !pointerTarget?.closest('#review-hero-object')) {
        resetLetterScatter();
        return;
      }
      const radius = 235;
      heroLetters.forEach((letter, index) => {
        const center = heroLetterCenters[index];
        if (!center) return;
        const dx = center.x - cursorX;
        const dy = center.y - cursorY;
        const distance = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - distance / radius);
        const force = influence * influence;
        const direction = distance > .1 ? 1 / distance : 0;
        letter.style.setProperty('--pointer-x', `${dx * direction * 30 * force}px`);
        letter.style.setProperty('--pointer-y', `${dy * direction * 21 * force}px`);
        letter.style.setProperty('--pointer-rotate', `${Math.sign(dx) * 3.2 * force}deg`);
      });
    };
    const animateCursor = () => {
      cursorFrame = 0;
      if (reduceMotion) {
        cursorX = pointerX;
        cursorY = pointerY;
      } else {
        cursorX += (pointerX - cursorX) * .22;
        cursorY += (pointerY - cursorY) * .22;
      }
      cursor.style.transform = `translate(${cursorX}px, ${cursorY}px) translate(-50%, -50%)`;
      if (hero && heroIlluminated) {
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty('--spot-x', `${cursorX - rect.left}px`);
        hero.style.setProperty('--spot-y', `${cursorY - rect.top}px`);
        updateLetterScatter();
      }
      if (!reduceMotion && (Math.abs(pointerX - cursorX) > .3 || Math.abs(pointerY - cursorY) > .3)) cursorFrame = requestAnimationFrame(animateCursor);
    };
    const scheduleCursor = () => { if (!cursorFrame) cursorFrame = requestAnimationFrame(animateCursor); };
    const updatePointer = event => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!cursor.classList.contains('is-visible')) {
        cursorX = pointerX;
        cursorY = pointerY;
        cursor.classList.add('is-visible');
      }
      const element = event.target instanceof Element ? event.target : null;
      const target = element?.closest('[data-cursor]');
      const interactiveTarget = element?.closest('a[href], button:not(:disabled), [role="button"]');
      const navTarget = element?.closest('.brand-lockup, .nav-link, .mobile-menu a');
      cursor.classList.toggle('is-active', Boolean(target || interactiveTarget));
      cursor.classList.toggle('is-navigation', Boolean(navTarget));
      cursor.querySelector('span').textContent = target?.dataset.cursor || (interactiveTarget ? (interactiveTarget.matches('a[href]') ? 'OPEN' : 'SELECT') : '');
      scheduleCursor();
    };
    const syncHeroSpot = () => {
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      const hit = document.elementFromPoint(pointerX, pointerY);
      const inside = pointerX >= rect.left && pointerX <= rect.right && pointerY >= rect.top && pointerY <= rect.bottom && Boolean(hit && hero.contains(hit));
      heroIlluminated = inside;
      hero.dataset.illuminated = String(inside);
      if (inside) scheduleCursor();
      else resetLetterScatter();
    };
    measureLetters();
    window.addEventListener('resize', measureLetters, { passive: true });
    if (document.fonts?.ready) document.fonts.ready.then(measureLetters);
    if (hero) {
      hero.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        pointerX = cursorX = event.clientX;
        pointerY = cursorY = event.clientY;
        cursor.classList.add('is-visible');
        heroIlluminated = true;
        hero.dataset.illuminated = 'true';
        scheduleCursor();
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        heroIlluminated = false;
        hero.dataset.illuminated = 'false';
        resetLetterScatter();
      }, { passive: true });
      window.addEventListener('scroll', syncHeroSpot, { passive: true });
    }
    window.addEventListener('pointermove', event => {
      updatePointer(event);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && cursorFrame) {
        cancelAnimationFrame(cursorFrame);
        cursorFrame = 0;
      } else if (!document.hidden) scheduleCursor();
    });
  }

  if (useScrollTrigger && document.fonts?.ready) {
    document.fonts.ready.then(() => window.ScrollTrigger?.refresh());
  }

})();
