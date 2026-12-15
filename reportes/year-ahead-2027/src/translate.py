import json,re,sys,copy,urllib.request
from concurrent.futures import ThreadPoolExecutor
import content_es as C
SYS="""You are a professional financial-magazine translator (Spanish→English, US English). Translate the user's text. Rules: preserve ALL HTML/SVG tags, attributes, entities and numbers exactly; translate only human-readable text (including text inside <text> elements and <td>). Keep proper nouns, tickers, 'USD/MXN', 'EXP-005', 'S&P 500', 'US$' amounts. Use English number conventions: decimal point stays '.', thousands with commas; Spanish 'bn' (billón = trillion) must become 'tn' (trillion) e.g. '1.3 bn'→'US$1.3 trillion'/'1.3 tn'; 'mil M' → 'bn' (billions), 'mil' after a number (thousand) → 'k'. «» quotes → “ ”. Dates like '14 de diciembre de 2026' → 'December 14, 2026'. 'pb' = 'bp'. 'Banxico' stays. 'T-MEC' → 'USMCA (T-MEC)'. 'hyperscalers' stays. 'dic.' months → English abbreviations. Output ONLY the translated text, no commentary."""
def call(t):
    body=json.dumps({"model":"gpt-4.1","temperature":0.2,"messages":[{"role":"system","content":SYS},{"role":"user","content":t}]}).encode()
    for _ in range(8):
        try:
            r=urllib.request.Request("https://api.openai.com/v1/chat/completions",body,{"Content-Type":"application/json","Authorization":"Bearer x"})
            return json.load(urllib.request.urlopen(r,timeout=180))["choices"][0]["message"]["content"].strip()
        except Exception as e:
            err=e; import time; time.sleep(8)
    raise err
SKIP={"t","theme","pos","num","glabel_","id"}
strs=[]
def walk(o):
    if isinstance(o,str): strs.append(o); return
    if isinstance(o,list): [walk(x) for x in o]
    if isinstance(o,dict): [walk(v) for k,v in o.items() if k not in SKIP and k!="prob" and k!="gauge"]
    if isinstance(o,tuple): [walk(x) for x in o]
pages=copy.deepcopy(C.PAGES); walk(pages); walk(C.T)
uniq=sorted(set(s for s in strs if re.search(r"[A-Za-zÁ-ú]",s)))
import os
OLD=json.load(open("src/en_map.json")) if os.path.exists("src/en_map.json") else {}
need=[u for u in uniq if u not in OLD]
print("need",len(need))
with ThreadPoolExecutor(3) as ex: out=list(ex.map(call,need))
M=dict(OLD); M.update(dict(zip(need,out))); json.dump(M,open("src/en_map.json","w"),ensure_ascii=False,indent=0)
bad=[(a[:50]) for a,b in M.items() if a.count("<")!=b.count("<")]
print(len(uniq),"strings; tag mismatches:",bad)
