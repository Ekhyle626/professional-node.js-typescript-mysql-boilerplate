1. Most challenging part & how I overcame it:
Aligning TypeScript, TypeORM, DTO validation, UUIDs, and route conventions cleanly across layers. I overcame it by following the layered structure (routes -> middleware -> controllers -> services -> entities) and testing endpoints step by step.

2. Differences & improvements over Midterm:
This boilerplate uses a cleaner TypeScript layered architecture, Joi/DTO validation, centralized error handling, and TypeORM instead of ad-hoc endpoints and repetitive logic.

3. Why centralized error handling > try-catch in every controller:
It avoids duplicate try-catch blocks in controllers and ensures every error returns a consistent response format.

4. How Joi request validation improves security & code quality:
It blocks invalid or malformed inputs early before they reach services or the database, keeping validation rules clean and reusable in DTOs.

5. synchronize: true vs. migrations (and why migrations are essential in production):
synchronize: true auto-updates tables on startup, which can cause accidental schema/data loss; migrations are versioned, controllable changes safe for production.

6. Structured logging (Winston) vs. console.log:
Winston adds timestamps, log levels, and context, and writes to log files for easier production debugging instead of plain unformatted console output.

7. Adding a new feature (e.g., Product CRUD):
Follow the User pattern and add a Product entity, DTO/Joi schemas, service, controller, routes (mounted in routes/index.ts), and migration.

8. Additional features for production readiness:
Add authentication/authorization, rate limiting, CORS config, request tracking, and automated tests.



Activity 9
Authentication checks who you are, while authorization checks what you are allowed to do. Scanning a badge at the door is authentication, and only letting managers open the safe is authorization.

A JWT is stateless because the server does not store session data or check a session table on each request since the token holds the verified user info itself. This helps scalability because any server instance can verify the token independently without shared session storage.

A JWT has three parts: the header shows the token type and signing algorithm, the payload holds the user data and token metadata like expiration, and the signature proves the token was not altered and came from your server.

You should never put sensitive data like passwords in a JWT payload because payloads are only encoded rather than encrypted, meaning anyone can decode and read them.

Bcrypt protects passwords by hashing them slowly so brute-force guessing takes too long. A salt is random data added per user so identical passwords have different hashes and rainbow tables fail, while rounds set how many times hashing runs to increase resistance as hardware gets faster.

If someone steals a JWT, they can impersonate that user until the token expires. You can mitigate this by using short token expiration times, enforcing HTTPS, storing tokens safely such as in HttpOnly cookies, and rotating or revoking tokens when needed.

HTTPS is important when transmitting JWTs because it encrypts network traffic so attackers cannot intercept the token in transit and replay it.

A short-lived access token is sent with regular API requests to access protected data for a brief window, while a long-lived refresh token is used at a refresh endpoint to get a new access token without logging in again.

The auth middleware extracts the token from the Authorization header, verifies its signature and expiration, reads the user info from the payload, and attaches it to the request object before passing control to the route.

To add role-based authorization in your setup, add a role field to the user and JWT payload, create a middleware that checks the user's role and returns a 403 error if unauthorized, and attach that middleware to admin-only routes.

Activity 10

Why is email verification important for security? What problems does it prevent?
It proves the person actually owns that inbox before letting them in. That stops fake signups, bots, and people registering accounts with someone else's email.

Explain the "always return success" pattern in forgot password. Why is it a security best practice?
You send back the same normal success message whether the email is in your database or not. That way an attacker can't just spam the reset form to figure out which emails have accounts.

What's the difference between a verification token and a reset token? Why do they have different expiration times?
A verification token proves you own the email when signing up, while a reset token lets you change a password. Verification links can usually sit for a day or so, while reset links expire fast (like 15 to 60 minutes) because someone getting hold of a reset link is a bigger takeover risk.

Why do we use crypto.randomBytes(32) instead of Math.random() or Date.now() for token generation?
Tokens need to be hard to guess and unpredictable, not generated from basic random helpers or timestamps that someone could figure out or line up with when the request happened.

What happens if a user never verifies their email? How does your system handle this?
Their account stays unverified (isVerified: false), and login blocks them with a 401 until they verify from the email link (or hit resend verification if you added that).

Explain why tokens are cleared after use. What security risk does this prevent?
Wiping the token and expiry right after it's used stops replay attacks. Once a link is used, nobody else—or the same person later—can reuse it to verify or reset again.

What is email enumeration and how does your implementation prevent it?
Email enumeration is when someone figures out if an email is registered by watching different error messages or response behavior. Returning that same generic message on forgot-password shuts that down.

If you had to implement two-factor authentication (2FA) on top of this system, how would you approach it?
After checking the password, don't give out the final JWT right away—ask for a 2FA code instead (either a code from an authenticator app or a short-lived code sent out), verify it, and then issue the token.

What are the trade-offs between using Ethereal (test service) vs. SendGrid (production service)?
Ethereal is great and free for local testing because it catches emails and gives you a preview link without bothering real inboxes. SendGrid actually delivers to real users in production with tracking and deliverability tools, but you have to deal with API keys, domain setup, and paid plans.

How would you handle a situation where a user's email provider marks your emails as spam?
Set up SPF, DKIM, and DMARC on your domain, send from a real/verified address, avoid spammy-looking text/links, and keep an eye on bounces and spam complaints in your email provider.

Activity 11 
## Reflection Questions

### 1. Three main modern Angular features used & DX
Standalone components, functional guards/interceptors, and Signals. They cut down boilerplate, keep code easy to read, and make state changes simpler to track without extra setup.

### 2. Signals vs. RxJS (and when to use each)
Signals are best for reactive UI/app state (like current user or loading flags) with no subscription cleanup needed. RxJS is best for async streams like HTTP requests, retries, or form/event streams.

### 3. Why have both an auth interceptor and an error interceptor?
The auth interceptor attaches the token to requests automatically so you don't repeat it everywhere. The error interceptor handles failed responses (like 401 or server errors) in one place so error behavior stays consistent.

### 4. How do route guards improve security and UX?
They block unauthorized users from opening protected pages like `/dashboard` and redirect them to login cleanly instead of letting them hit a broken page first. (The backend still enforces the real security.)

### 5. What is lazy loading and why does it matter for performance?
Lazy loading only loads a page or feature when the user actually visits it. That keeps the initial app load smaller and faster.

### 6. "Single source of truth" in AuthService
`AuthService` holds the main auth state and user info so every component, guard, and interceptor reads from the same place instead of having mismatched copies.

### 7. Challenges connecting Angular to Node.js & how they were solved
Matching API URLs/ports, keeping request/response fields aligned, and debugging email/auth flow issues using real backend logs instead of guessing.

### 8. Adding a new feature (like profile editing)
Build the backend route and validation first, add the service method and types in Angular, then create the form component and update `AuthService` state when saved.

### 9. Frontend security considerations
Keep tokens handled safely, clear them on logout/invalid session, avoid `innerHTML` or unsafe HTML bindings to prevent XSS, and always double-check permissions on the backend.

### 10. How this shows Integrative Programming
It connects separate parts—Angular on the frontend, Node/Express on the backend, MySQL for data, and email delivery—so they work together as one system.