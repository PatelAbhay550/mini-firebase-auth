# mini-firebase-auth

[![npm](https://img.shields.io/npm/v/mini-firebase-auth)](https://www.npmjs.com/package/mini-firebase-auth) [![License](https://img.shields.io/npm/l/mini-firebase-auth)](LICENSE)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/PatelAbhay550/mini-firebase-auth/badge?style=flat-square)](https://scorecard.dev/viewer/?uri=github.com/PatelAbhay550/mini-firebase-auth)


Generate editable Firebase authentication components for your React or Next.js project. The CLI writes source files that you own, not a runtime wrapper around Firebase.

## Quick start

In an existing React or Next.js project with Node.js 20 or newer:

```sh
npm install firebase
npx mini-firebase-auth init
```

Choose your framework, JavaScript or TypeScript, Tailwind CSS or unstyled HTML, and the components you need. For a non-interactive setup:

```sh
npx mini-firebase-auth init --yes --framework next-app --language ts --style tailwind --components all
```

Supported frameworks: `next-app` (App Router), `next-pages` (Pages Router), `vite` (React + Vite). The CLI detects the project's dependencies and configuration when possible. Tailwind styling requires Tailwind CSS to be configured separately.

## Configure Firebase

1. Create a Firebase project and register a web app in the Firebase console.
2. Enable the sign-in providers you intend to use under Authentication. Configure authorized domains, and for GitHub enter the OAuth application details in Firebase. For phone authentication, configure SMS regions/billing and test phone numbers as applicable.
3. Copy the web app configuration into the generated `.env.local` file. Do not put Admin SDK credentials, private keys, or other secrets in client environment variables. Add `.env.local` to `.gitignore` before entering values; `.env.example` may be committed.
4. Restart your dev server. Import the components from `src/components`.

Vite uses `VITE_FIREBASE_*`; Next.js uses `NEXT_PUBLIC_FIREBASE_*`. The generated configuration reads the appropriate variables. These web app config values are public identifiers, not proof of authorization.

## Components

| Command | Generated component |
| --- | --- |
| `add emailsignup` | Signup |
| `add emailsignin` | Signin |
| `add googlesignin` | GoogleSignin |
| `add githubsignin` | GithubSignin |
| `add phoneauth` | PhoneAuth |
| `add forgotpassword` | ForgotPassword |
| `add emailverification` | EmailVerification |
| `add signout` | Signout |
| `add authprovider` | AuthProvider and useAuth |
| `add protectedroute` | ProtectedRoute (client UI gate) |
| `add accountsettings` | AccountSettings (display name) |
| `add firebaseconfig` | lib/firebase.js or .ts |
| `add env` | .env.local |

```sh
npx mini-firebase-auth add phoneauth githubsignin
npx mini-firebase-auth add all
npx mini-firebase-auth list
npx mini-firebase-auth init --yes --dry-run
```

The original v1 add commands remain available. Existing files are skipped, never replaced. `init` stores your preferences in `mini-firebase-auth.json`; subsequent `add` commands use those options. For migration, back up and review existing files manually. A conflicting JS/TS file is reported rather than generating a duplicate module. New projects without Tailwind get plain HTML styling by default.

## Usage

For example, in a root-level Next.js App Router page (`app/signin/page.tsx`):

```tsx
import Signin from '../../src/components/Signin';

export default function Page() {
  return <Signin redirectTo="/dashboard" />;
}
```

Or in a Vite app at `src/App.tsx`:

```tsx
import Signin from './components/Signin';
import GoogleSignin from './components/GoogleSignin';

export default function App() {
  return <><Signin redirectTo="/dashboard" /><GoogleSignin redirectTo="/dashboard" /></>;
}
```

Successful sign-in, sign-up and sign-out navigate to `/` by default. Use a trusted local path for `redirectTo` (never pass unvalidated user input). Vite navigation uses the browser location; integrate your own router if preferred. Next.js uses its framework-specific router.

### Auth state and account controls

Wrap the part of your application using `useAuth`, `ProtectedRoute`, or `AccountSettings` in `AuthProvider`. For Next.js, the generated provider is a client component and can be mounted inside the root layout.

```tsx
import AuthProvider from './components/AuthProvider';
import ProtectedRoute from './components/ProtectedRoute';
import AccountSettings from './components/AccountSettings';

export default function App() {
  return <AuthProvider><ProtectedRoute><AccountSettings /></ProtectedRoute></AuthProvider>;
}
```

`ProtectedRoute` only hides client UI from unauthenticated users. It does not secure server routes or database access. Enforce Firebase Security Rules and verify Firebase ID tokens on trusted servers before returning sensitive information. Email verification is an optional separate component; enforce verified email server-side if your application requires it.

Phone authentication uses Firebase's reCAPTCHA verifier and supports international numbers starting with `+`. Firebase controls SMS quotas and abuse protection. Use test numbers during development and follow the Firebase phone authentication requirements. Raw provider errors are not exposed to end users by default; customize messages as needed.

## Development

```sh
npm test
npm pack --dry-run
```

The generator uses only Node.js built-ins; Firebase and React are installed in the consuming project. Tests cover file generation across frameworks/languages, non-overwrite behavior, error handling and previews. CI additionally type-checks generated TypeScript components against Firebase and React for both Next.js router styles and Vite.

## References

- [Firebase web authentication](https://firebase.google.com/docs/auth/web/start)
- [Firebase phone authentication](https://firebase.google.com/docs/auth/web/phone-auth)
- [Verify ID tokens on your server](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [Next.js navigation](https://nextjs.org/docs/app/api-reference/functions/use-router)

MIT License.
