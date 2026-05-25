SET50: frozenset[str] = frozenset({
    "ADVANC", "AOT", "AWC", "BANPU", "BBL", "BDMS", "BEM", "BGRIM", "BH", "BJC",
    "BTS", "CBG", "CENTEL", "COM7", "CPALL", "CPF", "CPN", "DELTA", "EA", "EGCO",
    "ERW", "GLOBAL", "GPSC", "GULF", "HANA", "HMPRO", "INTUCH", "IVL", "KBANK",
    "KCE", "KTB", "KTC", "LH", "MINT", "MTC", "OSP", "PTT", "PTTEP", "PTTGC",
    "RATCH", "SAWAD", "SCB", "SCC", "STEC", "THAI", "TISCO", "TOP", "TTB", "TU", "WHA",
})


def detect_market(ticker: str) -> str:
    t = ticker.upper().strip()
    if t.endswith(".BK"):
        return "TH"
    if t in SET50:
        return "TH"
    return "US"


def normalize_ticker(ticker: str) -> tuple[str, str]:
    """Return (resolved_ticker, market). Appends .BK for SET tickers when missing."""
    t = ticker.upper().strip()
    market = detect_market(t)
    if market == "TH" and not t.endswith(".BK"):
        return t + ".BK", "TH"
    return t, market
