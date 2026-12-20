.PHONY: dev fix lint test check precommit

dev:
	./scripts/dev.sh

fix:
	cd backend && uv run ruff check --fix . && uv run ruff format .

lint:
	cd backend && uv run ruff check . && uv run mypy app tests
	cd frontend && npm run lint

test:
	cd backend && uv run pytest -v

check: lint test
	cd frontend && npm run build

precommit: fix check
