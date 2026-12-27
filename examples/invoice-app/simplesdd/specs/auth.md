# Auth

## Google login

Code: src/auth/
Built by: Fable 5.2 (high)
E2E: e2e/login.spec.ts

> People sign in with their Google account. We never store a password.
> They stay signed in for 30 days after their last visit.

- [x] Details match the summary

### Details
- `/login` shows one button: "Continue with Google".
- The first sign-in creates the account from the Google profile: name, email, picture.
- The session is an HTTP-only cookie. It lasts 30 days and renews on every visit.
- "Sign out" ends the session on this device only.
- Not included: other sign-in providers, two-factor.
