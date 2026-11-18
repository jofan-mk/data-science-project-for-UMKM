/**
 * DATA REPOSITORY — DSC LARPER DASHBOARD
 * Sumber: dsc-larper-jofan.ipynb
 * Judul: Dari Noise ke Kebijakan: Pipeline Anti-Kebocoran dan Threshold Effect
 *        untuk Seleksi UMKM pada Data Tidak Seimbang (Studi Kasus MBG)
 * Tim: Larper | Universitas Klabat | Jofan Moses Kalengkongan
 */

window.LARPER_DATA = {
  meta: {
    title: "Dari Noise ke Kebijakan: Pipeline Anti-Kebocoran & Threshold Effect Seleksi UMKM",
    subtitle: "Studi Kasus Rantai Pasok Makan Bergizi Gratis (MBG) pada Data Tidak Seimbang",
    team: "Larper",
    institution: "Universitas Klabat",
    author: "Jofan Moses Kalengkongan",
    artifactName: "umkm_scorer_v1.joblib",
    version: "v1.0 (Proof-of-Concept Metodologi)",
    closingQuote:
      "Kebijakan UMKM yang efektif bukan soal berapa banyak bantuan disalurkan, melainkan kapan — dan data ini menunjukkan momen itu adalah ketika kesiapan fundamental menembus ambang kritisnya."
  },

  kpis: [
    {
      id: "clean-sample",
      label: "Populasi Bersih (N)",
      value: "215 UMKM",
      subtext: "35 baris (14,0%) logical outliers di-drop dari 250 data mentah",
      badge: "Phase 1.1 • Konsistensi Biologis",
      tone: "neutral"
    },
    {
      id: "base-rate",
      label: "Base Rate Kesuksesan",
      value: "24,19%",
      subtext: "52 Sukses vs 163 Gagal — evaluasi wajib PR-AUC & Macro F1",
      badge: "Phase 1.2 • Imbalance Audit",
      tone: "warning"
    },
    {
      id: "threshold-jump",
      label: "Adjusted Risk Difference",
      value: "+46,8 pp",
      subtext: "P(Sukses) naik dari 1,5% (BRS < 2) ke 48,3% (BRS ≥ 2) • 95% CI [38,3; 56,8]",
      badge: "Phase 3 & App. A • Firth + G-Comp",
      tone: "positive"
    },
    {
      id: "nested-prauc",
      label: "PR-AUC (Nested CV Jujur)",
      value: "0,764",
      subtext: "ROC-AUC 0,920 • Macro F1 0,787 • Brier 0,102 (Platt OOF)",
      badge: "Phase 5.2 & 5.3 • Bebas Bias Tuning",
      tone: "primary"
    },
    {
      id: "policy-lift",
      label: "Lift Seleksi (Mode Seimbang)",
      value: "2,85×",
      subtext: "Ambang 0,35: 58 lolos, 69% sukses (40/58), menangkap 77% UMKM layak",
      badge: "Phase 6 • Bayesian Decision Layer",
      tone: "positive"
    }
  ],

  roadmap: [
    {
      phase: "Phase 1",
      title: "Data Cleaning & EDA",
      summary: "Hard drop 35 logical outliers, audit imbalance 24,19%, eliminasi Age via Permutation Importance, uji VIF 4 pilar (≈1,0), dan ranking Mutual Information.",
      keyOutput: "N = 215 bersih, Age di-drop (Perm 0,0014 < 0,01), VIF 1,002–1,035"
    },
    {
      phase: "Phase 2",
      title: "Feature Engineering (BRS)",
      summary: "Pemisahan indeks kesiapan bisnis: BRS_Strict (0–3, bebas reverse causality) vs BRS_Full (0–4, menyertakan Financial_Record_Keeping sebagai pembanding).",
      keyOutput: "BRS_Strict: Skor 0 (31), Skor 1 (72), Skor 2 (90), Skor 3 (22)"
    },
    {
      phase: "Phase 3",
      title: "Post-Engineering EDA",
      summary: "Pembuktian Threshold Effect pada BRS_Strict ≥ 2 dengan Wilson 95% CI, Fisher's Exact Test, serta audit crosstab 2D Marketing × Internet (N_min = 25 ≥ 15).",
      keyOutput: "BRS < 2: 1/103 sukses (0,97%) vs BRS ≥ 2: 51/112 sukses (45,54%)"
    },
    {
      phase: "Phase 4",
      title: "Pre-Modelling & Modelling",
      summary: "Arena Repeated Stratified K-Fold (5×5 = 25 fold) bebas data leakage. Perbandingan baseline & GridSearchCV antara Logistic Regression (L1) dan Random Forest.",
      keyOutput: "Juara: L1 Logistic Regression (C=1,0) • PR-AUC CV 0,803"
    },
    {
      phase: "Phase 5",
      title: "Post-Modelling & Audit",
      summary: "Interpretasi koefisien L1 (Owner_Gender = 0,0000), koreksi optimisme tuning via Nested CV, dan kalibrasi probabilitas Platt Scaling pada prediksi Out-of-Fold.",
      keyOutput: "PR-AUC Nested 0,764 • Mean Prob 0,344 → 0,245 • Brier 0,112 → 0,102"
    },
    {
      phase: "Phase 6",
      title: "Decision Layer",
      summary: "Threshold sweep (0,05–0,90) berbasis kerangka biaya Bayesian dan penerjemahan ke 3 skenario kebijakan operasional: Inklusif (0,25), Seimbang (0,35), Ketat (0,60).",
      keyOutput: "Mode Seimbang (0,35): Precision 69%, Recall 77%, F1 0,727, FN 12 dibina"
    },
    {
      phase: "Phase 7",
      title: "Audit Konfigurasi & Finalisasi",
      summary: "Benchmark 3 konfigurasi fitur pada fold identik (uji Wilcoxon A vs B: +0,017 PR-AUC, p=0,002), pembungkusan artefak UMKMScorer, dan penyusunan Model Card v1.0.",
      keyOutput: "Konvergensi L1 menolkan Age & Gender • Artefak umkm_scorer_v1.joblib"
    },
    {
      phase: "Appendix A & B",
      title: "Robustness & Hidden Gems",
      summary: "Regresi logistik penalti Firth multivariat (EPV 8,7) + G-Computation bootstrap, serta deteksi 5 UMKM sukses berstrategi anomali via Isolation Forest.",
      keyOutput: "Adjusted RD +46,8 pp (p = 5,0e-20) • 5 Hidden Gems terisolasi dari 52 sukses"
    }
  ],

  phase1: {
    cleaning: {
      rawRows: 250,
      cleanRows: 215,
      droppedOutliers: 35,
      successCases: 52,
      failCases: 163,
      positivePct: 24.19,
      formula: "Age - Industry_Experience >= 15 - 3 * Parent_Business_Experience",
      rationale:
        "Konsistensi biologis: seseorang baru dapat memiliki pengalaman industri minimal pada usia 15 tahun (tanpa latar bisnis keluarga) atau 12 tahun (jika terlibat dalam bisnis orang tua).",
      sampleRows: [
        { id: 233, Age: 44, Education: 1, Initial_Capital: 0, Financial_Record_Keeping: 0, Internet_Usage: 0, Business_Plan: 0, Marketing_Effort: 3, Partnership: 1, Parent_Business_Experience: 1, Industry_Experience: 15, Owner_Gender: 0, Professional_Advice: 1, Success: 0 },
        { id: 247, Age: 38, Education: 2, Initial_Capital: 0, Financial_Record_Keeping: 0, Internet_Usage: 0, Business_Plan: 1, Marketing_Effort: 2, Partnership: 1, Parent_Business_Experience: 1, Industry_Experience: 10, Owner_Gender: 0, Professional_Advice: 5, Success: 0 },
        { id: 157, Age: 44, Education: 4, Initial_Capital: 1, Financial_Record_Keeping: 0, Internet_Usage: 1, Business_Plan: 1, Marketing_Effort: 4, Partnership: 0, Parent_Business_Experience: 0, Industry_Experience: 15, Owner_Gender: 0, Professional_Advice: 2, Success: 0 }
      ]
    },
    demographicSignal: [
      {
        feature: "Industry_Experience",
        gini: 0.1662,
        permutation: 0.0767,
        threshold: 0.01,
        decision: "RETAINED",
        note: "Lolos ambang 0,01; sinyal pengalaman riil dibawa ke pemodelan & uji interaksi."
      },
      {
        feature: "Age",
        gini: 0.0574,
        permutation: 0.0014,
        threshold: 0.01,
        decision: "DROPPED (Noise)",
        note: "Gini terinflasi cardinality bias; Permutation Importance mendekati nol (< 0,01)."
      }
    ],
    vif: [
      { feature: "Initial_Capital", label: "Modal Awal", vif: 1.035 },
      { feature: "Business_Plan", label: "Rencana Bisnis", vif: 1.025 },
      { feature: "Internet_Usage", label: "Penggunaan Internet", vif: 1.013 },
      { feature: "Financial_Record_Keeping", label: "Pencatatan Keuangan", vif: 1.002 }
    ],
    correlationMatrix: {
      labels: ["Business_Plan", "Initial_Capital", "Internet_Usage", "Financial_Record_Keeping"],
      shortLabels: ["Bus. Plan", "Init. Capital", "Internet", "Fin. Record"],
      rows: [
        [1.000, 0.151, -0.042, 0.028],
        [0.151, 1.000, -0.110, -0.019],
        [-0.042, -0.110, 1.000, -0.017],
        [0.028, -0.019, -0.017, 1.000]
      ]
    },
    mutualInformation: [
      { rank: 1, feature: "Industry_Experience", label: "Industry Experience", mi: 0.09933, role: "Prediktor Kontinu Utama" },
      { rank: 2, feature: "Financial_Record_Keeping", label: "Financial Record Keeping", mi: 0.06313, role: "Dieksklusi (Risiko Reverse Causality)" },
      { rank: 3, feature: "Business_Plan", label: "Business Plan", mi: 0.06069, role: "Komponen Pilar BRS_Strict" },
      { rank: 4, feature: "Internet_Usage", label: "Internet Usage", mi: 0.05453, role: "Komponen Pilar BRS_Strict" },
      { rank: 5, feature: "Initial_Capital", label: "Initial Capital", mi: 0.04670, role: "Komponen Pilar BRS_Strict" },
      { rank: 6, feature: "Professional_Advice", label: "Professional Advice", mi: 0.02095, role: "Prediktor Pendampingan" },
      { rank: 7, feature: "Marketing_Effort", label: "Marketing Effort", mi: 0.01118, role: "Prediktor Operasional (Non-Monotonik)" },
      { rank: 8, feature: "Education", label: "Education", mi: 0.00341, role: "Kontrol Modal Manusia" },
      { rank: 9, feature: "Partnership", label: "Partnership", mi: 0.00114, role: "Struktur Kepemilikan" },
      { rank: 10, feature: "Owner_Gender", label: "Owner Gender", mi: 0.00021, role: "Atribut Audit Fairness (Sinyal ≈ 0)" },
      { rank: 11, feature: "Parent_Business_Experience", label: "Parent Business Exp.", mi: 0.00008, role: "Transfer Pengetahuan Keluarga" }
    ]
  },

  phase2And3: {
    brsDistribution: [
      {
        score: 0,
        label: "BRS_Strict = 0 (0 Pilar)",
        nObs: 31,
        nSuccess: 0,
        nFail: 31,
        successRate: 0.0,
        ciLower: 0.0,
        ciUpper: 11.0,
        zone: "below",
        interpretation: "Zona Kritis: 0 dari 31 UMKM berhasil. Bantuan parsial tanpa kesiapan dasar tidak efektif."
      },
      {
        score: 1,
        label: "BRS_Strict = 1 (1 Pilar)",
        nObs: 72,
        nSuccess: 1,
        nFail: 71,
        successRate: 1.39,
        ciLower: 0.25,
        ciUpper: 7.46,
        zone: "below",
        interpretation: "Masih di Bawah Ambang: Hanya 1 dari 72 UMKM (1,4%) berhasil. Intervensi tunggal belum cukup."
      },
      {
        score: 2,
        label: "BRS_Strict = 2 (2 Pilar)",
        nObs: 90,
        nSuccess: 33,
        nFail: 57,
        successRate: 36.67,
        ciLower: 27.44,
        ciUpper: 46.98,
        zone: "above",
        interpretation: "Titik Lompatan Struktural (Threshold ≥ 2): Peluang sukses melonjak 26× lipat menjadi 36,7%."
      },
      {
        score: 3,
        label: "BRS_Strict = 3 (3 Pilar Lengkap)",
        nObs: 22,
        nSuccess: 18,
        nFail: 4,
        successRate: 81.82,
        ciLower: 61.48,
        ciUpper: 92.69,
        zone: "above",
        interpretation: "Kesiapan Paripurna: 18 dari 22 UMKM (81,8%) sukses (Wilson 95% CI: 61,5%–92,7%)."
      }
    ],
    fisherTest: {
      threshold: 2,
      belowCount: 103,
      belowSuccess: 1,
      belowRatePct: 0.97,
      aboveCount: 112,
      aboveSuccess: 51,
      aboveRatePct: 45.54,
      rawOddsRatio: 85.31,
      pValue: "1.08e-16",
      firthAdjustedOR: 115.66,
      firthORLowerCI: 20.51,
      adjustedProbBelow: 1.5,
      adjustedProbAbove: 48.3,
      adjustedRiskDiff: 46.8,
      adjustedRiskDiffCI: [38.3, 56.8]
    },
    crosstab2D: {
      minCellSizeGate: 15,
      actualMinCellSize: 25,
      passed: true,
      rows: [
        { level: "Rendah (1–2)", offline: 33, online: 32, total: 65 },
        { level: "Sedang (3–5)", offline: 48, online: 34, total: 82 },
        { level: "Tinggi (6–7)", offline: 43, online: 25, total: 68 }
      ],
      totals: { offline: 124, online: 91, grandTotal: 215 }
    },
    redFlags: [
      {
        number: "01",
        title: "Kekuatan Threshold BRS_Strict ≥ 2 (Hindari Intervensi Setengah Hati)",
        body: "Probabilitas kesuksesan UMKM tidak tumbuh linier, melainkan tunduk pada Threshold Effect. Hanya 1 dari 103 UMKM dengan BRS_Strict < 2 yang sukses. Pembinaan wajib mengawal UMKM menembus minimal 2 dari 3 pilar fundamental (Modal, Rencana Bisnis, Digitalisasi) secara bersamaan."
      },
      {
        number: "02",
        title: "Mitigasi Risiko Kausalitas Terbalik (Pencatatan Keuangan)",
        body: "Variabel Financial_Record_Keeping memiliki korelasi tinggi tetapi sengaja dipisahkan dari indeks kesiapan utama. Di lapangan, pencatatan keuangan terstruktur lebih sering merupakan akibat dari bisnis yang sudah sehat dengan arus kas kuat, bukan penyebab awalnya."
      },
      {
        number: "03",
        title: "Kerentanan Terhadap Perancu Makroekonomi",
        body: "Model ini membedah kapabilitas mikro-internal UMKM pada data cross-sectional. Guncangan eksternal seperti inflasi pangan, resesi, atau gangguan rantai pasok wilayah berada di luar jangkauan model — penyaluran program MBG wajib menyertakan buffer risiko makro."
      }
    ]
  },

  phase4And5: {
    baselines: [
      {
        model: "1. Baseline: Logistic Regression (Linear, balanced)",
        macroF1: "0,806 (± 0,065)",
        prAuc: 0.798,
        rocAuc: 0.926,
        isChampionFamily: true
      },
      {
        model: "2. Baseline: Random Forest (max_depth=5, balanced)",
        macroF1: "0,765 (± 0,067)",
        prAuc: 0.755,
        rocAuc: 0.910,
        isChampionFamily: false
      }
    ],
    tuning: [
      {
        model: "Tuned Logistic Regression (L1 Penalty)",
        bestPrAuc: 0.803,
        bestParams: "{'C': 1.0, 'penalty': 'l1'}",
        note: "Memenangkan arena 25-fold CV & menghasilkan sparsity untuk eliminasi fitur mitos."
      },
      {
        model: "Tuned Random Forest",
        bestPrAuc: 0.761,
        bestParams: "{'max_depth': 3, 'min_samples_leaf': 2, 'n_estimators': 200}",
        note: "Overfitting berhasil ditekan dengan max_depth=3, namun PR-AUC tetap di bawah model linear L1."
      }
    ],
    l1Coefficients: [
      { feature: "BRS_Strict", label: "BRS_Strict (0–3 Pilar)", coef: 3.0569, direction: "positive", note: "Penggerak utama #1: indeks kesiapan fundamental mendominasi log-odds." },
      { feature: "Industry_Experience", label: "Industry Experience (Thn)", coef: 1.2062, direction: "positive", note: "Penggerak #2: jam terbang industri memperkuat ketahanan operasional." },
      { feature: "Professional_Advice", label: "Professional Advice (1–7)", coef: 0.6854, direction: "positive", note: "Penggerak #3: akses pendampingan ahli berdampak positif signifikan." },
      { feature: "Marketing_Effort", label: "Marketing Effort (1–7)", coef: 0.4952, direction: "positive", note: "Penggerak #4: intensitas pemasaran mendorong penetrasi pasar." },
      { feature: "Parent_Business_Experience", label: "Parent Business Exp. (0/1)", coef: 0.4223, direction: "positive", note: "Penggerak #5: transfer pengetahuan bisnis keluarga." },
      { feature: "Partnership", label: "Partnership (0/1)", coef: -0.1249, direction: "negative", note: "Friksi koordinasi minor pada kemitraan skala mikro." },
      { feature: "Education", label: "Education (1–4)", coef: 0.0724, direction: "positive", note: "Efek langsung kecil setelah kesiapan bisnis (BRS) dikontrol." },
      { feature: "Owner_Gender", label: "Owner Gender (0/1)", coef: 0.0000, direction: "zero", note: "DINOLKAN L1 (Sparsity = 0): Bukti matematis tidak ada bias gender." }
    ],
    nestedCvAudit: [
      {
        model: "Logistic Regression (L1)",
        gridPrAuc: 0.777,
        nestedPrAuc: "0,764 (± 0,123)",
        nestedPrAucMean: 0.764,
        optimismGap: 0.013,
        nestedMacroF1: 0.787,
        nestedRocAuc: 0.920,
        bestParams: "{'C': 1.0, 'penalty': 'l1'}"
      },
      {
        model: "Random Forest",
        gridPrAuc: 0.741,
        nestedPrAuc: "0,734 (± 0,119)",
        nestedPrAucMean: 0.734,
        optimismGap: 0.007,
        nestedMacroF1: 0.759,
        nestedRocAuc: 0.905,
        bestParams: "{'max_depth': 3, 'min_samples_leaf': 5}"
      }
    ],
    calibration: {
      baseRate: 0.242,
      metrics: [
        { metric: "Mean Predicted Probability", raw: 0.344, platt: 0.245, ideal: "0,242 (Base Rate Aktual)" },
        { metric: "Brier Score (Makin Kecil Makin Baik)", raw: 0.112, platt: 0.102, ideal: "Penurunan error -8,9%" },
        { metric: "PR-AUC (Out-of-Fold 5-Fold)", raw: 0.773, platt: 0.748, ideal: "Ranking terjaga & probabilitas jujur" }
      ],
      curveRaw: [
        { bin: 1, meanPred: 0.008, fracPos: 0.000 },
        { bin: 2, meanPred: 0.040, fracPos: 0.000 },
        { bin: 3, meanPred: 0.194, fracPos: 0.093 },
        { bin: 4, meanPred: 0.551, fracPos: 0.395 },
        { bin: 5, meanPred: 0.933, fracPos: 0.721 }
      ],
      curvePlatt: [
        { bin: 1, meanPred: 0.004, fracPos: 0.000 },
        { bin: 2, meanPred: 0.023, fracPos: 0.000 },
        { bin: 3, meanPred: 0.098, fracPos: 0.116 },
        { bin: 4, meanPred: 0.315, fracPos: 0.372 },
        { bin: 5, meanPred: 0.788, fracPos: 0.721 }
      ]
    }
  },

  phase6: {
    totalN: 215,
    totalPos: 52,
    totalNeg: 163,
    baseRate: 0.24186,
    // Exact 18 threshold rows from Cell 38 output, plus exact TP, FP, FN, TN reconstructed from Lolos, Precision, Recall
    sweep: [
      { threshold: 0.05, selected: 125, tp: 52, fp: 73, fn: 0, tn: 90, precision: 0.416, recall: 1.000, f1: 0.588, expectedCost1to1: 0.3395 },
      { threshold: 0.10, selected: 108, tp: 51, fp: 57, fn: 1, tn: 106, precision: 0.472, recall: 0.981, f1: 0.637, expectedCost1to1: 0.2698 },
      { threshold: 0.15, selected: 89, tp: 49, fp: 40, fn: 3, tn: 123, precision: 0.551, recall: 0.942, f1: 0.695, expectedCost1to1: 0.2000 },
      { threshold: 0.20, selected: 80, tp: 46, fp: 34, fn: 6, tn: 129, precision: 0.575, recall: 0.885, f1: 0.697, expectedCost1to1: 0.1860 },
      { threshold: 0.25, selected: 70, tp: 44, fp: 26, fn: 8, tn: 137, precision: 0.629, recall: 0.846, f1: 0.721, expectedCost1to1: 0.1581, scenarioKey: "inklusif" },
      { threshold: 0.30, selected: 63, tp: 41, fp: 22, fn: 11, tn: 141, precision: 0.651, recall: 0.788, f1: 0.713, expectedCost1to1: 0.1535 },
      { threshold: 0.35, selected: 58, tp: 40, fp: 18, fn: 12, tn: 145, precision: 0.690, recall: 0.769, f1: 0.727, expectedCost1to1: 0.1395, scenarioKey: "seimbang" },
      { threshold: 0.40, selected: 54, tp: 38, fp: 16, fn: 14, tn: 147, precision: 0.704, recall: 0.731, f1: 0.717, expectedCost1to1: 0.1395 },
      { threshold: 0.45, selected: 49, tp: 33, fp: 16, fn: 19, tn: 147, precision: 0.673, recall: 0.635, f1: 0.653, expectedCost1to1: 0.1628 },
      { threshold: 0.50, selected: 46, tp: 32, fp: 14, fn: 20, tn: 149, precision: 0.696, recall: 0.615, f1: 0.653, expectedCost1to1: 0.1581 },
      { threshold: 0.55, selected: 43, tp: 31, fp: 12, fn: 21, tn: 151, precision: 0.721, recall: 0.596, f1: 0.653, expectedCost1to1: 0.1535 },
      { threshold: 0.60, selected: 40, tp: 30, fp: 10, fn: 22, tn: 153, precision: 0.750, recall: 0.577, f1: 0.652, expectedCost1to1: 0.1488, scenarioKey: "ketat" },
      { threshold: 0.65, selected: 36, tp: 28, fp: 8, fn: 24, tn: 155, precision: 0.778, recall: 0.538, f1: 0.636, expectedCost1to1: 0.1488 },
      { threshold: 0.70, selected: 29, tp: 23, fp: 6, fn: 29, tn: 157, precision: 0.793, recall: 0.442, f1: 0.568, expectedCost1to1: 0.1628 },
      { threshold: 0.75, selected: 25, tp: 19, fp: 6, fn: 33, tn: 157, precision: 0.760, recall: 0.365, f1: 0.494, expectedCost1to1: 0.1814 },
      { threshold: 0.80, selected: 21, tp: 18, fp: 3, fn: 34, tn: 160, precision: 0.857, recall: 0.346, f1: 0.493, expectedCost1to1: 0.1721 },
      { threshold: 0.85, selected: 16, tp: 14, fp: 2, fn: 38, tn: 161, precision: 0.875, recall: 0.269, f1: 0.412, expectedCost1to1: 0.1860 },
      { threshold: 0.90, selected: 11, tp: 9, fp: 2, fn: 43, tn: 161, precision: 0.818, recall: 0.173, f1: 0.286, expectedCost1to1: 0.2093 }
    ],
    scenarios: [
      {
        key: "inklusif",
        name: "INKLUSIF",
        subtitle: "Prioritas Jangkauan Program",
        threshold: 0.25,
        selectedText: "70 dari 215",
        selectedCount: 70,
        tp: 44,
        fp: 26,
        fn: 8,
        tn: 137,
        precisionPct: 63,
        recallPct: 85,
        lift: "2,60×",
        f1: 0.721,
        useCase: "Tahap awal sosialisasi atau daerah dengan ketersediaan vendor terbatas; meminimalkan UMKM layak yang terlewat (FN hanya 8)."
      },
      {
        key: "seimbang",
        name: "SEIMBANG (Rekomendasi)",
        subtitle: "Titik Maksimum F1 & Minimum Expected Cost",
        threshold: 0.35,
        selectedText: "58 dari 215",
        selectedCount: 58,
        tp: 40,
        fp: 18,
        fn: 12,
        tn: 145,
        precisionPct: 69,
        recallPct: 77,
        lift: "2,85×",
        f1: 0.727,
        recommended: true,
        useCase: "Titik operasi utama seleksi vendor MBG: menaikkan keberhasilan kohort dari 24% ke 69% sambil menangkap 77% UMKM layak. 12 FN masuk jalur pembinaan."
      },
      {
        key: "ketat",
        name: "KETAT",
        subtitle: "Prioritas Keandalan Suplai Kritis",
        threshold: 0.60,
        selectedText: "40 dari 215",
        selectedCount: 40,
        tp: 30,
        fp: 10,
        fn: 22,
        tn: 153,
        precisionPct: 75,
        recallPct: 58,
        lift: "3,10×",
        f1: 0.652,
        useCase: "Kontrak suplai pangan volume besar dengan toleransi gagal sangat rendah: 75% kohort sukses (lift 3,10×), sementara 22 UMKM layak lainnya dibina bertahap."
      }
    ]
  },

  phase7: {
    configAudit: [
      {
        config: "A. Proyek (BRS_Strict Agregat)",
        numFeatures: 8,
        prAuc: "0,803 (± 0,117)",
        prAucMean: 0.803,
        macroF1: 0.810,
        rocAuc: 0.927,
        role: "Model Intervensi Utama",
        explanation: "Mengikat 3 pilar dengan bobot setara berfungsi sebagai regularisasi struktural berbasis pengetahuan domain (unggul signifikan atas B, p = 0,002)."
      },
      {
        config: "B. Leakage-Free (Fitur Mentah + Embedded L1)",
        numFeatures: 11,
        prAuc: "0,785 (± 0,123)",
        prAucMean: 0.785,
        macroF1: 0.800,
        rocAuc: 0.919,
        role: "Benchmark Bebas Keputusan EDA",
        explanation: "Seluruh fitur mentah dimasukkan tanpa seleksi manual; L1 di dalam tiap fold secara independen menolkan Age dan Owner_Gender."
      },
      {
        config: "C. Screening (B + Financial_Record_Keeping)",
        numFeatures: 12,
        prAuc: "0,976 (± 0,034)",
        prAucMean: 0.976,
        macroF1: 0.934,
        rocAuc: 0.992,
        role: "Model Screening Bersyarat",
        explanation: "Mengkuantifikasi harga eksklusi reverse-causality (+0,191 PR-AUC). Hanya sah dipakai jika FRK terverifikasi diukur SEBELUM outcome saat pendaftaran."
      }
    ],
    wilcoxonTest: {
      comparison: "Konfigurasi A vs Konfigurasi B (25 Fold Identik)",
      meanDiffPrAuc: "+0,017",
      pValue: 0.002,
      conclusion: "Agregasi BRS bukan sekadar alat bantu komunikasi — secara statistik ia mengurangi variansi estimasi pada sampel mikro (N=215) dan mengalahkan fitur mentah terpisah."
    },
    configBEmbeddedL1: [
      { feature: "Internet_Usage", coef: 1.755, status: "Pilar BRS (Aktif)" },
      { feature: "Business_Plan", coef: 1.710, status: "Pilar BRS (Aktif)" },
      { feature: "Initial_Capital", coef: 1.609, status: "Pilar BRS (Aktif)" },
      { feature: "Industry_Experience", coef: 1.190, status: "Aktif" },
      { feature: "Professional_Advice", coef: 0.623, status: "Aktif" },
      { feature: "Marketing_Effort", coef: 0.480, status: "Aktif" },
      { feature: "Parent_Business_Experience", coef: 0.413, status: "Aktif" },
      { feature: "Partnership", coef: -0.145, status: "Aktif (Negatif Minor)" },
      { feature: "Education", coef: 0.063, status: "Aktif (Marginal)" },
      { feature: "Age", coef: 0.000, status: "Dinolkan L1 secara Independen" },
      { feature: "Owner_Gender", coef: 0.000, status: "Dinolkan L1 secara Independen" }
    ],
    demoProfiles: [
      {
        id: "umkm-a",
        name: "UMKM A — Profil Siap Mitra (BRS=3, Pengalaman 8 Thn)",
        features: {
          Business_Plan: 1,
          Initial_Capital: 1,
          Internet_Usage: 1,
          BRS_Strict: 3,
          Industry_Experience: 8,
          Professional_Advice: 5,
          Marketing_Effort: 5,
          Parent_Business_Experience: 1,
          Partnership: 1,
          Education: 3,
          Owner_Gender: 1
        },
        calibratedProb: 0.940,
        passInklusif: true,
        passSeimbang: true,
        passKetat: true
      },
      {
        id: "umkm-b",
        name: "UMKM B — Profil Pemula (BRS=1, Pengalaman 1 Thn)",
        features: {
          Business_Plan: 1,
          Initial_Capital: 0,
          Internet_Usage: 0,
          BRS_Strict: 1,
          Industry_Experience: 1,
          Professional_Advice: 1,
          Marketing_Effort: 2,
          Parent_Business_Experience: 0,
          Partnership: 0,
          Education: 2,
          Owner_Gender: 0
        },
        calibratedProb: 0.001,
        passInklusif: false,
        passSeimbang: false,
        passKetat: false
      }
    ],
    modelCard: {
      name: "UMKM Success Scorer v1.0",
      architecture: "L1-Regularized Logistic Regression (C=1.0, class_weight='balanced', solver='liblinear') + Cross-Fitted Out-of-Fold Platt Scaling",
      artifact: "umkm_scorer_v1.joblib",
      inputs: [
        "BRS_Strict (0–3: Business_Plan + Initial_Capital + Internet_Usage)",
        "Industry_Experience (Tahun pengalaman industri)",
        "Professional_Advice (Skor intensitas pendampingan 1–7)",
        "Marketing_Effort (Skor intensitas pemasaran 1–7)",
        "Parent_Business_Experience (Biner 0/1)",
        "Partnership (Biner 0/1)",
        "Education (Tingkat pendidikan 1–4)",
        "Owner_Gender (Biner 0/1 — bobot L1 = 0.0000)"
      ],
      intendedUse:
        "Alat bantu prioritisasi vendor dan penjurusan jalur pembinaan UMKM kandidat mitra rantai pasok program Makan Bergizi Gratis (MBG) dengan manusia sebagai pengambil keputusan akhir (human-in-the-loop).",
      outOfScope:
        "Dilarang digunakan untuk penolakan otomatis-permanen tanpa jalur pembinaan; bukan instrumen credit scoring perbankan individual; wajib divalidasi prospektif sebelum digunakan menyeleksi anggaran negara.",
      fairness:
        "Owner_Gender dinolkan oleh penalti L1 pada dua konfigurasi independen (Konfigurasi A & B) dan tidak signifikan pada regresi multivariat Firth (p = 0,6779). Disparate impact tetap wajib dimonitor saat deployment.",
      maintenance:
        "Validasi prospektif pada kohort pendaftar baru MBG; audit kurva kalibrasi & Brier score setiap siklus pengadaan; retraining jika terjadi guncangan makroekonomi."
    }
  },

  appendixA: {
    meta: {
      n: 215,
      events: 52,
      predictors: 6,
      epv: 8.7,
      lrtStat: 84.0,
      lrtPval: "5.0e-20",
      gCompBelow: 1.5,
      gCompAbove: 48.3,
      riskDiff: 46.8,
      riskDiffCI: [38.3, 56.8]
    },
    table: [
      { term: "Intercept", coef: -5.0469, se: 0.8985, or: "0,01", ciLow: "0,00", ciHigh: "0,04", pWald: 0.0000, sig: true },
      { term: "BRS_Threshold (≥ 2 vs < 2)", coef: 4.7506, se: 0.8825, or: "115,66×", ciLow: "20,51", ciHigh: "652,13", pWald: 0.0000, sig: true, highlight: true },
      { term: "Industry_Experience (std)", coef: 0.9093, se: 0.2359, or: "2,48×", ciLow: "1,56", ciHigh: "3,94", pWald: 0.0001, sig: true },
      { term: "Professional_Advice (std)", coef: 0.5718, se: 0.2272, or: "1,77×", ciLow: "1,13", ciHigh: "2,76", pWald: 0.0118, sig: true },
      { term: "Parent_Business_Experience", coef: 0.7001, se: 0.4413, or: "2,01×", ciLow: "0,85", ciHigh: "4,78", pWald: 0.1126, sig: false },
      { term: "Education (std)", coef: 0.3517, se: 0.2177, or: "1,42×", ciLow: "0,93", ciHigh: "2,18", pWald: 0.1062, sig: false },
      { term: "Owner_Gender", coef: -0.1765, se: 0.4250, or: "0,84×", ciLow: "0,36", ciHigh: "1,93", pWald: 0.6779, sig: false }
    ]
  },

  appendixB: {
    meta: {
      totalSuccess: 52,
      conventionalCount: 47,
      anomalyCount: 5,
      algorithm: "IsolationForest (contamination=0.08, n_estimators=100, random_state=42)",
      preprocessing: "Log-transform Y = ln(Industry_Experience + 1) + StandardScaler"
    },
    hiddenGems: [
      {
        id: 102,
        archetype: "Bootstrapped Marketing Disruptor",
        Initial_Capital: 0,
        Marketing_Effort: 6,
        Industry_Experience: 6,
        Professional_Advice: 3,
        BRS_Strict: 2,
        BRS_Full: 3,
        insight: "Tanpa modal awal (Initial_Capital = 0), namun menembus BRS_Strict = 2 lewat Rencana Bisnis + Internet, dikombinasikan agresi pemasaran tinggi (6/7) dan pengalaman 6 tahun."
      },
      {
        id: 160,
        archetype: "Fundamental-First Lean Novice",
        Initial_Capital: 1,
        Marketing_Effort: 1,
        Industry_Experience: 1,
        Professional_Advice: 3,
        BRS_Strict: 3,
        BRS_Full: 4,
        insight: "Pengalaman industri hanya 1 tahun dan usaha pemasaran sangat minim (1/7), tetapi sukses karena memiliki ke-3 pilar fundamental lengkap (BRS_Strict = 3)."
      },
      {
        id: 224,
        archetype: "Advisory-Driven Industry Veteran",
        Initial_Capital: 0,
        Marketing_Effort: 2,
        Industry_Experience: 8,
        Professional_Advice: 7,
        BRS_Strict: 2,
        BRS_Full: 3,
        insight: "Beroperasi tanpa modal awal dan pemasaran rendah (2/7), namun mengkompensasi lewat pengalaman tinggi (8 tahun) dan penyerapan pendampingan profesional maksimal (7/7)."
      },
      {
        id: 238,
        archetype: "Mentored Unrecorded Fast-Scaler",
        Initial_Capital: 1,
        Marketing_Effort: 5,
        Industry_Experience: 1,
        Professional_Advice: 7,
        BRS_Strict: 3,
        BRS_Full: 3,
        insight: "Pendatang baru (1 tahun pengalaman) yang belum memiliki pencatatan keuangan (BRS_Full = BRS_Strict = 3), namun bertumpu pada pendampingan intensif (7/7) & 3 pilar siap."
      },
      {
        id: 242,
        archetype: "Hyper-Marketing Mentored Newcomer",
        Initial_Capital: 1,
        Marketing_Effort: 7,
        Industry_Experience: 1,
        Professional_Advice: 6,
        BRS_Strict: 3,
        BRS_Full: 4,
        insight: "Meski pengalaman baru 1 tahun, menggabungkan kesiapan penuh (BRS_Strict = 3) dengan ekspansi pemasaran maksimum (7/7) dan pendampingan ahli tinggi (6/7)."
      }
    ]
  },

  stageshow: [
    {
      stage: 1,
      code: "PHASE 1.1 – 1.3",
      title: "Pembersihan Biologis & Eliminasi Sinyal Palsu",
      headline: "35 Baris Mustahil Di-drop & Bias Kardinalitas 'Age' Terbongkar",
      narrative:
        "Pipeline dimulai dengan menegakkan konsistensi biologis: pengalaman industri tidak mungkin dimulai sebelum usia 15 tahun (atau 12 tahun dengan bisnis keluarga). Dari 215 UMKM bersih, hanya 24,19% yang sukses. Uji Permutation Importance membuktikan bahwa variabel Age hanyalah noise (0,0014 < 0,01) yang tampak penting di Gini Impurity akibat cardinality bias.",
      metricHighlight: "250 → 215 UMKM Bersih • Age Perm. Importance = 0,0014 (Dropped)",
      chartType: "cleaning-signal",
      takeaway: "Jangan percaya Gini Impurity pada fitur kontinu berukuran sampel kecil tanpa validasi Permutation Importance."
    },
    {
      stage: 2,
      code: "PHASE 1.4 – 1.5",
      title: "Ortogonalitas 4 Pilar & Peringkat Mutual Information",
      headline: "VIF ≈ 1,00 Membuktikan 4 Pilar Bisnis Saling Independen",
      narrative:
        "Sebelum menggabungkan fitur menjadi indeks komposit, uji Variance Inflation Factor (dengan konstanta intersep) memastikan tidak ada informasi tumpang-tindih. Seluruh pilar memiliki VIF antara 1,002 hingga 1,035. Mutual Information menangkap daya pisah non-linier dan menempatkan pengalaman industri serta pilar-pilar kesiapan bisnis di puncak.",
      metricHighlight: "VIF Maksimum = 1,035 • Korelasi Antar-Pilar |r| ≤ 0,151",
      chartType: "orthogonality-mi",
      takeaway: "Indeks komposit hanya sah secara statistik jika komponen penyusunnya terbukti ortogonal (bebas multikolinearitas)."
    },
    {
      stage: 3,
      code: "PHASE 2.1",
      title: "Arsitektur Anti-Leakage: BRS_Strict vs BRS_Full",
      headline: "Memisahkan Penyebab Kesiapan dari Akibat Kesuksesan",
      narrative:
        "Korelasi tinggi Financial_Record_Keeping merupakan jebakan klasik Reverse Causality: UMKM memiliki pencatatan keuangan rapi karena bisnisnya sudah sukses, bukan sebaliknya. Kami mengisolasi 3 pilar pra-intervensi (Modal Awal, Rencana Bisnis, Penggunaan Internet) ke dalam BRS_Strict (0–3) dan membuang FRK dari model intervensi.",
      metricHighlight: "BRS_Strict (0–3): 31 (Skor 0) • 72 (Skor 1) • 90 (Skor 2) • 22 (Skor 3)",
      chartType: "brs-architecture",
      takeaway: "Memasukkan fitur pasca-outcome ke dalam model kebijakan akan menghasilkan skor semu yang gagal saat diterapkan pada pendaftar baru."
    },
    {
      stage: 4,
      code: "PHASE 3.1 – 3.3",
      title: "Bukti Empiris Threshold Effect (BRS_Strict ≥ 2)",
      headline: "Hanya 1 dari 103 UMKM di Bawah Ambang yang Berhasil",
      narrative:
        "Kesuksesan UMKM tidak bergerak linier. Pada BRS_Strict = 0 (0,0%) dan BRS_Strict = 1 (1,4%), peluang berhasil nyaris nol. Lompatan struktural terjadi tepat saat UMKM menembus BRS_Strict ≥ 2 (36,7%) dan mencapai 81,8% pada BRS_Strict = 3. Uji Fisher Exact mencatat p = 1,08×10⁻¹⁶ (Quasi-Complete Separation).",
      metricHighlight: "BRS < 2: 0,97% Sukses (1/103) → BRS ≥ 2: 45,54% Sukses (51/112)",
      chartType: "threshold-wilson",
      takeaway: "Hentikan bantuan parsial/setengah hati: pembinaan harus mengantar UMKM menembus minimal 2 pilar secara bersamaan."
    },
    {
      stage: 5,
      code: "PHASE 4 & 5.1",
      title: "Arena 25-Fold CV & Sparsity Penalti L1 (Lasso)",
      headline: "Model Linear L1 Mengalahkan Random Forest & Menolkan Bias Gender",
      narrative:
        "Diuji pada Repeated Stratified K-Fold (5×5 = 25 fold) dengan pipeline tertutup, Logistic Regression berpenalti L1 (PR-AUC 0,803) mengungguli Random Forest (0,761). Penalti L1 menekan koefisien Owner_Gender menjadi tepat 0,0000 — membuktikan secara matematis bahwa kesuksesan UMKM ditentukan oleh kapabilitas (BRS_Strict +3,0569), bukan gender pemilik.",
      metricHighlight: "BRS_Strict Coef = +3,0569 • Owner_Gender Coef = 0,0000",
      chartType: "l1-importance",
      takeaway: "Pada sampel kecil (N=215), model linear ter-regularisasi L1 lebih tahan noise sekaligus menjamin transparansi kebijakan."
    },
    {
      stage: 6,
      code: "PHASE 5.2 – 5.3",
      title: "Audit Nested CV & Kalibrasi Probabilitas Platt",
      headline: "Mengoreksi Bias Seleksi Tuning & Inflasi class_weight='balanced'",
      narrative:
        "Skor GridSearchCV.best_score_ (0,777) mengandung optimisme seleksi; Nested CV memberikan estimasi generalisasi jujur sebesar PR-AUC 0,764 (ROC-AUC 0,920). Selanjutnya, karena class_weight='balanced' menginflasi rata-rata prediksi ke 34,4%, Platt Scaling Out-of-Fold diterapkan untuk mengembalikan rata-rata probabilitas ke 24,5% (selaras dengan base rate 24,2%) dan menurunkan Brier Score ke 0,102.",
      metricHighlight: "PR-AUC Nested = 0,764 • Mean Prob: 34,4% → 24,5% • Brier = 0,102",
      chartType: "calibration-platt",
      takeaway: "Angka probabilitas dari model class-balanced dilarang dikomunikasikan ke pejabat publik sebelum dikalibrasi secara out-of-fold."
    },
    {
      stage: 7,
      code: "PHASE 6",
      title: "Lapisan Keputusan Bayesian & 3 Skenario Kebijakan",
      headline: "Menaikkan Keberhasilan Kohort Vendor dari 24% ke 69% (Lift 2,85×)",
      narrative:
        "PR-AUC diterjemahkan menjadi titik operasi konkret melalui threshold sweep. Pada Mode Seimbang (ambang 0,35), 58 UMKM lolos seleksi dengan tingkat keberhasilan 69% (40 sukses) dan menangkap 77% dari seluruh UMKM layak. 12 UMKM layak yang belum lolos (False Negative) tidak ditolak permanen, melainkan diarahkan ke jalur pembinaan.",
      metricHighlight: "Inklusif (0,25): 63% • Seimbang (0,35): 69% (Lift 2,85×) • Ketat (0,60): 75%",
      chartType: "decision-tradeoff",
      takeaway: "Ambang keputusan harus dipilih sesuai mandat risiko program — dan setiap False Negative adalah antrean pembinaan, bukan vonis gagal."
    },
    {
      stage: 8,
      code: "PHASE 7.1 – 7.2",
      title: "Benchmark Leakage-Free & Artefak UMKMScorer",
      headline: "Konvergensi Dua Metode Independen & Regularisasi Domain BRS",
      narrative:
        "Menjawab skeptisisme apakah eliminasi Age dan agregasi BRS adalah bias mengintip data penuh: pada Konfigurasi B (seluruh fitur mentah tanpa seleksi manual), penalti L1 di dalam tiap fold secara independen menolkan Age dan Owner_Gender! Lebih jauh, Konfigurasi A (BRS agregat) mengalahkan B secara konsisten (+0,017 PR-AUC, Wilcoxon p = 0,002).",
      metricHighlight: "Wilcoxon A vs B: +0,017 PR-AUC (p = 0,002) • Dual-Model Framework",
      chartType: "config-benchmark",
      takeaway: "Mengikat 3 pilar dengan bobot setara berfungsi sebagai regularisasi struktural yang menurunkan variansi pada sampel mikro."
    },
    {
      stage: 9,
      code: "APPENDIX A & B",
      title: "Regresi Firth G-Computation & 5 Hidden Gems",
      headline: "Adjusted Risk Difference +46,8 Poin Persen & Strategi Ceruk",
      narrative:
        "Di Appendix A, regresi logistik Firth multivariat (mengontrol pendidikan, pengalaman, keluarga, pendampingan, dan gender; EPV = 8,7) mengonfirmasi ketahanan sinyal threshold (p = 5,0×10⁻²⁰) dengan G-Computation Adjusted Risk Difference +46,8 poin persen (1,5% → 48,3%). Di Appendix B, Isolation Forest mengisolasi 5 UMKM sukses berstrategi anomali (Hidden Gems) yang menang lewat kompensasi pendampingan & agresi pemasaran.",
      metricHighlight: "Firth Adjusted RD = +46,8 pp [38,3; 56,8] • 5 Hidden Gems Terdeteksi",
      chartType: "firth-hiddengems",
      takeaway: "Gunakan Adjusted Risk Difference (+46,8 pp) untuk komunikasi kebijakan yang stabil, dan pelajari Hidden Gems untuk kurikulum pembinaan adaptif."
    }
  ]
};
