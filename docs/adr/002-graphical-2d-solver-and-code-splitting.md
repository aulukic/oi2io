# ADR 002: Egzaktni 2D grafički solver (`Fraction`) i Lazy-Loading za Plotly

## Status
Prihvaćeno

## Kontekst
Za kolegij *Uvod u operacijska istraživanja* potrebno je podržati grafičku metodu za linearno programiranje s 2 varijable, uključujući rubne slučajeve (neograničeno dopustivo područje s konačnim optimumom, neograničenu funkciju cilja, nedopustivost i alternativne optimume). Dodavanjem `plotly.js-dist-min` glavni JS bundle narastao je na >5 MB, što usporava početno učitavanje za 390 istovremenih studenata.

## Odluka
1. **Egzaktna 2D geometrija na backendu (`app/core/graphical.py`):** Svi presjeci ograničenja, ekstremne recesijske zrake (*recession rays*) i provjere optimalnosti računaju se u `fractions.Fraction` aritmetici te verificiraju *Oracle* testovima protiv SciPy HiGHS solvera.
2. **Code-Splitting na frontendu (`React.lazy`):** `GraphicalView` (s Plotlyjem) učitava se asinkrono tek kad korisnik odabere Grafičku metodu, čime glavni bundle ostaje lagan (~500 kB) za korisnike Simpleksa.
3. **Samoiscjeljujući `Makefile`:** Uvedeni `make fix` i `make check` za automatsko formatiranje, lint, tipizaciju, testove i produkcijski build.

## Posljedice
- Nula numeričkih grešaka kod izračuna vrhova i detekcije neograničenosti.
- Znatno brže početno učitavanje aplikacije u pregledniku pod velikim opterećenjem.
