# Free0 — Beta Testing Plan (`v0.1.0-beta.1`)

Use **at least two independent test accounts** (e.g., **User A** and **User B**) on the hosted Render backend and standalone Android APK. Mark every case as **Passed**, **Failed**, **Blocked**, or **Not Implemented**.

## 1. Authentication

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `AUTH-01` | Register User A & User B with valid email/password | HTTP 201, redirected to Home, tokens stored in SecureStore | Untested (Live) |
| `AUTH-02` | Register duplicate email | Clear error shown, no duplicate row | Untested (Live) |
| `AUTH-03` | Invalid registration (short password, mismatch, bad email) | Inline validation errors | Untested (Live) |
| `AUTH-04` | Valid login & invalid login | Valid succeeds; invalid shows 401 message without crashing | Untested (Live) |
| `AUTH-05` | Token expiration & automatic refresh | After access token expiry (~15 min), requests silently refresh | Untested (Live) |
| `AUTH-06` | Session persistence across app close/reopen | User stays signed in; cold start shows waking banner instead of logout | Untested (Live) |
| `AUTH-07` | Password reset request & confirm (Brevo HTTPS API) | Email arrives (check Spam if no custom domain); UID+token resets password & revokes old tokens | Untested (Live) |
| `AUTH-08` | Email verification before public launch | Verification email flow | **Not Implemented** |
| `AUTH-09` | Logout | Refresh token blacklisted; user redirected to Welcome | Untested (Live) |
| `AUTH-10` | Account deletion (requires password) | Wrong password fails; valid password anonymizes PII, deletes avatar, revokes tokens | Untested (Live) |

## 2. Profile & Privacy

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `PROF-01` | Edit display name, bio, city, locality | Persists after reload | Untested (Live) |
| `PROF-02` | Upload profile picture (`POST /users/me/avatar/`) | Uploads to Cloudinary, shows on Profile & Chats | Untested (Live) |
| `PROF-03` | Replace & remove profile picture | Old image replaced/removed cleanly | Untested (Live) |
| `PROF-04` | Reject oversized (>5 MB) / non-image avatar | Friendly validation error shown | Untested (Live) |
| `PROF-05` | Public profile privacy | User B cannot see User A's email or exact lat/lon | Untested (Live) |

## 3. Listings & Media Persistence

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `LIST-01` | Create `SWAP` listing with multiple photos | Returns `https://res.cloudinary.com/...` URLs | Untested (Live) |
| `LIST-02` | Create `GIVEAWAY` listing | Appears with free badge | Untested (Live) |
| `LIST-03` | Reject invalid / oversized image uploads | 400 validation error; no orphan listing | Untested (Live) |
| `LIST-04` | Edit listing & add/delete photos | Changes persist | Untested (Live) |
| `LIST-05` | Delete (soft-remove) own listing | Removed from feed; history preserved | Untested (Live) |
| `LIST-06` | Image persistence after Render restart/spin-down | Images still load from Cloudinary | Untested (Live) |
| `LIST-07` | Unauthorized edit/delete by User B | HTTP 403/404 | Untested (Live) |

## 4. Discovery

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `DISC-01` | Home feed & pagination / pull-to-refresh | Smooth loading, no duplicate cards | Untested (Live) |
| `DISC-02` | Search by title/description | Matches returned accurately | Untested (Live) |
| `DISC-03` | Filter by category, listing type, condition | Correct filtered results | Untested (Live) |
| `DISC-04` | Nearby discovery & distance filter | Rounded `distance_km` shown; no exact coords leaked | Untested (Live) |
| `DISC-05` | Location permission denied | Graceful fallback message, app remains usable | Untested (Live) |
| `DISC-06` | Empty search results | Friendly empty state shown | Untested (Live) |

## 5. Exchanges (Swap & Giveaway)

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `EXCH-01` | User A sends `SWAP` request with own item | Status `PENDING`; User B receives notification | Untested (Live) |
| `EXCH-02` | User B sends `GIVEAWAY` request (no offered item) | Status `PENDING` | Untested (Live) |
| `EXCH-03` | Duplicate active request blocked | Rejected cleanly | Untested (Live) |
| `EXCH-04` | Accept request | Both items (or giveaway item) become `RESERVED`; conflicting pending requests rejected; chat created | Untested (Live) |
| `EXCH-05` | Reject & cancel flows | Reserved items released to `AVAILABLE` on cancel | Untested (Live) |
| `EXCH-06` | Dual confirmation completion | Both confirm → `COMPLETED`; both eligible to review | Untested (Live) |
| `EXCH-07` | Unauthorized status transitions | Blocked by backend | Untested (Live) |
| `EXCH-08` | Concurrent reservation race | Only one accept succeeds (verified automatically on PostgreSQL) | Untested (Live) |

## 6. Communication

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `CHAT-01` | Send & receive messages between A & B | Delivered via REST polling (5s) | Untested (Live) |
| `CHAT-02` | Unread counts & read status ticks | Updates correctly | Untested (Live) |
| `CHAT-03` | Non-participant access blocked | User C gets 403/404 | Untested (Live) |
| `NOTIF-01` | In-app notifications & mark read | Bell badge updates | Untested (Live) |
| `NOTIF-02` | Push notifications (FCM / Expo Push) | Native OS push alert | **Not Implemented** |

## 7. Community & Moderation

| ID | Scenario | Expected Result | Status |
|---|---|---|---|
| `COMM-01` | Create/edit/delete wish list item | Persists and appears in community list | Untested (Live) |
| `COMM-02` | Submit review (1–5) after completed exchange | Average rating updates; duplicate/unrelated review blocked | Untested (Live) |
| `MOD-01` | Report listing / report user | Saved for Django Admin review; rate-limited | Untested (Live) |
| `MOD-02` | Block & unblock user | Symmetric hiding across feed, exchanges, and chats | Untested (Live) |
| `MOD-03` | Admin moderation actions | Hide listing / suspend user + revoke tokens | Untested (Live) |

## 8. Physical Android Device Checks

| ID | Check | Status |
|---|---|---|
| `DEV-01` | APK installs without Expo Go / Metro / laptop | Untested |
| `DEV-02` | APK upgrade preserves session when `versionCode` increments | Untested |
| `DEV-03` | Wi-Fi & mobile data switching | Untested |
| `DEV-04` | Airplane/offline mode shows red offline banner & Retry works | Untested |
| `DEV-05` | Render cold start (after 15+ min idle) shows amber banner & succeeds without logout | Untested |
| `DEV-06` | Android back button, keyboard avoidance, safe-area insets | Untested |
| `DEV-07` | Image picker & location permissions (allow & deny) | Untested |
| `DEV-08` | Rapid repeated button presses do not submit duplicates | Untested |
| `DEV-09` | Different screen sizes & Android versions | Untested |
