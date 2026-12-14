import json, os
SITE=os.environ.get("SITE","/home/user/jesus-site")
def J(p): return json.load(open(os.path.join(SITE,p)))
EXP5=J("lib/exp005-snapshot.json"); PT=J("lib/paper-trading-snapshot.json"); LIVE=J("lib/trading-snapshot-vivo.json")
PA=J("lib/piloto-mean-reversion-snapshot.json"); PB=J("lib/piloto-mean-reversion-b-snapshot.json")
def last(b): h=b.get("daily_history") or []; return h[-1] if h else {}
H=EXP5["historial_diario"]
exp5_eq=[x["equity"] for x in H]; exp5_last=H[-1]
exp5_n=len(H); exp5_dates=(H[0]["fecha"],H[-1]["fecha"])
exp5_open=EXP5.get("n_posiciones_abiertas")
paper={k:(PT["buckets"][k]["start_date"],last(PT["buckets"][k]).get("cumulative_return_pct"),last(PT["buckets"][k]).get("drawdown_pct"),last(PT["buckets"][k]).get("date")) for k in PT["buckets"]}
live={k:(last(LIVE["buckets"][k]).get("cumulative_return_pct"),last(LIVE["buckets"][k]).get("drawdown_pct"),last(LIVE["buckets"][k]).get("date")) for k in LIVE["buckets"]}
pilA=(PA["fecha_inicio"],PA["retorno_acumulado_pct"],len(PA["posiciones_cerradas"]))
pilB=(PB["fecha_inicio"],PB["retorno_acumulado_pct"],len(PB["posiciones_cerradas"]))
def pct(v,d=2): return f"{v:+.{d}f}%".replace("+-","-")
