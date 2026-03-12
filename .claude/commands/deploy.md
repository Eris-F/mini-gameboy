Build and deploy to production:

1. Run /build-check first — abort if any failures
2. Build frontend: cd frontend && npm run build
3. Build Docker images: docker compose build
4. Push to server (or docker compose up -d on VPS)
5. Run Alembic migrations: alembic upgrade head
6. Verify health endpoint responds: curl https://cantina.{domain}/api/health
7. Report deployment status
