# Helios Database

Flutter mobile app for HELIOS Studio DB event, crew, and photo proof tracking. The native application name is **Helios Database**.

## Project structure

```text
lib/core/                         Theme and shared styling
lib/features/auth/                Email sign-in and registration
lib/features/crew/                Crew list and creation
lib/features/events/              Event model, form, grid, board, gallery
lib/app.dart                      Auth routing and bottom navigation
lib/main.dart                     Firebase bootstrap
firestore.rules                   Database access rules
storage.rules                     Proof image storage rules
```

## Firebase setup

1. Install the latest stable Flutter SDK and Android Studio (Android SDK + emulator) and Xcode on macOS for iOS builds.
2. Create a Firebase project at the Firebase Console and register Android and iOS applications with your chosen bundle identifiers.
3. Install the FlutterFire CLI: `dart pub global activate flutterfire_cli`.
4. From this project directory run `flutterfire configure`; this generates `lib/firebase_options.dart`. Update `lib/main.dart` to initialize with `DefaultFirebaseOptions.currentPlatform` if using the generated options file.
5. In Firebase Authentication, enable Email/Password and Google providers. For Android Google sign-in, add your app's SHA-1 and SHA-256 fingerprints in Firebase Project Settings, download the updated `google-services.json`, and place it in `android/app/`. Complete the iOS URL scheme and reversed client ID setup in `ios/Runner/Info.plist` using the Google services configuration.
6. Create a Cloud Firestore database, choose a region, then publish the included `firestore.rules`. Enable offline persistence in your app configuration for your target platforms.
7. Enable Firebase Storage, then publish `storage.rules`.
8. Run `flutter pub get` and `flutter run` with an Android emulator or connected device selected. On macOS, use `flutter run -d ios` for the iOS simulator.

## Current feature set

- Firebase email/password registration and sign in with auth gated routing.
- Real-time event and crew lists, event creation, service and crew tags, status changes, filters, delivery links, board columns, proof gallery empty states, and event count chips.
- Firestore rules and a Storage proof path rule template.

## Remaining Firebase configuration

Firebase app credentials and native platform project files are environment specific. Run `flutterfire configure` on a machine with Flutter installed before building. Google sign-in, proof image upload, CSV share export, and offline persistence require the respective platform setup and are not wired into the current UI yet.
