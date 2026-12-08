.PHONY: env up down logs test test-backend test-frontend build

env:            ## create .env with random secrets (only if missing)
	@test -f .env || (cp .env.example .env && \
	  sed -i "s|^SECRET_KEY=.*|SECRET_KEY=$$(openssl rand -base64 48 | tr -d '\n/+=')|" .env && \
	  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$$(openssl rand -base64 24 | tr -d '\n/+=')|" .env && \
	  echo ".env created")

up: env         ## build and start the stack
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f api web

test: test-backend test-frontend

test-backend:
	cd backend && python -m pytest

test-frontend:
	cd frontend/dpo-portal && npm run i18n:check && npm run typecheck && CI=true npm test -- --watchAll=false
