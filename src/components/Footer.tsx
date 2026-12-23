import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-foot-soft/20 bg-foot text-foot-soft">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          {/* Brand */}
          <div>
            <p className="text-sm font-bold text-white">
              RentSmart AI
            </p>
            <p className="mt-2 text-xs leading-relaxed">
              Empowering Sydney renters with transparent, data-driven insights.
              Built for the Western Sydney AI Summit at WSTI.
            </p>
          </div>

          {/* Data sources */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">
              Data Sources
            </p>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <a
                  href="https://www.fairtrading.nsw.gov.au/about-fair-trading/rental-bond-data"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  NSW Fair Trading Rental Bonds
                </a>
              </li>
              <li>
                <a
                  href="https://www.abs.gov.au/census"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  ABS Census 2021
                </a>
              </li>
              <li>
                <a
                  href="https://opendata.transport.nsw.gov.au/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  Transport for NSW Open Data
                </a>
              </li>
              <li>
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  OpenStreetMap
                </a>
              </li>
            </ul>
          </div>

          {/* Credits */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">
              Powered By
            </p>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>Next.js &middot; React &middot; Leaflet</li>
              <li>
                <Link href="/about" className="transition-colors hover:text-white">
                  Methodology &amp; About
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-foot-soft/20 pt-6 text-center text-xs">
          <p>Built with NSW Government Open Data. Not financial advice.</p>
          <p className="mt-5 text-[15px] text-white">Harshvardan S M</p>
        </div>
      </div>
    </footer>
  );
}
