# Inventory Store — Cloud-Native Microservices Platform

[![CI/CD Pipeline](https://github.com/your-org/inventory-store/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/your-org/inventory-store/actions/workflows/ci-cd.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-20.x-brightgreen)](https://nodejs.org)
[![Docker](https://img.shields.io/badge/docker-ready-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![Kubernetes](https://img.shields.io/badge/kubernetes-manifests-326CE5?logo=kubernetes&logoColor=white)](k8s)
[![Helm](https://img.shields.io/badge/helm-chart-0F1689?logo=helm&logoColor=white)](helm/inventory-store)

A production-style **Inventory Management System** built as a polyglot-ready microservices
architecture (Node.js/Express + MySQL + React), fully containerized, orchestrated with
Kubernetes/Helm, and shipped through an end-to-end **DevSecOps CI/CD pipeline** — SAST
(SonarQube), container/dependency scanning (Trivy), image build & push, and automated deploy to
Kubernetes.

This repo is a portfolio project demonstrating a complete DevOps toolchain rather than just the
application code.

---

## Table of Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Layout](#repository-layout)
- [Services](#services)
- [Getting Started](#getting-started)
  - [Run with Docker Compose](#run-with-docker-compose)
  - [Run on Kubernetes](#run-on-kubernetes)
  - [Run with Helm](#run-with-helm)
  - [Local Development (no Docker)](#local-development-no-docker)
- [Testing](#testing)
- [CI/CD Pipeline](#cicd-pipeline)
  - [Pipeline Stages](#pipeline-stages)
  - [Required Secrets](#required-secrets)
  - [Pipeline Diagram](#pipeline-diagram)
- [Security](#security)
- [Environment Variables](#environment-variables)
- [Monitoring & Health Checks](#monitoring--health-checks)
- [Roadmap](#roadmap)
- [License](#license)

---

## Architecture

```
                                   ┌───────────────────────────┐
                                   │   React SPA (nginx:80)     │
                                   │      inventory-frontend    │
                                   └──────────────┬──────────────┘
                                                  │ /api
                                   ┌──────────────▼──────────────┐
                                   │        API Gateway (3000)     │
                                   │  JWT auth · rate limiting ·   │
                                   │  reverse proxy · CORS         │
                                   └─┬───┬───┬───┬───┬───┬───┬────┘
              ┌───────────────────────┘   │   │   │   │   │   └────────────────────┐
      ┌───────▼──────┐   ┌────────▼───┐ ┌─▼───────┐ ┌─▼──────────┐ ┌──────────▼──────┐
      │ Auth Service │   │  Product   │ │Inventory│ │   Order     │ │   Supplier      │
      │    :3001     │   │Svc  :3002  │ │Svc :3003│ │  Svc :3004  │ │  Svc :3005      │
      └──────────────┘   └────────────┘ └─────────┘ └─────────────┘ └─────────────────┘
                          ┌────────────┐ ┌─────────────┐ ┌──────────┐
                          │ Analytics  │ │Notification │ │  File    │
                          │Svc  :3006  │ │  Svc :3007  │ │Svc :3008 │
                          └─────┬──────┘ └──────┬──────┘ └──────────┘
                                │                │ SMTP
                          ┌─────▼────────────────▼──────┐
                          │      MySQL 8.4 (StatefulSet)   │
                          │      inventory_management      │
                          └────────────────────────────────┘
```

Every backend service is an independently deployable Node.js/Express app with its own Dockerfile,
health endpoint (`/health`), and horizontal scalability. The API Gateway is the single entry point
enforcing authentication, rate limiting, and routing to downstream services by service name (Docker
network alias / Kubernetes Service DNS).

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Zustand, TanStack Query, Recharts |
| Backend | Node.js 20, Express, JWT, Winston |
| Database | MySQL 8.4 |
| Containers | Docker, multi-stage builds, Alpine base images |
| Orchestration | Kubernetes manifests + Helm chart |
| CI/CD | GitHub Actions |
| SAST / Code Quality | SonarQube / SonarCloud |
| Security Scanning | Trivy (filesystem, dependency & container image scans) |
| Testing | Jest (E2E, via API Gateway), ESLint |
| Registry | GitHub Container Registry (GHCR) |

## Repository Layout

```
.
├── inventory-management/       # Backend: API gateway + 8 microservices (Node/Express)
│   ├── api-gateway/
│   ├── services/
│   │   ├── auth-service/  product-service/  inventory-service/  order-service/
│   │   ├── supplier-service/  analytics-service/  notification-service/  file-service/
│   └── shared/                 # Shared DB layer, middlewares, utils, schema.sql
├── inventory-frontend/         # React SPA (Vite), served by nginx in prod
├── testing/                    # Jest E2E test suite (hits the stack via API Gateway)
├── docker-compose.yml          # Full local stack: MySQL + 8 services + gateway + frontend
├── k8s/                        # Raw Kubernetes manifests (namespace → HPA), kustomize-friendly
├── helm/inventory-store/       # Helm chart wrapping the same topology as k8s/
├── docs/                       # Architecture diagrams
└── .github/workflows/          # CI/CD pipeline definitions
```

## Services

| Service | Port | Responsibility |
|---|---|---|
| API Gateway | 3000 | Entry point, JWT auth, rate limiting, request routing |
| Auth Service | 3001 | User auth, JWT issuance/refresh, user management |
| Product Service | 3002 | Products, categories, images |
| Inventory Service | 3003 | Stock levels, warehouses, stock transactions |
| Order Service | 3004 | Sales orders, order lifecycle |
| Supplier Service | 3005 | Suppliers, purchase orders |
| Analytics Service | 3006 | Dashboards, reports, activity log |
| Notification Service | 3007 | In-app notifications, email alerts (SMTP) |
| File Service | 3008 | Image upload, thumbnail generation |
| Frontend | 8080 → 80 | React SPA served via nginx |

## Getting Started

### Prerequisites

- Docker & Docker Compose v2
- Node.js 20+ and npm 9+ (for local, non-Docker development)
- kubectl + a cluster (kind/minikube/EKS/GKE/AKS) for Kubernetes deployment
- Helm 3+ (optional, for the Helm-based deployment)

### Run with Docker Compose

The fastest way to get the entire stack (MySQL + 8 services + gateway + frontend) running locally:

```bash
git clone https://github.com/your-org/inventory-store.git
cd inventory-store
docker compose up -d --build
```

- Frontend: http://localhost:8080
- API Gateway: http://localhost:3010
- MySQL: localhost:3307

See [DOCKER_DEPLOYMENT.md](DOCKER_DEPLOYMENT.md) for details, and change every default
secret in `docker-compose.yml` (`JWT_SECRET`, `JWT_REFRESH_SECRET`, DB passwords, SMTP creds)
before using this anywhere beyond your laptop.

### Run on Kubernetes

Raw manifests live in [`k8s/`](k8s/README.md) — one Deployment + Service per microservice, a MySQL
StatefulSet, Ingress, and HPAs.

```bash
# 1. Review & edit placeholder secrets / config
vi k8s/01-secret.yaml k8s/02-configmap.yaml

# 2. Build & push images (see k8s/README.md for the full loop), then apply
kubectl apply -f k8s/
kubectl -n inventory-store get pods -w
```

### Run with Helm

```bash
helm install inventory-store ./helm/inventory-store \
  --namespace inventory-store --create-namespace \
  --set image.registry=ghcr.io/your-org
```

See [`helm/inventory-store/README.md`](helm/inventory-store/README.md) for chart values.

### Local Development (no Docker)

```bash
cd inventory-management
npm run install:all   # installs api-gateway + all 8 services
npm run dev            # runs everything concurrently via `concurrently`

cd ../inventory-frontend
npm install
npm run dev
```

Requires a local MySQL instance matching `inventory-management/shared/database/schema.sql`.

## Testing

End-to-end tests exercise the full stack through the API Gateway (auth, RBAC, CRUD across every
domain, health/CORS checks):

```bash
cd testing
npm install
npm test              # runs the Jest E2E suite against a running stack
npm run test:report   # generates an HTML report under testing/reports/
```

## CI/CD Pipeline

Defined in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml). Triggered on pushes and
pull requests to `main`/`develop`, plus manual dispatch.

### Pipeline Stages

1. **Lint & Unit checks** — ESLint across frontend/backend, `npm ci` install validation.
2. **SonarQube (SAST + code quality)** — static analysis, coverage, and quality-gate enforcement
   via `sonarsource/sonarqube-scan-action`, gated with `sonarqube-quality-gate-action`.
3. **Trivy filesystem/dependency scan** — scans the repo for vulnerable dependencies and
   misconfigurations before anything is built (`trivy fs`), results uploaded as SARIF to the
   GitHub Security tab.
4. **Build & E2E test** — spins up the full stack with `docker compose`, waits for health checks,
   runs the Jest E2E suite against it.
5. **Build & push images** — matrix build of all 10 images (8 services + gateway + frontend) to
   GitHub Container Registry (GHCR), tagged by branch/SHA and `latest` on `main`.
6. **Trivy image scan** — scans every pushed image for CRITICAL/HIGH CVEs, fails the build on
   CRITICAL findings, uploads SARIF per image to the Security tab.
7. **Deploy** — `main` branch only, after all scans/tests pass: applies manifests via
   `kubectl`/`helm upgrade --install` against the target cluster using a `kubeconfig` secret.
   Staging deploys automatically; production is a manual `environment` approval gate.

### Required Secrets

Configure these under **Settings → Secrets and variables → Actions**:

| Secret | Purpose |
|---|---|
| `SONAR_TOKEN` | SonarCloud/SonarQube authentication token |
| `SONAR_HOST_URL` | SonarQube server URL (omit if using SonarCloud default) |
| `KUBE_CONFIG_STAGING` | Base64-encoded kubeconfig for the staging cluster |
| `KUBE_CONFIG_PRODUCTION` | Base64-encoded kubeconfig for the production cluster |
| `GITHUB_TOKEN` | Provided automatically by Actions; used for GHCR push |

### Pipeline Diagram

```
push / PR → main, develop
        │
        ▼
 ┌─────────────┐     ┌───────────────┐     ┌───────────────────┐
 │ Lint & Setup │ ──▶ │  SonarQube    │ ──▶ │ Trivy FS/Dep Scan  │
 └─────────────┘     └───────────────┘     └─────────┬──────────┘
                                                       ▼
                                            ┌────────────────────┐
                                            │ Build + E2E tests  │
                                            │ (docker compose)   │
                                            └─────────┬──────────┘
                                                       ▼
                                       ┌───────────────────────────────┐
                                       │ Build & push images → GHCR    │
                                       │  (matrix: 10 services)        │
                                       └───────────────┬────────────────┘
                                                       ▼
                                            ┌────────────────────┐
                                            │ Trivy image scan   │
                                            │ (fail on CRITICAL) │
                                            └─────────┬──────────┘
                                                       ▼
                                     main only  ┌────────────────────┐
                                    ───────────▶│ Deploy: staging    │
                                                │ (auto)             │
                                                └─────────┬──────────┘
                                                          ▼
                                                ┌────────────────────┐
                                                │ Deploy: production │
                                                │ (manual approval)  │
                                                └────────────────────┘
```

## Security

- JWT-based auth with access + refresh tokens, `bcrypt` password hashing, `helmet` HTTP headers,
  and per-route RBAC (see `testing/e2e/13.security-and-rbac.test.js`).
- Rate limiting at the API Gateway (`express-rate-limit`).
- **Trivy** scans both filesystem/dependencies and built container images on every pipeline run;
  results are published to the repository's Security tab as SARIF.
- **SonarQube** enforces a quality gate (bugs, code smells, vulnerabilities, coverage) on every PR.
- All secrets (JWT secrets, DB/SMTP credentials) are placeholders in this repo — rotate them and
  manage real values via GitHub Actions secrets / Kubernetes Secrets (or Sealed
  Secrets/External Secrets Operator) before any non-local deployment.

## Environment Variables

Backend services share a common env-var contract (see `docker-compose.yml`'s `x-backend-env`
anchor and `k8s/02-configmap.yaml` / `k8s/01-secret.yaml`): DB connection, JWT secrets, per-service
ports and URLs, SMTP config, upload limits, rate-limit thresholds, and stock thresholds. Copy
`inventory-frontend/.env.example` to `.env` for frontend-local configuration (`VITE_API_BASE_URL`).

## Monitoring & Health Checks

Every service exposes `GET /health`, used by:
- Docker Compose healthchecks (service dependency ordering / `condition: service_healthy`)
- Kubernetes liveness/readiness probes
- The CI pipeline's "wait for stack to be healthy" step before running E2E tests

## Roadmap

- [ ] Centralized logging (ELK / Loki stack)
- [ ] Prometheus + Grafana metrics and dashboards
- [ ] Distributed tracing (OpenTelemetry)
- [ ] GitOps deployment (ArgoCD) as an alternative to the `kubectl`/`helm` deploy job
- [ ] Multi-environment Terraform for cluster provisioning

## License

MIT — see [LICENSE](LICENSE).
