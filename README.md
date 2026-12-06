# Helios Database

The original HELIOS React app is packaged as a Capacitor mobile app for Android and iOS. The native app keeps the existing screens and SQLite backed features: sign in/register, Grid, Kanban Board, Proof Gallery, Crew, event editing, photo proofs, delivery links, search and filters, and CSV export.

## Run the backend and browser preview

Requires Node.js 24 or newer because the API uses the built-in `node:sqlite` module.

```bash
npm install
npm run dev
```

Open the Vite preview at `http://localhost:5173`. The API runs at `http://localhost:3001`.

## Android live reload

For rapid UI development, install a live-reload build once. Connect the Android phone over USB with USB debugging enabled, keep `npm run dev` running, then run:

```bash
npx cap run android --url http://<computer-lan-ip>:5173 --forwardPorts 3001:3001
```

Replace `<computer-lan-ip>` with the computer's Wi-Fi IPv4 address from `ipconfig`. On the app sign-in screen, open **Mobile App Server Settings** and set the backend URL to `http://localhost:3001`; `--forwardPorts` tunnels that API port over USB. Vite will refresh the app as frontend files are saved. Android/Capacitor native code or plugin changes still require another native build.

The regular APK is a packaged snapshot and does not live reload. Do not ship a live-reload build; it depends on the development server.

On Windows, double-click `Connect-Helios-USB-Live.bat` to check/start the API and Vite servers, detect the USB phone, forward the ports, and launch the live-reload app.

## Build and sync the mobile app

```bash
npm install
npm run cap:sync
```

Open `android/` in Android Studio to build or run on an emulator/device. For iOS, run `npm run cap:ios` on a Mac with Xcode installed.

The native app name is **Helios Database**. Its application ID remains `com.helios.clubapp` so existing native identity and signing setup are preserved.

## Connect the mobile app to its API

The app UI is bundled into the native shell. The Node API must also be running and reachable by the device because accounts, event records, crew, proof uploads, and CSV export use the API and local SQLite database.

- Android emulator: the default API address is `http://10.0.2.2:3001`.
- iOS simulator: the default API address is `http://localhost:3001`.
- Physical phone: start the API on a reachable computer or hosted server, then open **Server** settings on the sign-in screen and enter its base URL. For production, use an HTTPS URL.

## Google Sign-In

1. Copy `.env.example` to `.env`.
2. Set `GOOGLE_CLIENT_ID` to the OAuth web client ID.
3. Restart the API server. The local Google preview is available for development when no client ID is configured.

Photo and camera permissions are declared for the native app. The app uses the operating system photo picker for proof uploads.
