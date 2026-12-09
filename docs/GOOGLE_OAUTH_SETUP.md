# Google sign-in setup and verification

**Agreed flow:** Create account / Google sign-in → authentication → onboarding questionnaire → saved profile → Home.

Moonii uses Supabase Auth with the PKCE flow. The app code starts Google OAuth, returns to `/auth-callback`, exchanges the one-time code for a session, then saves the pending onboarding answers to `public.user_onboarding`.

## Supabase configuration

1. Open the Moonii Supabase project.
2. Go to **Authentication → Sign In / Providers → Google** and enable Google.
3. Create or select a Google OAuth 2.0 **Web application** client in Google Cloud Console.
4. In Google Cloud Console, add this exact **Authorised redirect URI** (this is Supabase's callback, not Moonii's app callback):
   `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
5. Copy the Google Client ID and Client Secret into the Google provider settings in Supabase. Do not commit the secret to GitHub or put it in Expo public environment variables.
6. In **Authentication → URL Configuration**, set the production Site URL to:
   `https://moonii.pages.dev`
7. Add these allowed redirect URLs:
   - `https://moonii.pages.dev/auth-callback`
   - `https://*.moonii.pages.dev/auth-callback` (if wildcard preview URLs are used)
   - `http://localhost:8081/auth-callback` (local Expo web)
   - `moonii://auth-callback` (native iOS / Android deep link)

Use the actual Supabase project ref in the Google redirect URI. The Supabase project URL and anon key must be configured as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the Cloudflare Pages build environment for both Production and Preview. The anon key is intended for client use; the Google Client Secret is not.

## End-to-end test checklist

- [ ] Open the production or preview build with Supabase environment variables configured.
- [ ] Sign in with Google first (auth-first flow), then complete the onboarding questions.
- [ ] Confirm Google consent returns to `/auth-callback` without a redirect URI error.
- [ ] Confirm the app returns to Moonii with a valid Supabase session.
- [ ] Confirm one user appears in Supabase Auth and their onboarding JSON is saved to `public.user_onboarding`.
- [ ] Sign out and test signing in with the same Google account again.
- [ ] Test a new Google account and an existing Google account.
- [ ] Test native deep-link return on a development/production build (not only Expo web).
- [ ] Verify users cannot read or write another user's onboarding row (RLS).

## Important limitation

The repository can validate the client implementation and build, but it cannot prove Google OAuth works end-to-end until the Google provider credentials and Supabase redirect allow-list are configured in the Supabase dashboard and the live flow is tested. Never paste the Google Client Secret into GitHub, chat, or app source.
