interface FooterDisclaimerProps {
  lang: "hr" | "en";
}

export function FooterDisclaimer({ lang }: FooterDisclaimerProps) {
  return (
    <footer className="mt-12 border-t border-slate-200 py-5 text-center text-xs text-slate-500">
      {lang === "hr" ? (
        <p>
          <strong>oi2io</strong> — Neslužbeni open-source edukativni alat za vježbu iz Operacijskih
          istraživanja. Nije službena aplikacija FOI-ja.
        </p>
      ) : (
        <p>
          <strong>oi2io</strong> — Unofficial open-source educational tool for Operations Research
          practice. Not an official FOI application.
        </p>
      )}
    </footer>
  );
}
