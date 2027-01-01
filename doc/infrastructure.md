# Infrastructure

AWS, described entirely in Terraform. Region: closest to the launch country (D1). If that is in the EU or UK, personal data stays there.

## Layout

```mermaid
flowchart TB
  R53[Route 53] --> CF[CloudFront + WAF]
  CF --> ALB[Load balancer]
  CF --> IMG[(S3 images)]
  subgraph VPC
    ALB --> API[ECS: api]
    ALB --> WEB[ECS: web]
    ALB --> ADM[ECS: admin]
    WRK[ECS: worker]
    API --> RDS[(RDS PostgreSQL)]
    WRK --> RDS
  end
  API --> SQS[[SQS + dead-letter]]
  SQS --> WRK
  EV[EventBridge Scheduler] --> WRK
  WRK --> RAW[(S3 imports, exports, uploads)]
  COG[Cognito]
```

| Resource | Staging | Production at launch |
|---|---|---|
| API | 1 small task | 2 tasks in 2 zones, grows to 10 on CPU and request count |
| Web | 1 small task | 2 tasks |
| Worker | 1, may be interrupted | 1, grows with queue length |
| PostgreSQL | Small, single zone | Medium, second zone standby, 14-day point-in-time recovery |
| Uploads | 7-day expiry | Private; originals deleted 90 days after review |

Containers get public addresses but accept traffic only from the load balancer, which avoids a NAT gateway. The database has no public address. Revisit this at the M7 security review.

## Terraform

```
infra/
  bootstrap/          state bucket, GitHub trust (run once by a person)
  modules/
    network/          VPC, subnets, security groups
    edge/             DNS, certificates, CloudFront, WAF
    service/          one ECS service: task, scaling, logs, alarms
    database/         RDS, parameters, backups
    storage/          buckets, lifecycle, encryption
    queue/            queue, dead-letter, alarm
    identity/         Cognito, Apple and Google providers
    schedule/         imports and maintenance
    observability/    dashboard, alarms, budget
  live/
    staging/
    production/
```

- State in S3, encrypted and locked, separate per environment
- Staging and production in separate AWS accounts
- No secrets in code or state where avoidable: Secrets Manager, injected at start
- Every resource tagged with environment and service
- Deletion protection on the database and buckets

## Pipeline

GitHub Actions, signing in to AWS with short-lived identity tokens; no stored keys.

| Trigger | Steps |
|---|---|
| Pull request | Types, lint, unit and API tests, contract compatibility, build, `terraform plan` posted |
| Merge to `main` | Build images, migrate and deploy staging, smoke test |
| Release tag | Manual approval, migrate, deploy production gradually, smoke test, automatic rollback on alarms |
| Nightly | End-to-end tests, dependency and image scan |

Database changes are made in compatible steps: add, deploy, backfill, remove in a later release. The previous version of the code must always run on the new schema.

## Mobile releases

| Channel | How | Who |
|---|---|---|
| Development | Expo development build | Us |
| Internal | EAS Build to TestFlight and Play internal testing | Team |
| Beta | TestFlight external, Play closed testing | Invited users |
| Production | Store review, staged release: 5%, 20%, 50%, 100% on Android; phased on iPhone | Everyone |

EAS builds iPhone apps in the cloud, so no Mac is required for releases. Over-the-air updates are for fixes to existing behaviour, never for new features that should pass store review.

## Accounts to create

Some take days or weeks to be verified. Start in M0.

| Account | Notes |
|---|---|
| AWS | Two accounts plus billing |
| Apple Developer Program | Annual fee. A company account needs a D-U-N-S number |
| Google Play Console | One-time fee. New personal accounts have had a mandatory closed test with a minimum number of testers; check the current rule |
| Expo (EAS) | Free tier may suffice at first |
| Domain and support email | Needed by both stores |
| Sentry, or similar | Crash reports, with personal data filtered |

## Operations

Alarms to the on-call person: error rate above 2% for 5 minutes, 95th-percentile lookup above 1 second for 10 minutes, no successful import for 48 hours, anything in a dead-letter queue, database storage above 80%.

Warnings reviewed daily: "not found" rate, OFF budget exhausted, review queue older than 3 days, spending above budget.

| Recovery | Target |
|---|---|
| Data loss at most | 15 minutes |
| Service restored within | 4 hours |
| Restore rehearsal | Before launch, then quarterly |

## Cost

Unverified order of magnitude from memory of list prices, before tax; replace with an AWS calculator estimate in M0: staging US$50–100 a month, production at launch US$200–400, mainly database, containers and load balancer. Image delivery and photo reading grow with use. A budget alarm is part of M0.
