# ADR 004: Egzaktni CPM/PERT mrežni planer (`Fraction`)

## Status
Prihvaćeno

## Kontekst
Za modul *Napredna operacijska istraživanja* potrebno je podržati determinističko (CPM) i stohastičko (PERT) mrežno planiranje s otkrivanjem ciklusa, izračunom svih vremenskih rezervi ($ES, EF, LS, LF, TF, FF$) te procjenom vjerojatnosti završetka do zadanog roka $T$.

## Odluka
1. **Kahn topološko sortiranje + `Fraction` aritmetika (`app/core/cpm.py`):** Detekcija ciklusa u O(V+E), egzaktni *forward/backward pass* i izračun očekivanog trajanja $t_e = \frac{a + 4m + b}{6}$ te varijance $\sigma^2 = \left(\frac{b - a}{6}\right)^2$.
2. **Višestruki kritični putevi:** DFS rekonstrukcija svih kritičnih puteva; kod PERT-a se za vjerojatnost roka uzima maksimalna varijanca (konzervativna procjena) preko `math.erf`.
3. **Frontend vizualizacija (`CpmView.tsx`):** Interaktivna tablica aktivnosti, Ganttova vremenska traka s prikazom ukupne rezerve (*float*) i istaknutim kritičnim putem.

## Posljedice
- Nema zaokruživanja u vremenskim rezervama i detekciji kritičnih aktivnosti ($TF = 0$).
- Cijeli modul *Napredna OI* sada je aktivan bez dodatnih vanjskih ovisnosti za grafove.
