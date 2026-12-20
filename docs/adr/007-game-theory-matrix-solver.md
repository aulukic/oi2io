# ADR 007: Egzaktni solver za matrične igre 2 igrača (Teorija igara)

## Status
Prihvaćeno

## Kontekst
Za dovršetak modula *Napredna operacijska istraživanja* potrebno je podržati rješavanje matričnih igara dva igrača s nultom sumom (sedlasta točka, redukcija dominiranim strategijama i mješovite strategije) u egzaktnoj aritmetici.

## Odluka
1. **Čista `Fraction` implementacija (`app/core/game_theory.py`):** Prvo provjerava sedlastu točku ($\max\min = \min\max$). Ako ne postoji, iterativno uklanja strogo/slabo dominirane retke i stupce uz bilježenje svakog koraka.
2. **Mješovite strategije preko Simpleksa:** Na reduciranu matricu primjenjuje se pomak $k$ tako da svi elementi budu strogo pozitivni ($v' > 0$), a zatim se oba dualna LP problema rješavaju postojećim egzaktnim `solve_simplex` engineom.
3. **Minimax Oracle verifikacija:** 25 nasumičnih igara s pozitivnim i negativnim isplatama verificirano je izravno prema von Neumannovom Minimax teoremu ($\min_j (p^T A)_j = v = \max_i (A q)_i$) u egzaktnim razlomcima.

## Posljedice
- Potpuna točnost za optimalne vjerojatnosti strategija ($p_i, q_j$) i vrijednost igre ($v$).
- Svih 7 metoda (Simpleks, Grafička, Transport/MODI, CPM/PERT, Mađarska metoda, Branch & Bound, Teorija igara) dostupno je kroz jedinstveno sučelje.
