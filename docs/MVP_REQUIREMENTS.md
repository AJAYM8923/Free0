# Free0 — MVP Requirements

## Included in MVP

### 1. Authentication & Accounts
- Email/password registration and login
- JWT access & refresh tokens with rotation and blacklisting
- Secure logout (`POST /api/v1/auth/logout/`)
- Password reset flow
- Email verification before public launch
- Account deletion
- Persistent authenticated sessions via `expo-secure-store`

### 2. User Profiles
- Display name, profile picture (URL + storage ID), email (private), bio
- City, locality, and approximate location (no public exact address/coordinates)
- Average rating, completed exchange count, and active listings

### 3. Item Listings
- Create, edit, remove, and view own active/completed listings
- Multiple photos per listing (URLs + storage IDs)
- Title, description, category, condition, listing type (`SWAP` or `GIVEAWAY`), approximate location
- Initial categories (managed via Django Admin): Electronics, Books, Furniture, Clothing, Sports equipment, Musical instruments, Home and kitchen, Tools, Toys, Vehicles and accessories, Others
- Conditions: `BRAND_NEW`, `LIKE_NEW`, `GOOD`, `FAIR`, `POOR`

### 4. Discovery
- Home feed, recently added, and nearby listings
- Search by title and description
- Filter by category, listing type, condition, and approximate distance (PostgreSQL-based initially)
- Pagination and sorting

### 5. Swap & Giveaway Exchanges
- Swap requests require an offered available item owned by the sender
- Giveaway requests must not require an offered item
- Recipient accepts or rejects; acceptance reserves item(s) atomically with row-level locking and resolves conflicting pending requests
- Both participants must independently confirm completion before finalization
- Cancellation releases reserved items appropriately
- Dispute status prevents automatic completion

### 6. Wish Lists
- Wanted-item posts with title, description, category, active flag
- Discovery by other users (no automatic matching in MVP)

### 7. Messaging
- Conversation list, per-exchange threads, text messages, timestamps, read status, unread counts
- REST API with reasonable polling intervals (WebSockets later)

### 8. Ratings & Reviews
- 1–5 rating + optional comment after `COMPLETED` exchanges only
- One review per participant per completed exchange
- Average user rating calculation

### 9. Notifications
- Database-backed in-app notifications for exchange events, messages, completions, and review reminders
- Push notifications (Expo Notifications + FCM) after core stability

### 10. Safety & Moderation
- Report listings and users, block users, hide inappropriate content, suspend accounts
- Prevent blocked users from initiating new interactions
- Basic dispute reporting and account deletion

## Explicitly Excluded from MVP

Do not implement without explicit approval:
- Item rentals
- Online payments, payment gateways, security deposits, refunds
- Delivery integration
- Premium subscriptions or advertisements
- AI recommendations or advanced matching algorithms
- Paid SMS OTP verification
- Microservices or Kubernetes
- Public iOS release
