<div align="center">

# 💸 FinSight

**A personal finance tracker built end-to-end: API, database, cloud and data pipelines.**

🇧🇷 [Leia em português](README.pt-BR.md)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/status-in%20development-orange)

</div>

---

## 📖 About

FinSight lets a user record income and expenses, organize them into categories, split them by month and, in later stages, visualize cash flow and plan an emergency fund.

It is also a **learning-in-public portfolio project**: every stage is built by hand, reviewed through a pull request, and documented here. The goal is a production-style architecture covering full-stack development, DevOps/cloud and data engineering, not just a CRUD app.

> **Current status: Stages 1–4 complete ✅ · Stage 5 (Authentication) is next 🔜**
> The API already supports categories and transactions. Authentication is still stubbed with a fixed test user, so **do not expose this build to the internet yet**.

## ✨ Features

**Available now**
- Categories CRUD (income / expense)
- Transactions CRUD with business-rule validation:
  - amounts are always positive, with at most 2 decimal places
  - expenses must be `fixed` or `variable`; income must not carry an expense type
  - the category must exist, belong to the user and match the transaction kind (`income` / `expense`)
- Monetary values stored as `NUMERIC(12,2)` (never `float`), with `BRL` and `USD` supported
- Listing with filters by month, kind and category, plus pagination
- Per-user data isolation: every query is filtered by `user_id`
- Versioned database schema with Alembic migrations
- One-command local environment with Docker Compose

**Planned**
- Login and authentication (JWT)
- Web dashboard with dynamic income/expense charts and monthly breakdown
- Emergency fund planner: target, monthly contribution and time to reach the goal
- Statement import (CSV/OFX) and USD/BRL exchange rates
- Recurring expenses
- Cloud deployment on AWS with Infrastructure as Code
- Shared groups (split expenses, group goals)

## 🏗️ Architecture

Solid boxes exist today; dashed boxes are planned.

```mermaid
flowchart LR
    U([User]) --> W[Next.js web app]
    W -->|HTTPS + JWT| A[FastAPI API]
    A --> D[(PostgreSQL)]
    A -.-> S[(S3 raw / parquet)]
    S -.-> E[ETL: Polars + DuckDB]
    E -.-> A

    classDef planned stroke-dasharray: 5 5,color:#888,stroke:#888
    class W,S,E planned
```

### Data model

```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : owns
    USERS ||--o{ TRANSACTIONS : owns
    CATEGORIES ||--o{ TRANSACTIONS : classifies

    USERS {
        int id PK
        string email UK
        string password_hash
        datetime created_at
    }
    CATEGORIES {
        int id PK
        int user_id FK
        string name
        string kind
    }
    TRANSACTIONS {
        int id PK
        int user_id FK
        int category_id FK
        numeric amount
        string currency
        string kind
        string expense_type
        string description
        date occurred_on
        datetime created_at
    }
```

Salary is just a transaction with `kind = income`, which keeps the model small.

## 🧰 Tech stack

| Layer | Technology | Status |
|---|---|---|
| API | Python 3.12, FastAPI, Pydantic | ✅ |
| Database | PostgreSQL 16 | ✅ |
| ORM / migrations | SQLAlchemy 2.0, Alembic | ✅ |
| Containers | Docker, Docker Compose | ✅ |
| Authentication | JWT, password hashing | 🔜 |
| Frontend | Next.js (React) | ⏳ |
| Cloud | AWS (Lambda, S3, CloudFront, Cognito) | ⏳ |
| Infrastructure as Code | Terraform | ⏳ |
| CI/CD | GitHub Actions | ⏳ |
| Data layer | Polars, DuckDB, Parquet on S3 | ⏳ |

Legend: ✅ done · 🔜 next · ⏳ planned

## 🚀 Getting started

### Prerequisites
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)

### Run locally

```bash
git clone https://github.com/<your-username>/finsight.git
cd finsight

# create your environment file and set a password
cp .env.example .env            # PowerShell: Copy-Item .env.example .env

# build and start the API and the database
docker compose up -d --build

# create the tables
docker compose exec api alembic upgrade head
```

Your `.env` should define:

```
POSTGRES_USER=finsight
POSTGRES_PASSWORD=choose_a_password
POSTGRES_DB=finsight
```

### Create the temporary test user

Until Stage 5 adds real login, the API acts as user `id = 1`:

```bash
docker compose exec db psql -U finsight -d finsight -c "INSERT INTO users (email, password_hash) VALUES ('teste@finsight.dev', 'placeholder');"
```

### Try it

- Interactive API docs: <http://localhost:8000/docs>
- Health checks: <http://localhost:8000/health> and <http://localhost:8000/health/db>

### Stop

```bash
docker compose down        # stops containers, keeps your data
```
> ⚠️ `docker compose down -v` also deletes the database volume.

## 🔌 API overview

| Method | Route | Description |
|---|---|---|
| `GET` | `/health`, `/health/db` | Service and database health |
| `POST` | `/categories` | Create a category |
| `GET` | `/categories` | List categories |
| `PUT` | `/categories/{id}` | Rename a category |
| `DELETE` | `/categories/{id}` | Delete (409 if it has transactions) |
| `POST` | `/transactions` | Create a transaction |
| `GET` | `/transactions` | List with `month=YYYY-MM`, `kind`, `category_id`, `limit`, `offset` |
| `GET` | `/transactions/{id}` | Get one transaction |
| `PUT` | `/transactions/{id}` | Replace a transaction |
| `DELETE` | `/transactions/{id}` | Delete a transaction |

Monetary amounts are returned as strings (e.g. `"5000.00"`) to preserve precision.

## 🗂️ Project structure

```
finsight/
├── apps/
│   └── api/
│       ├── app/
│       │   ├── routers/          # categories.py, transactions.py
│       │   ├── db.py             # engine and session dependency
│       │   ├── deps.py           # current user (temporary stub)
│       │   ├── models.py         # SQLAlchemy models
│       │   ├── schemas.py        # Pydantic schemas and validation
│       │   └── main.py           # FastAPI app
│       ├── migrations/           # Alembic migrations
│       ├── alembic.ini
│       ├── Dockerfile
│       └── requirements.txt
├── docker-compose.yml
├── .env.example
└── README.md
```

Planned additions: `apps/web` (frontend), `infra/` (Terraform), `data/` (ETL), `docs/` (ADRs and guides).

## 🗺️ Roadmap

| # | Stage | What gets built | Status |
|---|---|---|---|
| 1 | Environment and first API | Git, virtualenv, FastAPI, first Docker image | ✅ Done |
| 2 | Database and Compose | PostgreSQL container, volumes, API ↔ DB connection | ✅ Done |
| 3 | Modeling and migrations | SQLAlchemy models, Alembic, initial migration | ✅ Done |
| 4 | CRUD | Categories and transactions, validation, filters, pagination, user isolation | ✅ Done |
| 5 | Authentication | Registration, login, password hashing, JWT, real current user | 🔜 Next |
| 6 | Frontend | Next.js app, dashboard, dynamic charts, monthly breakdown | ⏳ |
| 7 | Cloud deploy | AWS, Terraform, CI/CD with GitHub Actions | ⏳ |
| 8 | Data layer and planner | ETL, statement import, FX rates, emergency fund planner | ⏳ |
| – | Later | AI-assisted categorization, recurring expenses, shared groups | 💭 |

## 🧭 Engineering practices

- **One branch per stage**, merged to `main` through a reviewed pull request (squash merge)
- **Conventional commits** (`feat:`, `fix:`, `chore:`, `docs:`, `build:`)
- **Versioned schema changes**: the database only changes through Alembic migrations
- **Secrets stay out of Git**: configuration comes from environment variables (`.env` is ignored)
- **Validation at two levels**: Pydantic for request shape and cross-field rules, route logic for rules that depend on the database

## 🧠 Key decisions

- **Postgres hosted outside AWS (planned for production).** The goal is near-zero cost after AWS credits expire, and RDS is not part of the Always Free offer. Compute, storage, authentication and infrastructure stay on AWS. Because it is standard Postgres managed by Alembic, moving to RDS later is straightforward.
- **Money as `NUMERIC`/`Decimal`, never `float`**, to avoid rounding errors.
- **`user_id` always comes from the server**, never from the request body.

## 🔒 Known limitations

- Authentication is a placeholder (fixed test user) until Stage 5.
- No automated tests or CI yet; they are planned alongside Stage 7.
- Single-currency totals and exchange rates are not implemented yet.

## 📄 License

Not defined yet.

---

<div align="center">

Built step by step as a hands-on learning project in full-stack, cloud and data engineering.

</div>
