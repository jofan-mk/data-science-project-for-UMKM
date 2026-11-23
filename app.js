/**
 * DSC LARPER — EDITORIAL POLICY & STATISTICAL MONOGRAPH CONTROLLER
 * - Editorial data-ink charts (direct inline labels, Tufte minimalism, zero boxed legends)
 * - Strict Emil Kowalski animation philosophy (.agents/skills/animate/SKILL.md & RECIPES.md)
 *   - Exact tokens: --ease-out (0.23,1,0.32,1), --ease-in-out (0.77,0,0.175,1), --ease-drawer (0.32,0.72,0,1)
 *   - Duplicated clip-path indicators, interruptible WAAPI directional swaps (0ms on keyboard),
 *     one-time IntersectionObserver data entrances, JS-measured Accordion, Drag-to-Dismiss Drawer,
 *     GPU translate3d instant-neighbor tooltip, mount-flag toast fallback.
 */

(function () {
  "use strict";

  const DATA = window.LARPER_DATA;
  if (!DATA) return;

  const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
  const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
  const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reducedMotionMq.matches;

  // Non-uniform diminishing stagger delays (RECIPES.md)
  function staggerDelay(idx) {
    const steps = [0, 45, 80, 108, 130, 148, 162, 174, 184, 192, 200];
    return steps[idx] !== undefined ? steps[idx] : 210;
  }

  // Interruptible WAAPI tracker
  const activeAnims = new WeakMap();
  function runAnim(el, keyframes, options) {
    if (!el || typeof el.animate !== "function") return null;
    const prev = activeAnims.get(el);
    if (prev) prev.cancel();
    const anim = el.animate(keyframes, options);
    activeAnims.set(el, anim);
    anim.addEventListener("finish", () => {
      if (activeAnims.get(el) === anim) activeAnims.delete(el);
    });
    return anim;
  }

  // One-time IntersectionObserver (never re-animates on scroll-back)
  const observedOnce = new WeakSet();
  function observeOnce(el, callback) {
    if (!el) return;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      callback();
      return;
    }
    if (observedOnce.has(el)) {
      callback();
      return;
    }
    observedOnce.add(el);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            io.unobserve(el);
            callback();
          }
        });
      },
      { threshold: 0.12 }
    );
    io.observe(el);
  }

  // Animate GPU horizontal bars from scaleX(0.02) -> data-scale
  function animateBarsIn(container) {
    if (!container) return;
    const bars = Array.from(container.querySelectorAll("[data-scale]"));
    bars.forEach((bar, idx) => {
      const target = Number(bar.getAttribute("data-scale")) || 0;
      const clamped = Math.max(0, Math.min(1, target));
      bar.style.transform = `scaleX(${clamped.toFixed(4)})`;

      if (prefersReducedMotion() || clamped <= 0.0001) return;

      runAnim(
        bar,
        [
          { transform: "scaleX(0.02)", opacity: 0.35 },
          { transform: `scaleX(${clamped.toFixed(4)})`, opacity: 1 }
        ],
        {
          duration: 280,
          delay: staggerDelay(idx),
          easing: EASE_OUT,
          fill: "backwards"
        }
      );
    });
  }

  // Directional swap for tab views & click-driven stage slides (0ms on keyboard)
  function animateDirectionalSwap(el, direction, { blurSeam = false, instant = false } = {}) {
    if (!el || instant) return;
    if (prefersReducedMotion()) {
      runAnim(el, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 150, easing: "ease" });
      return;
    }
    const shift = direction >= 0 ? 14 : -14;
    const fromFrame = blurSeam
      ? { opacity: 0.4, transform: `translateX(${shift}px)`, filter: "blur(2px)" }
      : { opacity: 0, transform: `translateX(${shift}px)` };
    const toFrame = blurSeam
      ? { opacity: 1, transform: "translateX(0px)", filter: "blur(0px)" }
      : { opacity: 1, transform: "translateX(0px)" };

    runAnim(el, [fromFrame, toFrame], {
      duration: blurSeam ? 240 : 220,
      easing: EASE_OUT
    });
  }

  const TAB_ORDER = ["overview", "stageshow", "simulator", "audit"];
  const state = {
    activeTab: "overview",
    brsChartMode: "raw",
    coefMode: "configA",
    stageIndex: 0,
    tooltipWarm: false,
    tooltipTimer: null,
    activeGemId: null,
    breakdownOpen: false,
    cmInitialized: false,
    simulator: {
      Business_Plan: 1,
      Initial_Capital: 1,
      Internet_Usage: 1,
      Industry_Experience: 8,
      Professional_Advice: 5,
      Marketing_Effort: 5,
      Education: 3,
      Parent_Business_Experience: 1,
      Partnership: 1,
      Owner_Gender: 1
    },
    decisionCalc: {
      threshold: 0.35,
      costFp: 1.0,
      costFn: 1.0
    }
  };

  const fmtDec = (val, digits = 2) =>
    Number(val).toLocaleString("id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });

  const fmtPct = (val, digits = 1) => `${fmtDec(val, digits)}%`;

  /* ========================================================================
     1. DUPLICATED CLIP-PATH INDICATORS (RECIPES.md)
     ======================================================================== */
  const clipUpdaters = [];

  function bindClipSegmented({ baseId, overlayId, buttonSelector, radius = "4px", isActiveFn, onSelect }) {
    const baseList = document.getElementById(baseId);
    const overlay = document.getElementById(overlayId);
    if (!baseList || !overlay) return () => { };

    const btns = Array.from(baseList.querySelectorAll(buttonSelector));

    function updateClip(targetBtn) {
      const activeBtn = targetBtn || btns.find(isActiveFn) || btns[0];
      if (!activeBtn) return;
      const listRect = baseList.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      if (listRect.width === 0) return;

      const leftPct = ((btnRect.left - listRect.left) / listRect.width) * 100;
      const rightPct = ((listRect.right - btnRect.right) / listRect.width) * 100;
      overlay.style.clipPath = `inset(0 ${Math.max(0, rightPct).toFixed(2)}% 0 ${Math.max(0, leftPct).toFixed(2)}% round ${radius})`;
    }

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        onSelect(btn, btns);
        updateClip(btn);
      });
    });

    clipUpdaters.push(() => updateClip());
    requestAnimationFrame(() => updateClip());
    return updateClip;
  }

  let switchTabGlobal = () => { };

  function initTabs() {
    const updateMainClip = bindClipSegmented({
      baseId: "tabs-base",
      overlayId: "tabs-overlay",
      buttonSelector: ".tab-btn",
      radius: "4px",
      isActiveFn: (btn) => btn.dataset.tab === state.activeTab,
      onSelect: (btn) => switchTab(btn.dataset.tab)
    });

    function switchTab(tabId) {
      if (state.activeTab === tabId) return;
      const prevIdx = TAB_ORDER.indexOf(state.activeTab);
      const nextIdx = TAB_ORDER.indexOf(tabId);
      const direction = nextIdx >= prevIdx ? 1 : -1;

      state.activeTab = tabId;
      const baseList = document.getElementById("tabs-base");
      const tabBtns = baseList ? Array.from(baseList.querySelectorAll(".tab-btn")) : [];
      tabBtns.forEach((btn) => {
        const isSelected = btn.dataset.tab === tabId;
        btn.setAttribute("aria-selected", isSelected ? "true" : "false");
        if (isSelected) updateMainClip(btn);
      });

      let activePanel = null;
      document.querySelectorAll(".view-panel").forEach((panel) => {
        const isTarget = panel.id === `view-${tabId}`;
        panel.classList.toggle("active", isTarget);
        if (isTarget) {
          panel.removeAttribute("hidden");
          activePanel = panel;
        } else {
          panel.setAttribute("hidden", "until-found");
        }
      });

      hideTooltip();
      animateDirectionalSwap(activePanel, direction, { blurSeam: false, instant: false });

      requestAnimationFrame(() => {
        clipUpdaters.forEach((fn) => fn());
      });

      if (tabId === "stageshow") {
        renderStageShow(state.stageIndex, { direction: 0, instant: true });
      } else if (tabId === "simulator") {
        updateSimulator();
        updateDecisionCalculator();
      } else if (tabId === "audit") {
        const auditBars = document.querySelector("#view-audit .gpu-bar-list");
        if (auditBars) animateBarsIn(auditBars);
      }
    }

    switchTabGlobal = switchTab;

    // Synchronize active tab when browser Find-in-Page (Ctrl+F) reveals hidden="until-found" panel (search-hidden-content)
    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const matchedTab = panel.id.replace(/^view-/, "");
        if (TAB_ORDER.includes(matchedTab)) {
          switchTab(matchedTab);
        }
      });
    });

    window.addEventListener("resize", () => {
      clipUpdaters.forEach((fn) => fn());
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        clipUpdaters.forEach((fn) => fn());
      });
    }

    document.getElementById("btn-launch-stageshow")?.addEventListener("click", () => switchTab("stageshow"));
    document.getElementById("btn-hero-try-scorer")?.addEventListener("click", () => switchTab("simulator"));
    document.getElementById("btn-jump-to-cost-sim")?.addEventListener("click", () => {
      switchTab("simulator");
      setTimeout(() => {
        document.getElementById("sec-cost-calculator")?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth"
        });
      }, 60);
    });
    document.getElementById("btn-view-full-audit")?.addEventListener("click", () => {
      switchTab("audit");
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    });
  }

  /* ========================================================================
     2. TOOLTIP ENGINE (RECIPES.md: GPU translate3d + 125ms / 0ms instant)
     ======================================================================== */
  const tooltipPosEl = document.getElementById("chart-tooltip-pos");
  const tooltipEl = document.getElementById("chart-tooltip");

  function showTooltip(evt, htmlContent) {
    if (!tooltipEl || !tooltipPosEl) return;
    clearTimeout(state.tooltipTimer);

    if (state.tooltipWarm) {
      tooltipEl.setAttribute("data-instant", "true");
    } else {
      tooltipEl.removeAttribute("data-instant");
    }

    tooltipEl.innerHTML = htmlContent;
    tooltipEl.setAttribute("data-hidden", "false");
    state.tooltipWarm = true;
    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    if (!tooltipEl || !tooltipPosEl) return;
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - pad;
    let originX = "left";
    let originY = "bottom";

    if (x + rect.width > window.innerWidth - 12) {
      x = evt.clientX - rect.width - pad;
      originX = "right";
    }
    if (y < 12) {
      y = evt.clientY + pad;
      originY = "top";
    }

    tooltipEl.style.setProperty("--transform-origin", `${originY} ${originX}`);
    tooltipPosEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.setAttribute("data-hidden", "true");
    clearTimeout(state.tooltipTimer);
    state.tooltipTimer = setTimeout(() => {
      state.tooltipWarm = false;
      tooltipEl.removeAttribute("data-instant");
    }, 350);
  }

  /* ========================================================================
     3. TOAST NOTIFICATION (RECIPES.md: 400ms ease + mount-flag fallback)
     ======================================================================== */
  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    region.appendChild(toast);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.setAttribute("data-mounted", "true");
      });
    });

    setTimeout(() => {
      toast.setAttribute("data-closing", "true");
      setTimeout(() => toast.remove(), 420);
    }, 2800);
  }

  /* ========================================================================
     4. KEY FIGURES LEDGER STRIP (Asymmetric primary emphasis, no card spam)
     ======================================================================== */
  function renderLedger() {
    const container = document.getElementById("kpi-strip");
    if (!container) return;

    // Order with primary finding first (+46,8 pp Adjusted Risk Difference)
    const ordered = [
      {
        primary: true,
        tone: "teal",
        kicker: "Temuan Utama · Firth G-Comp",
        label: "Adjusted Risk Difference (BRS ≥ 2)",
        value: "+46,8 pp",
        note: "P(Sukses) naik dari 1,5% ke 48,3% · 95% CI [38,3; 56,8]"
      },
      {
        tone: "neutral",
        kicker: "Phase 1.1 · Sampel Valid",
        label: "Populasi Bersih",
        value: "215 UMKM",
        note: "35 logical outliers (14,0%) di-drop dari 250 baris"
      },
      {
        tone: "rust",
        kicker: "Phase 1.2 · Imbalance",
        label: "Base Rate Sukses",
        value: "24,19%",
        note: "52 sukses vs 163 gagal · metrik wajib PR-AUC"
      },
      {
        tone: "cobalt",
        kicker: "Phase 5.2 · Nested CV",
        label: "PR-AUC Jujur",
        value: "0,764",
        note: "ROC-AUC 0,920 · Brier 0,102 setelah Platt OOF"
      },
      {
        tone: "teal",
        kicker: "Phase 6 · Ambang 0,35",
        label: "Lift Seleksi Seimbang",
        value: "2,85×",
        note: "58 lolos, 69% sukses (40/58), recall 77%"
      }
    ];

    container.innerHTML = ordered
      .map(
        (item) => `
      <div class="ledger-cell stagger-item" data-primary="${item.primary ? "true" : "false"}" data-tone="${item.tone}">
        <div>
          <div class="ledger-kicker">${item.kicker}</div>
          <div class="ledger-label">${item.label}</div>
        </div>
        <div class="ledger-value num">${item.value}</div>
        <div class="ledger-note">${item.note}</div>
      </div>
    `
      )
      .join("");
  }

  /* ========================================================================
     5. SECTION 01: BRS THRESHOLD EFFECT (Direct-Labeled FT/OWID SVG Chart)
     ======================================================================== */
  function renderBrsSection() {
    const tbody = document.querySelector("#table-brs-stats tbody");
    if (tbody) {
      tbody.innerHTML = DATA.phase2And3.brsDistribution
        .map(
          (row) => `
        <tr class="${row.score >= 2 ? "row-highlight" : ""}">
          <td class="mono"><strong>BRS = ${row.score}</strong></td>
          <td class="text-right num">${row.nObs}</td>
          <td class="text-right num">${row.nSuccess}</td>
          <td class="text-right num"><strong>${fmtPct(row.successRate, 1)}</strong></td>
          <td class="text-right mono">[${fmtPct(row.ciLower, 1)} – ${fmtPct(row.ciUpper, 1)}]</td>
          <td>
            <span class="state-tag ${row.score >= 2 ? "pass" : "fail"}">
              ${row.score >= 2 ? "Di atas ambang (≥ 2)" : "Di bawah ambang"}
            </span>
          </td>
        </tr>
      `
        )
        .join("");
    }

    const ctBody = document.querySelector("#table-crosstab-2d tbody");
    if (ctBody) {
      const ct = DATA.phase2And3.crosstab2D;
      ctBody.innerHTML =
        ct.rows
          .map(
            (r) => `
          <tr>
            <td><strong>${r.level}</strong></td>
            <td class="text-right num">${r.offline}</td>
            <td class="text-right num">${r.online}</td>
            <td class="text-right num"><strong>${r.total}</strong></td>
          </tr>
        `
          )
          .join("") +
        `
        <tr class="row-highlight">
          <td><strong>Total</strong></td>
          <td class="text-right num"><strong>${ct.totals.offline}</strong></td>
          <td class="text-right num"><strong>${ct.totals.online}</strong></td>
          <td class="text-right num"><strong>${ct.totals.grandTotal}</strong></td>
        </tr>
      `;
    }

    // 3 Strategic Red Flags as clean flat ruled trio
    const rfGrid = document.getElementById("red-flags-grid");
    if (rfGrid) {
      rfGrid.innerHTML = DATA.phase2And3.redFlags
        .map(
          (rf) => `
        <article class="ruled-trio-item">
          <span class="section-kicker">Catatan Kebijakan ${rf.number}</span>
          <h3 class="panel-title">${rf.title}</h3>
          <p class="panel-subtitle" style="line-height:1.55;">${rf.body}</p>
        </article>
      `
        )
        .join("");
    }

    bindClipSegmented({
      baseId: "brs-mode-base",
      overlayId: "brs-mode-overlay",
      buttonSelector: ".segmented-btn",
      radius: "3px",
      isActiveFn: (btn) => btn.dataset.mode === state.brsChartMode,
      onSelect: (btn, allBtns) => {
        const nextMode = btn.dataset.mode;
        if (state.brsChartMode === nextMode) return;
        state.brsChartMode = nextMode;
        allBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        drawBrsChart("chart-brs-threshold", { animate: true });
      }
    });

    const brsBox = document.getElementById("chart-brs-threshold");
    drawBrsChart("chart-brs-threshold", { animate: false });
    observeOnce(brsBox, () => animateBrsSvg(brsBox));
  }

  function animateBrsSvg(box) {
    if (!box || prefersReducedMotion()) return;
    const rects = Array.from(box.querySelectorAll(".brs-bar-rect"));
    rects.forEach((rect, idx) => {
      rect.style.transformBox = "fill-box";
      rect.style.transformOrigin = "center bottom";
      runAnim(
        rect,
        [
          { transform: "scaleY(0.06)", opacity: 0.4 },
          { transform: "scaleY(1)", opacity: 0.94 }
        ],
        {
          duration: 280,
          delay: staggerDelay(idx),
          easing: EASE_OUT,
          fill: "backwards"
        }
      );
    });

    const overlays = Array.from(box.querySelectorAll(".brs-overlay-reveal"));
    overlays.forEach((el, idx) => {
      runAnim(el, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        delay: 110 + idx * 30,
        easing: EASE_OUT,
        fill: "backwards"
      });
    });
  }

  function drawBrsChart(targetContainerId = "chart-brs-threshold", { animate = true } = {}) {
    const box = document.getElementById(targetContainerId);
    if (!box) return;

    const isFirth = state.brsChartMode === "firth" && targetContainerId === "chart-brs-threshold";

    if (targetContainerId === "chart-brs-threshold") {
      const titleEl = document.getElementById("brs-chart-title");
      const subEl = document.getElementById("brs-chart-subtitle");
      if (isFirth) {
        if (titleEl) titleEl.textContent = "Probabilitas marginal terstandarisasi (Firth G-Computation)";
        if (subEl) subEl.textContent = "Setelah kontrol pendidikan, pengalaman, keluarga, pendampingan, dan gender: selisih risiko +46,8 poin persen.";
      } else {
        if (titleEl) titleEl.textContent = "Probabilitas sukses per skor BRS_Strict dengan pita kepercayaan Wilson 95%";
        if (subEl) subEl.textContent = "Garis putus-putus menandai ambang struktural BRS_Strict ≥ 2. Arahkan kursor pada batang untuk detail Wilson CI.";
      }
    }

    const W = 640;
    const H = 305;
    const padL = 46;
    const padR = 20;
    const padT = 30;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yToPx = (pct) => padT + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

    let barsSvg = "";
    const gridLines = [0, 25, 50, 75, 100]
      .map((g) => {
        const y = yToPx(g);
        return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${g}%</text>
      `;
      })
      .join("");

    if (!isFirth) {
      const items = DATA.phase2And3.brsDistribution;
      const colW = plotW / items.length;
      const barW = 72;

      barsSvg = items
        .map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const y = yToPx(d.successRate);
          const h = Math.max(3, padT + plotH - y);
          const yCiHigh = yToPx(d.ciUpper);
          const yCiLow = yToPx(d.ciLower);
          const fill = d.score >= 2 ? "var(--ink-teal)" : "var(--ink-stone)";

          return `
          <g class="svg-bar-group" data-idx="${idx}" style="cursor:pointer;">
            <rect class="brs-bar-rect" x="${x}" y="${y}" width="${barW}" height="${h}" rx="2" fill="${fill}" opacity="0.92" />
            <!-- Wilson 95% CI Error Whisker -->
            <g class="brs-overlay-reveal">
              <line x1="${cx}" y1="${yCiHigh}" x2="${cx}" y2="${yCiLow}" stroke="var(--ink-rust)" stroke-width="2" />
              <line x1="${cx - 7}" y1="${yCiHigh}" x2="${cx + 7}" y2="${yCiHigh}" stroke="var(--ink-rust)" stroke-width="2" />
              <line x1="${cx - 7}" y1="${yCiLow}" x2="${cx + 7}" y2="${yCiLow}" stroke="var(--ink-rust)" stroke-width="2" />
              <text x="${cx}" y="${Math.min(y, yCiHigh) - 18}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="600" font-family="var(--font-mono)">${fmtPct(d.successRate, 1)}</text>
              <text x="${cx}" y="${Math.min(y, yCiHigh) - 5}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">n=${d.nObs}</text>
            </g>
            <text x="${cx}" y="${H - 14}" text-anchor="middle" fill="var(--text-primary)" font-size="11.5" font-weight="600" font-family="var(--font-mono)">BRS = ${d.score}</text>
          </g>
        `;
        })
        .join("");

      const threshX = padL + colW * 2;
      barsSvg += `
        <g class="brs-overlay-reveal">
          <line x1="${threshX}" y1="${padT - 8}" x2="${threshX}" y2="${padT + plotH}" stroke="var(--ink-rust)" stroke-width="1.6" stroke-dasharray="5 4" />
          <text x="${threshX + 10}" y="${padT + 10}" fill="var(--ink-rust)" font-size="11" font-weight="600" font-family="var(--font-sans)">Ambang struktural BRS ≥ 2</text>
          <text x="${threshX + 10}" y="${padT + 24}" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">1/103 sukses (&lt;2) → 51/112 sukses (≥2)</text>
        </g>
      `;
    } else {
      const firthItems = [
        { label: "Kontrafaktual BRS < 2", rate: 1.5, sub: "1 dari 103 aktual", fill: "var(--ink-stone)" },
        { label: "Kontrafaktual BRS ≥ 2", rate: 48.3, sub: "Adjusted RD: +46,8 pp", fill: "var(--ink-teal)" }
      ];
      const colW = plotW / 2;
      const barW = 112;

      barsSvg = firthItems
        .map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const y = yToPx(d.rate);
          const h = Math.max(4, padT + plotH - y);
          return `
          <g class="svg-bar-group">
            <rect class="brs-bar-rect" x="${x}" y="${y}" width="${barW}" height="${h}" rx="2" fill="${d.fill}" opacity="0.94" />
            <g class="brs-overlay-reveal">
              <text x="${cx}" y="${y - 20}" text-anchor="middle" fill="var(--text-primary)" font-size="14" font-weight="600" font-family="var(--font-mono)">${fmtPct(d.rate, 1)}</text>
              <text x="${cx}" y="${y - 6}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5">${d.sub}</text>
            </g>
            <text x="${cx}" y="${H - 14}" text-anchor="middle" fill="var(--text-primary)" font-size="11.5" font-weight="600">${d.label}</text>
          </g>
        `;
        })
        .join("");
    }

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Grafik Threshold Effect BRS_Strict">
        ${gridLines}
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border-ink)" stroke-width="1.2" />
        ${barsSvg}
      </svg>
    `;

    if (animate) animateBrsSvg(box);

    if (!isFirth) {
      box.querySelectorAll(".svg-bar-group").forEach((g) => {
        const idx = Number(g.getAttribute("data-idx"));
        const d = DATA.phase2And3.brsDistribution[idx];
        g.addEventListener("mouseenter", (evt) => {
          showTooltip(
            evt,
            `
            <div><strong>${d.label}</strong></div>
            <div style="margin-top:4px;" class="mono">
              Sukses: <strong>${d.nSuccess} / ${d.nObs} (${fmtPct(d.successRate, 1)})</strong><br/>
              Wilson 95% CI: <strong>[${fmtPct(d.ciLower, 1)} – ${fmtPct(d.ciUpper, 1)}]</strong>
            </div>
            <div style="margin-top:5px; color:var(--text-secondary);">${d.interpretation}</div>
          `
          );
        });
        g.addEventListener("mousemove", moveTooltip);
        g.addEventListener("mouseleave", hideTooltip);
      });
    }
  }

  /* ========================================================================
     6. SECTION 02: PHASE 1 — CLEANING, PERMUTATION, VIF & MUTUAL INFORMATION
     ======================================================================== */
  function renderPhase1Section() {
    const demoBody = document.querySelector("#table-demographic-signal tbody");
    if (demoBody) {
      demoBody.innerHTML = DATA.phase1.demographicSignal
        .map(
          (r) => `
        <tr class="${r.decision.includes("DROPPED") ? "row-zero" : "row-highlight"}">
          <td class="mono"><strong>${r.feature}</strong></td>
          <td class="text-right mono">${fmtDec(r.gini, 4)}</td>
          <td class="text-right mono"><strong>${fmtDec(r.permutation, 4)}</strong></td>
          <td>
            <span class="state-tag ${r.decision === "RETAINED" ? "pass" : "fail"}">${r.decision}</span>
          </td>
        </tr>
      `
        )
        .join("");
    }

    const sampleBody = document.querySelector("#table-sample-clean tbody");
    if (sampleBody) {
      sampleBody.innerHTML = DATA.phase1.cleaning.sampleRows
        .map(
          (s) => `
        <tr>
          <td class="mono"><strong>#${s.id}</strong></td>
          <td class="text-right num">${s.Age}</td>
          <td class="text-right num">${s.Education}</td>
          <td class="text-right num">${s.Initial_Capital}</td>
          <td class="text-right num">${s.Financial_Record_Keeping}</td>
          <td class="text-right num">${s.Internet_Usage}</td>
          <td class="text-right num">${s.Business_Plan}</td>
          <td class="text-right num">${s.Marketing_Effort}</td>
          <td class="text-right num">${s.Industry_Experience}</td>
          <td class="text-right num">${s.Professional_Advice}</td>
          <td class="text-right num">${s.Success}</td>
        </tr>
      `
        )
        .join("");
    }

    const miList = document.getElementById("mi-bar-list");
    if (miList) {
      const maxMi = DATA.phase1.mutualInformation[0].mi;
      miList.innerHTML = DATA.phase1.mutualInformation
        .map((item) => {
          const ratio = Math.max(0.02, item.mi / maxMi);
          const colorClass =
            item.feature === "Financial_Record_Keeping"
              ? "ochre"
              : item.mi < 0.005
                ? "stone"
                : "";
          return `
          <div class="gpu-bar-row" title="${item.role}">
            <span class="gpu-bar-label mono">${item.rank}. ${item.feature}</span>
            <div class="gpu-bar-track">
              <div class="gpu-bar-fill ${colorClass}" data-scale="${ratio.toFixed(4)}" style="transform: scaleX(${ratio.toFixed(4)});"></div>
            </div>
            <span class="gpu-bar-val">${fmtDec(item.mi, 5)}</span>
          </div>
        `;
        })
        .join("");
      observeOnce(miList, () => animateBarsIn(miList));
    }

    const vifBody = document.querySelector("#table-vif tbody");
    if (vifBody) {
      vifBody.innerHTML = DATA.phase1.vif
        .map(
          (v) => `
        <tr>
          <td class="mono">${v.feature}</td>
          <td class="text-right mono"><strong>${fmtDec(v.vif, 3)}</strong></td>
        </tr>
      `
        )
        .join("");
    }

    // Correlation Matrix 4x4 with restrained data-encoded cell shading
    const corrThead = document.querySelector("#table-corr-matrix thead");
    const corrTbody = document.querySelector("#table-corr-matrix tbody");
    if (corrThead && corrTbody) {
      const cm = DATA.phase1.correlationMatrix;
      corrThead.innerHTML = `
        <tr>
          <th>Pilar</th>
          ${cm.shortLabels.map((l) => `<th class="text-right">${l}</th>`).join("")}
        </tr>
      `;
      corrTbody.innerHTML = cm.rows
        .map(
          (row, i) => `
        <tr>
          <td class="mono"><strong>${cm.shortLabels[i]}</strong></td>
          ${row
              .map((val, j) => {
                const bgStyle =
                  i === j
                    ? "background:var(--bg-recessed); font-weight:600; color:var(--text-muted);"
                    : Math.abs(val) >= 0.1
                      ? val > 0
                        ? "background:var(--tint-teal);"
                        : "background:var(--tint-rust);"
                      : "";
                return `<td class="text-right mono" style="${bgStyle}">${fmtDec(val, 3)}</td>`;
              })
              .join("")}
        </tr>
      `
        )
        .join("");
    }
  }

  /* ========================================================================
     7. SECTION 03: PHASE 4 & 5 — L1 COEFFICIENTS, NESTED CV & PLATT CURVE
     ======================================================================== */
  function renderPhase4And5Section() {
    renderL1CoefChart({ animate: false });
    const l1Box = document.getElementById("l1-coef-chart");
    observeOnce(l1Box, () => animateBarsIn(l1Box));

    bindClipSegmented({
      baseId: "coef-mode-base",
      overlayId: "coef-mode-overlay",
      buttonSelector: ".segmented-btn",
      radius: "3px",
      isActiveFn: (btn) => btn.dataset.mode === state.coefMode,
      onSelect: (btn, allBtns) => {
        const nextMode = btn.dataset.mode;
        if (state.coefMode === nextMode) return;
        state.coefMode = nextMode;
        allBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        renderL1CoefChart({ animate: true });
      }
    });

    const arenaBody = document.querySelector("#table-model-arena tbody");
    if (arenaBody) {
      arenaBody.innerHTML = `
        <tr>
          <td>Baseline Logistic Regression (25-Fold)</td>
          <td class="text-right mono">0,798</td>
          <td class="text-right mono">0,806</td>
          <td class="text-right mono">0,926</td>
          <td class="mono">balanced</td>
        </tr>
        <tr>
          <td>Baseline Random Forest (25-Fold)</td>
          <td class="text-right mono">0,755</td>
          <td class="text-right mono">0,765</td>
          <td class="text-right mono">0,910</td>
          <td class="mono">depth=5</td>
        </tr>
        <tr class="row-highlight">
          <td><strong>Tuned L1 Logistic Regression</strong></td>
          <td class="text-right mono"><strong>0,803</strong></td>
          <td class="text-right mono">0,810</td>
          <td class="text-right mono">0,927</td>
          <td class="mono">C=1,0, l1</td>
        </tr>
        <tr class="row-highlight">
          <td><strong>Nested CV L1 Logistic (Jujur)</strong></td>
          <td class="text-right mono"><strong>0,764 (±0,123)</strong></td>
          <td class="text-right mono"><strong>0,787</strong></td>
          <td class="text-right mono"><strong>0,920</strong></td>
          <td class="mono">Outer 5×2</td>
        </tr>
        <tr>
          <td>Nested CV Random Forest (Jujur)</td>
          <td class="text-right mono">0,734 (±0,119)</td>
          <td class="text-right mono">0,759</td>
          <td class="text-right mono">0,905</td>
          <td class="mono">depth=3, leaf=5</td>
        </tr>
      `;
    }

    const calBody = document.querySelector("#table-calibration-metrics tbody");
    if (calBody) {
      calBody.innerHTML = DATA.phase4And5.calibration.metrics
        .map(
          (m) => `
        <tr>
          <td><strong>${m.metric}</strong></td>
          <td class="text-right mono" style="color:var(--ink-rust);">${fmtDec(m.raw, 3)}</td>
          <td class="text-right mono" style="color:var(--ink-teal);"><strong>${fmtDec(m.platt, 3)}</strong></td>
          <td>${m.ideal}</td>
        </tr>
      `
        )
        .join("");
    }

    const calBox = document.getElementById("chart-calibration-curve");
    drawCalibrationCurve("chart-calibration-curve", { animate: false });
    observeOnce(calBox, () => animateSvgCurveReveal(calBox));
  }

  function renderL1CoefChart({ animate = true } = {}) {
    const container = document.getElementById("l1-coef-chart");
    if (!container) return;

    const isConfigB = state.coefMode === "configB";
    const titleEl = document.getElementById("coef-card-title");
    const subEl = document.getElementById("coef-card-subtitle");

    if (isConfigB) {
      if (titleEl) titleEl.textContent = "Seleksi tertanam L1 pada Konfigurasi B (11 fitur mentah tanpa BRS)";
      if (subEl) subEl.textContent = "Validasi silang EDA: L1 di dalam tiap fold secara independen menolkan Age (0,000) dan Owner_Gender (0,000).";
    } else {
      if (titleEl) titleEl.textContent = "Bobot pengaruh Log-Odds model juara (Konfigurasi A, L1 Penalty)";
      if (subEl) subEl.textContent = "BRS_Strict (+3,0569) mendominasi prediksi; Owner_Gender ditekan menjadi tepat 0,0000.";
    }

    const items = isConfigB
      ? DATA.phase7.configBEmbeddedL1.map((d) => ({
        feature: d.feature,
        coef: d.coef,
        note: d.status
      }))
      : DATA.phase4And5.l1Coefficients;

    const maxPos = 3.1;
    const maxNeg = 0.45;

    container.innerHTML = items
      .map((item) => {
        const isZero = Math.abs(item.coef) < 1e-6;
        const posScale = item.coef > 0 ? Math.min(1, item.coef / maxPos) : 0;
        const negScale = item.coef < 0 ? Math.min(1, Math.abs(item.coef) / maxNeg) : 0;
        const valColor = isZero
          ? "var(--ink-ochre)"
          : item.coef > 0
            ? "var(--ink-teal)"
            : "var(--ink-rust)";

        return `
        <div class="coef-row" title="${item.note || ""}">
          <span class="mono" style="font-weight:500; ${isZero ? "color:var(--ink-ochre);" : ""}">
            ${item.feature}
          </span>
          <div class="coef-track">
            <div class="coef-zero-line"></div>
            <div class="coef-bar-pos" data-scale="${posScale.toFixed(4)}" style="transform: scaleX(${posScale.toFixed(4)});"></div>
            <div class="coef-bar-neg" data-scale="${negScale.toFixed(4)}" style="transform: scaleX(${negScale.toFixed(4)});"></div>
          </div>
          <span class="text-right mono" style="font-weight:600; color:${valColor};">
            ${item.coef > 0 ? "+" : ""}${fmtDec(item.coef, isConfigB ? 3 : 4)}
          </span>
        </div>
      `;
      })
      .join("");

    if (animate) animateBarsIn(container);
  }

  function animateSvgCurveReveal(box) {
    if (!box || prefersReducedMotion()) return;
    const curvesLayer = box.querySelector(".svg-curves-layer");
    if (curvesLayer) {
      runAnim(
        curvesLayer,
        [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }],
        {
          duration: 500,
          easing: EASE_IN_OUT,
          fill: "both"
        }
      );
    }

    const pts = Array.from(box.querySelectorAll(".cal-pt, .sweep-pt"));
    pts.forEach((pt, idx) => {
      runAnim(
        pt,
        [
          { opacity: 0, transform: "scale(0.85)" },
          { opacity: 1, transform: "scale(1)" }
        ],
        {
          duration: 180,
          delay: 160 + Math.min(260, idx * 14),
          easing: EASE_OUT,
          fill: "backwards"
        }
      );
    });
  }

  // Calibration curve with DIRECT INLINE LABELS (zero boxed legend clutter)
  function drawCalibrationCurve(targetId = "chart-calibration-curve", { animate = true } = {}) {
    const box = document.getElementById(targetId);
    if (!box) return;

    const W = 560;
    const H = 285;
    const padL = 46;
    const padR = 26;
    const padT = 22;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xToPx = (v) => padL + v * plotW;
    const yToPx = (v) => padT + plotH - v * plotH;

    const cal = DATA.phase4And5.calibration;
    const toPath = (pts) =>
      pts
        .map((p, i) => `${i === 0 ? "M" : "L"}${xToPx(p.meanPred).toFixed(1)},${yToPx(p.fracPos).toFixed(1)}`)
        .join(" ");

    const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const grid = ticks
      .map((t) => {
        const x = xToPx(t);
        const y = yToPx(t);
        return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${t.toFixed(1)}</text>
        <text x="${x}" y="${H - 18}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${t.toFixed(1)}</text>
      `;
      })
      .join("");

    const rawCircles = cal.curveRaw
      .map(
        (p) => `
      <circle class="cal-pt" data-series="Raw (class_weight=balanced)" data-pred="${p.meanPred}" data-actual="${p.fracPos}"
        cx="${xToPx(p.meanPred)}" cy="${yToPx(p.fracPos)}" r="5" fill="var(--ink-rust)" stroke="var(--bg-surface)" stroke-width="1.5" style="cursor:pointer;" />
    `
      )
      .join("");

    const plattCircles = cal.curvePlatt
      .map(
        (p) => `
      <circle class="cal-pt" data-series="Terkalibrasi (Platt OOF)" data-pred="${p.meanPred}" data-actual="${p.fracPos}"
        cx="${xToPx(p.meanPred)}" cy="${yToPx(p.fracPos)}" r="5" fill="var(--ink-teal)" stroke="var(--bg-surface)" stroke-width="1.5" style="cursor:pointer;" />
    `
      )
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Kurva Kalibrasi Platt Scaling">
        ${grid}
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border-ink)" stroke-width="1.1" />
        <!-- Ideal diagonal -->
        <line x1="${xToPx(0)}" y1="${yToPx(0)}" x2="${xToPx(1)}" y2="${yToPx(1)}" stroke="var(--text-muted)" stroke-width="1.2" stroke-dasharray="4 4" />
        <text x="${xToPx(0.97)}" y="${yToPx(0.95) - 6}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">Ideal (y = x)</text>
        <!-- Animated curves layer -->
        <g class="svg-curves-layer">
          <path d="${toPath(cal.curveRaw)}" fill="none" stroke="var(--ink-rust)" stroke-width="2.2" />
          <path d="${toPath(cal.curvePlatt)}" fill="none" stroke="var(--ink-teal)" stroke-width="2.5" />
        </g>
        ${rawCircles}
        ${plattCircles}
        <!-- Direct inline curve labels (Tufte/FT pattern) -->
        <text x="${xToPx(0.45)}" y="${yToPx(0.55)}" text-anchor="end" fill="var(--ink-teal)" font-size="11" font-weight="600">Terkalibrasi Platt</text>
        <text x="${xToPx(0.45)}" y="${yToPx(0.55) + 13}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">Brier 0,102</text>
        <text x="${xToPx(0.68)}" y="${yToPx(0.37)}" text-anchor="start" fill="var(--ink-rust)" font-size="11" font-weight="600">Raw balanced</text>
        <text x="${xToPx(0.68)}" y="${yToPx(0.37) + 13}" text-anchor="start" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">Terinflasi (0,344)</text>
        <text x="${padL + plotW / 2}" y="${H - 2}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">Rata-rata probabilitas prediksi</text>
      </svg>
    `;

    if (animate) animateSvgCurveReveal(box);

    box.querySelectorAll(".cal-pt").forEach((pt) => {
      pt.addEventListener("mouseenter", (evt) => {
        const series = pt.getAttribute("data-series");
        const pred = Number(pt.getAttribute("data-pred"));
        const actual = Number(pt.getAttribute("data-actual"));
        showTooltip(
          evt,
          `
          <div><strong>${series}</strong></div>
          <div class="mono" style="margin-top:4px;">
            Prediksi bin: <strong>${fmtPct(pred * 100, 1)}</strong><br/>
            Sukses aktual: <strong>${fmtPct(actual * 100, 1)}</strong>
          </div>
        `
        );
      });
      pt.addEventListener("mousemove", moveTooltip);
      pt.addEventListener("mouseleave", hideTooltip);
    });
  }

  /* ========================================================================
     8. SECTION 04: PHASE 6 — DECISION LAYER & TRADE-OFF CURVE
     ======================================================================== */
  function renderPhase6Section() {
    const scenGrid = document.getElementById("policy-scenarios-grid");
    if (scenGrid) {
      scenGrid.innerHTML = DATA.phase6.scenarios
        .map(
          (s) => `
        <article class="ruled-trio-item ${s.recommended ? "featured" : ""}">
          <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <span class="section-kicker">Ambang t = ${fmtDec(s.threshold, 2)}</span>
            <span class="mono" style="font-size:0.78rem; font-weight:600; color:var(--ink-teal);">Lift ${s.lift}</span>
          </div>
          <h3 class="panel-title">${s.name}</h3>
          <div class="mono" style="font-size:0.86rem; color:var(--text-primary); padding:4px 0;">
            <strong>${s.selectedCount}/215</strong> lolos · <strong style="color:var(--ink-teal);">${s.precisionPct}%</strong> sukses · <strong style="color:var(--ink-cobalt);">${s.recallPct}%</strong> recall
          </div>
          <p class="panel-subtitle" style="line-height:1.5;">${s.useCase}</p>
        </article>
      `
        )
        .join("");
    }

    const transBody = document.querySelector("#table-policy-translation tbody");
    if (transBody) {
      transBody.innerHTML = DATA.phase6.scenarios
        .map(
          (s) => `
        <tr class="${s.recommended ? "row-highlight" : ""}">
          <td><strong>${s.name.split(" ")[0]}</strong></td>
          <td class="text-right mono">${fmtDec(s.threshold, 2)}</td>
          <td class="text-right mono">${s.selectedCount}/215</td>
          <td class="text-right mono"><strong>${s.precisionPct}%</strong></td>
          <td class="text-right mono"><strong>${s.lift}</strong></td>
          <td class="text-right mono">${s.recallPct}%</td>
          <td class="text-right mono">${s.fn}</td>
        </tr>
      `
        )
        .join("");
    }

    const tradeoffBox = document.getElementById("chart-tradeoff-overview");
    drawTradeoffCurve("chart-tradeoff-overview", { animate: false });
    observeOnce(tradeoffBox, () => animateSvgCurveReveal(tradeoffBox));
  }

  // Trade-off curve with DIRECT INLINE END-LABELS (Precision vs Recall)
  function drawTradeoffCurve(targetId = "chart-tradeoff-overview", { animate = true } = {}) {
    const box = document.getElementById(targetId);
    if (!box) return;

    const W = 640;
    const H = 295;
    const padL = 44;
    const padR = 76;
    const padT = 26;
    const padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xToPx = (t) => padL + ((t - 0.05) / 0.85) * plotW;
    const yToPx = (pct) => padT + plotH - (pct / 100) * plotH;

    const sweep = DATA.phase6.sweep;
    const last = sweep[sweep.length - 1];
    const precPath = sweep
      .map((r, i) => `${i === 0 ? "M" : "L"}${xToPx(r.threshold).toFixed(1)},${yToPx(r.precision * 100).toFixed(1)}`)
      .join(" ");
    const recPath = sweep
      .map((r, i) => `${i === 0 ? "M" : "L"}${xToPx(r.threshold).toFixed(1)},${yToPx(r.recall * 100).toFixed(1)}`)
      .join(" ");

    const yGrid = [0, 25, 50, 75, 100]
      .map((g) => {
        const y = yToPx(g);
        return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${g}%</text>
      `;
      })
      .join("");

    const xTicks = [0.1, 0.25, 0.35, 0.6, 0.8]
      .map((t) => `<text x="${xToPx(t)}" y="${H - 16}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">${fmtDec(t, 2)}</text>`)
      .join("");

    const scenarioLines = [
      { t: 0.25, label: "Inklusif", color: "var(--text-muted)" },
      { t: 0.35, label: "Seimbang", color: "var(--ink-teal)" },
      { t: 0.60, label: "Ketat", color: "var(--text-muted)" }
    ]
      .map((s) => {
        const x = xToPx(s.t);
        return `
        <line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="${s.color}" stroke-width="${s.t === 0.35 ? "1.6" : "1"}" stroke-dasharray="4 4" />
        <text x="${x}" y="${padT - 8}" text-anchor="middle" fill="${s.color}" font-size="10" font-weight="600" font-family="var(--font-mono)">${s.label}</text>
      `;
      })
      .join("");

    const baseRateY = yToPx(24.19);

    const pointsSvg = sweep
      .map(
        (r, idx) => `
      <circle class="sweep-pt" data-idx="${idx}" cx="${xToPx(r.threshold)}" cy="${yToPx(r.precision * 100)}" r="4" fill="var(--ink-cobalt)" stroke="var(--bg-surface)" stroke-width="1.2" style="cursor:pointer;" />
      <circle class="sweep-pt" data-idx="${idx}" cx="${xToPx(r.threshold)}" cy="${yToPx(r.recall * 100)}" r="4" fill="var(--ink-ochre)" stroke="var(--bg-surface)" stroke-width="1.2" style="cursor:pointer;" />
    `
      )
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Kurva Trade-Off Precision vs Recall">
        ${yGrid}
        ${xTicks}
        ${scenarioLines}
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border-ink)" stroke-width="1.1" />
        <!-- Base rate 24.2% -->
        <line x1="${padL}" y1="${baseRateY}" x2="${W - padR}" y2="${baseRateY}" stroke="var(--ink-rust)" stroke-width="1.2" stroke-dasharray="3 3" />
        <text x="${padL + 6}" y="${baseRateY - 5}" fill="var(--ink-rust)" font-size="10" font-family="var(--font-mono)">Base rate tanpa seleksi (24,2%)</text>
        <!-- Animated curves layer -->
        <g class="svg-curves-layer">
          <path d="${precPath}" fill="none" stroke="var(--ink-cobalt)" stroke-width="2.4" />
          <path d="${recPath}" fill="none" stroke="var(--ink-ochre)" stroke-width="2.4" />
        </g>
        ${pointsSvg}
        <!-- Direct inline end-labels (Tufte/FT) -->
        <text x="${xToPx(last.threshold) + 10}" y="${yToPx(last.precision * 100) + 4}" fill="var(--ink-cobalt)" font-size="11" font-weight="600">Precision</text>
        <text x="${xToPx(last.threshold) + 10}" y="${yToPx(last.recall * 100) + 4}" fill="var(--ink-ochre)" font-size="11" font-weight="600">Recall</text>
        <text x="${padL + plotW / 2}" y="${H - 1}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">Ambang probabilitas terkalibrasi (t)</text>
      </svg>
    `;

    if (animate) animateSvgCurveReveal(box);

    box.querySelectorAll(".sweep-pt").forEach((pt) => {
      const idx = Number(pt.getAttribute("data-idx"));
      const r = sweep[idx];
      pt.addEventListener("mouseenter", (evt) => {
        showTooltip(
          evt,
          `
          <div><strong>Ambang t = ${fmtDec(r.threshold, 2)}</strong></div>
          <div class="mono" style="margin-top:4px;">
            Lolos: <strong>${r.selected} / 215</strong> (TP=${r.tp}, FP=${r.fp})<br/>
            Precision: <strong>${fmtPct(r.precision * 100, 1)}</strong> · Recall: <strong>${fmtPct(r.recall * 100, 1)}</strong><br/>
            F1: <strong>${fmtDec(r.f1, 3)}</strong> · FN Dibina: <strong>${r.fn}</strong>
          </div>
        `
        );
      });
      pt.addEventListener("mousemove", moveTooltip);
      pt.addEventListener("mouseleave", hideTooltip);
    });
  }

  /* ========================================================================
     9. SECTION 05 & 06: PHASE 7 BENCHMARK & APPENDICES A/B
     ======================================================================== */
  function renderPhase7AndAppendices() {
    const benchGrid = document.getElementById("config-benchmark-cards");
    if (benchGrid) {
      benchGrid.innerHTML = DATA.phase7.configAudit
        .map(
          (c, i) => `
        <article class="ruled-trio-item ${i === 0 ? "featured" : ""}">
          <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <span class="section-kicker">${c.numFeatures} fitur · ${c.role}</span>
          </div>
          <h3 class="panel-title">${c.config}</h3>
          <div class="mono" style="font-size:0.86rem; padding:4px 0;">
            PR-AUC <strong style="color:var(--ink-teal);">${fmtDec(c.prAucMean, 3)}</strong> · F1 <strong>${fmtDec(c.macroF1, 3)}</strong> · ROC <strong>${fmtDec(c.rocAuc, 3)}</strong>
          </div>
          <p class="panel-subtitle" style="line-height:1.55;">${c.explanation}</p>
        </article>
      `
        )
        .join("");
    }

    const firthOverviewBody = document.querySelector("#table-firth-overview tbody");
    const firthFullBody = document.querySelector("#table-firth-full tbody");

    if (firthOverviewBody) {
      firthOverviewBody.innerHTML = DATA.appendixA.table
        .filter((r) => r.term !== "Intercept")
        .map(
          (r) => `
        <tr class="${r.highlight ? "row-highlight" : ""}">
          <td class="mono"><strong>${r.term}</strong></td>
          <td class="text-right mono">${r.coef > 0 ? "+" : ""}${fmtDec(r.coef, 4)}</td>
          <td class="text-right mono"><strong>${r.or}</strong></td>
          <td class="text-right mono">[${r.ciLow}–${r.ciHigh}]</td>
          <td class="text-right mono">${fmtDec(r.pWald, 4)}</td>
        </tr>
      `
        )
        .join("");
    }

    if (firthFullBody) {
      firthFullBody.innerHTML = DATA.appendixA.table
        .map(
          (r) => `
        <tr class="${r.highlight ? "row-highlight" : ""}">
          <td class="mono"><strong>${r.term}</strong></td>
          <td class="text-right mono">${r.coef > 0 ? "+" : ""}${fmtDec(r.coef, 4)}</td>
          <td class="text-right mono">${fmtDec(r.se, 4)}</td>
          <td class="text-right mono"><strong>${r.or}</strong></td>
          <td class="text-right mono">${r.ciLow}</td>
          <td class="text-right mono">${r.ciHigh}</td>
          <td class="text-right mono">${fmtDec(r.pWald, 4)}</td>
        </tr>
      `
        )
        .join("");
    }

    const hgOverviewBody = document.querySelector("#table-hiddengems-overview tbody");
    if (hgOverviewBody) {
      hgOverviewBody.innerHTML = DATA.appendixB.hiddenGems
        .map(
          (g) => `
        <tr class="gem-row-clickable" data-gem-id="${g.id}" tabindex="0" role="button" aria-label="Buka detail Hidden Gem #${g.id} ${g.archetype}">
          <td class="mono"><strong>#${g.id}</strong></td>
          <td><strong>${g.archetype}</strong></td>
          <td class="text-right mono">${g.Initial_Capital}</td>
          <td class="text-right mono">${g.Marketing_Effort}/7</td>
          <td class="text-right mono">${g.Industry_Experience} thn</td>
          <td class="text-right mono">${g.Professional_Advice}/7</td>
          <td class="text-right mono"><strong style="color:var(--ink-teal);">${g.BRS_Strict}</strong></td>
        </tr>
      `
        )
        .join("");

      hgOverviewBody.querySelectorAll("[data-gem-id]").forEach((row) => {
        const id = Number(row.getAttribute("data-gem-id"));
        row.addEventListener("click", () => openGemDrawer(id));
        row.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openGemDrawer(id);
          }
        });
      });
    }

    const hgCards = document.getElementById("hidden-gems-cards");
    if (hgCards) {
      hgCards.innerHTML = DATA.appendixB.hiddenGems
        .map(
          (g) => `
        <article class="panel gem-clickable-card" data-gem-id="${g.id}" tabindex="0" role="button" aria-label="Inspeksi strategi Hidden Gem #${g.id}">
          <div style="display:flex; justify-content:space-between; align-items:baseline;">
            <span class="section-kicker">ID #${g.id} · Anomaly = −1</span>
            <span class="mono" style="font-size:0.76rem; font-weight:600; color:var(--ink-teal);">BRS ${g.BRS_Strict}/3 (Full ${g.BRS_Full})</span>
          </div>
          <h3 class="panel-title">${g.archetype}</h3>
          <div class="mono" style="font-size:0.78rem; color:var(--text-secondary); padding:8px 0; border-top:1px solid var(--border-subtle); border-bottom:1px solid var(--border-subtle);">
            Modal: <strong>${g.Initial_Capital}</strong> · Mkt: <strong>${g.Marketing_Effort}/7</strong> · Exp: <strong>${g.Industry_Experience} thn</strong> · Adv: <strong>${g.Professional_Advice}/7</strong>
          </div>
          <p class="panel-subtitle" style="line-height:1.55;">${g.insight}</p>
          <span style="font-size:0.78rem; font-weight:600; color:var(--ink-teal);">Inspeksi profil &amp; uji di Simulator →</span>
        </article>
      `
        )
        .join("");

      hgCards.querySelectorAll("[data-gem-id]").forEach((card) => {
        const id = Number(card.getAttribute("data-gem-id"));
        card.addEventListener("click", () => openGemDrawer(id));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openGemDrawer(id);
          }
        });
      });
    }

    const roadmapBody = document.querySelector("#table-roadmap tbody");
    if (roadmapBody) {
      roadmapBody.innerHTML = DATA.roadmap
        .map(
          (r) => `
        <tr>
          <td class="mono"><strong>${r.phase}</strong></td>
          <td>
            <strong>${r.title}</strong>
            <div style="font-size:0.76rem; color:var(--text-secondary); margin-top:2px;">${r.summary}</div>
          </td>
          <td class="mono" style="font-size:0.75rem; color:var(--ink-teal);">${r.keyOutput}</td>
        </tr>
      `
        )
        .join("");
    }
  }

  /* ========================================================================
     10. TOP-LAYER <dialog> HELPERS & HIDDEN GEM DETAIL DRAWER / SHEET
     (dialog + light-dismiss-a-dialog + animate-to-from-top-layer + RECIPES.md)
     ======================================================================== */
  let _canTransitionDisplay;
  function canTransitionDisplay() {
    if (_canTransitionDisplay !== undefined) return _canTransitionDisplay;
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1ms allow-discrete; display: block;";
    document.body.append(probe);
    probe.getBoundingClientRect();
    probe.style.display = "none";
    _canTransitionDisplay = getComputedStyle(probe).display === "block";
    probe.remove();
    return _canTransitionDisplay;
  }

  function supportsTopLayerExit() {
    return CSS.supports("overlay", "auto") && canTransitionDisplay();
  }

  function openTopLayerDialog(dialog) {
    if (!dialog) return;
    clearTimeout(dialog._closingTimer);
    delete dialog.dataset.closing;
    dialog.removeAttribute("data-instant");
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
    }
  }

  function closeTopLayerDialog(dialog, { instant = false, durationMs = 260 } = {}) {
    if (!dialog || !dialog.open) return;
    clearTimeout(dialog._closingTimer);

    if (instant || prefersReducedMotion() || !supportsTopLayerExit()) {
      dialog.setAttribute("data-instant", "true");
      delete dialog.dataset.closing;
      dialog.close();
      requestAnimationFrame(() => dialog.removeAttribute("data-instant"));
      return;
    }

    dialog.removeAttribute("data-instant");
    dialog.dataset.closing = "";

    const finishClose = () => {
      clearTimeout(dialog._closingTimer);
      delete dialog.dataset.closing;
      if (dialog.open) dialog.close();
    };

    const onEnd = (e) => {
      if (e.target !== dialog) return;
      dialog.removeEventListener("transitionend", onEnd);
      finishClose();
    };

    dialog.addEventListener("transitionend", onEnd);
    dialog._closingTimer = setTimeout(() => {
      dialog.removeEventListener("transitionend", onEnd);
      finishClose();
    }, durationMs + 60);
  }

  function bindDialogLightDismissAndCancel(dialog, closeFn) {
    if (!dialog) return;

    // Keyboard Escape triggers native 'cancel' event -> close with 0ms instant transition (Emil Kowalski rule)
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeFn({ instant: true });
    });

    // Fallback for browsers without declarative closedby="any" (dialog + light-dismiss-a-dialog)
    if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      let downOutside = false;
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener("pointerdown", (e) => {
        downOutside = e.target === dialog && isOutside(e);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (downOutside && e.target === dialog && isOutside(e)) {
          closeFn({ instant: false });
        }
        downOutside = false;
      });
    }
  }

  let openGemDrawer = () => { };
  let closeGemDrawer = () => { };

  function initGemDrawer() {
    const backdrop = document.getElementById("gem-drawer-backdrop");
    const sheet = document.getElementById("gem-drawer-sheet");
    const body = document.getElementById("gem-drawer-body");
    const badgeEl = document.getElementById("drawer-gem-badge");
    const titleEl = document.getElementById("drawer-title-gem");
    const loadBtn = document.getElementById("btn-drawer-load-sim");
    if (!backdrop || !sheet) return;

    function buildProfileFromGem(gem) {
      const hasCap = gem.Initial_Capital;
      const Business_Plan = 1;
      const Internet_Usage = gem.BRS_Strict - hasCap - Business_Plan >= 1 ? 1 : 0;
      return {
        Business_Plan,
        Initial_Capital: hasCap,
        Internet_Usage,
        Industry_Experience: gem.Industry_Experience,
        Professional_Advice: gem.Professional_Advice,
        Marketing_Effort: gem.Marketing_Effort,
        Education: 3,
        Parent_Business_Experience: gem.id === 224 ? 1 : 0,
        Partnership: 0,
        Owner_Gender: 1
      };
    }

    openGemDrawer = (gemId) => {
      const gem = DATA.appendixB.hiddenGems.find((g) => g.id === gemId);
      if (!gem) return;
      state.activeGemId = gemId;

      const simProfile = buildProfileFromGem(gem);
      const score = scoreUMKMProfile(simProfile);

      if (badgeEl) badgeEl.textContent = `Appendix B · Entitas ID #${gem.id} (Anomaly_Label = −1)`;
      if (titleEl) titleEl.textContent = gem.archetype;

      if (body) {
        body.innerHTML = `
          <div class="editorial-note teal">
            <div style="font-size:0.76rem; color:var(--text-secondary);">Proyeksi Skor UMKMScorer v1.0</div>
            <div style="display:flex; align-items:baseline; justify-content:space-between; margin-top:4px;">
              <span class="mono" style="font-size:1.75rem; font-weight:600; color:var(--ink-teal);">${fmtPct(score.calProb * 100, 1)}</span>
              <span class="state-tag ${score.passSeimbang ? "pass" : "warn"}">
                ${score.passKetat ? "Lolos semua mode" : score.passSeimbang ? "Lolos Mode Seimbang" : "Mode Inklusif / Pembinaan"}
              </span>
            </div>
          </div>

          <div class="gpu-bar-list">
            <div class="gpu-bar-row" style="grid-template-columns:130px 1fr 56px;">
              <span class="gpu-bar-label">BRS_Strict</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill" data-scale="${(gem.BRS_Strict / 3).toFixed(3)}" style="transform:scaleX(${(gem.BRS_Strict / 3).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${gem.BRS_Strict} / 3</span>
            </div>
            <div class="gpu-bar-row" style="grid-template-columns:130px 1fr 56px;">
              <span class="gpu-bar-label">Marketing Effort</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill cobalt" data-scale="${(gem.Marketing_Effort / 7).toFixed(3)}" style="transform:scaleX(${(gem.Marketing_Effort / 7).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${gem.Marketing_Effort} / 7</span>
            </div>
            <div class="gpu-bar-row" style="grid-template-columns:130px 1fr 56px;">
              <span class="gpu-bar-label">Prof. Advice</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill cobalt" data-scale="${(gem.Professional_Advice / 7).toFixed(3)}" style="transform:scaleX(${(gem.Professional_Advice / 7).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${gem.Professional_Advice} / 7</span>
            </div>
            <div class="gpu-bar-row" style="grid-template-columns:130px 1fr 56px;">
              <span class="gpu-bar-label">Industry Exp.</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill ochre" data-scale="${Math.min(1, gem.Industry_Experience / 10).toFixed(3)}" style="transform:scaleX(${Math.min(1, gem.Industry_Experience / 10).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${gem.Industry_Experience} thn</span>
            </div>
          </div>

          <div class="editorial-note">
            <strong>Analisis anomali strategi:</strong><br/>
            ${gem.insight}
          </div>

          <dl class="meta-dl" style="padding-top:4px;">
            <dt>Modal Awal</dt>
            <dd class="mono">${gem.Initial_Capital === 1 ? "Tersedia (1)" : "Tanpa modal awal (0)"}</dd>
            <dt>BRS_Full</dt>
            <dd class="mono">${gem.BRS_Full} / 4</dd>
            <dt>Pencatatan (FRK)</dt>
            <dd class="mono">${gem.BRS_Full > gem.BRS_Strict ? "Ada (1)" : "Belum ada (0)"}</dd>
          </dl>
        `;
      }

      sheet.style.transform = "";
      openTopLayerDialog(backdrop);
      requestAnimationFrame(() => {
        animateBarsIn(body);
      });
    };

    closeGemDrawer = ({ instant = false } = {}) => {
      sheet.style.transform = "";
      closeTopLayerDialog(backdrop, { instant, durationMs: 420 });
    };

    document.getElementById("btn-close-gem-drawer")?.addEventListener("click", () => closeGemDrawer({ instant: false }));
    bindDialogLightDismissAndCancel(backdrop, closeGemDrawer);

    loadBtn?.addEventListener("click", () => {
      const gem = DATA.appendixB.hiddenGems.find((g) => g.id === state.activeGemId);
      if (!gem) return;
      Object.assign(state.simulator, buildProfileFromGem(gem));
      closeGemDrawer({ instant: false });
      switchTabGlobal("simulator");
      showToast(`Profil Hidden Gem #${gem.id} dimuat ke Simulator.`);
    });

    // Drag-to-Dismiss gesture (RECIPES.md: pointer capture, multi-touch guard, damping, flick velocity > 0.11)
    const drag = {
      activePointerId: null,
      startX: 0,
      startY: 0,
      startTime: 0,
      delta: 0,
      isBottomSheet: false
    };

    sheet.addEventListener("pointerdown", (e) => {
      if (prefersReducedMotion()) return;
      if (e.target.closest("button, a, input")) return;
      if (drag.activePointerId !== null) return;

      const isBottom = window.innerWidth <= 780;
      if (isBottom && !e.target.closest(".drawer-handle-area, .panel-header")) return;

      drag.activePointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.startTime = Date.now();
      drag.delta = 0;
      drag.isBottomSheet = isBottom;

      sheet.setPointerCapture(e.pointerId);
      sheet.setAttribute("data-dragging", "true");
    });

    sheet.addEventListener("pointermove", (e) => {
      if (drag.activePointerId !== e.pointerId) return;
      const rawDelta = drag.isBottomSheet ? e.clientY - drag.startY : e.clientX - drag.startX;
      const damped = rawDelta < 0 ? rawDelta * 0.16 : rawDelta;
      drag.delta = rawDelta;
      sheet.style.transform = drag.isBottomSheet
        ? `translateY(${damped.toFixed(1)}px)`
        : `translateX(${damped.toFixed(1)}px)`;
    });

    function endDrag(e) {
      if (drag.activePointerId !== e.pointerId) return;
      const elapsed = Math.max(1, Date.now() - drag.startTime);
      const velocity = drag.delta / elapsed;
      const SWIPE_THRESHOLD = 110;

      sheet.removeAttribute("data-dragging");
      try {
        sheet.releasePointerCapture(e.pointerId);
      } catch (_) { }

      const shouldDismiss = drag.delta >= SWIPE_THRESHOLD || velocity > 0.11;
      drag.activePointerId = null;

      if (shouldDismiss) {
        closeGemDrawer({ instant: false });
      } else {
        sheet.style.transform = "";
      }
    }

    sheet.addEventListener("pointerup", endDrag);
    sheet.addEventListener("pointercancel", endDrag);
  }

  /* ========================================================================
     11. STAGE SHOW (9 GUIDED STAGES — Click: 240ms blur-seam; Keys: 0ms instant)
     ======================================================================== */
  function initStageShow() {
    const stepper = document.getElementById("stage-stepper-dots");
    if (!stepper) return;

    stepper.innerHTML = DATA.stageshow
      .map(
        (s, idx) => `
      <button type="button" class="stage-dot-btn ${idx === 0 ? "active" : ""}" data-stage-idx="${idx}" aria-label="Tahap ${s.stage}: ${s.title}">
        ${s.stage}
      </button>
    `
      )
      .join("");

    stepper.querySelectorAll(".stage-dot-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-stage-idx"));
        if (idx === state.stageIndex) return;
        renderStageShow(idx, { direction: idx > state.stageIndex ? 1 : -1, instant: false });
      });
    });

    document.getElementById("btn-stage-prev")?.addEventListener("click", () => {
      const nextIdx = (state.stageIndex - 1 + DATA.stageshow.length) % DATA.stageshow.length;
      renderStageShow(nextIdx, { direction: -1, instant: false });
    });

    document.getElementById("btn-stage-next")?.addEventListener("click", () => {
      const nextIdx = (state.stageIndex + 1) % DATA.stageshow.length;
      renderStageShow(nextIdx, { direction: 1, instant: false });
    });

    // Keyboard navigation: 0ms instant per SKILL.md rule
    window.addEventListener("keydown", (e) => {
      if (state.activeTab !== "stageshow") return;
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") {
        renderStageShow((state.stageIndex + 1) % DATA.stageshow.length, { direction: 1, instant: true });
      } else if (e.key === "ArrowLeft") {
        renderStageShow((state.stageIndex - 1 + DATA.stageshow.length) % DATA.stageshow.length, { direction: -1, instant: true });
      }
    });

    renderStageShow(0, { direction: 0, instant: true });
  }

  function renderStageShow(idx, { direction = 1, instant = false } = {}) {
    state.stageIndex = idx;
    const item = DATA.stageshow[idx];
    if (!item) return;

    document.querySelectorAll("#stage-stepper-dots .stage-dot-btn").forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
      btn.classList.toggle("completed", i < idx);
    });

    const prog = document.getElementById("stage-progress-bar");
    if (prog) {
      prog.style.transform = `scaleX(${((idx + 1) / DATA.stageshow.length).toFixed(4)})`;
    }

    document.getElementById("stage-code").textContent = `TAHAP ${item.stage} / ${DATA.stageshow.length} · ${item.code}`;
    document.getElementById("stage-title").textContent = item.title;
    document.getElementById("stage-headline").textContent = item.headline;
    document.getElementById("stage-narrative").textContent = item.narrative;
    document.getElementById("stage-metric-box").innerHTML = `<strong>Metrik kunci:</strong> ${item.metricHighlight}`;
    document.getElementById("stage-takeaway-box").innerHTML = `<strong>Prinsip metodologi:</strong> ${item.takeaway}`;

    const contentArea = document.getElementById("stageshow-content-area");
    if (!instant && direction !== 0) {
      animateDirectionalSwap(contentArea, direction, { blurSeam: true, instant: false });
    }

    const pane = document.getElementById("stage-visual-pane");
    if (!pane) return;

    const shouldAnimateCharts = !instant;

    if (item.chartType === "cleaning-signal") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Audit filter biologis &amp; sinyal demografi</h4>
          <span class="panel-stat-note rust">−35 baris</span>
        </div>
        <div class="gpu-bar-list">
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Raw Dataset</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill stone" data-scale="1" style="transform:scaleX(1);"></div></div>
            <span class="gpu-bar-val">250 baris</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Clean Dataset (N)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" data-scale="0.86" style="transform:scaleX(0.86);"></div></div>
            <span class="gpu-bar-val">215 baris</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Kasus Sukses (1)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill ochre" data-scale="0.2419" style="transform:scaleX(0.2419);"></div></div>
            <span class="gpu-bar-val">52 (24,2%)</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Ind.Exp (Perm Imp)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill cobalt" data-scale="0.767" style="transform:scaleX(0.767);"></div></div>
            <span class="gpu-bar-val">0,0767</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Age (Perm Imp)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill rust" data-scale="0.03" style="transform:scaleX(0.03);"></div></div>
            <span class="gpu-bar-val">0,0014</span>
          </div>
        </div>
        <div class="editorial-note mono">Age − Industry_Experience ≥ 15 − 3 × Parent_Business_Experience</div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    } else if (item.chartType === "orthogonality-mi") {
      const topMi = DATA.phase1.mutualInformation.slice(0, 6);
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Ortogonalitas 4 pilar (VIF ≈ 1,00) &amp; Top Mutual Information</h4>
          <span class="panel-stat-note">VIF maks 1,035</span>
        </div>
        <div class="gpu-bar-list">
          ${topMi
          .map((m) => {
            const sc = (m.mi / 0.1).toFixed(3);
            const cls = m.feature === "Financial_Record_Keeping" ? "ochre" : "";
            return `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">${m.feature}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill ${cls}" data-scale="${sc}" style="transform:scaleX(${sc});"></div></div>
              <span class="gpu-bar-val">${fmtDec(m.mi, 5)}</span>
            </div>
          `;
          })
          .join("")}
        </div>
        <div class="editorial-note mono">VIF: Initial_Capital 1,035 · Business_Plan 1,025 · Internet_Usage 1,013 · FRK 1,002</div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    } else if (item.chartType === "brs-architecture") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Pemisahan indeks kesiapan bisnis (anti-reverse causality)</h4>
          <span class="panel-stat-note">BRS_Strict 0–3</span>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="editorial-note teal">
            <strong>BRS_Strict (Model Intervensi)</strong>
            <div class="mono" style="margin-top:6px; font-size:0.78rem;">1. Business_Plan<br/>2. Initial_Capital<br/>3. Internet_Usage</div>
          </div>
          <div class="editorial-note rust">
            <strong>Dieksklusi: FRK</strong>
            <div style="margin-top:6px; font-size:0.79rem;">Pencatatan keuangan terstruktur sering menjadi <em>akibat</em> bisnis yang sudah sukses, bukan sebab awal.</div>
          </div>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase2And3.brsDistribution
          .map((b) => {
            const sc = (b.nObs / 90).toFixed(3);
            return `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">BRS_Strict = ${b.score}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill ${b.score < 2 ? "stone" : ""}" data-scale="${sc}" style="transform:scaleX(${sc});"></div></div>
              <span class="gpu-bar-val">${b.nObs} UMKM</span>
            </div>
          `;
          })
          .join("")}
        </div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    } else if (item.chartType === "threshold-wilson") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Lompatan struktural BRS_Strict ≥ 2 (Wilson 95% CI)</h4>
          <span class="panel-stat-note">p = 1,08 × 10⁻¹⁶</span>
        </div>
        <div class="chart-plane" id="stage-chart-brs"></div>
      `;
      drawBrsChart("stage-chart-brs", { animate: shouldAnimateCharts });
    } else if (item.chartType === "l1-importance") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Sparsity L1 Logistic Regression (C = 1,0)</h4>
          <span class="panel-stat-note">Owner_Gender = 0</span>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase4And5.l1Coefficients
          .map((c) => {
            const sc = Math.max(0.01, Math.abs(c.coef) / 3.1).toFixed(3);
            return `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">${c.feature}</span>
              <div class="gpu-bar-track">
                <div class="gpu-bar-fill ${c.coef < 0 ? "rust" : c.coef === 0 ? "ochre" : ""}" data-scale="${sc}" style="transform:scaleX(${sc});"></div>
              </div>
              <span class="gpu-bar-val">${c.coef > 0 ? "+" : ""}${fmtDec(c.coef, 4)}</span>
            </div>
          `;
          })
          .join("")}
        </div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    } else if (item.chartType === "calibration-platt") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Kurva kalibrasi Platt Out-of-Fold</h4>
          <span class="panel-stat-note">Brier 0,112 → 0,102</span>
        </div>
        <div class="chart-plane" id="stage-chart-cal"></div>
      `;
      drawCalibrationCurve("stage-chart-cal", { animate: shouldAnimateCharts });
    } else if (item.chartType === "decision-tradeoff") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Trade-off Precision vs Recall (3 skenario kebijakan)</h4>
          <span class="panel-stat-note">Lift 2,85× @ 0,35</span>
        </div>
        <div class="chart-plane" id="stage-chart-tradeoff"></div>
      `;
      drawTradeoffCurve("stage-chart-tradeoff", { animate: shouldAnimateCharts });
    } else if (item.chartType === "config-benchmark") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">Audit 3 konfigurasi fitur pada 25 fold identik</h4>
          <span class="panel-stat-note">Wilcoxon p = 0,002</span>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase7.configAudit
          .map(
            (c, i) => `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label">${c.config.split("(")[0]}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill ${i === 2 ? "ochre" : ""}" data-scale="${c.prAucMean}" style="transform:scaleX(${c.prAucMean});"></div></div>
              <span class="gpu-bar-val">PR ${fmtDec(c.prAucMean, 3)}</span>
            </div>
          `
          )
          .join("")}
        </div>
        <div class="editorial-note">
          <strong>Validasi silang Konfigurasi B:</strong> Penalti L1 di dalam tiap fold secara independen menolkan <span class="mono">Age (0,000)</span> dan <span class="mono">Owner_Gender (0,000)</span>.
        </div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    } else if (item.chartType === "firth-hiddengems") {
      pane.innerHTML = `
        <div class="panel-header">
          <h4 class="panel-title">G-Computation Firth (+46,8 pp) &amp; 5 Hidden Gems</h4>
          <span class="panel-stat-note">EPV 8,7 · 1.000 Bootstrap</span>
        </div>
        <div class="gpu-bar-list">
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">P(Sukses | BRS &lt; 2)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill rust" data-scale="0.03" style="transform:scaleX(0.03);"></div></div>
            <span class="gpu-bar-val">1,5%</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">P(Sukses | BRS ≥ 2)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" data-scale="0.483" style="transform:scaleX(0.483);"></div></div>
            <span class="gpu-bar-val">48,3%</span>
          </div>
        </div>
        <div class="editorial-note">
          <strong>5 Hidden Gems (Isolation Forest):</strong> ID <span class="mono">#102, #160, #224, #238, #242</span> — seluruhnya menembus <span class="mono">BRS_Strict ≥ 2</span> dan mengkompensasi keterbatasan modal/pengalaman melalui pendampingan ahli dan pemasaran.
        </div>
      `;
      if (shouldAnimateCharts) animateBarsIn(pane);
    }
  }

  /* ========================================================================
     12. SIMULATOR UMKMScorer v1.0 & JS-MEASURED ACCORDION
     ======================================================================== */
  function scoreUMKMProfile(p) {
    const brsStrict = Number(p.Business_Plan) + Number(p.Initial_Capital) + Number(p.Internet_Usage);

    const stats = {
      BRS_Strict: { mean: 1.4791, std: 0.8617, coef: 3.0569 },
      Industry_Experience: { mean: 5.4, std: 4.2, coef: 1.2062 },
      Professional_Advice: { mean: 3.5, std: 1.85, coef: 0.6854 },
      Marketing_Effort: { mean: 3.8, std: 1.8, coef: 0.4952 },
      Parent_Business_Experience: { mean: 0.42, std: 0.4936, coef: 0.4223 },
      Partnership: { mean: 0.45, std: 0.4975, coef: -0.1249 },
      Education: { mean: 2.45, std: 1.05, coef: 0.0724 },
      Owner_Gender: { mean: 0.5, std: 0.5, coef: 0.0 }
    };

    const vals = {
      BRS_Strict: brsStrict,
      Industry_Experience: Number(p.Industry_Experience),
      Professional_Advice: Number(p.Professional_Advice),
      Marketing_Effort: Number(p.Marketing_Effort),
      Parent_Business_Experience: Number(p.Parent_Business_Experience),
      Partnership: Number(p.Partnership),
      Education: Number(p.Education),
      Owner_Gender: Number(p.Owner_Gender)
    };

    let linearSum = 0;
    const contributions = [];
    Object.keys(stats).forEach((k) => {
      const z = (vals[k] - stats[k].mean) / stats[k].std;
      const contrib = stats[k].coef * z;
      linearSum += contrib;
      contributions.push({ feature: k, value: vals[k], contrib });
    });

    const rawProb = 1 / (1 + Math.exp(-(linearSum - 3.98)));
    const calProb = 1 / (1 + Math.exp(-(0.79915 * linearSum - 3.1812)));

    return {
      brsStrict,
      rawProb,
      calProb,
      contributions,
      passInklusif: calProb >= 0.25,
      passSeimbang: calProb >= 0.35,
      passKetat: calProb >= 0.60
    };
  }

  function initSimulator() {
    [
      { id: "pilar-plan", key: "Business_Plan" },
      { id: "pilar-capital", key: "Initial_Capital" },
      { id: "pilar-internet", key: "Internet_Usage" }
    ].forEach((p) => {
      document.getElementById(p.id)?.addEventListener("click", () => {
        state.simulator[p.key] = state.simulator[p.key] ? 0 : 1;
        updateSimulator();
      });
    });

    [
      { id: "sim-exp", key: "Industry_Experience" },
      { id: "sim-advice", key: "Professional_Advice" },
      { id: "sim-marketing", key: "Marketing_Effort" },
      { id: "sim-edu", key: "Education" }
    ].forEach((s) => {
      const el = document.getElementById(s.id);
      el?.addEventListener("input", () => {
        state.simulator[s.key] = Number(el.value);
        updateSimulator();
      });
    });

    document.getElementById("toggle-parent")?.addEventListener("click", () => {
      state.simulator.Parent_Business_Experience = state.simulator.Parent_Business_Experience ? 0 : 1;
      updateSimulator();
    });
    document.getElementById("toggle-partner")?.addEventListener("click", () => {
      state.simulator.Partnership = state.simulator.Partnership ? 0 : 1;
      updateSimulator();
    });
    document.getElementById("toggle-gender")?.addEventListener("click", () => {
      state.simulator.Owner_Gender = state.simulator.Owner_Gender ? 0 : 1;
      updateSimulator();
      showToast("Owner_Gender diubah: probabilitas tetap sama (koefisien L1 = 0,0000).");
    });

    // Native <details id="sim-breakdown-accordion"> handles disclosure & ::details-content transition natively

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-preset");
        if (preset === "umkm-a") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 1, Internet_Usage: 1,
            Industry_Experience: 8, Professional_Advice: 5, Marketing_Effort: 5,
            Education: 3, Parent_Business_Experience: 1, Partnership: 1, Owner_Gender: 1
          });
          showToast("Preset UMKM A dimuat (probabilitas 94,0%).");
        } else if (preset === "umkm-b") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 0,
            Industry_Experience: 1, Professional_Advice: 1, Marketing_Effort: 2,
            Education: 2, Parent_Business_Experience: 0, Partnership: 0, Owner_Gender: 0
          });
          showToast("Preset UMKM B dimuat (probabilitas 0,1% · jalur pembinaan).");
        } else if (preset === "gem-102") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 1,
            Industry_Experience: 6, Professional_Advice: 3, Marketing_Effort: 6,
            Education: 3, Parent_Business_Experience: 0, Partnership: 0, Owner_Gender: 1
          });
          showToast("Preset Hidden Gem #102 dimuat.");
        } else if (preset === "gem-224") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 1,
            Industry_Experience: 8, Professional_Advice: 7, Marketing_Effort: 2,
            Education: 3, Parent_Business_Experience: 1, Partnership: 0, Owner_Gender: 1
          });
          showToast("Preset Hidden Gem #224 dimuat.");
        }

        document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("btn-ink"));
        btn.classList.add("btn-ink");
        updateSimulator();
      });
    });

    updateSimulator();
  }

  function updateSimulator() {
    const s = state.simulator;
    const res = scoreUMKMProfile(s);

    const syncPilar = (btnId, stateId, val) => {
      const btn = document.getElementById(btnId);
      const st = document.getElementById(stateId);
      if (btn) btn.setAttribute("aria-pressed", val ? "true" : "false");
      if (st) st.textContent = val ? "Aktif (1)" : "Belum (0)";
    };
    syncPilar("pilar-plan", "pilar-plan-state", s.Business_Plan);
    syncPilar("pilar-capital", "pilar-capital-state", s.Initial_Capital);
    syncPilar("pilar-internet", "pilar-internet-state", s.Internet_Usage);

    const brsBadge = document.getElementById("sim-brs-badge");
    if (brsBadge) {
      brsBadge.className = `state-tag ${res.brsStrict >= 2 ? "pass" : "fail"}`;
      brsBadge.textContent =
        res.brsStrict >= 2
          ? `BRS_Strict = ${res.brsStrict}/3 (≥ 2)`
          : `BRS_Strict = ${res.brsStrict}/3 (< 2)`;
    }

    const setSlider = (id, valId, val, text) => {
      const el = document.getElementById(id);
      const vEl = document.getElementById(valId);
      if (el) el.value = val;
      if (vEl) vEl.textContent = text;
    };
    setSlider("sim-exp", "val-sim-exp", s.Industry_Experience, `${s.Industry_Experience} thn`);
    setSlider("sim-advice", "val-sim-advice", s.Professional_Advice, `${s.Professional_Advice} / 7`);
    setSlider("sim-marketing", "val-sim-marketing", s.Marketing_Effort, `${s.Marketing_Effort} / 7`);
    setSlider("sim-edu", "val-sim-edu", s.Education, `Level ${s.Education}`);

    const syncToggle = (btnId, stateId, val, label) => {
      const btn = document.getElementById(btnId);
      const st = document.getElementById(stateId);
      if (btn) btn.setAttribute("aria-pressed", val ? "true" : "false");
      if (st) st.textContent = label;
    };
    syncToggle("toggle-parent", "state-parent", s.Parent_Business_Experience, s.Parent_Business_Experience ? "Ya (1)" : "Tidak (0)");
    syncToggle("toggle-partner", "state-partner", s.Partnership, s.Partnership ? "Ya (1)" : "Tidak (0)");
    syncToggle("toggle-gender", "state-gender", s.Owner_Gender, `${s.Owner_Gender}`);

    const probEl = document.getElementById("sim-prob-calibrated");
    const rawEl = document.getElementById("sim-prob-raw");
    const liftEl = document.getElementById("sim-prob-lift");
    const barEl = document.getElementById("sim-prob-bar");
    const tierEl = document.getElementById("sim-tier-pill");

    const calPct = res.calProb * 100;
    if (probEl) {
      probEl.textContent = fmtPct(calPct, 1);
      probEl.style.color =
        res.calProb >= 0.35
          ? "var(--ink-teal)"
          : res.calProb >= 0.25
            ? "var(--ink-ochre)"
            : "var(--ink-rust)";
    }
    if (rawEl) rawEl.textContent = fmtPct(res.rawProb * 100, 1);
    if (liftEl) liftEl.textContent = `Lift ${fmtDec(res.calProb / 0.2419, 2)}×`;
    if (barEl) {
      barEl.classList.toggle("rust", res.calProb < 0.25);
      barEl.classList.toggle("ochre", res.calProb >= 0.25 && res.calProb < 0.35);
      barEl.style.transform = `scaleX(${Math.max(0.01, Math.min(1, res.calProb)).toFixed(4)})`;
    }
    if (tierEl) {
      if (res.passKetat) {
        tierEl.textContent = "Lolos semua mode · prioritas kontrak suplai kritis";
      } else if (res.passSeimbang) {
        tierEl.textContent = "Lolos Mode Seimbang · rekomendasi mitra MBG";
      } else if (res.passInklusif) {
        tierEl.textContent = "Lolos Mode Inklusif · disarankan pendampingan";
      } else {
        tierEl.textContent = "Belum lolos · diarahkan ke jalur pembinaan pra-seleksi";
      }
    }

    const updateVerdict = (boxId, statusId, passed) => {
      const box = document.getElementById(boxId);
      const st = document.getElementById(statusId);
      if (box) {
        box.classList.toggle("passed", passed);
        box.classList.toggle("failed", !passed);
      }
      if (st) st.textContent = passed ? "LOLOS" : "JALUR BINA";
    };
    updateVerdict("verdict-inklusif", "verdict-inklusif-status", res.passInklusif);
    updateVerdict("verdict-seimbang", "verdict-seimbang-status", res.passSeimbang);
    updateVerdict("verdict-ketat", "verdict-ketat-status", res.passKetat);

    const breakdownList = document.getElementById("sim-breakdown-list");
    if (breakdownList) {
      const maxAbs = 5.5;
      if (!breakdownList.dataset.built) {
        breakdownList.dataset.built = "true";
        breakdownList.innerHTML = res.contributions
          .map(
            (c) => `
          <div class="contrib-row" data-contrib-feat="${c.feature}">
            <span class="mono" style="color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis;">${c.feature}</span>
            <div class="gpu-bar-track" style="height:7px;">
              <div class="gpu-bar-fill" data-contrib-bar="${c.feature}" style="transform:scaleX(0.02);"></div>
            </div>
            <span class="text-right mono" data-contrib-val="${c.feature}" style="font-weight:600;">0,00</span>
          </div>
        `
          )
          .join("");
      }

      res.contributions.forEach((c) => {
        const bar = breakdownList.querySelector(`[data-contrib-bar="${c.feature}"]`);
        const val = breakdownList.querySelector(`[data-contrib-val="${c.feature}"]`);
        const scale = Math.max(0.015, Math.min(1, Math.abs(c.contrib) / maxAbs));
        if (bar) {
          bar.classList.toggle("rust", c.contrib < -0.0001);
          bar.classList.toggle("stone", Math.abs(c.contrib) <= 0.0001);
          bar.style.transform = `scaleX(${scale.toFixed(4)})`;
        }
        if (val) {
          val.textContent = `${c.contrib > 0 ? "+" : ""}${fmtDec(c.contrib, 2)}`;
          val.style.color =
            Math.abs(c.contrib) <= 0.0001
              ? "var(--ink-ochre)"
              : c.contrib > 0
                ? "var(--ink-teal)"
                : "var(--ink-rust)";
        }
      });
    }

    const coachingEl = document.getElementById("sim-coaching-box");
    if (coachingEl) {
      const missingPillars = [];
      if (!s.Business_Plan) missingPillars.push("rencana bisnis (Business_Plan)");
      if (!s.Initial_Capital) missingPillars.push("modal kerja awal (Initial_Capital)");
      if (!s.Internet_Usage) missingPillars.push("adopsi digital (Internet_Usage)");

      if (res.brsStrict < 2) {
        coachingEl.className = "editorial-note rust";
        coachingEl.innerHTML = `
          <strong>Jalur pembinaan wajib (BRS_Strict = ${res.brsStrict} &lt; 2):</strong>
          Memberikan kontrak pada zona ini berisiko gagal &gt;98%. Arahkan pendaftar ke inkubasi untuk melengkapi ${missingPillars.join(" dan ")} hingga menembus minimal <span class="mono">BRS_Strict ≥ 2</span>, lalu skor ulang.
        `;
      } else if (!res.passSeimbang) {
        coachingEl.className = "editorial-note";
        coachingEl.innerHTML = `
          <strong>Penguatan operasional diperlukan:</strong>
          Pendaftar telah melewati ambang fundamental (<span class="mono">BRS_Strict = ${res.brsStrict}</span>), tetapi probabilitas (${fmtPct(calPct, 1)}) masih di bawah Mode Seimbang (35%). Prioritaskan pendampingan ahli dan intensitas pemasaran.
        `;
      } else {
        coachingEl.className = "editorial-note teal";
        coachingEl.innerHTML = `
          <strong>Siap tahap verifikasi mitra MBG:</strong>
          Pendaftar melampaui ambang fundamental (<span class="mono">BRS_Strict = ${res.brsStrict}</span>) dan lolos Mode Seimbang dengan probabilitas terkalibrasi <strong>${fmtPct(calPct, 1)}</strong>. Lanjutkan ke verifikasi lapangan dan higienitas dapur.
        `;
      }
    }
  }

  /* ========================================================================
     13. BAYESIAN THRESHOLD SWEEP & CONFUSION MATRIX (In-Place Updates)
     ======================================================================== */
  function initDecisionCalculator() {
    const tSlider = document.getElementById("sweep-threshold-slider");
    const fpSlider = document.getElementById("cost-fp-slider");
    const fnSlider = document.getElementById("cost-fn-slider");

    const onInput = () => {
      state.decisionCalc.threshold = Number(tSlider?.value || 0.35);
      state.decisionCalc.costFp = Number(fpSlider?.value || 1.0);
      state.decisionCalc.costFn = Number(fnSlider?.value || 1.0);
      updateDecisionCalculator();
    };

    tSlider?.addEventListener("input", onInput);
    fpSlider?.addEventListener("input", onInput);
    fnSlider?.addEventListener("input", onInput);

    updateDecisionCalculator();
  }

  function updateDecisionCalculator() {
    const { threshold, costFp, costFn } = state.decisionCalc;
    document.getElementById("val-sweep-threshold").textContent = fmtDec(threshold, 2);
    document.getElementById("val-cost-fp").textContent = fmtDec(costFp, 1);
    document.getElementById("val-cost-fn").textContent = fmtDec(costFn, 1);

    const tBayes = costFp / (costFp + costFn);
    const rows = DATA.phase6.sweep.map((r) => ({
      ...r,
      dynamicCost: (costFp * r.fp + costFn * r.fn) / DATA.phase6.totalN
    }));

    const minCostRow = rows.reduce((best, cur) => (cur.dynamicCost < best.dynamicCost ? cur : best), rows[0]);
    const activeRow = rows.find((r) => Math.abs(r.threshold - threshold) < 0.01) || rows[6];

    const readout = document.getElementById("bayes-optimal-readout");
    if (readout) {
      readout.innerHTML = `
        <strong>Ambang Teoretis Bayesian:</strong> <span class="mono">t* = ${fmtDec(tBayes, 2)}</span> ·
        <strong>Biaya minimum empiris (rasio ${fmtDec(costFp, 1)}:${fmtDec(costFn, 1)}):</strong>
        <span class="mono" style="color:var(--ink-teal); font-weight:600;">t = ${fmtDec(minCostRow.threshold, 2)} (Cost ${fmtDec(minCostRow.dynamicCost, 4)})</span>
      `;
    }

    const tbody = document.querySelector("#table-full-sweep tbody");
    if (tbody) {
      tbody.innerHTML = rows
        .map((r) => {
          const isSelected = Math.abs(r.threshold - activeRow.threshold) < 0.01;
          const isMinCost = Math.abs(r.threshold - minCostRow.threshold) < 0.01;
          return `
          <tr class="${isSelected ? "row-highlight" : ""}" data-t="${r.threshold}" style="cursor:pointer;">
            <td class="mono">
              <strong>${fmtDec(r.threshold, 2)}</strong>${isMinCost ? ' <span class="state-tag pass">· Min</span>' : ""}
            </td>
            <td class="text-right num">${r.selected}</td>
            <td class="text-right num">${r.tp}</td>
            <td class="text-right num">${r.fp}</td>
            <td class="text-right num">${r.fn}</td>
            <td class="text-right mono"><strong>${fmtPct(r.precision * 100, 1)}</strong></td>
            <td class="text-right mono">${fmtPct(r.recall * 100, 1)}</td>
            <td class="text-right mono">${fmtDec(r.f1, 3)}</td>
            <td class="text-right mono"><strong>${fmtDec(r.dynamicCost, 4)}</strong></td>
          </tr>
        `;
        })
        .join("");

      tbody.querySelectorAll("tr").forEach((tr) => {
        tr.addEventListener("click", () => {
          const tVal = Number(tr.getAttribute("data-t"));
          state.decisionCalc.threshold = tVal;
          const tSlider = document.getElementById("sweep-threshold-slider");
          if (tSlider) tSlider.value = tVal;
          updateDecisionCalculator();
        });
      });
    }

    const cmCard = document.getElementById("confusion-matrix-card");
    if (cmCard) {
      const lift = (activeRow.precision / DATA.phase6.baseRate).toFixed(2).replace(".", ",");
      if (!state.cmInitialized) {
        state.cmInitialized = true;
        cmCard.innerHTML = `
          <div class="panel-header">
            <div>
              <h3 class="panel-title" id="cm-title"></h3>
              <p class="panel-subtitle">Proyeksi Confusion Matrix pada 215 UMKM (52 layak / 163 belum layak)</p>
            </div>
            <span class="panel-stat-note" id="cm-lift-pill"></span>
          </div>

          <div class="cm-grid-2x2">
            <div class="cm-cell" style="background:var(--tint-teal);">
              <span class="section-kicker">True Positive (TP)</span>
              <span class="cm-cell-val" id="cm-tp-val" style="color:var(--ink-teal);"></span>
              <span style="font-size:0.74rem; color:var(--text-secondary);">Vendor sukses yang lolos seleksi</span>
            </div>
            <div class="cm-cell" style="background:var(--tint-rust);">
              <span class="section-kicker">False Positive (FP)</span>
              <span class="cm-cell-val" id="cm-fp-val" style="color:var(--ink-rust);"></span>
              <span style="font-size:0.74rem; color:var(--text-secondary);">Lolos seleksi namun berisiko gagal</span>
            </div>
            <div class="cm-cell">
              <span class="section-kicker">False Negative (FN)</span>
              <span class="cm-cell-val" id="cm-fn-val" style="color:var(--ink-ochre);"></span>
              <span style="font-size:0.74rem; color:var(--text-secondary);">UMKM layak masuk jalur pembinaan</span>
            </div>
            <div class="cm-cell">
              <span class="section-kicker">True Negative (TN)</span>
              <span class="cm-cell-val" id="cm-tn-val" style="color:var(--ink-cobalt);"></span>
              <span style="font-size:0.74rem; color:var(--text-secondary);">Tersaring tepat ke pembinaan dasar</span>
            </div>
          </div>

          <div class="editorial-note teal" id="cm-translation-box"></div>
        `;
      }

      document.getElementById("cm-title").textContent = `Simulasi pada ambang t = ${fmtDec(activeRow.threshold, 2)}`;
      document.getElementById("cm-lift-pill").textContent = `Lift ${lift}×`;
      document.getElementById("cm-tp-val").textContent = `${activeRow.tp} UMKM`;
      document.getElementById("cm-fp-val").textContent = `${activeRow.fp} UMKM`;
      document.getElementById("cm-fn-val").textContent = `${activeRow.fn} UMKM`;
      document.getElementById("cm-tn-val").textContent = `${activeRow.tn} UMKM`;
      document.getElementById("cm-translation-box").innerHTML = `
        <strong>Dampak program (t = ${fmtDec(activeRow.threshold, 2)}):</strong>
        Dari <strong>${activeRow.selected} UMKM</strong> yang lolos seleksi, <strong>${activeRow.tp} (${fmtPct(activeRow.precision * 100, 1)})</strong> diproyeksikan sukses — lift <strong>${lift}×</strong> dibanding tanpa seleksi (24,2%) — sambil menangkap <strong>${fmtPct(activeRow.recall * 100, 1)}</strong> UMKM layak.
      `;
    }
  }

  /* ========================================================================
     14. MODEL CARD MODAL, DATA EXPORT & THEME TOGGLE
     ======================================================================== */
  function exportSummaryJson() {
    const payload = JSON.stringify(DATA, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dsc-larper-umkm-summary.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Ringkasan data proyek diunduh (dsc-larper-umkm-summary.json).");
  }

  function initModalAndTheme() {
    const modal = document.getElementById("modelcard-modal");
    const body = document.getElementById("modelcard-modal-body");
    const mc = DATA.phase7.modelCard;

    if (body && mc) {
      body.innerHTML = `
        <div class="editorial-note">
          <strong>Identitas &amp; Arsitektur:</strong><br/>
          ${mc.architecture}<br/>
          Artefak: <span class="mono" style="color:var(--ink-teal);">${mc.artifact}</span>
        </div>
        <div class="editorial-note">
          <strong>Tujuan Penggunaan (Intended Use):</strong><br/>
          ${mc.intendedUse}
        </div>
        <div class="editorial-note rust">
          <strong>Di Luar Cakupan (Out-of-Scope):</strong><br/>
          ${mc.outOfScope}
        </div>
        <div class="editorial-note">
          <strong>8 Fitur Input Standar:</strong>
          <ul style="margin-top:6px; padding-left:18px; font-size:0.78rem;">
            ${mc.inputs.map((inp) => `<li class="mono">${inp}</li>`).join("")}
          </ul>
        </div>
        <div class="editorial-note teal">
          <strong>Audit Fairness &amp; Netralitas Gender:</strong><br/>
          ${mc.fairness}
        </div>
        <div class="editorial-note">
          <strong>Pemeliharaan &amp; Validasi Prospektif:</strong><br/>
          ${mc.maintenance}
        </div>
      `;
    }

    const openModal = () => {
      openTopLayerDialog(modal);
    };
    const closeModal = ({ instant = false } = {}) => {
      closeTopLayerDialog(modal, { instant, durationMs: 250 });
    };

    document.getElementById("btn-open-modelcard")?.addEventListener("click", openModal);
    document.getElementById("btn-footer-modelcard")?.addEventListener("click", openModal);
    document.getElementById("btn-close-modelcard")?.addEventListener("click", () => closeModal({ instant: false }));
    bindDialogLightDismissAndCancel(modal, closeModal);

    document.getElementById("btn-download-json")?.addEventListener("click", exportSummaryJson);
    document.getElementById("btn-footer-export")?.addEventListener("click", exportSummaryJson);

    document.getElementById("btn-copy-modelcard")?.addEventListener("click", () => {
      const jsonStr = JSON.stringify(DATA.phase7.modelCard, null, 2);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(jsonStr).then(() => {
          showToast("Model Card v1.0 (JSON) disalin ke clipboard.");
        });
      } else {
        showToast("Spesifikasi Model Card v1.0 siap diekspor.");
      }
    });

    // Theme toggle + prefers-color-scheme change listener (dark-mode + browser-ui-theming)
    const themeBtn = document.getElementById("btn-toggle-theme");
    const themeLabel = document.getElementById("theme-label");
    const iconMoon = document.getElementById("theme-icon-moon");
    const iconSun = document.getElementById("theme-icon-sun");
    let userPinnedTheme = false;

    const applyTheme = (theme) => {
      document.documentElement.setAttribute("data-theme", theme);
      if (themeLabel) themeLabel.textContent = theme === "light" ? "Mode Gelap" : "Mode Kertas";
      if (iconMoon) iconMoon.style.display = theme === "light" ? "block" : "none";
      if (iconSun) iconSun.style.display = theme === "dark" ? "block" : "none";
    };

    const darkSchemeMq = window.matchMedia("(prefers-color-scheme: dark)");
    darkSchemeMq.addEventListener("change", (e) => {
      if (!userPinnedTheme) {
        applyTheme(e.matches ? "dark" : "light");
      }
    });

    themeBtn?.addEventListener("click", () => {
      userPinnedTheme = true;
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
    });
  }

  /* ========================================================================
     INITIALIZATION
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    renderLedger();
    renderBrsSection();
    renderPhase1Section();
    renderPhase4And5Section();
    renderPhase6Section();
    renderPhase7AndAppendices();
    initGemDrawer();
    initStageShow();
    initSimulator();
    initDecisionCalculator();
    initModalAndTheme();
    initTabs();
  });
})();
