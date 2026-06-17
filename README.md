# PixPro

PixPro is a web platform for AI-powered image processing. Users can create projects, upload images, choose an AI preset, and receive the processed result through an asynchronous workflow.

The product is focused on making image editing faster and more organized, especially when working with multiple images inside different projects.

## Features

- User registration and login
- Project creation and management
- Image upload by project
- AI processing presets
- Original and processed image preview
- Asynchronous image processing
- Image status tracking
- Event-based notifications
- File storage with MinIO

## AI Presets

PixPro currently supports the following processing options:

```txt
Enhance Quality
Remove Background
Anime Style
Upscale Resolution
```

Each preset is sent with the uploaded image and processed by the image processing service.

## Architecture

PixPro uses a distributed architecture with separated services.

```txt
Frontend
→ API Gateway HTTPS/WSS
→ Auth Service
→ Projects Service
→ PostgreSQL
→ MinIO
→ RabbitMQ
→ Image Processing Service
→ Notification Service
```

The Gateway receives the upload, stores the original image, creates the database record, and publishes an event. The Image Processing Service consumes the event, processes the image, updates the status, and publishes the final result.

## Technologies

* React
* TypeScript
* Node.js
* Express
* PostgreSQL
* RabbitMQ
* MinIO
* Docker Compose
* Gemini API

## Project Structure

```txt
.
├── database
├── frontend
├── gateway
├── services
│   ├── auth
│   ├── projects
│   ├── image-processing-service
│   └── notification-service
├── shared
├── docker-compose.yml
├── package.json
└── README.md
```

## Requirements

Before running the project, install:

```txt
Docker
Docker Compose
Node.js 22+
npm
```

## Environment Setup

Create a `.env` file in the project root.

```bash
cp .env.example .env
```

Base configuration:

```env
TLS_CERT_PATH=/app/gateway/certs/server.crt
TLS_KEY_PATH=/app/gateway/certs/server.key

WS_MAX_CONNECTIONS_PER_IP=10
WS_RATE_LIMIT_WINDOW_MS=60000
WS_RATE_LIMIT_MAX_MESSAGES=100
WS_MAX_MESSAGE_SIZE_BYTES=4096
WS_BLOCK_DURATION_MS=300000
INTERNAL_WS_TOKEN=change_me_internal_token

PORT=3000
NODE_ENV=development

FRONTEND_URL=http://localhost:5173
VITE_API_URL=https://localhost:3001

JWT_SECRET=change_me_in_production

AUTH_PORT=3002
AUTH_SERVICE_URL=http://auth-service:3002

PROJECTS_PORT=3003
PROJECTS_SERVICE_URL=http://projects-service:3003

RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USER=pixpro
RABBITMQ_PASSWORD=pixpro123
RABBITMQ_MANAGEMENT_PORT=15672
RABBITMQ_URL=amqp://pixpro:pixpro123@localhost:5672

POSTGRES_HOST=localhost
POSTGRES_DB=pixpro
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_PORT=5432
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pixpro

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_URL=redis://localhost:6379

MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=pixpro
MINIO_SECRET_KEY=pixpro123
MINIO_BUCKET=pixpro-images
MINIO_PUBLIC_URL=http://localhost:9000

GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash-image
```

Do not commit your real `GEMINI_API_KEY`.

## TLS Certificates

The Gateway uses HTTPS/WSS in development.

Development certificates are generated automatically when the Gateway container starts.

The certificates are stored in:

```txt
gateway/certs/server.crt
gateway/certs/server.key
```

These certificates are self-signed and should be used only for development. In production, use a valid certificate from a trusted Certificate Authority.

## Running the Project

Install dependencies:

```bash
npm install
cd frontend
npm install
cd ..
```

Start all containers:

```bash
docker compose up --build
```

Start in detached mode:

```bash
docker compose up --build -d
```

Stop the containers:

```bash
docker compose down
```

Reset containers and volumes:

```bash
docker compose down -v
```

Use `down -v` only when you want to remove database, RabbitMQ, and MinIO data.

## Application URLs

```txt
Frontend: http://localhost:5173
Gateway HTTPS API: https://localhost:3001
Gateway WSS: wss://localhost:3001
Gateway 2 HTTPS API: https://localhost:3004
Gateway 2 WSS: wss://localhost:3004
Auth Service: http://localhost:3002
Projects Service: http://localhost:3003
RabbitMQ Panel: http://localhost:15672
MinIO Console: http://localhost:9003
MinIO API: http://localhost:9002
PostgreSQL: localhost:5433
Redis: localhost:6379
Prometheus: http://localhost:9090
Grafana: http://localhost:3005
```

RabbitMQ:

```txt
User: pixpro
Password: pixpro123
```

MinIO:

```txt
User: pixpro
Password: pixpro123
```

PostgreSQL:

```txt
Database: pixpro
User: postgres
Password: postgres
Port: 5433
```

## Health Check

**GET:**

```txt
https://localhost:3001/health
```

Command:

```bash
curl -k https://localhost:3001/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "gateway",
  "rabbitmqConfigured": true,
  "minioConfigured": true,
  "websocketEnabled": true,
  "wssEnabled": true
}
```

## WSS Security Test

PowerShell:

```powershell
$env:WS_URL="https://localhost:3001"
node gateway/scripts/test-wss.js
Remove-Item Env:\WS_URL
```

Expected result:

```txt
Resultado: 6 passou | 0 falhou
```

## Useful Commands

Show running containers:

```bash
docker ps
```

Show running containers with ports:

```bash
docker compose ps
```

Show all logs:

```bash
docker compose logs -f
```

Show Gateway logs:

```bash
docker compose logs -f gateway
```

Show Image Processing Service logs:

```bash
docker compose logs -f image-processing-service
```

Show Notification Service logs:

```bash
docker compose logs -f notification-service
```

Access PostgreSQL:

```bash
docker exec -it pixpro-postgres psql -U postgres -d pixpro
```

Test Gateway health:

```bash
curl -k https://localhost:3001/health
```

## Main Flow

```txt
1. User logs in.
2. User creates a project.
3. User selects an AI preset.
4. User uploads an image.
5. Gateway stores the original image.
6. Gateway publishes an ImageUploaded event.
7. Image Processing Service processes the image.
8. The image status is updated.
9. Notification Service receives the final event.
10. The user sees the processed result.
```


## Local Troubleshooting

### Gateway exits with `generate-certs.sh` error

On Windows, shell scripts can be saved with `CRLF` line endings. The Gateway container runs on Linux/Alpine, where `.sh` scripts should use `LF` line endings. When the script is saved with Windows line endings, `/bin/sh` can interpret the file incorrectly and the Gateway may stop with `Exited (2)`.

Common log:

```txt
gateway/scripts/generate-certs.sh: set: line 2: illegal option -
```

To fix it, run this command in PowerShell from the project root:

```powershell
$path = "gateway/scripts/generate-certs.sh"
$content = [System.IO.File]::ReadAllText($path)
$content = $content -replace "`r`n", "`n"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($path, $content, $utf8NoBom)
```

Then recreate the Gateway containers:

```bash
docker compose up -d --force-recreate gateway gateway-2
```

Check if both Gateway containers are running:

```bash
docker compose ps -a gateway gateway-2
```

Expected result:

```txt
pixpro-gateway     Up   0.0.0.0:3001->3000/tcp
pixpro-gateway-2   Up   0.0.0.0:3004->3000/tcp
```

### Browser blocks the local HTTPS certificate

In development, the Gateway uses a self-signed HTTPS certificate. Because this certificate was not issued by a trusted Certificate Authority, browsers can block frontend requests with this error:

```txt
net::ERR_CERT_AUTHORITY_INVALID
```

This does not mean the backend is offline. It only means the browser does not trust the local development certificate yet.

To bypass it locally, open these URLs in the browser:

```txt
https://localhost:3001/health
https://localhost:3004/health
```

If the browser shows a security warning, click:

```txt
Advanced
Continue to localhost
```

After allowing the certificate, the health endpoint should return:

```json
{
  "status": "ok",
  "service": "gateway",
  "rabbitmqConfigured": true,
  "minioConfigured": true,
  "websocketEnabled": true,
  "wssEnabled": true
}
```

Then return to the frontend and refresh with `Ctrl + F5`:

```txt
http://localhost:5173/login
```

If the browser does not show the continue option, click the warning page and type:

```txt
thisisunsafe
```

This workaround is only for local development. In production, use a valid certificate, such as Let's Encrypt or another trusted Certificate Authority.

Then recreate the related services:

```bash
docker compose up -d --force-recreate gateway gateway-2 notification-service frontend
```