# TaskFlow — Three-Tier Java Application on AWS EKS

Production-grade task management system: **Spring Boot 3** backend, **React 18** frontend,
**AWS RDS PostgreSQL 15** database — deployed to **AWS EKS** via **Terraform** + **Jenkins**.

---

## Architecture

```
┌─────────────────────────── INTERNET ──────────────────────────────┐
└───────────────────────────────┬───────────────────────────────────┘
                          AWS ALB (HTTPS/443)
                                │
               ┌────────────────┴────────────────┐
               │ /api/*                 / (SPA)  │
               │                                 │
        ┌──────▼──────┐               ┌──────────▼──────┐
        │  TIER 1     │               │    TIER 1       │
        │  Backend    │               │   Frontend      │
        │ Spring Boot │               │  React + Nginx  │
        │  2–10 pods  │               │  2–6 pods       │
        │  HPA + PDB  │               │  HPA            │
        └──────┬──────┘               └─────────────────┘
               │ port 5432
               │ via ExternalName Service "taskflow-rds"
               │ (resolves to RDS DNS inside VPC)
               │
┌──────────────▼──────────────────────────────────────────────────┐
│                         TIER 2                                  │
│              AWS RDS PostgreSQL 15  (EXTERNAL)                  │
│                                                                 │
│   • Private subnets only — not reachable from internet          │
│   • Security Group: only EKS node SG on port 5432              │
│   • KMS encryption at rest                                      │
│   • SSL enforced in transit (rds.force_ssl=1)                   │
│   • Multi-AZ standby (prod) / Single-AZ (non-prod)             │
│   • Read replica (prod)                                         │
│   • Automated backups — 7-day retention                         │
│   • Enhanced Monitoring + Performance Insights                   │
│   • CloudWatch alarms: CPU, storage, connections, replica lag   │
│   • Credentials in AWS Secrets Manager (IRSA, no static keys)  │
└─────────────────────────────────────────────────────────────────┘
```

### How pods connect to RDS

```
Pod (Spring Boot)
  │  jdbc:postgresql://taskflow-rds:5432/taskflow
  ▼
K8s ExternalName Service "taskflow-rds"   ← Terraform writes the real hostname here
  │  externalName: taskflow-prod-primary.xxxx.us-east-1.rds.amazonaws.com
  ▼
AWS VPC DNS → RDS endpoint (stays stable across Multi-AZ failovers)
  │
  ▼
AWS RDS PostgreSQL 15 (private subnet, SG-protected)
```

### How credentials reach pods (zero static keys)

```
AWS Secrets Manager
  taskflow/prod/database  (username, password, host, port, jdbc_url)
  taskflow/prod/app       (jwt_secret, admin_email, admin_password)
        │
        │ IRSA (IAM Roles for Service Accounts)
        │ Pod ServiceAccount → IAM Role → Secrets Manager read policy
        ▼
External Secrets Operator (ESO) running in cluster
        │ syncs every 1 hour
        ▼
K8s Secret "taskflow-secrets"
        │
        ▼
Backend pods (envFrom secretRef)
```

---

## Project Structure

```
taskflow/
├── backend/                       # Spring Boot 3.2, Java 17
│   ├── src/main/java/com/taskflow/
│   │   ├── config/                # SecurityConfig, DataInitializer
│   │   ├── controller/            # Auth, Project, Task, Dashboard REST
│   │   ├── dto/                   # Request / Response DTOs
│   │   ├── exception/             # GlobalExceptionHandler
│   │   ├── model/                 # JPA entities (User, Project, Task …)
│   │   ├── repository/            # Spring Data JPA repositories
│   │   ├── security/              # JWT provider, filter, UserDetails
│   │   └── service/               # Business logic
│   ├── src/main/resources/
│   │   ├── application.yml        # DB_HOST=taskflow-rds (ExternalName svc)
│   │   └── db/migration/          # Flyway SQL migrations
│   └── Dockerfile                 # Multi-stage, non-root, JVM-tuned
│
├── frontend/                      # React 18, TypeScript, Vite, Tailwind
│   ├── src/
│   │   ├── components/            # Auth, Dashboard, Projects, Tasks pages
│   │   ├── hooks/                 # Zustand auth store
│   │   ├── services/              # Axios client + API layer
│   │   └── index.css              # Tailwind + component classes
│   ├── nginx.conf                 # SPA routing + /api reverse proxy
│   └── Dockerfile                 # Multi-stage Nginx
│
├── k8s/base/
│   ├── 00-namespace-config.yaml   # Namespace, ConfigMap (DB_HOST=taskflow-rds)
│   │                              # SecretStore + ExternalSecret (ESO → Secrets Manager)
│   ├── 01-rds-external-service.yaml  # ExternalName Service + NetworkPolicy
│   │                              # placeholder: RDS_ENDPOINT_PLACEHOLDER
│   ├── 02-backend.yaml            # Deployment (init: wait-for-rds) + HPA + PDB
│   ├── 03-frontend.yaml           # Deployment + ALB Ingress + HPA
│   └── 04-rbac.yaml               # ServiceAccount (IRSA: IRSA_ROLE_ARN_PLACEHOLDER)
│                                  # Role + RoleBinding
│
├── terraform/
│   ├── main.tf                    # Root: wires RDS address into K8s ExternalName Service
│   ├── variables.tf
│   ├── terraform.tfvars.example
│   └── modules/
│       ├── vpc/   # 3-AZ VPC, public/private subnets, NAT GW
│       ├── eks/   # EKS cluster, managed node group, IRSA pod role
│       ├── rds/   # RDS PostgreSQL 15 — EXTERNAL — KMS, Multi-AZ,
│       │          # Secrets Manager, CloudWatch alarms, read replica
│       └── ecr/   # ECR repos + lifecycle policies
│
├── jenkins/
│   └── Jenkinsfile                # Stage 7 "Resolve AWS Infra":
│                                  #   terraform output rds_primary_address
│                                  #   terraform output pod_iam_role_arn
│                                  # Injected into manifests before kubectl apply
│
└── docker-compose.yml             # Local dev (uses postgres container locally)
```

---

## Quick Start (Local Dev)

```bash
git clone <repo> && cd taskflow
docker-compose up --build
# App:     http://localhost
# API:     http://localhost:8080/api/actuator/health
# Admin:   admin@taskflow.com / Admin@123
```

Local dev uses a Docker-managed PostgreSQL container.
Production and staging use AWS RDS via the pipeline.

---

## Deploy to AWS

### Step 1 — Provision infrastructure

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Fill in: db_password, jwt_secret, admin_email, admin_password, alert_email

terraform init
terraform plan -out=tfplan
terraform apply tfplan

# Check outputs
terraform output rds_primary_address   # e.g. taskflow-prod-primary.xxxx.rds.amazonaws.com
terraform output eks_cluster_name
terraform output pod_iam_role_arn
```

Terraform also:
- Creates AWS Secrets Manager entries (`taskflow/prod/database`, `taskflow/prod/app`)
- Installs External Secrets Operator via Helm
- Patches the K8s ExternalName Service with the real RDS hostname
- Attaches the Secrets Manager read policy to the IRSA pod role

### Step 2 — Configure Jenkins credentials

| Credential ID         | Type        | Value                                          |
|-----------------------|-------------|------------------------------------------------|
| `aws-account-id`      | Secret text | Your AWS account ID                            |
| `aws-ecr-credentials` | AWS creds   | IAM access key + secret (ECR + EKS + TF perms)|
| `sonarqube-token`     | Secret text | SonarQube token                                |
| `terraform-tfvars`    | Secret file | Your `terraform.tfvars`                        |

### Step 3 — CI/CD pipeline

```
git push origin develop   →  build + test + deploy staging (auto)
git push origin main      →  build + test + SonarQube gate
                          →  manual approval prompt in Jenkins
                          →  deploy production
                          →  smoke tests
                          →  auto-rollback if smoke tests fail
```

The pipeline's **"Resolve AWS Infra"** stage runs:
```bash
terraform output -raw rds_primary_address   # → injects into ExternalName Service
terraform output -raw pod_iam_role_arn      # → injects into ServiceAccount annotation
```
No hardcoded endpoints anywhere in the K8s manifests.

---

## API Reference

| Method | Path                        | Auth | Description           |
|--------|-----------------------------|------|-----------------------|
| POST   | /api/auth/register          | ✗    | Register              |
| POST   | /api/auth/login             | ✗    | Login → JWT tokens    |
| POST   | /api/auth/refresh           | ✗    | Refresh access token  |
| GET    | /api/dashboard              | ✓    | Stats + recent items  |
| GET    | /api/projects               | ✓    | List my projects      |
| POST   | /api/projects               | ✓    | Create project        |
| GET    | /api/projects/{id}          | ✓    | Project details       |
| GET    | /api/projects/{id}/tasks    | ✓    | Project task board    |
| GET    | /api/tasks/my               | ✓    | My tasks              |
| POST   | /api/tasks                  | ✓    | Create task           |
| PATCH  | /api/tasks/{id}             | ✓    | Update task/status    |
| DELETE | /api/tasks/{id}             | ✓    | Delete task           |
| POST   | /api/tasks/{id}/comments    | ✓    | Add comment           |

---

## Security Highlights

| Area                    | Implementation                                              |
|-------------------------|-------------------------------------------------------------|
| Auth                    | JWT HS512, refresh token rotation, BCrypt(12)              |
| DB credentials          | AWS Secrets Manager, IRSA (no static keys in cluster)      |
| DB encryption at rest   | AWS KMS customer-managed key                               |
| DB encryption in transit| `rds.force_ssl=1` — all connections must use SSL           |
| DB network access       | Private subnets only; SG allows only EKS node SG           |
| Pod credentials         | IRSA — pods assume IAM role via OIDC, no access keys       |
| Container hardening     | Non-root users, read-only rootfs where possible            |
| EKS nodes               | IMDSv2 enforced, encrypted EBS, private subnets            |
| Image scanning          | ECR scan-on-push + Trivy in CI                             |
| K8s network             | NetworkPolicy: only backend pods may reach port 5432       |
| Code quality            | SonarQube gate blocks merge to main on quality failures    |
