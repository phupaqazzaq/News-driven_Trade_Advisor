#!/usr/bin/env python3
"""
Trade Advisor CLI — Phase 1
Usage:  python run.py <TICKER>
Examples:
    python run.py SPY
    python run.py AAPL
    python run.py BTC-USD
"""

import sys
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich import box

console = Console()


def bar(score: float, width: int = 10) -> str:
    filled = round(score * width)
    return "█" * filled + "░" * (width - filled)


def time_label(hours: float) -> str:
    if hours < 1:
        return f"{int(hours * 60)}m ago"
    if hours < 48:
        return f"{hours:.0f}h ago"
    return f"{hours / 24:.0f}d ago"


def display(result) -> None:
    from backend.analyzer.sentiment import using_finbert

    r = result
    price = r.info.get("current_price")
    price_str = f"  ${price:.2f}" if isinstance(price, (int, float)) else ""
    sector = f"  ·  {r.info['sector']}" if r.info.get("sector") else ""

    # ── Header ──────────────────────────────────────────────────────────
    console.print()
    console.print(Panel(
        f"[bold white]TRADE ADVISOR[/]  —  [bold cyan]{r.ticker}[/]\n"
        f"[dim]{r.info['name']}{sector}{price_str}[/]",
        box=box.ROUNDED,
        border_style="cyan",
    ))

    # ── Verdict ─────────────────────────────────────────────────────────
    icon = {"BUY": "⬆", "WAIT": "⏳", "SELL / AVOID": "⬇"}.get(r.verdict, "·")
    console.print()
    t = Text()
    t.append(f"  {icon}  ", style=f"bold {r.verdict_color}")
    t.append(r.verdict, style=f"bold {r.verdict_color} underline")
    t.append(f"  —  {r.confidence_pct}% confidence", style="bold white")
    console.print(t)

    nlp_note = "[green]FinBERT[/]" if using_finbert() else "[yellow]VADER[/] (install transformers+torch for FinBERT)"
    console.print(f"  [dim]Sentiment engine: {nlp_note}[/]")
    console.print()

    # ── Score breakdown ─────────────────────────────────────────────────
    bull_tech = sum(1 for v in r.tech_votes if v.vote == 1)
    bull_sent = sum(1 for a in r.articles if a["sentiment"] == "bullish")
    bear_sent = sum(1 for a in r.articles if a["sentiment"] == "bearish")

    console.print(f"  [bold]Technical[/]   {bar(r.tech_score)}  {r.tech_score:.0%}  "
                  f"[dim]({bull_tech}/{len(r.tech_votes)} bullish signals)[/]")
    console.print(f"  [bold]Sentiment[/]   {bar(r.sentiment_score)}  {r.sentiment_score:.0%}  "
                  f"[dim]({bull_sent} bullish / {bear_sent} bearish of {len(r.articles)} articles)[/]")
    console.print(f"  [bold]Macro[/]       {bar(r.macro.score)}  {r.macro.score:.0%}  "
                  f"[dim](VIX {r.macro.vix:.1f}  ·  10Y yield {r.macro.yield_change_30d:+.2f}% 30d)[/]")

    # ── Technical indicators ─────────────────────────────────────────────
    console.print()
    console.rule("[bold]TECHNICAL INDICATORS[/]", style="dim")
    for v in r.tech_votes:
        icon_str = "[green]+[/]" if v.vote == 1 else "[red]−[/]" if v.vote == -1 else "[yellow]·[/]"
        console.print(f"  {icon_str}  {v.label}")

    # ── Key News Drivers ─────────────────────────────────────────────────
    sorted_articles = sorted(
        r.articles,
        key=lambda a: (
            {"HIGH": 3, "MEDIUM": 2, "LOW": 1}.get(a.get("impact_weight", "LOW"), 0),
            a.get("confidence", 0),
        ),
        reverse=True,
    )
    key_drivers = sorted_articles[:5]
    sources = set(a["source"] for a in r.articles)

    console.print()
    console.rule("[bold]KEY NEWS DRIVERS[/]", style="dim")
    console.print(f"  [dim]{len(r.articles)} articles analyzed from {len(sources)} source(s): "
                  f"{', '.join(sorted(sources)[:4])}[/]")
    console.print()

    for a in key_drivers:
        sent = a.get("sentiment", "neutral")
        sc = "green" if sent == "bullish" else "red" if sent == "bearish" else "dim"
        wc = "red" if a["impact_weight"] == "HIGH" else "yellow" if a["impact_weight"] == "MEDIUM" else "dim"
        conf = int(a.get("confidence", 0) * 100)
        t_str = time_label(a.get("hours_ago", 0))
        headline = a.get("headline", "")[:90]

        console.print(
            f"  [{wc}][{a['impact_weight']}][/{wc}]  "
            f"[{sc}]{sent.upper():8}[/{sc}] {conf}%  "
            f"[bold]{a['source']}[/bold] · {t_str}"
        )
        console.print(f'       [italic]"{headline}"[/italic]')
        url = a.get("url", "")
        if url:
            console.print(f"       [dim blue]{url[:90]}[/dim blue]")
        console.print()

    # ── All References table ─────────────────────────────────────────────
    console.rule("[bold]ALL REFERENCES[/]", style="dim")
    tbl = Table(box=box.SIMPLE, show_header=True, header_style="bold dim", padding=(0, 1))
    tbl.add_column("Impact", width=7, no_wrap=True)
    tbl.add_column("Sentiment", width=10, no_wrap=True)
    tbl.add_column("Conf", width=5, justify="right")
    tbl.add_column("Source", width=18, no_wrap=True)
    tbl.add_column("Age", width=8, no_wrap=True)
    tbl.add_column("Headline")

    for a in sorted_articles:
        sent = a.get("sentiment", "neutral")
        sc = "green" if sent == "bullish" else "red" if sent == "bearish" else "dim"
        wc = "red" if a["impact_weight"] == "HIGH" else "yellow" if a["impact_weight"] == "MEDIUM" else "dim"
        tbl.add_row(
            f"[{wc}]{a['impact_weight']}[/{wc}]",
            f"[{sc}]{sent}[/{sc}]",
            f"{int(a.get('confidence', 0) * 100)}%",
            a.get("source", "")[:18],
            time_label(a.get("hours_ago", 0)),
            a.get("headline", "")[:70],
        )

    console.print(tbl)

    # ── Suggested action ─────────────────────────────────────────────────
    console.print()
    console.print(Panel(
        f"[bold]Suggested action:[/] {r.suggested_action}",
        box=box.SIMPLE,
        border_style="dim",
    ))
    console.print()


def main():
    if len(sys.argv) < 2:
        console.print("[red]Usage: python run.py <TICKER>[/]")
        console.print("[dim]Examples:  python run.py SPY   python run.py AAPL   python run.py BTC-USD[/]")
        sys.exit(1)

    ticker = sys.argv[1]

    try:
        with console.status(f"[cyan]Fetching price data for [bold]{ticker.upper()}[/bold]...[/]"):
            from backend.analyzer.engine import run as analyze
        with console.status(f"[cyan]Running full analysis on [bold]{ticker.upper()}[/bold]...[/]"):
            result = analyze(ticker)
        display(result)
    except ValueError as e:
        console.print(f"[red]Error:[/] {e}")
        sys.exit(1)
    except KeyboardInterrupt:
        console.print("\n[dim]Cancelled.[/]")
        sys.exit(0)


if __name__ == "__main__":
    main()
