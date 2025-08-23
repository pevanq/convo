# Convo — AI Coding Agent Instructions

Use this as your quick-start map to work productively in this repo.

## Stack & routing
- Expo React Native app with expo-router (path-based). Entry: `app/_layout.tsx`; auth screens in `app/(auth)`, main tabs in `app/(tabs)`.
- TypeScript with alias `@/*` mapped to repo root (`tsconfig.json`). Prefer `@/…` imports.
- Theming via `hooks/useThemeColor` and tokens in `constants/Colors.ts`.

## Auth, env, and deep links
- Auth is Supabase (`utils/supabase.ts`) using AsyncStorage session; app will crash early if env vars missing.
  - Required at runtime: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- Google OAuth uses `expo-auth-session` (see `utils/googleAuth.ts`). Redirect scheme: `com.pevanq.expotest` and path `/(tabs)/convo` (configured in `app.json`). Keep these in sync if routes change.
- `app/_layout.tsx` protects routes: unauthenticated users are redirected to `/(auth)/Login`; auth state changes via Supabase listener.

## Realtime conversation (Convo tab)
- UI: `app/(tabs)/convo.tsx` + `components/ConvoSessionControl.tsx`.
- Flow: client requests ephemeral key from Supabase Edge Function `realtime` → creates `RTCPeerConnection` → opens DataChannel `oai-events` → sends `session.update` with strict translate-only instructions → reads `response.audio_transcript.done` to update transcript.
- Platform: Web uses browser WebRTC; iOS/Android use `react-native-webrtc` and `react-native-incall-manager` for audio routing. Code includes guarded imports and a mock fallback for dev.

## Transcription mode (Transcribe tab)
- UI: `app/(tabs)/transcribe.tsx` + `components/TranscribeSessionControl.tsx`.
- Flow: get ephemeral key via Supabase `transcribe_mini` → WebRTC setup → send `transcription_session.update` → listen for `conversation.item.input_audio_transcription.completed` events.
- Each completed item is translated via Supabase function `translation_gpt41_mini` and appended to the on-screen log; session metadata persists to Supabase.

## Supabase Edge Functions (server-side, Deno)
- Located in `supabase/functions/`: `realtime`, `transcribe_mini`, `translation_gpt41_mini`.
- They proxy to OpenAI and must read `OPENAI_API_KEY` from Supabase env. Never embed keys in the app.
- Tables used (see SQL and usage): `transcription_sessions`, `transcription_server_responses`, `translation_server_response`.

## Data, history, and caching
- Session list lives in Supabase; local cache via `utils/historyStorage.ts` (AsyncStorage). Sync interval: 5 min; History UI: `app/(tabs)/history`.
- On session end, `TranscribeSessionControl` updates `transcription_sessions` with `end_time`, `duration`, and `session_all_text`.

## Conventions & patterns
- Languages: `constants/Languages.ts` defines `LANGUAGES` and defaults. Use `getLanguageDisplayName` when building prompts.
- Clean-up rigor: always stop DataChannel/RTCPeerConnection, stop all MediaStream tracks, and call `InCallManager.stop()` in end/error paths. Guard with `isConnecting`/`isSessionActive`.
- UI style: components use `StyleSheet.create` and absolute positioning for the transcript container. Avoid layout shifts unless intentionally redesigning.

## Dev workflows
- Run: `npm start` (Expo), `npm run ios`/`android` for native builds. Lint: `npm run lint`. Tests: `npm test` (jest-expo; samples in `components/__tests__`).
- EAS profiles in `eas.json` (dev client, preview, production, testflight). App config and permissions in `app.json` (microphone, scheme, icons).

## When extending
- New tab/screen: add under `app/(tabs)/` and register icons in `app/(tabs)/_layout.tsx`.
- New edge function: mirror existing Deno handlers, validate auth, return minimal JSON to client; call via `supabase.functions.invoke('<name>')`.
- New language: add to `LANGUAGES` and rely on existing selectors and prompts.

> Gotchas: Deep link path must match router; missing Supabase envs will throw at startup; native WebRTC requires proper pod/gradle setup and a dev client.
