# Serverless_web_app

A serverless web application with a static front end, a secured API, and a pay-per-request database. There are no servers to patch, and the stack scales to zero when idle.

## Architecture

- **Users**: browser and mobile clients.
- **CloudFront + WAF**: HTTPS, caching, and rate-limit rules. Serves the static site and forwards `/api/*` to the API.
- **S3**: hosts the React build from a private bucket, accessed through Origin Access Control.
- **Route 53 + ACM**: custom domain with a free TLS certificate.
- **Cognito**: user pool with MFA. Issues JWT tokens.
- **API Gateway**: HTTP API with a JWT authorizer and throttling.
- **Lambda**: Node.js functions with least-privilege IAM roles.
- **DynamoDB**: on-demand capacity with point-in-time recovery.
- **Observability**: CloudWatch Logs, X-Ray tracing, and alarms on p95 latency and 5xx errors.
- **Infrastructure as code**: Terraform, deployed from GitHub Actions on every merge.

## Project layout

```
infra/          Terraform configuration (backend, front end, domain, observability)
lambda/         Node.js API handler (index.mjs)
.github/        CI workflow: plan on pull requests, apply on merge to main
```

## Getting started

1. Install Terraform and configure AWS credentials for a sandbox account.
2. Replace the `app.example.com` callback and logout URLs in `infra/backend.tf` with your domain.
3. Run:

   ```bash
   cd infra
   terraform init
   terraform plan
   ```

4. Review the plan, then run `terraform apply` in the sandbox account. Don't point the first run at production.

## Design notes

- Every DynamoDB item is keyed by the user's Cognito `sub`, so users can only read their own data even if the authorizer is misconfigured.
- Lambda and API Gateway use separate IAM and throttling controls, and the API Gateway stage enforces burst and rate limits.
- The API uses an HTTP API rather than a REST API for lower cost and a built-in JWT authorizer. Switch to a REST API only if you need usage plans or request validation.

## Status

Early stage. Front-end, CloudFront, and CI pipeline are not yet implemented.
