.PHONY: dev-backend dev-frontend test lint check

dev-backend:
	cd backend && uv run granian --interface asgi --reload --host 0.0.0.0 --port 8000 app.main:app

dev-frontend:
	cd frontend && npm run dev

lint:
	cd backend && uv run ruff check . && uv run mypy app tests
	cd frontend && npm run lint

test:
	cd backend && uv run pytest -v

check: lint test
	cd frontend && npm run build
