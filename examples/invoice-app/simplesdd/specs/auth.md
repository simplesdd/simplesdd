# Google login

## Google login
<!-- id: google-login -->

Code: src/auth/
Built by: Fable 5.2 (high)
E2E: e2e/login.spec.ts

> The people of our company log in with their Google account. We never store a password.
> They stay logged in for 30 days after their last visit.

### Details
- `/login` shows one button: "Continue with Google".
- The email must end with the domain of our company.
- The first login creates the account from the Google profile: name, email, picture.
- The session is an HTTP-only cookie.
- "Log out" ends the session on this device only.
