# oi2io — Operacijska istraživanja (FOI Varaždin)

Moderni, bezstanjeski web kalkulator za **Operacijska istraživanja** s egzaktnom aritmetikom razlomaka (`fractions.Fraction`), KaTeX prikazom matematičkih formula i dvojezičnim sučeljem (**HR / EN**).

## Podržani moduli

### Uvod u OI
* **Simpleks metoda (LP):** Standardni i dvofazni simpleks, Blandovo pravilo za degeneraciju, automatska formulacija **dualnog problema** i **cijene u sjeni (*Shadow Prices*)**.
* **Grafička metoda (2D LP):** Egzaktna geometrija dopustivog područja, vrhovi, recesijske zrake i interaktivni Plotly prikaz.
* **Transportni problem (MODI):** Automatsko balansiranje, NW / Minimalni troškovi / VAM, potencijali $u_i, v_j$, $\varepsilon$-degeneracija i zatvorena petlja.

### Napredna OI
* **CPM / PERT:** Topološko sortiranje, ES/EF/LS/LF, ukupna i slobodna rezerva (TF/FF), kritični putevi, Ganttov prikaz i PERT vjerojatnost završetka do roka $T$.
* **Mađarska metoda:** Problem raspoređivanja (`MIN` / `MAX`), nekvadratne matrice s fiktivnim retkom/stupcem, redukcija i minimalno pokrivanje linijama.
* **Branch & Bound (ILP):** Cjelobrojno linearno programiranje s Best-First stablom grananja i odsijecanjem po međi.
* **Teorija igara:** Matrične igre 2 igrača s nultom sumom, sedlasta točka, iterativna redukcija dominacijom i mješovite strategije.

## Tehnološki stog
* **Backend:** Python 3.12, FastAPI, Granian (ASGI), `fractions.Fraction`, `mypy --strict`, `ruff`, `pytest` (38 testova uključujući SciPy HiGHS / MILP / Assignment i Minimax *Oracle* testove).
* **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, KaTeX, Plotly (lazy-loaded), JSON konfiguracija kolegija (`frontend/src/config/curriculum.json`).

## Pokretanje

### Lokalni razvoj
```bash
make check   # ruff, mypy, eslint, pytest, vite build
```

### Produkcija (Docker Compose)
```bash
docker compose up --build -d
# Aplikacija dostupna na http://localhost:8080
```

### Load-test (400 istovremenih zahtjeva)
```bash
python3 scripts/load_test.py http://localhost:8080 400
```