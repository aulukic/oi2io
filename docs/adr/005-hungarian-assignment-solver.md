# ADR 005: Egzaktni solver za problem raspoređivanja (Mađarska metoda)

## Status
Prihvaćeno

## Kontekst
Za modul *Napredna operacijska istraživanja* potrebno je podržati rješavanje problema raspoređivanja (Assignment Problem) za `MIN` i `MAX` zadatke, uključujući nekvadratne matrice, uz korak-po-korak edukativni prikaz redukcije i pokrivanja nula.

## Odluka
1. **Egzaktna `Fraction` implementacija (`app/core/assignment.py`):** Pretvorba `MAX` u `MIN` ($M - c_{ij}$), automatsko dopunjavanje nekvadratnih matrica fiktivnim retkom/stupcem s nulama, redukcija redaka i stupaca, maksimalno sparivanje nula (povećavajući putevi) i minimalno pokrivanje linijama po Königovom teoremu.
2. **Oracle verifikacija:** 30 nasumičnih kvadratnih i pravokutnih `MIN`/`MAX` instanci verificirano protiv `scipy.optimize.linear_sum_assignment`.
3. **Izbornik metoda u Naprednoj OI (`App.tsx`):** Uveden sustav tabova unutar Napredne OI za odabir metode ovisno o zadatku (`CPM / PERT`, `Mađarska metoda`, te priprema za `Branch & Bound` i `Teoriju igara`).

## Posljedice
- Nema grešaka zaokruživanja kod racionalnih troškova/profita.
- Čista struktura za dodavanje preostalih metoda u Naprednu OI.
