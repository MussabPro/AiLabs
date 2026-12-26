.PHONY: setup mark studio build deploy test

PYTHON ?= python3
NPM ?= PATH=/opt/homebrew/bin:$$PATH npm

setup:
	$(PYTHON) -m pip install -r requirements.txt
	$(NPM) install

mark:
	@if [ -f teacher/Makefile ]; then \
		$(MAKE) -C teacher mark; \
	else \
		echo "teacher/ workspace not present in this checkout."; \
	fi

studio:
	@if [ -f teacher/Makefile ]; then \
		$(MAKE) -C teacher studio; \
	else \
		echo "teacher/ workspace not present in this checkout."; \
	fi

build:
	$(PYTHON) src/scripts/build_site_data.py
	$(NPM) run build

deploy: build
	@echo "Static bundle ready in dist/. Push or trigger GitHub Actions to publish via GitHub Pages."

test:
	$(PYTHON) -m py_compile src/scripts/*.py
	@if [ -f teacher/Makefile ]; then $(MAKE) -C teacher test; fi
	$(NPM) run typecheck
	@echo "All repository checks passed."
