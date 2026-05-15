"""
Email alert system.
Sends an HTML email when a watchlist ticker's verdict changes.
Configure via environment variables (see .env.example).
All functions are no-ops if email is not configured.
"""
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText


def _cfg() -> dict | None:
    sender   = os.getenv("ALERT_EMAIL_FROM", "").strip()
    password = os.getenv("ALERT_EMAIL_PASSWORD", "").strip()
    to       = os.getenv("ALERT_EMAIL_TO", "").strip()
    if not (sender and password and to):
        return None
    return {
        "from": sender,
        "password": password,
        "to": to,
        "host": os.getenv("SMTP_HOST", "smtp.gmail.com"),
        "port": int(os.getenv("SMTP_PORT", "587")),
    }


_VERDICT_EMOJI = {"BUY": "🟢", "WAIT": "🟡", "SELL / AVOID": "🔴"}
_SENT_COLOR    = {"bullish": "#10b981", "bearish": "#ef4444", "neutral": "#6b7280"}


def _html(ticker: str, old: str, new: str, result_dict: dict) -> str:
    emoji    = _VERDICT_EMOJI.get(new, "⚪")
    scores   = result_dict.get("scores", {})
    articles = result_dict.get("articles", [])[:3]

    rows = ""
    for a in articles:
        color = _SENT_COLOR.get(a.get("sentiment", "neutral"), "#6b7280")
        conf  = int(a.get("confidence", 0) * 100)
        rows += f"""
        <tr>
          <td style="padding:6px 0;border-bottom:1px solid #1e293b;font-size:13px;color:#cbd5e1">
            <span style="color:{color};font-weight:600">{a.get('sentiment','').upper()}</span>
            &nbsp;{conf}%&nbsp;·&nbsp;<strong>{a.get('source','')}</strong>
            <br><a href="{a.get('url','#')}" style="color:#93c5fd;text-decoration:none">
              {a.get('headline','')[:90]}
            </a>
          </td>
        </tr>"""

    return f"""<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#0f172a;font-family:system-ui,sans-serif">
<div style="max-width:560px;margin:32px auto;background:#1e293b;border-radius:12px;overflow:hidden">

  <div style="padding:24px;background:#0f172a;border-bottom:1px solid #334155">
    <p style="margin:0;color:#94a3b8;font-size:13px">Trade Advisor Alert</p>
    <h1 style="margin:8px 0 0;color:#f8fafc;font-size:28px">
      {emoji} {ticker} is now <strong>{new}</strong>
    </h1>
    <p style="margin:6px 0 0;color:#64748b;font-size:13px">
      Changed from <s>{old}</s> → {new}
    </p>
  </div>

  <div style="padding:20px 24px">
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <tr>
        <td style="padding:6px 0;color:#94a3b8;font-size:13px">Technical</td>
        <td style="padding:6px 0;color:#60a5fa;font-size:13px;text-align:right;font-weight:600">
          {round(scores.get('technical', 0) * 100)}%
        </td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#94a3b8;font-size:13px">Sentiment</td>
        <td style="padding:6px 0;color:#a78bfa;font-size:13px;text-align:right;font-weight:600">
          {round(scores.get('sentiment', 0) * 100)}%
        </td>
      </tr>
      <tr>
        <td style="padding:6px 0;color:#94a3b8;font-size:13px">Macro</td>
        <td style="padding:6px 0;color:#fb923c;font-size:13px;text-align:right;font-weight:600">
          {round(scores.get('macro', 0) * 100)}%
        </td>
      </tr>
    </table>

    <p style="margin:0 0 8px;color:#64748b;font-size:12px;text-transform:uppercase;
              letter-spacing:.05em">Key drivers</p>
    <table style="width:100%">{rows}</table>
  </div>

  <div style="padding:16px 24px;background:#0f172a;border-top:1px solid #334155">
    <p style="margin:0;color:#475569;font-size:11px;text-align:center">
      For research purposes only. Not financial advice.
    </p>
  </div>
</div>
</body></html>"""


def send_verdict_change(
    ticker: str,
    old_verdict: str,
    new_verdict: str,
    result_dict: dict,
) -> None:
    cfg = _cfg()
    if not cfg:
        return

    emoji = _VERDICT_EMOJI.get(new_verdict, "")
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"{emoji} Trade Alert: {ticker} flipped to {new_verdict}"
    msg["From"]    = cfg["from"]
    msg["To"]      = cfg["to"]
    msg.attach(MIMEText(_html(ticker, old_verdict, new_verdict, result_dict), "html"))

    try:
        with smtplib.SMTP(cfg["host"], cfg["port"]) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.login(cfg["from"], cfg["password"])
            smtp.sendmail(cfg["from"], cfg["to"], msg.as_string())
        print(f"[alerts] sent verdict-change email for {ticker}: {old_verdict} → {new_verdict}")
    except Exception as exc:
        print(f"[alerts] failed to send email: {exc}")
