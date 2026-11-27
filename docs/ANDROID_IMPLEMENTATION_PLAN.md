# Nutrifit Android Implementation Plan

This roadmap outlines the complete process to convert the **Nutrifit** web app (React 19 + Vite + TypeScript + Tailwind CSS) into a native Android application using **Capacitor**.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      Nutrifit Web                       │
│           (React 19, Tailwind CSS, Zustand)             │
└───────────────────────────┬─────────────────────────────┘
                            │ npm run build
                            ▼
┌─────────────────────────────────────────────────────────┐
│                   client/dist/ Bundle                   │
│               (HTML, CSS, JS static output)             │
└───────────────────────────┬─────────────────────────────┘
                            │ npx cap sync
                            ▼
┌─────────────────────────────────────────────────────────┐
│               Android Native Project Folder             │
│            (client/android/ - Gradle / Java)            │
└───────────────────────────┬─────────────────────────────┘
                            │ Android Studio Build
                            ▼
┌─────────────────────────────────────────────────────────┐
│                   Android APK / AAB                     │
│         (Direct Phone Install or Play Store)            │
└─────────────────────────────────────────────────────────┘
```

---

## Phase Breakdown

### Phase 1: Environment & Tooling Setup
- [x] Install **Android Studio**.
- [x] Install **Android SDK Platforms** (API 34/35/36/37).
- [x] Install **Android SDK Build-Tools**, **Platform-Tools**, and **Emulator**.
- [x] Node.js and npm verification (Node v24.21.0, npm 11.19.0 confirmed).

---

### Phase 2: Add Capacitor Packages & Config
- [x] Install `@capacitor/core`, `@capacitor/cli`, and `@capacitor/android` in `client/`.
- [x] Initialize `capacitor.config.ts` configured to `webDir: 'dist'`.
- [x] Install `@capacitor/app` for native Android hardware back button and lifecycle support.

---

### Phase 3: Architecture & Network Adaptations
- [x] **Dynamic API URL**:
  - Updated `client/src/services/api.ts` so `API_BASE` dynamically resolves `import.meta.env.VITE_API_BASE_URL` with fallback to `/api`.
- [x] **Backend CORS Configuration**:
  - Updated `server/src/server.ts` to allow `capacitor://localhost`, `http://localhost`, `10.0.2.2`, and LAN IPs alongside `CLIENT_URL`.
- [x] **Cleartext Traffic Configuration**:
  - Added `android:usesCleartextTraffic="true"` to `AndroidManifest.xml` for local development over HTTP.
- [x] **Mobile Hardware Back Button**:
  - Integrated `CapApp.addListener('backButton')` in `App.tsx` with safe browser fallbacks.
- [x] **Native Sync**:
  - Successfully built production bundle and ran `npx cap sync`.

---

### Phase 4: Open in Android Studio & Gradle Sync
- [ ] Open project in Android Studio (Open `d:\Projects\Nutrifit\client\android`).
- [ ] Wait for Gradle project sync to complete.

---

### Phase 5: Testing & Debugging
- [ ] Run on Android Virtual Device (AVD Emulator) or physical phone via USB.
- [ ] Start backend server on local machine (`npm run dev` in `server/`).
- [ ] Verify authentication, dashboard, workout, and nutrition logging from the Android app.

---

### Phase 6: Build Standalone APK
- [ ] Generate debug APK (`app-debug.apk`) for instant installation on any Android phone.
- [ ] Generate signed release bundle (`.aab`) for Google Play Store publication.
