# StockPilot — AI Agent Guide

Welcome, future AI agent! This document is designed to help you quickly understand the StockPilot codebase so you can assist the user effectively.

## 1. Project Overview
StockPilot is a **multi-store serverless inventory management web application**.
*   **Frontend**: React (Vite), React Router v6
*   **Backend**: Google Firebase (Authentication, Firestore, Cloud Functions, Storage, Hosting)
*   **Styling**: Pure CSS with CSS Variables (`src/styles/index.css` contains the design system)
*   **Package Manager**: `npm`

## 2. Core Architecture

### Context Providers (Critical for State)
*   `AuthContext.jsx`: Manages the Firebase authenticated user and their overarching `userProfile` (from the `users` collection).
*   `StoreContext.jsx`: Manages the active store context. **Crucial rule:** Because a user can belong to multiple stores, almost all data queries (products, stock movements, insights) *must* be filtered by `storeId`. The `StoreContext` maintains the `activeStore`, the user's `stores` list, and their `userRole` within the currently active store.

### User Roles & Permissions
A user's role is stored in the `storeMembers` junction collection, NOT directly on the user doc (except for the global "Platform Admin" role).
1.  **Platform Admin:** Global read/write access to everything.
2.  **Owner:** Can manage the store profile, team members, and all products/movements for their respective stores.
3.  **Staff:** Can read and add products/movements, but **cannot delete** products.

These rules are enforced client-side via UI guards (e.g., hiding delete buttons if `userRole !== 'owner' && userRole !== 'admin'`) and server-side in `firestore.rules`.

### Database Schema (Firestore Collections)
*   `users`: `{ email, displayName, role (optional 'admin'), createdAt, updatedAt }`
*   `stores`: `{ name, address, createdBy, createdAt }`
*   `storeMembers`: `{ userId, storeId, role ('owner'|'staff'), createdAt }`
*   `products`: `{ storeId, name, sku, category, price, currentStock, lowStockThreshold, unit, imageUrl (optional) }`
*   `stockMovements`: `{ storeId, productId, type ('stock-in'|'stock-out'|'adjustment'), quantity, reason, createdBy, createdAt }`
*   `notifications`: `{ userId, storeId, type, message, read, createdAt }`
*   `insights`: `{ storeId, productId, type ('anomaly'|'low-stock-trend'), title, description, createdAt }` — **Written ONLY by Cloud Functions.**

## 3. Important Design Decisions
*   **No Email Notifications:** Alerts are strictly in-app (`notifications` collection), visible via the bell icon in the Header.
*   **Design System:** Avoid inline styles or custom Tailwind-esque utility classes scattered everywhere. Use the utilities defined in `src/styles/index.css` (e.g., `.card`, `.btn-primary`, `.form-group`, `.badge-info`).
*   **Real-time Subscriptions:** Lists of data (products, movements, dashboard stats) usually use `onSnapshot` from the `services/firestore.js` service to remain responsive and real-time.

## 4. Cloud Functions (`/functions/index.js`)
*   **Node.js Runtime:** v20
*   `onStockMovementCreate`: A triggered function that runs when a new `stockMovement` is created. It automatically updates the corresponding product's `currentStock` and `isLowStock` boolean, and generates an in-app `notification` if a low-stock threshold is crossed.
*   `generateInsights`: A scheduled function (runs daily at 06:00) that performs data aggregation to generate AI-style insights (e.g., anomaly detection for unusual stock-ins based on z-scores, and low-stock trend predictions).

## 5. Next Steps for Future Agents
When editing components:
1. Always check if the component needs data isolated by `storeId`. Rely on the `useStore()` hook to get the `activeStore.id`.
2. Do not bypass `firestore.rules`. Always verify the user's role via `useStore().userRole` before rendering destructive actions (like Delete or Settings).
3. Cloud Functions must be tested/deployed separately from the main Vite app using the Firebase CLI (`firebase deploy --only functions`).
