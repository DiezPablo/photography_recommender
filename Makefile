.PHONY: instalar check check-python check-web formato test e2e e2e-produccion

# Con el entorno local (.venv) si existe; en la CI no lo hay y se usan los de la máquina
PY := $(if $(wildcard .venv/bin/python),.venv/bin/,)

instalar:
	python3 -m venv .venv && .venv/bin/pip install -e ".[dev]" && npm ci

check: check-python check-web

check-python:
	$(PY)ruff check rasante tests && $(PY)ruff format --check rasante tests && $(PY)python -m pytest

check-web:
	npm run check

formato:
	$(PY)ruff format rasante tests && $(PY)ruff check --fix rasante tests && npx prettier --write .

test:
	$(PY)python -m pytest

e2e:
	npx playwright test

e2e-produccion:
	BASE_URL=$${BASE_URL:?pon BASE_URL=https://…} npx playwright test
