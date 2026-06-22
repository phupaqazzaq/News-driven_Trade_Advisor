from dataclasses import dataclass

from .fetcher import get_analyst_info


@dataclass
class AnalystData:
    recommendation: str          # "strong_buy"|"buy"|"hold"|"underperform"|"sell"|"none"
    recommendation_mean: float   # 1.0 (Strong Buy) → 5.0 (Strong Sell); 0 if unavailable
    analyst_count: int
    target_mean: float | None
    target_median: float | None
    target_high: float | None
    target_low: float | None
    upside_pct: float | None     # (target_mean - current_price) / current_price * 100
    eps_growth: float | None     # TTM
    revenue_growth: float | None # TTM
    forward_pe: float | None
    forward_eps: float | None


_EMPTY = AnalystData(
    recommendation="none", recommendation_mean=0.0, analyst_count=0,
    target_mean=None, target_median=None, target_high=None, target_low=None,
    upside_pct=None, eps_growth=None, revenue_growth=None,
    forward_pe=None, forward_eps=None,
)


def fetch_analyst_data(ticker: str) -> AnalystData:
    try:
        info = get_analyst_info(ticker)
        rkey = info.get("recommendation_key") or "none"
        mean = info.get("recommendation_mean")
        curr = info.get("current_price")
        t_mean = info.get("target_mean")
        upside = None
        if t_mean and curr:
            upside = round((t_mean - curr) / curr * 100, 1)
        return AnalystData(
            recommendation=rkey,
            recommendation_mean=float(mean) if mean is not None else 0.0,
            analyst_count=int(info.get("analyst_count") or 0),
            target_mean=t_mean,
            target_median=info.get("target_median"),
            target_high=info.get("target_high"),
            target_low=info.get("target_low"),
            upside_pct=upside,
            eps_growth=info.get("earnings_growth"),
            revenue_growth=info.get("revenue_growth"),
            forward_pe=info.get("forward_pe"),
            forward_eps=info.get("forward_eps"),
        )
    except Exception:
        return _EMPTY
