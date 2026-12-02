# AI Credit Risk Intelligence — instrucciones del proyecto (guardadas, aún sin ejecutar)

> **Estado:** pendiente siguiente (en cola). Instrucciones originales del autor, guardadas tal cual el 2026-12-02. **Todavía no se ha construido nada.** En el sitio aparece como tarjeta "Próximamente" en `/proyectos` (`PROYECTOS_PROXIMOS` en `lib/proyectos.js`).
>
> **Para arrancar** (en la sesión creada para este proyecto): *"Lee `docs/proyectos/credit-risk-intelligence-instrucciones.md` y comienza con la FASE 1. Preséntame la arquitectura y la selección de dataset antes de implementar."*
>
> **Dónde vive el código:** carpeta `credit-risk-intelligence/` en una rama propia (`credit-risk-intelligence`), sin tocar `main` ni el sitio; más adelante se extrae a su propio repositorio. Al publicarse, mover la tarjeta de `PROYECTOS_PROXIMOS` a `PROYECTOS` con su página de expediente.
>
> **Notas del repo (no vienen de las instrucciones originales):** este proyecto es de dominio sensible (crédito, equidad). Todo resultado de rendimiento del modelo debe salir de una corrida real y reproducible; no se publican cifras de precisión sin haberlas medido.

---

PROJECT: AI CREDIT RISK INTELLIGENCE

Explainable Credit Default Prediction & Risk Decision Simulator

Act as a Senior AI/ML Engineer, Quantitative Risk Analyst, Data Scientist, and Full-Stack Architect.

I want you to design and build a complete, reproducible, locally executable AI project called:

AI Credit Risk Intelligence

The project will be part of my professional portfolio at https://jgonzalez.app/proyectos.

This is not an academic notebook or a static dashboard. I want a functional end-to-end application demonstrating how Machine Learning can estimate credit default probability, explain risk drivers, simulate alternative credit scenarios, and identify early warning signals.

The application must run locally on a laptop and be reproducible by another developer following the GitHub README.

---

## 1. BUSINESS OBJECTIVE

Build an explainable credit risk assessment platform capable of answering five questions:

1. What is the probability that a borrower will default?
2. What factors contribute most to the estimated risk?
3. What is the expected financial loss associated with the credit?
4. How does risk change under alternative loan conditions?
5. Which existing borrowers are showing early signs of financial deterioration?

The system must be designed as an AI-assisted decision-support tool, NOT as an autonomous lending approval system.

Do not make actual credit approval or rejection decisions.

## 2. DATASET AND DATA ENGINEERING

Use a real, publicly available credit-risk dataset.

Evaluate these potential sources:

* Home Credit Default Risk (Kaggle).
* Give Me Some Credit.
* UCI Default of Credit Card Clients.
* LendingClub public historical loan data, subject to availability and licensing.

Choose the most appropriate dataset based on:

* Availability.
* Documentation.
* Target variable quality.
* Number of records.
* Feature richness.
* Reproducibility.
* Licensing.

Prefer a dataset that supports meaningful default prediction and financial risk analysis.

Important:

* Do not fabricate historical model performance.
* Do not generate fake historical results and present them as real.
* Document the original dataset source and license.
* If downloading requires authentication, provide an explicit setup procedure.
* Include a small, clearly labeled synthetic dataset for the interactive demo.
* Keep training data and synthetic demo data separate.

Build a data pipeline that includes:

* Data ingestion.
* Data profiling.
* Missing value analysis.
* Outlier analysis.
* Feature engineering.
* Data validation.
* Train/validation/test splitting.
* Data leakage prevention.

## 3. FEATURE ENGINEERING

Create meaningful credit-risk features.

Consider:

**BORROWER PROFILE**

* Age.
* Employment tenure.
* Employment type.
* Monthly income.
* Income stability.

**FINANCIAL HEALTH**

* Total outstanding debt.
* Debt-to-income ratio.
* Credit utilization.
* Number of active credit accounts.
* Number of previous delinquencies.
* Recent late payments.
* Historical payment behavior.
* Credit history length.
* Recent credit inquiries.

**LOAN CHARACTERISTICS**

* Requested amount.
* Loan term.
* Interest rate.
* Monthly payment.
* Installment-to-income ratio.
* Loan-to-income ratio.

**ECONOMIC CONTEXT**

* Inflation.
* Unemployment rate.
* Interest rate environment.

Only include features that actually exist in the selected dataset or can be reliably derived.

Never invent unavailable historical features.

Clearly distinguish observed, derived, and synthetic variables.

## 4. MACHINE LEARNING MODELS

Train and compare at least three models:

* MODEL 01 — Logistic Regression. Purpose: interpretable baseline.
* MODEL 02 — Random Forest. Purpose: nonlinear benchmark.
* MODEL 03 — XGBoost or LightGBM. Purpose: primary predictive model.

Evaluate each model using:

* ROC-AUC.
* PR-AUC.
* Precision.
* Recall.
* F1-score.
* Confusion matrix.
* Brier Score.
* Calibration curve.
* KS statistic, if appropriate.

Important: credit default datasets are usually imbalanced.

Therefore:

* Evaluate class imbalance.
* Consider class weights.
* Evaluate threshold optimization.
* Avoid relying exclusively on accuracy.
* Use stratified validation.
* Prevent leakage.
* Compare models using the same evaluation methodology.

If possible, implement probability calibration using Platt scaling or isotonic regression.

The final model must be selected based on predictive performance, calibration, stability, and interpretability, not just ROC-AUC.

## 5. EXPLAINABLE AI

Implement SHAP to explain model predictions.

The application must provide:

**GLOBAL EXPLAINABILITY**

* Most influential features.
* SHAP summary plot.
* Feature importance.
* Risk driver distribution.

**INDIVIDUAL EXPLAINABILITY**

For each simulated borrower, display:

* Top 5 factors increasing risk.
* Top 5 factors decreasing risk.
* SHAP contribution.
* Explanation in understandable business language.

Example:

```
CREDIT RISK DRIVERS

Increasing estimated risk:
* High debt-to-income ratio.
* Recent payment delinquency.
* High credit utilization.

Reducing estimated risk:
* Stable employment.
* Longer credit history.
* Consistent historical payments.
```

Do not confuse SHAP contribution with causal impact.

## 6. CREDIT RISK METRICS

Implement the following financial risk components:

**PROBABILITY OF DEFAULT (PD)** — Estimated probability of default over the prediction horizon supported by the dataset.

**LOSS GIVEN DEFAULT (LGD)** — Estimated percentage of exposure lost if default occurs.

**EXPOSURE AT DEFAULT (EAD)** — Estimated outstanding exposure at the time of default.

**EXPECTED CREDIT LOSS:**

```
Expected Loss = PD × LGD × EAD
```

Make the assumptions behind LGD and EAD explicit.

If the dataset does not support independently estimating LGD and EAD, use clearly labeled illustrative assumptions rather than presenting them as trained predictive models.

Display:

* PD (%).
* LGD (%).
* EAD (MXN).
* Expected Loss (MXN).
* Risk classification.

Use configurable risk bands, explicitly labeled as illustrative rather than regulatory standards.

## 7. CREDIT RISK SIMULATOR

Build an interactive borrower simulator.

Allow users to modify:

* Monthly income.
* Requested loan amount.
* Interest rate.
* Loan term.
* Existing debt.
* Credit utilization.
* Payment history.
* Employment tenure.

After changing inputs, recalculate:

* Estimated PD.
* Risk category.
* Expected Loss.
* Main risk drivers.

Include alternative scenarios:

* SCENARIO A — Current situation.
* SCENARIO B — Borrower reduces outstanding debt by 20%.
* SCENARIO C — Borrower requests a 20% lower loan amount.
* SCENARIO D — Longer loan term.
* SCENARIO E — Higher monthly income.

Compare results side by side.

Important: only use counterfactuals that are supported by the model's feature domain. Do not claim that changing one variable causes the predicted risk to change in the real world.

Clearly communicate that scenario changes represent model sensitivity, not guaranteed financial outcomes.

## 8. EARLY WARNING SYSTEM

Build a separate module for existing borrowers.

The objective is to detect deterioration in borrower risk over time.

Analyze historical or explicitly synthetic monthly observations.

Monitor:

* Increasing credit utilization.
* Increasing debt-to-income ratio.
* Recent payment delays.
* Deteriorating payment patterns.
* Rising outstanding balances.
* Changes in income.

Generate:

* Current risk score.
* Previous risk score.
* Risk variation.
* Deterioration trend.
* Alert classification.

Example:

```
CUSTOMER ID: DEMO-001

Previous PD: 3.2%
Current PD: 8.7%
Variation: +5.5 percentage points

STATUS: EARLY WARNING
```

Show a historical risk trajectory chart.

Do not pretend the synthetic observations are real customer records.

## 9. APPLICATION INTERFACE

Build a polished, enterprise-grade dashboard.

Preferred stack:

* Python.
* Streamlit.
* Pandas.
* Scikit-learn.
* LightGBM or XGBoost.
* SHAP.
* Plotly.
* DuckDB or SQLite.

The application should run locally without requiring paid cloud services.

Design language:

* Professional financial intelligence platform.
* Dark navy / charcoal background.
* Restrained use of green, amber, and red.
* Clear financial KPIs.
* Clean charts.
* Modern typography.
* Responsive layout.
* No unnecessary animations.

Create these modules:

* 01 — Executive Overview: portfolio-level risk metrics and model performance.
* 02 — Credit Risk Assessment: individual borrower evaluation.
* 03 — Risk Simulator: interactive scenario comparison.
* 04 — Explainable AI: global and individual SHAP analysis.
* 05 — Early Warning: borrower deterioration monitoring.
* 06 — Model Performance: ROC, PR, calibration, confusion matrix, model comparison.
* 07 — Data & Governance: dataset provenance, feature dictionary, limitations, assumptions, and model documentation.

## 10. MODEL GOVERNANCE AND RESPONSIBLE AI

Implement a dedicated governance section.

Address:

* Explainability.
* Data provenance.
* Model limitations.
* Data leakage.
* Class imbalance.
* Probability calibration.
* Model drift.
* Fairness evaluation.
* Reproducibility.
* Human oversight.

Exclude protected characteristics from predictive decision-making.

Do not use age, sex, race, religion, or other sensitive characteristics as automatic risk determinants.

Where appropriate, evaluate model performance across relevant demographic groups using legally and ethically appropriate data and safeguards.

Include:

* Model card.
* Dataset documentation.
* Feature dictionary.
* Model version.
* Training date.
* Evaluation methodology.
* Known limitations.

Clearly state that this is an experimental portfolio prototype and not a validated lending model or regulatory-compliant credit decision system.

## 11. TECHNICAL ARCHITECTURE

Implement a modular architecture.

Suggested structure:

```
credit-risk-intelligence/
│
├── app.py
├── pages/
│   ├── 01_overview.py
│   ├── 02_credit_assessment.py
│   ├── 03_risk_simulator.py
│   ├── 04_explainability.py
│   ├── 05_early_warning.py
│   ├── 06_model_performance.py
│   └── 07_governance.py
│
├── src/
│   ├── data/
│   ├── features/
│   ├── models/
│   ├── evaluation/
│   ├── explainability/
│   ├── risk_engine/
│   └── monitoring/
│
├── datasets/
│   ├── raw/
│   ├── processed/
│   └── synthetic_demo/
│
├── models/
├── notebooks/
├── tests/
├── docs/
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── Makefile
└── README.md
```

Adapt the structure if necessary, but preserve separation of responsibilities.

## 12. TESTING AND REPRODUCIBILITY

The project must be reproducible.

Implement:

* Unit tests.
* Data validation tests.
* Model inference tests.
* Risk calculation tests.
* Feature consistency tests.
* Simulator tests.
* Input validation.
* Error handling.

Provide commands for:

1. Installing dependencies.
2. Downloading or preparing the dataset.
3. Running the data pipeline.
4. Training models.
5. Evaluating models.
6. Running tests.
7. Starting the application.
8. Running with Docker.

Include a fixed random seed and versioned dependencies.

The demo must work without requiring a Kaggle account or external API key, using the included synthetic demonstration data and a model artifact that can be reproduced from the documented training process.

## 13. FINAL DELIVERABLES

I expect:

1. Fully functional application.
2. Complete source code.
3. Reproducible ML pipeline.
4. Trained model artifacts, with provenance.
5. Interactive dashboard.
6. SHAP explainability.
7. Credit risk simulator.
8. Early warning module.
9. Automated tests.
10. Docker configuration.
11. Technical architecture diagram.
12. README with installation instructions.
13. Model card.
14. Dataset documentation.
15. Screenshots of the application.
16. Example scenarios and evaluation results.

## 14. EXECUTION STRATEGY

Do not generate the entire application in one uncontrolled step.

Work in phases:

* **PHASE 1 — Research and architecture:** evaluate datasets; select the dataset; define target variable and prediction horizon; define architecture; define evaluation methodology; document assumptions.
* **PHASE 2 — Data engineering:** ingestion; profiling; cleaning; feature engineering; validation.
* **PHASE 3 — Machine Learning:** baseline model; model comparison; calibration; evaluation; SHAP.
* **PHASE 4 — Risk Engine:** PD; LGD; EAD; Expected Loss; risk classification.
* **PHASE 5 — Application:** dashboard; borrower assessment; simulator; early warning; governance.
* **PHASE 6 — Validation and delivery:** tests; Docker; documentation; reproducibility; final review.

At the end of each phase:

* Show completed components.
* Report test results.
* Identify outstanding issues.
* Explain architectural decisions.
* Do not proceed with unresolved critical defects.

## 15. DEFINITION OF DONE

The project is complete only when:

* The application runs locally.
* A user can enter borrower information.
* The system returns an estimated default probability.
* SHAP explains the prediction.
* Expected loss is calculated transparently.
* Scenario simulations work.
* Early warning monitoring works.
* Model evaluation results are reproducible.
* Tests pass.
* Documentation is complete.
* The project can be demonstrated without paid services.

## FINAL INSTRUCTION

Think and build as if this were a real AI solution architecture demonstration for an enterprise financial institution.

Prioritize technical rigor, explainability, reproducibility, data quality, and business value over visual decoration.

Do not merely describe what should be built. Inspect the existing repository, implement the solution, execute it, test it, and document it.

Before modifying any existing files, inspect the repository and preserve all unrelated projects and configurations.

Do not overwrite existing application components, shared dependencies, or portfolio infrastructure without explicit justification.

Start with PHASE 1 and present the proposed architecture and dataset selection before implementation.
