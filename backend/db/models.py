from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text

from .database import Base


def _now():
    return datetime.now(timezone.utc)


class Signal(Base):
    __tablename__ = "signals"

    id               = Column(Integer, primary_key=True, index=True)
    ticker           = Column(String, index=True, nullable=False)
    verdict          = Column(String, nullable=False)           # BUY | WAIT | SELL / AVOID
    composite_score  = Column(Float, nullable=False)
    confidence_pct   = Column(Integer, nullable=False)
    tech_score       = Column(Float)
    sentiment_score  = Column(Float)
    macro_score      = Column(Float)
    article_count    = Column(Integer)
    suggested_action = Column(Text)
    full_result_json = Column(Text)                             # complete serialised result
    created_at       = Column(DateTime, default=_now)


class WatchlistItem(Base):
    __tablename__ = "watchlist"

    id       = Column(Integer, primary_key=True, index=True)
    ticker   = Column(String, unique=True, nullable=False, index=True)
    added_at = Column(DateTime, default=_now)


class DailyRanking(Base):
    __tablename__ = "daily_rankings"

    id              = Column(Integer, primary_key=True, index=True)
    ticker          = Column(String, nullable=False, index=True)
    market          = Column(String, nullable=False)          # "US" | "TH"
    rank            = Column(Integer, nullable=False)
    composite_score = Column(Float, nullable=False)
    verdict         = Column(String, nullable=False)
    rank_change     = Column(Integer, default=0)              # +N rose, −N fell
    analyzed_at     = Column(DateTime, default=_now, index=True)
