Run full CI pipeline locally:

1. Frontend: npm run lint && npm run typecheck && npm run test && npm run build
2. Backend: ruff check . && pyright . && pytest
3. Report any failures
4. If clean: "Ready to deploy"
