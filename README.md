# i-SOFTZONE Employee Leave & Asset Management System

A full-stack web application to manage employees, leave requests with an approval workflow, company assets, notifications, audit logs and HR reports.

## Tech Stack
- **Frontend:** React (Vite), React Router, Redux Toolkit, Context API, Recharts
- **Backend:** Node.js, Express, Prisma ORM
- **Database:** PostgreSQL (views, function, stored procedure, indexes, JSONB)
- **Security:** JWT (access + refresh tokens), role based access, Helmet, rate limiting, Joi validation
- **Tools:** Winston logging, node-cache, node-cron, Swagger, Jest + Supertest, Postman, Docker, GitHub Actions

## Features
- **Roles:** Admin, HR, Manager, Employee
- **Employees:** profile, departments, skills, multiple images, search, filter, sort, pagination
- **Leave management:** apply, balance check, overlapping leave check, approve / reject with a database transaction
- **Assets:** create, assign, return (Returned / Damaged / Lost), full asset history
- **Notifications:** created when a leave is decided or an asset is assigned, unread badge
- **Audit trail:** old and new data stored as JSONB for employee, leave and asset changes
- **Dashboard and Analytics:** summary cards and Bar, Pie, Line and Area charts
- **HR reports:** employee wise, department wise, monthly trend, leave balance, ranking with window functions
- **Production setup:** central error handler, request logging, health check, API versioning (`/api/v1`), caching, cron jobs, email service

## Project Structure
```
backend/
  controllers/  services/  repositories/  validators/
  routes/  middleware/  utils/  jobs/  tests/  postman/
frontend/
  src/pages  src/components  src/context  src/hooks  src/redux
docker-compose.yml
.github/workflows/ci.yml
```

## Getting Started

### 1. Backend
```
cd backend
npm install
```
Copy `.env.example` to `.env` and fill the values:
```
PORT=
DATABASE_URL=
JWT_SECRET=
REFRESH_SECRET=
```
Then:
```
npx prisma generate
npm run dev
```
Server runs on `https://loginapp-backend-pbqd.onrender.com/api`

### 2. Frontend
```
cd frontend
npm install
npm run dev
```
App runs on `http://localhost:5173`

### 3. Database
Create a PostgreSQL database named `loginapp`, create the tables, and load the sample data (departments, users, skills, leaves).

## Useful URLs
| What | URL |
|------|-----|
| Swagger API docs | https://loginapp-backend-pbqd.onrender.com/api-docs |
| Health check | https://loginapp-backend-pbqd.onrender.com/api/health |
| Versioned API | https://loginapp-backend-pbqd.onrender.com/api/v1/... |

## Roles
| Role | Can do |
|------|--------|
| Employee | apply leave, see own balance, assets and notifications |
| Manager | approve or reject leaves, analytics |
| HR | approvals, assets, reports, analytics |
| Admin | everything, plus audit logs |

Demo accounts come from the sample dataset (admin: `pranay@isoftzone.com`, manager: `rahul@isoftzone.com`, HR: `priya@isoftzone.com`). The password is shared separately.

## Testing
```
cd backend
npm test
```
Jest tests cover the validators and the main API behaviour (401, 404, versioned routes). A Postman collection is in `backend/postman/`.

## CI/CD
GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main`:
1. **backend:** install, Prisma generate, tests
2. **frontend:** install, production build
3. **deploy:** runs after both pass (placeholder step for now)

## Docker
`docker-compose.yml` with Dockerfiles for the backend and frontend is included (PostgreSQL + backend + frontend).

## Known Limitations
- Emails are simulated (written to the log) until SMTP details are added in `.env`.
- The deploy step in CI is a placeholder, there is no live server yet.
- Docker files are provided but were not run on the development laptop.
- The controller / service / repository pattern is fully applied to the Departments module as the reference; other modules use route-level handlers.

## Author
Jiya Solanki