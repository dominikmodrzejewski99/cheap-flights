def build_alert_html(origin: str, destination: str, price: float, airline: str, max_price: float) -> str:
    savings_pct = round((1 - price / max_price) * 100) if max_price > 0 else 0
    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family:'Segoe UI',Arial,sans-serif;background:#0A0A0F;color:#E2E8F0;padding:32px;">
      <div style="max-width:500px;margin:0 auto;background:#111118;border-radius:12px;padding:32px;border:1px solid rgba(59,130,246,0.2);">
        <h1 style="color:#3B82F6;font-size:20px;margin:0 0 8px;">Tani lot znaleziony!</h1>
        <p style="color:#64748B;margin:0 0 24px;font-size:14px;">{origin} &rarr; {destination}</p>

        <div style="background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.3);border-radius:8px;padding:20px;text-align:center;margin-bottom:20px;">
          <div style="font-size:36px;font-weight:bold;color:#22C55E;">{price:,.0f} PLN</div>
          <div style="color:#22C55E;font-size:14px;margin-top:4px;">&darr; {savings_pct}% poni\u017cej progu ({max_price:,.0f} PLN)</div>
        </div>

        <table style="width:100%;font-size:14px;color:#94A3B8;">
          <tr><td style="padding:8px 0;">Linia</td><td style="text-align:right;color:#E2E8F0;">{airline}</td></tr>
          <tr><td style="padding:8px 0;">Trasa</td><td style="text-align:right;color:#E2E8F0;">{origin} &rarr; {destination}</td></tr>
        </table>

        <a href="https://www.google.com/travel/flights?q=Flights+from+{origin}+to+{destination}&curr=PLN"
           style="display:block;text-align:center;background:#3B82F6;color:white;padding:14px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:24px;">
          Zobacz loty na Google Flights
        </a>
      </div>
    </body>
    </html>
    """
