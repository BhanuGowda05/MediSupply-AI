# MediSupply AI – Intelligent Medicine Supply Management System

> **The Last-Mile Healthcare Crisis: Preventing Essential Medicine Stockouts Before They Happen.**

## Project Overview

**MediSupply AI** is a healthcare supply-chain analytics and decision-support platform designed to help clinics, pharmacies, and regional health networks prevent essential medicine stockouts, reduce expiry wastage, and optimize inter-facility medicine redistribution.

All modules operate on a unified, reactive inventory state with clearly labelled simulated hackathon data, ensuring that any stock update immediately propagates across stockout forecasts, expiry risk analysis, redistribution proposals, procurement planning, and AI decision explanations.

---

## Key Features

- **Executive Analytics Dashboard**
  - **Stockout Risk Radar**: Highlights the top 4 most urgent medicines sorted by estimated days remaining, with risk badges (`Critical`, `High`, `Medium`, `Low`), stock coverage bars, and a **Reorder Now** workflow.
  - **Expiry Alerts**: Displays batches expiring within 30 days grouped by **Critical (≤ 7d)** and **Warning (8–30d)** with a **View Details** modal.
  - **Dynamic Clickable KPIs**: *Total Medicines Tracked*, *At-Risk Stockouts*, *Expiring Soon*, and *Suggested Transfers* — clicking any card navigates to its corresponding module.
  - **Inventory Health Score**: Circular radial gauge (`0–100%`) with **Critical / Warning / Safe** risk distribution bars and interactive drill-down.
  - **Predictive Stockout Forecast Table**: Searchable, filterable, and sortable forecast table with row-click detail modals.
- **Digital Medicine Inventory**
  - Tracks medicines across **Facility A**, **Facility B**, and **Facility C** with facility filter cards, inline stock editing, new record creation, and a **Stockout Risk Radar** view.
- **Predictive Stockout Intelligence**
  - Calculates average daily consumption from simulated 7-day history, `Days Remaining = Current Stock / Avg Daily Consumption`, expected stockout dates, and risk levels.
  - Includes an interactive **30-Day Stock Depletion Forecast** line chart with hover tooltips and clickable lines for detailed projections.
- **Medicine Expiry Intelligence**
  - Tracks batch numbers, quantities, and expiry dates, categorizing batches as **Critical (≤ 7d)**, **Warning (8–30d)**, or **Safe (> 30d)**.
  - Flags batches that may expire before being consumed and provides **Stock Risk Distribution** progress bars.
- **Smart Resource Redistribution**
  - Matches facilities facing `Critical` or `High` shortages with facilities holding surplus stock above a 14-day safety buffer, factoring in expiry shelf life and simulated transport routes.
  - Generates `Pending` / `Approved` / `Rejected` transfer proposals for authorised review.
- **Intelligent Procurement Planning**
  - Calculates 30-day + supplier lead-time demand and recommends purchase quantities only when stock is insufficient.
  - Includes **Purchase Recommendation Analytics** with an interactive donut chart and status summary cards.
- **AI Decision Intelligence**
  - Synthesizes calculated metrics from all modules into grounded, human-readable explanations and recommended supply-chain actions.

---

## Technology Stack

- **Frontend**: React 18, TypeScript 5.6
- **Build Tool**: Vite 6
- **Icons**: Lucide React
- **Styling**: Custom CSS3 (responsive dark-navy healthcare analytics theme)

---

## Project Structure

```text
MediSupply AI/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── vite-env.d.ts
    ├── components/
    │   ├── Sidebar.tsx
    │   ├── DashboardView.tsx
    │   ├── InventoryView.tsx
    │   ├── StockoutPredictionView.tsx
    │   ├── ExpiryIntelligenceView.tsx
    │   ├── RedistributionView.tsx
    │   ├── ProcurementPlanningView.tsx
    │   └── AiDecisionIntelligenceView.tsx
    └── data/
        ├── inventoryData.ts
        ├── stockoutPrediction.ts
        ├── expiryIntelligence.ts
        ├── redistribution.ts
        ├── procurementPlanning.ts
        └── aiDecisionIntelligence.ts
```

---

## How It Works & Workflow Details

1. **Inventory State (`inventoryData.ts` & `App.tsx`)**: Holds the central facility-level medicine stock records. Adding or editing stock updates all downstream modules in real time.
2. **Stockout Prediction (`stockoutPrediction.ts`)**: Computes average daily usage from simulated 7-day consumption history, estimates days remaining, and assigns risk thresholds (`Critical ≤ 7d`, `High 8–14d`, `Medium 15–30d`, `Low > 30d`).
3. **Expiry Intelligence (`expiryIntelligence.ts`)**: Evaluates batch expiry dates against projected consumption to flag wastage risks (`Expires Before Consumed`) and recommend FEFO actions.
4. **Redistribution (`redistribution.ts`)**: Pairs at-risk receiving facilities with surplus sending facilities (retaining a 14-day safety buffer at the sender) and validates expiry and simulated transport feasibility.
5. **Procurement Planning (`procurementPlanning.ts`)**: Computes `Expected Demand = Avg Daily Usage × (30 + Lead Time Days)` and suggests replenishment quantities only when `Expected Demand > Current Stock`.
6. **AI Decision Intelligence (`aiDecisionIntelligence.ts`)**: Combines the outputs of all modules to explain *why* a shortage or wastage risk exists and *which* action mitigates it.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

---

## Future Enhancements

- **Backend & Database Integration**: Persist inventory, batch, and approval records in a cloud database with REST/GraphQL APIs.
- **Role-Based Access Control (RBAC)**: Authentication for pharmacists, facility managers, and regional supply coordinators.
- **Real-Time IoT & ERP Sync**: Automated stock updates from clinic POS/dispensing systems and cold-chain temperature sensors.
- **ML Demand Forecasting**: Seasonal and disease-outbreak-aware consumption forecasting models.
