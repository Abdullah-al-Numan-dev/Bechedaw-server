# Bechedaw.com (Server)

REST API for Bechedaw.com, a role-based community marketplace for buying and selling pre-owned goods.

**Live API:** _add after deployment_
**Live Site:** _add after deployment_

## Key Features

- Authentication with BetterAuth and JWT verification
- Role-based access for Admin, User and Seller
- Seller applications with private document upload and admin approval
- Moderated listings with image uploads and featuring
- Search, filtering, sorting and pagination using MongoDB queries
- Orders with temporary item reservation during checkout
- SSLCommerz payment with server-side verification and admin refunds
- Reviews, wishlist and in-app notifications
- Dashboard analytics with aggregation pipelines
- AI shopping assistant powered by Google Gemini

## Architecture

Modular structure with the Repository pattern for data access and the Factory pattern for payment gateways.

`route → controller → service → repository → model`

Small modules call services or repositories directly from their routes.

## Test Credentials

| Role   | Email               | Password          |
| ------ | ------------------- | ----------------- |
| Admin  | admin@bechedaw.com  | _your password_   |
| Seller | seller@bechedaw.com | _your password_   |
| Buyer  | buyer@bechedaw.com  | _your password_   |

## Packages

**Dependencies:** express, mongoose, mongodb, better-auth, jose, zod, cors, dotenv, multer, cloudinary, @google/genai, express-rate-limit

**Dev dependencies:** typescript, tsx, @types/express, @types/cors, @types/node, @types/multer

## Run Locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env     # then fill in the values
npm run seed:admin
npm run seed:demo
npm run dev
```

## Environment Variables

| Variable | Purpose |
| -------- | ------- |
| NODE_ENV, PORT | Runtime settings |
| CLIENT_URL | Frontend origin |
| SERVER_URL | Public API URL for payment callbacks |
| DATABASE_URL | MongoDB connection string |
| BETTER_AUTH_URL, BETTER_AUTH_SECRET | Authentication |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Image storage |
| SSL_STORE_ID, SSL_STORE_PASSWORD, SSL_BASE_URL | Payment gateway |
| GEMINI_API_KEY, GEMINI_MODEL | AI assistant |
| ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_PASSWORD | Seed scripts |

## API Overview

Authentication routes are under `/api/auth`. All others start with `/api/v1`.

| Module | Endpoints |
| ------ | --------- |
| Health | `GET /health` |
| Users | `GET, PATCH /users/me`, `GET /users`, `GET /users/:id`, `PATCH /users/:id/(ban, promote, suspend)` |
| Seller applications | `POST, GET /seller-applications`, `GET /seller-applications/me`, `GET /seller-applications/:id`, `PATCH /seller-applications/:id/review` |
| Categories | `GET, POST /categories`, `GET /categories/all`, `PATCH, DELETE /categories/:id` |
| Listings | `GET, POST /listings`, `GET /listings/(featured, mine, manage, :id)`, `GET /listings/mine/:id`, `PATCH, DELETE /listings/:id`, `PATCH /listings/:id/(review, feature)` |
| Wishlist | `GET /wishlist`, `POST, DELETE /wishlist/:listingId` |
| Orders | `POST /orders`, `GET /orders/(my, sales, manage, :id)`, `PATCH /orders/:id/(ship, deliver, cancel)` |
| Payments | `POST /payments/init`, `GET /payments/(my, sales, manage)`, `POST /payments/:orderId/refund`, `POST /payments/(success, fail, cancel, ipn)` |
| Reviews | `GET, POST /reviews`, `GET /reviews/(latest, my)`, `GET /reviews/seller/:sellerId`, `DELETE /reviews/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| Analytics | `GET /analytics/(admin, seller, user)` |
| Assistant | `POST /assistant/chat` |