# ADR 006: Egzaktni Branch & Bound solver za cjelobrojno programiranje (ILP)

## Status
Prihvaćeno

## Kontekst
Za modul *Napredna operacijska istraživanja* potrebno je podržati cjelobrojno linearno programiranje (ILP) s korak-po-korak prikazom stabla grananja, LP relaksacija, odsijecanja po međi (*fathoming*) i nedopustivih grana.

## Odluka
1. **Reupotreba egzaktnog `Fraction` Simpleksa (`app/core/branch_and_bound.py`):** Svaki čvor stabla rješava LP relaksaciju preko postojećeg `solve_simplex` enginea. Provjera cjelobrojnosti (`val.denominator == 1`) je egzaktna bez numeričkih tolerancija.
2. **Best-First strategija grananja:** Prioritetni red bira najperspektivniji čvor po LP vrijednosti, a za grananje se bira necjelobrojna varijabla najbliža `0.5` ($x_i \le \lfloor v \rfloor$ i $x_i \ge \lceil v \rceil$).
3. **Oracle verifikacija:** 20 nasumičnih ILP instanci verificirano protiv `scipy.optimize.milp`.

## Posljedice
- Potpuno egzaktno stablo grananja bez rizika pogrešnog zaokruživanja granica.
- Jasan vizualni prikaz čvorova, ograničenja i najboljeg cjelobrojnog rješenja na frontendu.
