# ADR 003: Egzaktni transportni solver (NW, Min-Cost, VAM) i MODI optimizacija

## Status
Prihvaćeno

## Kontekst
Za dovršetak modula *Uvod u operacijska istraživanja* potrebno je podržati rješavanje transportnog problema s automatskim balansiranjem, odabirom početnog baznog rješenja (Sjeverozapadni kut, Minimalni troškovi, Vogelova aproksimacijska metoda) te korak-po-korak optimizacijom MODI metodom.

## Odluka
1. **Čista `Fraction` aritmetika (`app/core/transport.py`):** Svi troškovi, potencijali ($u_i, v_j$), relativni troškovi ($\Delta_{ij}$) i preraspodjele duž zatvorene petlje ($\theta$) računaju se egzaktno.
2. **Automatsko balansiranje i degeneracija:** Nebalansirani problemi automatski dodaju fiktivno ishodište ili odredište s troškom 0. Degenerirane baze ($< m + n - 1$ ćelija) deterministički se dopunjuju $\varepsilon$-ćelijama pomoću Disjoint Set Union (DSU) strukture bez stvaranja ciklusa.
3. **Verifikacija:** Svih 25 nasumičnih testnih slučajeva kroz sve tri početne metode verificirano je *Oracle* testom protiv SciPy HiGHS solvera.

## Posljedice
- Potpuna točnost i stabilnost kod degeneriranih i nebalansiranih transportnih tablica.
- Jasan edukativni prikaz potencijala, $\Delta_{ij}$ vrijednosti i zatvorene petlje ($+\theta / -\theta$) na frontendu.
