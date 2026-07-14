# MSME Success Prediction: Data-Driven Vendor Selection Framework
**Case Study:** Free Nutritious Meal (MBG) Program Supply Chain

## Project Overview
This project builds a statistical framework to select and guide MSMEs using data rather than intuition. We process the raw data to create a Business Readiness Score (BRS), train predictive models, and provide an actionable decision layer for real-world policy execution.

## Dataset
* **Total Data:** 215 MSMEs, which were filtered down from an initial 250 rows to remove logical outliers.
* **Target Variable:** Binary `Success` classification, with the positive class making up 24.2% of the dataset.

## Notebook Structure
The workflow in the notebook is divided into clear, step-by-step phases:
1. **Cleaning & EDA:** Removing illogical outliers, checking target imbalance, and filtering signals using Permutation Importance and Mutual Information.
2. **Feature Engineering:** Creating a `BRS_Strict` score to measure the core business fundamentals of each MSME while avoiding data leakage.
3. **EDA Validation:** Statistically proving the threshold effect, showing that MSMEs with a BRS score of 2 or higher see a massive jump in success probability.
4. **Modelling:** Training and tuning baseline models like Logistic Regression and Random Forest. Repeated Stratified K-Fold cross-validation is used to handle the imbalanced data.
5. **Audit & Calibration:** Extracting feature importance using an L1 penalty and applying Platt scaling via Nested CV so the model outputs accurate probabilities.
6. **Decision Layer:** Converting the calibrated predictions into three tactical policy scenarios for vendor selection.

## Key Insights
* **The Threshold Effect:** Interventions cannot be done halfway. MSMEs need to meet a minimum readiness score of 2 out of 3 core pillars (Initial Capital, Business Plan, Internet Usage) to significantly boost their chances of success.
* **Financial Records are an Outcome:** The financial record-keeping feature was intentionally excluded from the main prediction index. In the real world, structured financial tracking is usually the result of a business that is already successful and generating strong cash flow, rather than the initial cause of success. Including it would cause reverse causality and data leakage.# data-science-project-for-UMKM
Data Science project
