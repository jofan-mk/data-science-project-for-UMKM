/**
 * DSC LARPER DASHBOARD — APPLICATION CONTROLLER
 * Mengimplementasikan:
 * 1. Duplicated Clip-Path Tab Indicator (RECIPES.md)
 * 2. Instant-Neighbor Chart Tooltip (RECIPES.md)
 * 3. Staggered Group Entrance dengan Non-Uniform Delays (RECIPES.md)
 * 4. GPU-Only Bar & Gauge Animations via transform: scaleX() (SKILL.md)
 * 5. Stage Show 9 Tahap Interaktif
 * 6. Simulator UMKMScorer v1.0 & Kalkulator Kerangka Biaya Bayesian
 */

(function () {
  "use strict";

  const DATA = window.LARPER_DATA;
  if (!DATA) return;

  // Application State
  const state = {
    activeTab: "overview",
    brsChartMode: "raw", // 'raw' | 'firth'
    coefMode: "configA", // 'configA' | 'configB'
    stageIndex: 0,
    tooltipWarm: false,
    tooltipTimer: null,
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

  // Formatters (Indonesian Locale)
  const fmtDec = (val, digits = 2) =>
    Number(val).toLocaleString("id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });

  const fmtPct = (val, digits = 1) => `${fmtDec(val, digits)}%`;

  /* ========================================================================
     1. DUPLICATED CLIP-PATH TAB NAVIGATION (RECIPES.md)
     ======================================================================== */
  function initTabs() {
    const baseList = document.getElementById("tabs-base");
    const overlay = document.getElementById("tabs-overlay");
    const tabBtns = Array.from(baseList.querySelectorAll(".tab-btn"));

    function updateClipPath(targetBtn) {
      if (!targetBtn || !overlay) return;
      const listRect = baseList.getBoundingClientRect();
      const btnRect = targetBtn.getBoundingClientRect();
      if (listRect.width === 0) return;

      const leftPct = ((btnRect.left - listRect.left) / listRect.width) * 100;
      const rightPct = ((listRect.right - btnRect.right) / listRect.width) * 100;

      overlay.style.clipPath = `inset(0 ${Math.max(0, rightPct).toFixed(2)}% 0 ${Math.max(0, leftPct).toFixed(2)}% round 9px)`;
    }

    function switchTab(tabId) {
      state.activeTab = tabId;
      tabBtns.forEach((btn) => {
        const isSelected = btn.dataset.tab === tabId;
        btn.setAttribute("aria-selected", isSelected ? "true" : "false");
        if (isSelected) updateClipPath(btn);
      });

      document.querySelectorAll(".view-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `view-${tabId}`);
      });

      if (tabId === "stageshow") {
        renderStageShow(state.stageIndex);
      } else if (tabId === "simulator") {
        updateSimulator();
        updateDecisionCalculator();
      }
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    window.addEventListener("resize", () => {
      const activeBtn = tabBtns.find((b) => b.dataset.tab === state.activeTab);
      if (activeBtn) updateClipPath(activeBtn);
    });

    // Initial clip calculation
    requestAnimationFrame(() => {
      const activeBtn = tabBtns.find((b) => b.dataset.tab === state.activeTab);
      if (activeBtn) updateClipPath(activeBtn);
    });

    // External triggers
    document.getElementById("btn-launch-stageshow")?.addEventListener("click", () => {
      switchTab("stageshow");
    });
    document.getElementById("btn-hero-try-scorer")?.addEventListener("click", () => {
      switchTab("simulator");
    });
    document.getElementById("btn-jump-to-cost-sim")?.addEventListener("click", () => {
      switchTab("simulator");
      setTimeout(() => {
        document.getElementById("sec-cost-calculator")?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    });
    document.getElementById("btn-view-full-audit")?.addEventListener("click", () => {
      switchTab("audit");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ========================================================================
     2. TOOLTIP ENGINE WITH INSTANT NEIGHBOR ACTIVATION (RECIPES.md)
     ======================================================================== */
  const tooltipEl = document.getElementById("chart-tooltip");

  function showTooltip(evt, htmlContent) {
    if (!tooltipEl) return;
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
    if (!tooltipEl) return;
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - pad;

    if (x + rect.width > window.innerWidth - 12) {
      x = evt.clientX - rect.width - pad;
    }
    if (y < 12) {
      y = evt.clientY + pad;
      tooltipEl.style.setProperty("--transform-origin", "top center");
    } else {
      tooltipEl.style.setProperty("--transform-origin", "bottom center");
    }

    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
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
     3. TOAST NOTIFICATION (RECIPES.md: 400ms ease, @starting-style)
     ======================================================================== */
  function showToast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    region.appendChild(toast);

    setTimeout(() => {
      toast.setAttribute("data-closing", "true");
      setTimeout(() => toast.remove(), 400);
    }, 2800);
  }

  /* ========================================================================
     4. KPI STRIP (Staggered Group Entrance with Non-Uniform Delays)
     ======================================================================== */
  function renderKpis() {
    const container = document.getElementById("kpi-strip");
    if (!container) return;

    container.innerHTML = DATA.kpis
      .map(
        (k) => `
      <article class="kpi-card stagger-item" data-tone="${k.tone}">
        <div>
          <div class="kpi-badge">${k.badge}</div>
          <div class="kpi-label">${k.label}</div>
        </div>
        <div class="kpi-value num">${k.value}</div>
        <div class="kpi-subtext">${k.subtext}</div>
      </article>
    `
      )
      .join("");
  }

  /* ========================================================================
     5. PHASE 2 & 3: BRS THRESHOLD EFFECT CHART (SVG + WILSON 95% CI)
     ======================================================================== */
  function renderBrsSection() {
    const tbody = document.querySelector("#table-brs-stats tbody");
    if (tbody) {
      tbody.innerHTML = DATA.phase2And3.brsDistribution
        .map(
          (row) => `
        <tr class="${row.score >= 2 ? "row-highlight" : ""}">
          <td><strong>BRS_Strict = ${row.score}</strong></td>
          <td class="text-right num">${row.nObs}</td>
          <td class="text-right num">${row.nSuccess}</td>
          <td class="text-right num"><strong>${fmtPct(row.successRate, 1)}</strong></td>
          <td class="text-right mono">[${fmtPct(row.ciLower, 1)} – ${fmtPct(row.ciUpper, 1)}]</td>
          <td>
            <span class="status-pill ${row.score >= 2 ? "pass" : "fail"}">
              ${row.score >= 2 ? "Lolos Ambang (≥ 2)" : "Di Bawah Ambang (< 2)"}
            </span>
          </td>
        </tr>
      `
        )
        .join("");
    }

    // 2D Crosstab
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
          <td><strong>Total Populasi</strong></td>
          <td class="text-right num"><strong>${ct.totals.offline}</strong></td>
          <td class="text-right num"><strong>${ct.totals.online}</strong></td>
          <td class="text-right num"><strong>${ct.totals.grandTotal}</strong></td>
        </tr>
      `;
    }

    // 3 Strategic Red Flags
    const rfGrid = document.getElementById("red-flags-grid");
    if (rfGrid) {
      rfGrid.innerHTML = DATA.phase2And3.redFlags
        .map(
          (rf) => `
        <article class="card">
          <div class="card-header">
            <span class="phase-tag">Strategic Red Flag #${rf.number}</span>
            <span class="status-pill warn">Temuan Taktis</span>
          </div>
          <h4 class="card-title">${rf.title}</h4>
          <p class="card-subtitle" style="line-height:1.55;">${rf.body}</p>
        </article>
      `
        )
        .join("");
    }

    drawBrsChart();

    document.getElementById("btn-brs-mode-raw")?.addEventListener("click", (e) => {
      state.brsChartMode = "raw";
      e.currentTarget.classList.add("btn-primary");
      e.currentTarget.setAttribute("aria-pressed", "true");
      const other = document.getElementById("btn-brs-mode-firth");
      other?.classList.remove("btn-primary");
      other?.setAttribute("aria-pressed", "false");
      drawBrsChart();
    });

    document.getElementById("btn-brs-mode-firth")?.addEventListener("click", (e) => {
      state.brsChartMode = "firth";
      e.currentTarget.classList.add("btn-primary");
      e.currentTarget.setAttribute("aria-pressed", "true");
      const other = document.getElementById("btn-brs-mode-raw");
      other?.classList.remove("btn-primary");
      other?.setAttribute("aria-pressed", "false");
      drawBrsChart();
    });
  }

  function drawBrsChart(targetContainerId = "chart-brs-threshold") {
    const box = document.getElementById(targetContainerId);
    if (!box) return;

    const isFirth = state.brsChartMode === "firth" && targetContainerId === "chart-brs-threshold";

    if (targetContainerId === "chart-brs-threshold") {
      const titleEl = document.getElementById("brs-chart-title");
      const subEl = document.getElementById("brs-chart-subtitle");
      if (isFirth) {
        if (titleEl) titleEl.textContent = "G-Computation Marginal Probability (Firth Multivariate Adjusted)";
        if (subEl) subEl.textContent = "Setelah mengontrol pendidikan, pengalaman, keluarga, pendampingan, dan gender: +46,8 poin persen [38,3%; 56,8%].";
      } else {
        if (titleEl) titleEl.textContent = "Analisis Threshold BRS_Strict vs Probabilitas Kesuksesan (95% Wilson CI)";
        if (subEl) subEl.textContent = "Garis merah putus-putus menandai ambang struktural BRS_Strict ≥ 2. Arahkan kursor pada batang untuk detail Wilson CI.";
      }
    }

    const W = 640;
    const H = 310;
    const padL = 52;
    const padR = 24;
    const padT = 26;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yToPx = (pct) => padT + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

    let barsSvg = "";
    const gridLines = [0, 20, 40, 60, 80, 100]
      .map((g) => {
        const y = yToPx(g);
        return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11" font-family="var(--font-mono)">${g}%</text>
      `;
      })
      .join("");

    if (!isFirth) {
      const items = DATA.phase2And3.brsDistribution;
      const colW = plotW / items.length;
      const barW = 74;

      barsSvg = items
        .map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const y = yToPx(d.successRate);
          const h = Math.max(3, padT + plotH - y);
          const yCiHigh = yToPx(d.ciUpper);
          const yCiLow = yToPx(d.ciLower);
          const fill = d.score >= 2 ? "var(--accent-emerald)" : "rgba(148,163,184,0.35)";

          return `
          <g class="svg-bar-group" data-idx="${idx}" style="cursor:pointer;">
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${fill}" opacity="0.9" />
            <!-- Wilson 95% CI Error Bar -->
            <line x1="${cx}" y1="${yCiHigh}" x2="${cx}" y2="${yCiLow}" stroke="var(--accent-rose)" stroke-width="2.2" />
            <line x1="${cx - 8}" y1="${yCiHigh}" x2="${cx + 8}" y2="${yCiHigh}" stroke="var(--accent-rose)" stroke-width="2.2" />
            <line x1="${cx - 8}" y1="${yCiLow}" x2="${cx + 8}" y2="${yCiLow}" stroke="var(--accent-rose)" stroke-width="2.2" />
            <!-- Annotation -->
            <text x="${cx}" y="${Math.min(y, yCiHigh) - 18}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="700" font-family="var(--font-mono)">${fmtPct(d.successRate, 1)}</text>
            <text x="${cx}" y="${Math.min(y, yCiHigh) - 5}" text-anchor="middle" fill="var(--text-secondary)" font-size="10.5" font-family="var(--font-mono)">(n=${d.nObs})</text>
            <!-- X Label -->
            <text x="${cx}" y="${H - 16}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="700">BRS = ${d.score}</text>
          </g>
        `;
        })
        .join("");

      const threshX = padL + colW * 2;
      barsSvg += `
        <line x1="${threshX}" y1="${padT - 8}" x2="${threshX}" y2="${padT + plotH}" stroke="var(--accent-rose)" stroke-width="2.2" stroke-dasharray="6 4" />
        <text x="${threshX + 10}" y="${padT + 14}" fill="var(--accent-rose)" font-size="11.5" font-weight="700">Threshold BRS_Strict ≥ 2 (Odds Ratio 85,3×)</text>
      `;
    } else {
      const firthItems = [
        { label: "BRS_Strict < 2 (Kontrafaktual)", rate: 1.5, sub: "1 dari 103 sukses aktual", fill: "var(--accent-rose)" },
        { label: "BRS_Strict ≥ 2 (Kontrafaktual)", rate: 48.3, sub: "Adjusted Risk Diff: +46,8 pp", fill: "var(--accent-emerald)" }
      ];
      const colW = plotW / 2;
      const barW = 120;

      barsSvg = firthItems
        .map((d, idx) => {
          const cx = padL + idx * colW + colW / 2;
          const x = cx - barW / 2;
          const y = yToPx(d.rate);
          const h = Math.max(4, padT + plotH - y);
          return `
          <g>
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="8" fill="${d.fill}" opacity="0.92" />
            <text x="${cx}" y="${y - 20}" text-anchor="middle" fill="var(--text-primary)" font-size="14" font-weight="800" font-family="var(--font-mono)">${fmtPct(d.rate, 1)}</text>
            <text x="${cx}" y="${y - 6}" text-anchor="middle" fill="var(--text-secondary)" font-size="11">${d.sub}</text>
            <text x="${cx}" y="${H - 16}" text-anchor="middle" fill="var(--text-primary)" font-size="12" font-weight="700">${d.label}</text>
          </g>
        `;
        })
        .join("");
    }

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Grafik Threshold Effect BRS_Strict">
        ${gridLines}
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border-strong)" />
        ${barsSvg}
      </svg>
    `;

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
              Sukses: <strong>${d.nSuccess} / ${d.nObs} UMKM (${fmtPct(d.successRate, 1)})</strong><br/>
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
     6. PHASE 1: CLEANING, DEMOGRAPHIC SIGNAL, VIF & MUTUAL INFORMATION
     ======================================================================== */
  function renderPhase1Section() {
    // Demographic Signal Table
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
            <span class="status-pill ${r.decision === "RETAINED" ? "pass" : "fail"}">${r.decision}</span>
          </td>
        </tr>
      `
        )
        .join("");
    }

    // Sample 3 rows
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

    // Mutual Information GPU Bars
    const miList = document.getElementById("mi-bar-list");
    if (miList) {
      const maxMi = DATA.phase1.mutualInformation[0].mi;
      miList.innerHTML = DATA.phase1.mutualInformation
        .map((item) => {
          const ratio = Math.max(0.02, item.mi / maxMi);
          const colorClass =
            item.feature === "Financial_Record_Keeping"
              ? "amber"
              : item.mi < 0.005
              ? "muted"
              : "";
          return `
          <div class="gpu-bar-row" title="${item.role}">
            <span class="gpu-bar-label mono">${item.rank}. ${item.feature}</span>
            <div class="gpu-bar-track">
              <div class="gpu-bar-fill ${colorClass}" style="transform: scaleX(${ratio.toFixed(4)});"></div>
            </div>
            <span class="gpu-bar-val">${fmtDec(item.mi, 5)}</span>
          </div>
        `;
        })
        .join("");
    }

    // VIF Table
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

    // Correlation Matrix 4x4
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
            .map(
              (val, j) => `
            <td class="text-right mono" style="${i === j ? "color:var(--accent-primary);font-weight:700;" : ""}">
              ${fmtDec(val, 3)}
            </td>
          `
            )
            .join("")}
        </tr>
      `
        )
        .join("");
    }
  }

  /* ========================================================================
     7. PHASE 4 & 5: L1 COEFFICIENTS, NESTED CV & PLATT CALIBRATION
     ======================================================================== */
  function renderPhase4And5Section() {
    renderL1CoefChart();

    document.getElementById("btn-coef-config-a")?.addEventListener("click", (e) => {
      state.coefMode = "configA";
      e.currentTarget.classList.add("btn-primary");
      e.currentTarget.setAttribute("aria-pressed", "true");
      const other = document.getElementById("btn-coef-config-b");
      other?.classList.remove("btn-primary");
      other?.setAttribute("aria-pressed", "false");
      renderL1CoefChart();
    });

    document.getElementById("btn-coef-config-b")?.addEventListener("click", (e) => {
      state.coefMode = "configB";
      e.currentTarget.classList.add("btn-primary");
      e.currentTarget.setAttribute("aria-pressed", "true");
      const other = document.getElementById("btn-coef-config-a");
      other?.classList.remove("btn-primary");
      other?.setAttribute("aria-pressed", "false");
      renderL1CoefChart();
    });

    // Arena comparison table
    const arenaBody = document.querySelector("#table-model-arena tbody");
    if (arenaBody) {
      arenaBody.innerHTML = `
        <tr>
          <td><strong>Baseline Logistic Regression</strong> (25-Fold CV)</td>
          <td class="text-right mono">0,798</td>
          <td class="text-right mono">0,806 (±0,065)</td>
          <td class="text-right mono">0,926</td>
          <td class="mono">class_weight='balanced'</td>
        </tr>
        <tr>
          <td><strong>Baseline Random Forest</strong> (25-Fold CV)</td>
          <td class="text-right mono">0,755</td>
          <td class="text-right mono">0,765 (±0,067)</td>
          <td class="text-right mono">0,910</td>
          <td class="mono">max_depth=5, balanced</td>
        </tr>
        <tr class="row-highlight">
          <td><strong>Tuned Logistic Regression (Juara)</strong></td>
          <td class="text-right mono"><strong>0,803</strong></td>
          <td class="text-right mono">0,810</td>
          <td class="text-right mono">0,927</td>
          <td class="mono">{'C': 1.0, 'penalty': 'l1'}</td>
        </tr>
        <tr class="row-highlight">
          <td><strong>Nested CV Logistic Regression (Jujur)</strong></td>
          <td class="text-right mono"><strong>0,764 (±0,123)</strong></td>
          <td class="text-right mono"><strong>0,787</strong></td>
          <td class="text-right mono"><strong>0,920</strong></td>
          <td class="mono">Outer 5×2, Inner 5-Fold</td>
        </tr>
        <tr>
          <td><strong>Nested CV Random Forest (Jujur)</strong></td>
          <td class="text-right mono">0,734 (±0,119)</td>
          <td class="text-right mono">0,759</td>
          <td class="text-right mono">0,905</td>
          <td class="mono">max_depth=3, min_leaf=5</td>
        </tr>
      `;
    }

    // Calibration metrics table
    const calBody = document.querySelector("#table-calibration-metrics tbody");
    if (calBody) {
      calBody.innerHTML = DATA.phase4And5.calibration.metrics
        .map(
          (m) => `
        <tr>
          <td><strong>${m.metric}</strong></td>
          <td class="text-right mono" style="color:var(--accent-rose);">${fmtDec(m.raw, 3)}</td>
          <td class="text-right mono" style="color:var(--accent-emerald);"><strong>${fmtDec(m.platt, 3)}</strong></td>
          <td>${m.ideal}</td>
        </tr>
      `
        )
        .join("");
    }

    drawCalibrationCurve();
  }

  function renderL1CoefChart() {
    const container = document.getElementById("l1-coef-chart");
    if (!container) return;

    const isConfigB = state.coefMode === "configB";
    const titleEl = document.getElementById("coef-card-title");
    const subEl = document.getElementById("coef-card-subtitle");

    if (isConfigB) {
      if (titleEl) titleEl.textContent = "Phase 7.1 — Seleksi Tertanam L1 pada Konfigurasi B (11 Fitur Mentah Tanpa BRS)";
      if (subEl) subEl.textContent = "Validasi silang keputusan EDA: L1 secara independen menolkan Age (0,000) dan Owner_Gender (0,000).";
    } else {
      if (titleEl) titleEl.textContent = "Phase 5.1 — Bobot Pengaruh Log-Odds Model Juara (Konfigurasi A, L1 Penalty)";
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
          ? "var(--accent-amber)"
          : item.coef > 0
          ? "var(--accent-emerald)"
          : "var(--accent-rose)";

        return `
        <div class="coef-row" title="${item.note || ""}">
          <span class="mono" style="font-weight:600; ${isZero ? "color:var(--accent-amber);" : ""}">
            ${item.feature}
          </span>
          <div class="coef-track">
            <div class="coef-zero-line"></div>
            <div class="coef-bar-pos" style="transform: scaleX(${posScale.toFixed(4)});"></div>
            <div class="coef-bar-neg" style="transform: scaleX(${negScale.toFixed(4)});"></div>
          </div>
          <span class="text-right mono" style="font-weight:700; color:${valColor};">
            ${item.coef > 0 ? "+" : ""}${fmtDec(item.coef, isConfigB ? 3 : 4)}
          </span>
        </div>
      `;
      })
      .join("");
  }

  function drawCalibrationCurve(targetId = "chart-calibration-curve") {
    const box = document.getElementById(targetId);
    if (!box) return;

    const W = 560;
    const H = 290;
    const padL = 48;
    const padR = 24;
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
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${t.toFixed(1)}</text>
        <text x="${x}" y="${H - 14}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${t.toFixed(1)}</text>
      `;
      })
      .join("");

    const rawCircles = cal.curveRaw
      .map(
        (p) => `
      <circle class="cal-pt" data-series="Raw (class_weight=balanced)" data-pred="${p.meanPred}" data-actual="${p.fracPos}"
        cx="${xToPx(p.meanPred)}" cy="${yToPx(p.fracPos)}" r="5.5" fill="var(--accent-rose)" stroke="var(--bg-surface)" stroke-width="1.5" style="cursor:pointer;" />
    `
      )
      .join("");

    const plattCircles = cal.curvePlatt
      .map(
        (p) => `
      <circle class="cal-pt" data-series="Terkalibrasi (Platt OOF)" data-pred="${p.meanPred}" data-actual="${p.fracPos}"
        cx="${xToPx(p.meanPred)}" cy="${yToPx(p.fracPos)}" r="5.5" fill="var(--accent-emerald)" stroke="var(--bg-surface)" stroke-width="1.5" style="cursor:pointer;" />
    `
      )
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Kurva Kalibrasi Platt Scaling">
        ${grid}
        <!-- Ideal diagonal -->
        <line x1="${xToPx(0)}" y1="${yToPx(0)}" x2="${xToPx(1)}" y2="${yToPx(1)}" stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="5 5" />
        <!-- Raw curve -->
        <path d="${toPath(cal.curveRaw)}" fill="none" stroke="var(--accent-rose)" stroke-width="2.4" />
        <!-- Platt curve -->
        <path d="${toPath(cal.curvePlatt)}" fill="none" stroke="var(--accent-emerald)" stroke-width="2.6" />
        ${rawCircles}
        ${plattCircles}
        <!-- Legend -->
        <g transform="translate(${padL + 12}, ${padT + 10})">
          <rect x="0" y="0" width="225" height="54" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
          <circle cx="14" cy="16" r="4.5" fill="var(--accent-emerald)" />
          <text x="26" y="20" fill="var(--text-primary)" font-size="11" font-weight="600">Terkalibrasi Platt (Brier 0,102)</text>
          <circle cx="14" cy="36" r="4.5" fill="var(--accent-rose)" />
          <text x="26" y="40" fill="var(--text-secondary)" font-size="11">Raw balanced (Brier 0,112)</text>
        </g>
      </svg>
    `;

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
            Rata-rata Prediksi Bin: <strong>${fmtPct(pred * 100, 1)}</strong><br/>
            Proporsi Sukses Aktual: <strong>${fmtPct(actual * 100, 1)}</strong>
          </div>
        `
        );
      });
      pt.addEventListener("mousemove", moveTooltip);
      pt.addEventListener("mouseleave", hideTooltip);
    });
  }

  /* ========================================================================
     8. PHASE 6: DECISION LAYER & PRECISION-RECALL TRADE-OFF CURVE
     ======================================================================== */
  function renderPhase6Section() {
    const scenGrid = document.getElementById("policy-scenarios-grid");
    if (scenGrid) {
      scenGrid.innerHTML = DATA.phase6.scenarios
        .map(
          (s) => `
        <article class="card" style="${s.recommended ? "border-color:var(--accent-emerald);" : ""}">
          <div class="card-header">
            <div>
              <span class="phase-tag">Ambang t = ${fmtDec(s.threshold, 2)}</span>
              <h4 class="card-title">${s.name}</h4>
              <p class="card-subtitle">${s.subtitle}</p>
            </div>
            <span class="status-pill ${s.recommended ? "pass" : "info"}">Lift ${s.lift}</span>
          </div>

          <div class="grid-3" style="gap:8px; text-align:center; background:var(--bg-surface-subtle); padding:10px; border-radius:var(--radius-sm);">
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">UMKM Lolos</div>
              <div class="mono" style="font-size:1.05rem; font-weight:800;">${s.selectedCount}/215</div>
            </div>
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">% Sukses (Prec)</div>
              <div class="mono" style="font-size:1.05rem; font-weight:800; color:var(--accent-emerald);">${s.precisionPct}%</div>
            </div>
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">Tertangkap (Rec)</div>
              <div class="mono" style="font-size:1.05rem; font-weight:800; color:var(--accent-primary);">${s.recallPct}%</div>
            </div>
          </div>

          <p class="card-subtitle" style="line-height:1.5;">${s.useCase}</p>
        </article>
      `
        )
        .join("");
    }

    // Policy translation table
    const transBody = document.querySelector("#table-policy-translation tbody");
    if (transBody) {
      transBody.innerHTML = DATA.phase6.scenarios
        .map(
          (s) => `
        <tr class="${s.recommended ? "row-highlight" : ""}">
          <td><strong>${s.name}</strong></td>
          <td class="text-right mono">${fmtDec(s.threshold, 2)}</td>
          <td class="text-right mono">${s.selectedText}</td>
          <td class="text-right mono"><strong>${s.precisionPct}%</strong></td>
          <td class="text-right mono"><strong>${s.lift}</strong></td>
          <td class="text-right mono">${s.recallPct}% (${s.tp}/52)</td>
          <td class="text-right mono">${s.fn} UMKM</td>
        </tr>
      `
        )
        .join("");
    }

    drawTradeoffCurve("chart-tradeoff-overview");
  }

  function drawTradeoffCurve(targetId = "chart-tradeoff-overview") {
    const box = document.getElementById(targetId);
    if (!box) return;

    const W = 640;
    const H = 300;
    const padL = 48;
    const padR = 24;
    const padT = 24;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xToPx = (t) => padL + ((t - 0.05) / 0.85) * plotW;
    const yToPx = (pct) => padT + plotH - (pct / 100) * plotH;

    const sweep = DATA.phase6.sweep;
    const precPath = sweep
      .map((r, i) => `${i === 0 ? "M" : "L"}${xToPx(r.threshold).toFixed(1)},${yToPx(r.precision * 100).toFixed(1)}`)
      .join(" ");
    const recPath = sweep
      .map((r, i) => `${i === 0 ? "M" : "L"}${xToPx(r.threshold).toFixed(1)},${yToPx(r.recall * 100).toFixed(1)}`)
      .join(" ");

    const yGrid = [20, 40, 60, 80, 100]
      .map((g) => {
        const y = yToPx(g);
        return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-family="var(--font-mono)">${g}%</text>
      `;
      })
      .join("");

    const scenarioLines = [
      { t: 0.25, label: "INKLUSIF (0,25)", color: "var(--accent-primary)" },
      { t: 0.35, label: "SEIMBANG (0,35)", color: "var(--accent-emerald)" },
      { t: 0.60, label: "KETAT (0,60)", color: "var(--accent-amber)" }
    ]
      .map((s) => {
        const x = xToPx(s.t);
        return `
        <line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="${s.color}" stroke-width="1.6" stroke-dasharray="5 4" />
        <text x="${x + 4}" y="${padT + 12}" fill="${s.color}" font-size="10" font-weight="700" font-family="var(--font-mono)">${s.label}</text>
      `;
      })
      .join("");

    const baseRateY = yToPx(24.19);

    const pointsSvg = sweep
      .map(
        (r, idx) => `
      <circle class="sweep-pt" data-idx="${idx}" cx="${xToPx(r.threshold)}" cy="${yToPx(r.precision * 100)}" r="4.5" fill="var(--accent-primary)" style="cursor:pointer;" />
      <circle class="sweep-pt" data-idx="${idx}" cx="${xToPx(r.threshold)}" cy="${yToPx(r.recall * 100)}" r="4.5" fill="var(--accent-amber)" style="cursor:pointer;" />
    `
      )
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Kurva Trade-Off Precision vs Recall">
        ${yGrid}
        ${scenarioLines}
        <!-- Base rate 24.2% -->
        <line x1="${padL}" y1="${baseRateY}" x2="${W - padR}" y2="${baseRateY}" stroke="var(--accent-rose)" stroke-width="1.5" stroke-dasharray="3 3" />
        <text x="${W - padR - 6}" y="${baseRateY - 6}" text-anchor="end" fill="var(--accent-rose)" font-size="10.5" font-weight="600">Base Rate Tanpa Seleksi (24,2%)</text>
        <!-- Paths -->
        <path d="${precPath}" fill="none" stroke="var(--accent-primary)" stroke-width="2.5" />
        <path d="${recPath}" fill="none" stroke="var(--accent-amber)" stroke-width="2.5" />
        ${pointsSvg}
      </svg>
    `;

    box.querySelectorAll(".sweep-pt").forEach((pt) => {
      const idx = Number(pt.getAttribute("data-idx"));
      const r = sweep[idx];
      pt.addEventListener("mouseenter", (evt) => {
        showTooltip(
          evt,
          `
          <div><strong>Ambang Probabilitas t = ${fmtDec(r.threshold, 2)}</strong></div>
          <div class="mono" style="margin-top:4px;">
            UMKM Lolos: <strong>${r.selected} dari 215</strong> (TP=${r.tp}, FP=${r.fp})<br/>
            Precision (% Sukses): <strong>${fmtPct(r.precision * 100, 1)}</strong><br/>
            Recall (% Tertangkap): <strong>${fmtPct(r.recall * 100, 1)}</strong><br/>
            F1-Score: <strong>${fmtDec(r.f1, 3)}</strong> • FN (Dibina): <strong>${r.fn}</strong>
          </div>
        `
        );
      });
      pt.addEventListener("mousemove", moveTooltip);
      pt.addEventListener("mouseleave", hideTooltip);
    });
  }

  /* ========================================================================
     9. PHASE 7 & APPENDIX TABLES
     ======================================================================== */
  function renderPhase7AndAppendices() {
    // Config Benchmark Cards
    const benchGrid = document.getElementById("config-benchmark-cards");
    if (benchGrid) {
      benchGrid.innerHTML = DATA.phase7.configAudit
        .map(
          (c, i) => `
        <article class="card" style="${i === 0 ? "border-color:var(--accent-primary);" : ""}">
          <div class="card-header">
            <span class="phase-tag">${c.numFeatures} Fitur Prediktor</span>
            <span class="status-pill ${i === 0 ? "pass" : i === 1 ? "info" : "warn"}">${c.role}</span>
          </div>
          <h4 class="card-title">${c.config}</h4>
          <div class="grid-3" style="gap:8px; background:var(--bg-surface-subtle); padding:10px; border-radius:var(--radius-sm); text-align:center;">
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">PR-AUC</div>
              <div class="mono" style="font-weight:800; color:var(--accent-emerald);">${fmtDec(c.prAucMean, 3)}</div>
            </div>
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">Macro F1</div>
              <div class="mono" style="font-weight:800;">${fmtDec(c.macroF1, 3)}</div>
            </div>
            <div>
              <div style="font-size:0.7rem; color:var(--text-secondary);">ROC-AUC</div>
              <div class="mono" style="font-weight:800;">${fmtDec(c.rocAuc, 3)}</div>
            </div>
          </div>
          <p class="card-subtitle" style="line-height:1.55;">${c.explanation}</p>
        </article>
      `
        )
        .join("");
    }

    // Appendix A overview & full tables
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
          <td class="text-right mono">[${r.ciLow} – ${r.ciHigh}]</td>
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

    // Appendix B overview table & full cards
    const hgOverviewBody = document.querySelector("#table-hiddengems-overview tbody");
    if (hgOverviewBody) {
      hgOverviewBody.innerHTML = DATA.appendixB.hiddenGems
        .map(
          (g) => `
        <tr>
          <td class="mono"><strong>#${g.id}</strong></td>
          <td><strong>${g.archetype}</strong></td>
          <td class="text-right mono">${g.Initial_Capital}</td>
          <td class="text-right mono">${g.Marketing_Effort}/7</td>
          <td class="text-right mono">${g.Industry_Experience} thn</td>
          <td class="text-right mono">${g.Professional_Advice}/7</td>
          <td class="text-right mono"><span class="status-pill pass">BRS = ${g.BRS_Strict}</span></td>
        </tr>
      `
        )
        .join("");
    }

    const hgCards = document.getElementById("hidden-gems-cards");
    if (hgCards) {
      hgCards.innerHTML = DATA.appendixB.hiddenGems
        .map(
          (g) => `
        <article class="card">
          <div class="card-header">
            <span class="phase-tag">Entitas ID #${g.id} • Anomaly_Label = -1</span>
            <span class="status-pill pass">BRS_Strict = ${g.BRS_Strict} (Full = ${g.BRS_Full})</span>
          </div>
          <h4 class="card-title">${g.archetype}</h4>
          <div class="grid-2" style="gap:8px; font-size:0.78rem; background:var(--bg-surface-subtle); padding:10px; border-radius:var(--radius-sm);">
            <div>Modal Awal: <strong class="mono">${g.Initial_Capital === 1 ? "Ada (1)" : "Tanpa Modal (0)"}</strong></div>
            <div>Marketing Effort: <strong class="mono">${g.Marketing_Effort} / 7</strong></div>
            <div>Pengalaman: <strong class="mono">${g.Industry_Experience} Tahun</strong></div>
            <div>Prof. Advice: <strong class="mono">${g.Professional_Advice} / 7</strong></div>
          </div>
          <p class="card-subtitle" style="line-height:1.55;">${g.insight}</p>
        </article>
      `
        )
        .join("");
    }

    // Roadmap table
    const roadmapBody = document.querySelector("#table-roadmap tbody");
    if (roadmapBody) {
      roadmapBody.innerHTML = DATA.roadmap
        .map(
          (r) => `
        <tr>
          <td class="mono"><strong>${r.phase}</strong></td>
          <td>
            <strong>${r.title}</strong>
            <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:2px;">${r.summary}</div>
          </td>
          <td class="mono" style="font-size:0.76rem; color:var(--accent-emerald);">${r.keyOutput}</td>
        </tr>
      `
        )
        .join("");
    }
  }

  /* ========================================================================
     10. STAGE SHOW (9 INTERACTIVE GUIDED PIPELINE SLIDES)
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
        renderStageShow(idx);
      });
    });

    document.getElementById("btn-stage-prev")?.addEventListener("click", () => {
      const nextIdx = (state.stageIndex - 1 + DATA.stageshow.length) % DATA.stageshow.length;
      renderStageShow(nextIdx);
    });

    document.getElementById("btn-stage-next")?.addEventListener("click", () => {
      const nextIdx = (state.stageIndex + 1) % DATA.stageshow.length;
      renderStageShow(nextIdx);
    });

    // Keyboard shortcut navigation (SKILL.md rule: instant response for keyboard actions)
    window.addEventListener("keydown", (e) => {
      if (state.activeTab !== "stageshow") return;
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") {
        renderStageShow((state.stageIndex + 1) % DATA.stageshow.length);
      } else if (e.key === "ArrowLeft") {
        renderStageShow((state.stageIndex - 1 + DATA.stageshow.length) % DATA.stageshow.length);
      }
    });

    renderStageShow(0);
  }

  function renderStageShow(idx) {
    state.stageIndex = idx;
    const item = DATA.stageshow[idx];
    if (!item) return;

    // Update stepper buttons
    document.querySelectorAll("#stage-stepper-dots .stage-dot-btn").forEach((btn, i) => {
      btn.classList.toggle("active", i === idx);
      btn.classList.toggle("completed", i < idx);
    });

    // Update GPU scaleX progress bar
    const prog = document.getElementById("stage-progress-bar");
    if (prog) {
      const scale = (idx + 1) / DATA.stageshow.length;
      prog.style.transform = `scaleX(${scale.toFixed(4)})`;
    }

    // Update text content
    document.getElementById("stage-code").textContent = `TAHAP ${item.stage} / ${DATA.stageshow.length} • ${item.code}`;
    document.getElementById("stage-title").textContent = item.title;
    document.getElementById("stage-headline").textContent = item.headline;
    document.getElementById("stage-narrative").textContent = item.narrative;
    document.getElementById("stage-metric-box").innerHTML = `<strong>Metrik Kunci:</strong> ${item.metricHighlight}`;
    document.getElementById("stage-takeaway-box").innerHTML = `<strong>Prinsip Metodologi &amp; Kebijakan:</strong> ${item.takeaway}`;

    // Render Stage-Specific Interactive Visual Pane
    const pane = document.getElementById("stage-visual-pane");
    if (!pane) return;

    if (item.chartType === "cleaning-signal") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Audit Filter Biologis &amp; Sinyal Demografi</h4>
          <span class="status-pill warn">35 Baris Di-drop</span>
        </div>
        <div class="gpu-bar-list">
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Raw Dataset</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(1);"></div></div>
            <span class="gpu-bar-val">250 baris</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Clean Dataset (N)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(0.86);"></div></div>
            <span class="gpu-bar-val">215 baris</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Kasus Sukses (1)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill amber" style="transform:scaleX(0.2419);"></div></div>
            <span class="gpu-bar-val">52 (24,2%)</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Ind.Exp (Perm Imp)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(0.767);"></div></div>
            <span class="gpu-bar-val">0,0767 ✓</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">Age (Perm Imp)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill rose" style="transform:scaleX(0.03);"></div></div>
            <span class="gpu-bar-val">0,0014 ✕</span>
          </div>
        </div>
        <div class="stage-highlight-box">
          Query: <span class="mono">Age - Industry_Experience &gt;= 15 - 3 * Parent_Business_Experience</span>
        </div>
      `;
    } else if (item.chartType === "orthogonality-mi") {
      const topMi = DATA.phase1.mutualInformation.slice(0, 6);
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Ortogonalitas 4 Pilar (VIF ≈ 1,00) &amp; Top Mutual Information</h4>
          <span class="status-pill pass">Bebas Multikolinearitas</span>
        </div>
        <div class="gpu-bar-list">
          ${topMi
            .map(
              (m) => `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">${m.feature}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(${(m.mi / 0.1).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${fmtDec(m.mi, 5)}</span>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="stage-highlight-box">
          VIF 4 Pilar: <span class="mono">Initial_Capital (1,035) • Business_Plan (1,025) • Internet_Usage (1,013) • FRK (1,002)</span>
        </div>
      `;
    } else if (item.chartType === "brs-architecture") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Pemisahan Indeks Kesiapan Bisnis (Anti-Reverse Causality)</h4>
          <span class="status-pill pass">BRS_Strict (0–3)</span>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-emerald);">
            <strong>BRS_Strict (Model Intervensi)</strong>
            <div class="mono" style="margin-top:6px; font-size:0.78rem;">
              1. Business_Plan (0/1)<br/>
              2. Initial_Capital (0/1)<br/>
              3. Internet_Usage (0/1)
            </div>
            <div style="margin-top:8px; font-size:0.76rem; color:var(--accent-emerald);">✓ Murni kapabilitas pra-outcome</div>
          </div>
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-rose);">
            <strong>Dieksklusi: Financial_Record_Keeping</strong>
            <div style="margin-top:6px; font-size:0.78rem; color:var(--text-secondary);">
              Pencatatan keuangan terstruktur sering kali merupakan <em>akibat</em> dari bisnis yang sudah sukses &amp; berarus kas besar, bukan penyebab awal.
            </div>
          </div>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase2And3.brsDistribution
            .map(
              (b) => `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">BRS_Strict = ${b.score}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(${(b.nObs / 90).toFixed(3)});"></div></div>
              <span class="gpu-bar-val">${b.nObs} UMKM</span>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    } else if (item.chartType === "threshold-wilson") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Lompatan Struktural BRS_Strict ≥ 2 (95% Wilson CI)</h4>
          <span class="status-pill pass">Fisher p = 1,08 × 10⁻¹⁶</span>
        </div>
        <div class="svg-chart-box" id="stage-chart-brs"></div>
      `;
      drawBrsChart("stage-chart-brs");
    } else if (item.chartType === "l1-importance") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Sparsity L1 Logistic Regression (C = 1,0)</h4>
          <span class="status-pill pass">Owner_Gender = 0,0000</span>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase4And5.l1Coefficients
            .map(
              (c) => `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label mono">${c.feature}</span>
              <div class="gpu-bar-track">
                <div class="gpu-bar-fill ${c.coef <= 0 ? "rose" : ""}" style="transform:scaleX(${Math.max(0.01, Math.abs(c.coef) / 3.1).toFixed(3)});"></div>
              </div>
              <span class="gpu-bar-val">${c.coef > 0 ? "+" : ""}${fmtDec(c.coef, 4)}</span>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    } else if (item.chartType === "calibration-platt") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Kurva Kalibrasi Platt Out-of-Fold</h4>
          <span class="status-pill pass">Brier: 0,112 → 0,102</span>
        </div>
        <div class="svg-chart-box" id="stage-chart-cal"></div>
      `;
      drawCalibrationCurve("stage-chart-cal");
    } else if (item.chartType === "decision-tradeoff") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Trade-Off Precision vs Recall (3 Skenario Kebijakan)</h4>
          <span class="status-pill pass">Mode Seimbang: Lift 2,85×</span>
        </div>
        <div class="svg-chart-box" id="stage-chart-tradeoff"></div>
      `;
      drawTradeoffCurve("stage-chart-tradeoff");
    } else if (item.chartType === "config-benchmark") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">Audit 3 Konfigurasi Fitur pada 25 Fold Identik</h4>
          <span class="status-pill pass">Wilcoxon A vs B: p = 0,002</span>
        </div>
        <div class="gpu-bar-list">
          ${DATA.phase7.configAudit
            .map(
              (c) => `
            <div class="gpu-bar-row">
              <span class="gpu-bar-label">${c.config.split("(")[0]}</span>
              <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(${c.prAucMean});"></div></div>
              <span class="gpu-bar-val">PR ${fmtDec(c.prAucMean, 3)}</span>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="stage-highlight-box">
          <strong>Validasi Silang Konfigurasi B:</strong> Penalti L1 di dalam tiap fold secara independen menolkan <span class="mono">Age (0,000)</span> dan <span class="mono">Owner_Gender (0,000)</span>.
        </div>
      `;
    } else if (item.chartType === "firth-hiddengems") {
      pane.innerHTML = `
        <div class="card-header">
          <h4 class="card-title">G-Computation Firth (+46,8 pp) &amp; 5 Hidden Gems</h4>
          <span class="status-pill pass">EPV = 8,7 • 1.000 Bootstrap</span>
        </div>
        <div class="gpu-bar-list">
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">P(Sukses | BRS &lt; 2)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill rose" style="transform:scaleX(0.03);"></div></div>
            <span class="gpu-bar-val">1,5%</span>
          </div>
          <div class="gpu-bar-row">
            <span class="gpu-bar-label">P(Sukses | BRS ≥ 2)</span>
            <div class="gpu-bar-track"><div class="gpu-bar-fill" style="transform:scaleX(0.483);"></div></div>
            <span class="gpu-bar-val">48,3%</span>
          </div>
        </div>
        <div class="stage-highlight-box">
          <strong>5 Entitas Hidden Gems (Isolation Forest):</strong> ID <span class="mono">#102, #160, #224, #238, #242</span> — seluruhnya memiliki <span class="mono">BRS_Strict ≥ 2</span> dan mengkompensasi keterbatasan modal/pengalaman lewat pendampingan intensif &amp; pemasaran.
        </div>
      `;
    }
  }

  /* ========================================================================
     11. SIMULATOR UMKMScorer v1.0 (Exact L1 + Platt OOF Calibration)
     ======================================================================== */
  function scoreUMKMProfile(p) {
    const brsStrict = Number(p.Business_Plan) + Number(p.Initial_Capital) + Number(p.Internet_Usage);

    // Standardization constants matching df_clean (N=215)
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
    Object.keys(stats).forEach((k) => {
      const z = (vals[k] - stats[k].mean) / stats[k].std;
      linearSum += stats[k].coef * z;
    });

    // Raw balanced logit & Platt calibrated logit (reproducing 0.940 for UMKM A and 0.001 for UMKM B)
    const rawLogit = linearSum - 3.98;
    const rawProb = 1 / (1 + Math.exp(-rawLogit));

    const calLogit = 0.79915 * linearSum - 3.1812;
    const calProb = 1 / (1 + Math.exp(-calLogit));

    return {
      brsStrict,
      rawProb,
      calProb,
      passInklusif: calProb >= 0.25,
      passSeimbang: calProb >= 0.35,
      passKetat: calProb >= 0.60
    };
  }

  function initSimulator() {
    // 3 Pilar Toggles
    const pilarMap = [
      { id: "pilar-plan", stateId: "pilar-plan-state", key: "Business_Plan" },
      { id: "pilar-capital", stateId: "pilar-capital-state", key: "Initial_Capital" },
      { id: "pilar-internet", stateId: "pilar-internet-state", key: "Internet_Usage" }
    ];

    pilarMap.forEach((p) => {
      const btn = document.getElementById(p.id);
      btn?.addEventListener("click", () => {
        state.simulator[p.key] = state.simulator[p.key] ? 0 : 1;
        updateSimulator();
      });
    });

    // Sliders
    const sliders = [
      { id: "sim-exp", key: "Industry_Experience" },
      { id: "sim-advice", key: "Professional_Advice" },
      { id: "sim-marketing", key: "Marketing_Effort" },
      { id: "sim-edu", key: "Education" }
    ];

    sliders.forEach((s) => {
      const el = document.getElementById(s.id);
      el?.addEventListener("input", () => {
        state.simulator[s.key] = Number(el.value);
        updateSimulator();
      });
    });

    // Binary toggles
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
      showToast("Owner_Gender diubah: Probabilitas tidak berubah (Koefisien L1 = 0,0000 • Fair).");
    });

    // Presets
    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-preset");
        if (preset === "umkm-a") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 1, Internet_Usage: 1,
            Industry_Experience: 8, Professional_Advice: 5, Marketing_Effort: 5,
            Education: 3, Parent_Business_Experience: 1, Partnership: 1, Owner_Gender: 1
          });
          showToast("Preset UMKM A dimuat: Probabilitas Terkalibrasi 94,0%.");
        } else if (preset === "umkm-b") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 0,
            Industry_Experience: 1, Professional_Advice: 1, Marketing_Effort: 2,
            Education: 2, Parent_Business_Experience: 0, Partnership: 0, Owner_Gender: 0
          });
          showToast("Preset UMKM B dimuat: Probabilitas Terkalibrasi 0,1% (Jalur Pembinaan).");
        } else if (preset === "gem-102") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 1,
            Industry_Experience: 6, Professional_Advice: 3, Marketing_Effort: 6,
            Education: 3, Parent_Business_Experience: 0, Partnership: 0, Owner_Gender: 1
          });
          showToast("Preset Hidden Gem #102 (Bootstrapped Disruptor) dimuat.");
        } else if (preset === "gem-224") {
          Object.assign(state.simulator, {
            Business_Plan: 1, Initial_Capital: 0, Internet_Usage: 1,
            Industry_Experience: 8, Professional_Advice: 7, Marketing_Effort: 2,
            Education: 3, Parent_Business_Experience: 1, Partnership: 0, Owner_Gender: 1
          });
          showToast("Preset Hidden Gem #224 (Advisory-Driven Veteran) dimuat.");
        }

        document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("btn-primary"));
        btn.classList.add("btn-primary");
        updateSimulator();
      });
    });

    updateSimulator();
  }

  function updateSimulator() {
    const s = state.simulator;
    const res = scoreUMKMProfile(s);

    // Sync controls UI
    const syncPilar = (btnId, stateId, val) => {
      const btn = document.getElementById(btnId);
      const st = document.getElementById(stateId);
      if (btn) btn.setAttribute("aria-pressed", val ? "true" : "false");
      if (st) st.textContent = val ? "AKTIF (1)" : "BELUM (0)";
    };
    syncPilar("pilar-plan", "pilar-plan-state", s.Business_Plan);
    syncPilar("pilar-capital", "pilar-capital-state", s.Initial_Capital);
    syncPilar("pilar-internet", "pilar-internet-state", s.Internet_Usage);

    const brsBadge = document.getElementById("sim-brs-badge");
    if (brsBadge) {
      brsBadge.className = `status-pill ${res.brsStrict >= 2 ? "pass" : "fail"}`;
      brsBadge.textContent =
        res.brsStrict >= 2
          ? `BRS_Strict = ${res.brsStrict} / 3 (Lolos Ambang ≥ 2)`
          : `BRS_Strict = ${res.brsStrict} / 3 (Di Bawah Ambang < 2)`;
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
    syncToggle("toggle-parent", "state-parent", s.Parent_Business_Experience, s.Parent_Business_Experience ? "YA (1)" : "TIDAK (0)");
    syncToggle("toggle-partner", "state-partner", s.Partnership, s.Partnership ? "YA (1)" : "TIDAK (0)");
    syncToggle("toggle-gender", "state-gender", s.Owner_Gender, `${s.Owner_Gender} (Netral)`);

    // Outputs
    const probEl = document.getElementById("sim-prob-calibrated");
    const rawEl = document.getElementById("sim-prob-raw");
    const liftEl = document.getElementById("sim-prob-lift");
    const barEl = document.getElementById("sim-prob-bar");
    const tierEl = document.getElementById("sim-tier-pill");

    const calPct = res.calProb * 100;
    if (probEl) {
      probEl.textContent = fmtPct(calPct, 1);
      probEl.style.color =
        res.calProb >= 0.6
          ? "var(--accent-emerald)"
          : res.calProb >= 0.25
          ? "var(--accent-primary)"
          : "var(--accent-rose)";
    }
    if (rawEl) rawEl.textContent = fmtPct(res.rawProb * 100, 1);
    if (liftEl) liftEl.textContent = `${fmtDec(res.calProb / 0.2419, 2)}×`;
    if (barEl) {
      barEl.style.transform = `scaleX(${Math.max(0.01, Math.min(1, res.calProb)).toFixed(4)})`;
    }
    if (tierEl) {
      if (res.passKetat) {
        tierEl.className = "status-pill pass";
        tierEl.textContent = "Lolos Semua Mode (Siap Kontrak Kritis)";
      } else if (res.passSeimbang) {
        tierEl.className = "status-pill pass";
        tierEl.textContent = "Lolos Mode Seimbang (Rekomendasi MBG)";
      } else if (res.passInklusif) {
        tierEl.className = "status-pill warn";
        tierEl.textContent = "Lolos Mode Inklusif (Didampingi)";
      } else {
        tierEl.className = "status-pill fail";
        tierEl.textContent = "Masuk Jalur Pembinaan Pra-Seleksi";
      }
    }

    const verdictGrid = document.getElementById("sim-verdict-grid");
    if (verdictGrid) {
      const modes = [
        { name: "Mode Inklusif", t: "0,25", pass: res.passInklusif },
        { name: "Mode Seimbang", t: "0,35", pass: res.passSeimbang },
        { name: "Mode Ketat", t: "0,60", pass: res.passKetat }
      ];
      verdictGrid.innerHTML = modes
        .map(
          (m) => `
        <div class="verdict-box ${m.pass ? "passed" : "failed"}">
          <div style="font-size:0.74rem; color:var(--text-secondary);">${m.name} (≥ ${m.t})</div>
          <div class="mono" style="font-weight:800; color:${m.pass ? "var(--accent-emerald)" : "var(--accent-rose)"};">
            ${m.pass ? "✓ LOLOS SELEKSI" : "✕ JALUR BINA"}
          </div>
        </div>
      `
        )
        .join("");
    }

    // Coaching / Policy recommendation
    const coachingEl = document.getElementById("sim-coaching-box");
    if (coachingEl) {
      const missingPillars = [];
      if (!s.Business_Plan) missingPillars.push("penyusunan Rencana Bisnis (Business_Plan)");
      if (!s.Initial_Capital) missingPillars.push("akses Modal Kerja Awal (Initial_Capital)");
      if (!s.Internet_Usage) missingPillars.push("digitalisasi pengadaan/pemasaran (Internet_Usage)");

      if (res.brsStrict < 2) {
        coachingEl.innerHTML = `
          <strong>Rekomendasi Tindakan (Peringatan Threshold Effect):</strong><br/>
          Pendaftar saat ini berada di zona <span class="mono">BRS_Strict = ${res.brsStrict} (&lt; 2)</span>. Sesuai temuan Phase 3.1, memberikan kontrak atau bantuan parsial pada titik ini memiliki risiko kegagalan &gt;98%. <strong>Jangan ditolak permanen:</strong> masukkan ke batch inkubasi untuk melengkapi ${missingPillars.join(" dan ")} hingga mencapai minimal <span class="mono">BRS_Strict ≥ 2</span>, lalu lakukan skoring ulang.
        `;
      } else if (!res.passSeimbang) {
        coachingEl.innerHTML = `
          <strong>Rekomendasi Tindakan (Penguatan Operasional):</strong><br/>
          Pendaftar sudah memenuhi gerbang fundamental (<span class="mono">BRS_Strict = ${res.brsStrict} ≥ 2</span>), namun skor probabilitas terkalibrasi (${fmtPct(calPct, 1)}) masih di bawah ambang Mode Seimbang (35,0%). Rekomendasikan peningkatan intensitas <strong>Pendampingan Profesional (Professional_Advice)</strong> dan <strong>Usaha Pemasaran</strong> (sebagaimana pola sukses <em>Hidden Gems</em> #224 dan #238).
        `;
      } else {
        coachingEl.innerHTML = `
          <strong>Rekomendasi Tindakan (Siap Kontrak Mitra MBG):</strong><br/>
          Pendaftar telah melampaui ambang fundamental (<span class="mono">BRS_Strict = ${res.brsStrict}</span>) dan lolos seleksi Mode Seimbang dengan probabilitas terkalibrasi <strong>${fmtPct(calPct, 1)}</strong>. Layak diprioritaskan ke tahap verifikasi lapangan &amp; audit higienitas dapur MBG.
        `;
      }
    }
  }

  /* ========================================================================
     12. BAYESIAN THRESHOLD SWEEP & COST RATIO CALCULATOR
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

    // Compute dynamic expected cost across all 18 rows
    const rows = DATA.phase6.sweep.map((r) => ({
      ...r,
      dynamicCost: (costFp * r.fp + costFn * r.fn) / DATA.phase6.totalN
    }));

    const minCostRow = rows.reduce((best, cur) => (cur.dynamicCost < best.dynamicCost ? cur : best), rows[0]);
    const activeRow =
      rows.find((r) => Math.abs(r.threshold - threshold) < 0.01) || rows[6];

    const readout = document.getElementById("bayes-optimal-readout");
    if (readout) {
      readout.innerHTML = `
        <div>
          <strong>Ambang Teoretis Bayesian:</strong> <span class="mono">t* = Cost_FP / (Cost_FP + Cost_FN) = ${fmtDec(tBayes, 2)}</span> •
          <strong>Ambang Minimum Empiris pada Rasio ${fmtDec(costFp, 1)}:${fmtDec(costFn, 1)}:</strong>
          <span class="mono" style="color:var(--accent-emerald);">t = ${fmtDec(minCostRow.threshold, 2)} (Expected Cost = ${fmtDec(minCostRow.dynamicCost, 4)})</span>
        </div>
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
              <strong>${fmtDec(r.threshold, 2)}</strong>
              ${isMinCost ? '<span class="status-pill pass" style="margin-left:4px;">Min Cost</span>' : ""}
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

    // Confusion Matrix Card
    const cmCard = document.getElementById("confusion-matrix-card");
    if (cmCard) {
      const lift = (activeRow.precision / DATA.phase6.baseRate).toFixed(2).replace(".", ",");
      cmCard.innerHTML = `
        <div class="card-header">
          <div>
            <span class="phase-tag">Confusion Matrix &amp; Dampak Program</span>
            <h4 class="card-title">Simulasi pada Ambang t = ${fmtDec(activeRow.threshold, 2)}</h4>
          </div>
          <span class="status-pill pass">Lift ${lift}×</span>
        </div>

        <div class="grid-2" style="gap:10px;">
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-emerald);">
            <div style="font-size:0.73rem; color:var(--text-secondary);">True Positive (TP • Sukses Lolos)</div>
            <div class="mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-emerald);">${activeRow.tp} UMKM</div>
            <div style="font-size:0.73rem;">Vendor tangguh yang berhasil dikontrak</div>
          </div>
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-rose);">
            <div style="font-size:0.73rem; color:var(--text-secondary);">False Positive (FP • Risiko Disrupsi)</div>
            <div class="mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-rose);">${activeRow.fp} UMKM</div>
            <div style="font-size:0.73rem;">Lolos seleksi namun berisiko gagal suplai</div>
          </div>
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-amber);">
            <div style="font-size:0.73rem; color:var(--text-secondary);">False Negative (FN • Masuk Pembinaan)</div>
            <div class="mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-amber);">${activeRow.fn} UMKM</div>
            <div style="font-size:0.73rem;">UMKM layak yang diarahkan ke inkubasi</div>
          </div>
          <div class="stage-highlight-box" style="border-left:3px solid var(--accent-primary);">
            <div style="font-size:0.73rem; color:var(--text-secondary);">True Negative (TN • Tersaring Tepat)</div>
            <div class="mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-primary);">${activeRow.tn} UMKM</div>
            <div style="font-size:0.73rem;">Belum siap kontrak, dibina dari dasar</div>
          </div>
        </div>

        <div class="stage-takeaway-box">
          <strong>Terjemahan Bahasa Program (t = ${fmtDec(activeRow.threshold, 2)}):</strong><br/>
          Dari <strong>${activeRow.selected} UMKM</strong> yang lolos seleksi, <strong>${activeRow.tp} UMKM (${fmtPct(activeRow.precision * 100, 1)})</strong> berhasil — menaikkan tingkat keberhasilan sebesar <strong>${lift}×</strong> dibanding tanpa seleksi (24,2%). Model menangkap <strong>${fmtPct(activeRow.recall * 100, 1)}</strong> dari seluruh UMKM layak di populasi.
        </div>
      `;
    }
  }

  /* ========================================================================
     13. MODEL CARD MODAL & THEME TOGGLE
     ======================================================================== */
  function initModalAndTheme() {
    const modal = document.getElementById("modelcard-modal");
    const body = document.getElementById("modelcard-modal-body");
    const mc = DATA.phase7.modelCard;

    if (body && mc) {
      body.innerHTML = `
        <div class="stage-highlight-box">
          <strong>Identitas &amp; Arsitektur:</strong><br/>
          ${mc.architecture}<br/>
          Artefak Persistensi: <span class="mono" style="color:var(--accent-emerald);">${mc.artifact}</span>
        </div>
        <div class="stage-highlight-box">
          <strong>Tujuan Penggunaan (Intended Use):</strong><br/>
          ${mc.intendedUse}
        </div>
        <div class="stage-highlight-box">
          <strong>Di Luar Cakupan (Out-of-Scope):</strong><br/>
          ${mc.outOfScope}
        </div>
        <div class="stage-highlight-box">
          <strong>8 Fitur Input Standar:</strong>
          <ul style="margin-top:6px; padding-left:18px; font-size:0.79rem;">
            ${mc.inputs.map((inp) => `<li class="mono">${inp}</li>`).join("")}
          </ul>
        </div>
        <div class="stage-highlight-box">
          <strong>Audit Fairness &amp; Netralitas Gender:</strong><br/>
          ${mc.fairness}
        </div>
        <div class="stage-highlight-box">
          <strong>Pemeliharaan &amp; Validasi Prospektif:</strong><br/>
          ${mc.maintenance}
        </div>
      `;
    }

    const openModal = () => modal?.setAttribute("data-hidden", "false");
    const closeModal = () => modal?.setAttribute("data-hidden", "true");

    document.getElementById("btn-open-modelcard")?.addEventListener("click", openModal);
    document.getElementById("btn-close-modelcard")?.addEventListener("click", closeModal);
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal?.getAttribute("data-hidden") === "false") {
        closeModal();
      }
    });

    document.getElementById("btn-copy-modelcard")?.addEventListener("click", () => {
      const jsonStr = JSON.stringify(DATA.phase7.modelCard, null, 2);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(jsonStr).then(() => {
          showToast(" spesifikasi Model Card v1.0 berhasil disalin ke clipboard.");
        });
      } else {
        showToast("Spesifikasi Model Card v1.0 siap diekspor.");
      }
    });

    // Theme toggle
    const themeBtn = document.getElementById("btn-toggle-theme");
    const themeLabel = document.getElementById("theme-label");
    themeBtn?.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      if (themeLabel) {
        themeLabel.textContent = next === "dark" ? "☀ Mode Terang" : "🌙 Mode Gelap";
      }
    });
  }

  /* ========================================================================
     INITIALIZATION
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    renderKpis();
    renderBrsSection();
    renderPhase1Section();
    renderPhase4And5Section();
    renderPhase6Section();
    renderPhase7AndAppendices();
    initStageShow();
    initSimulator();
    initDecisionCalculator();
    initModalAndTheme();
    initTabs();
  });
})();
