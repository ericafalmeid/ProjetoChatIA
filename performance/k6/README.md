# PixPro Performance Tests

This folder contains performance tests using k6.

## Tested flows

- Gateway health check
- User registration and login
- Authenticated project creation and listing
- Image upload through Gateway and RabbitMQ event publishing

## Required services

For local execution, the following services must be running:

- Gateway: http://localhost:3000
- Auth Service: http://localhost:3002
- Projects Service: http://localhost:3003
- PostgreSQL
- RabbitMQ

## Install k6

```powershell
winget install k6.k6