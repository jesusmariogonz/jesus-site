import json,os
import content_es as C
M=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"en_map.json")))
SKIP={"t","theme","pos","num","prob","id"}
def tr(o,k=None):
    if isinstance(o,str): return M.get(o,o) if k not in SKIP else o
    if isinstance(o,list): return [tr(x) for x in o]
    if isinstance(o,tuple): return tuple(tr(x) for x in o)
    if isinstance(o,dict): return {a:tr(b,a) for a,b in o.items()}
    return o
PAGES=tr(C.PAGES); T=tr(C.T)
