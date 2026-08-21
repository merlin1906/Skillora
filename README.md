# Skillora — Freelancer Marketplace

Full-stack starter implementation using React + Spring Boot + MySQL + JWT REST API.

## Backend
1. Create MySQL database `skillora` or use the configured `createDatabaseIfNotExist=true`.
2. Edit `backend/src/main/resources/application.properties` and set your MySQL username/password.
3. Use Maven/IDE to run `SkilloraApplication`.
4. API base: `http://localhost:8080/api`.

## Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`
4. Open `http://localhost:5173`.

## Notes
- Client and Freelancer can register themselves.
- Admin cannot self-register. Create an admin row in MySQL or seed one before admin login.
- JWT authentication is already wired.
- Core project/proposal/payment/review/admin/notification/message/complaint/file APIs are included.
- Payment endpoint marks a project paid; it is a demo platform payment flow, not a live Razorpay/Stripe gateway.

### Demo admin
Email: `admin@skillora.com`
Password: `Admin@123`

Change the seeded password for production use.
