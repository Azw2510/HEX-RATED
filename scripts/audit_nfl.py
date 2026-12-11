import csv, io, json, concurrent.futures, urllib.request, sys, datetime
from pathlib import Path
year=int(sys.argv[1])
names=["Derrick Henry","Tony Pollard","Christian McCaffrey","Jahmyr Gibbs","De'Von Achane","Lamar Jackson","Jaxson Dart","Justin Jefferson","Luther Burden III","Blake Corum"]
def norm(s): return ''.join(c.lower() for c in s if c.isalnum())
def fetch(y):
    url=f"https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_{y}.csv"
    try:
        with urllib.request.urlopen(url,timeout=60) as f: raw=f.read().decode("utf-8-sig")
        reader=csv.DictReader(io.StringIO(raw))
        required={"player_id","season","week","season_type","position","fantasy_points_ppr","player_display_name"}
        if not required.issubset(reader.fieldnames or []): raise ValueError("Missing columns: "+str(required-set(reader.fieldnames or [])))
        rows=[r for r in reader if r["season"]==str(y) and r["season_type"]=="REG" and r["position"] in ("QB","RB","WR","TE")]
        if not rows: raise ValueError("No regular season rows")
        keys=[(r["player_id"],r["week"]) for r in rows]
        missing=sum(not r["player_id"] or not r["week"] for r in rows)
        return {"year":y,"source":url,"rows":len(rows),"duplicates":len(keys)-len(set(keys)),"missing_keys":missing,"missing_ppr":sum(not r["fantasy_points_ppr"].strip() for r in rows)},rows
    except Exception as e: return {"year":y,"source":url,"error":str(e)},[]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(fetch,range(1999,year+1)))
allrows=[r for _,rows in results for r in rows]
bench=[]
for name in names:
    ids=sorted({r["player_id"] for r in allrows if norm(r["player_display_name"])==norm(name) and r["player_id"]})
    seasons=[]
    if len(ids)==1:
        for y in range(1999,year+1):
            rows=[r for r in allrows if r["player_id"]==ids[0] and r["season"]==str(y)]
            if not rows: continue
            totals={}
            for k in ("carries","targets","receptions","rushing_yards","receiving_yards","rushing_tds","receiving_tds","passing_tds","fantasy_points_ppr"):
                try: totals[k]=round(sum(float(r[k]) for r in rows),3)
                except (KeyError,ValueError,TypeError): totals[k]=None
            seasons.append({"year":y,"recorded_weeks":len(rows),"totals":totals})
    bench.append({"name":name,"candidate_ids":ids,"seasons":seasons,"independent_verification":"pending"})
report={"generated_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"seasons":[r for r,_ in results],"benchmarks":bench,"limitations":"Single source audit; recorded rows are not verified appearances. No independent reconciliation."}
Path("audit-output").mkdir(exist_ok=True)
Path("audit-output/nfl-audit.json").write_text(json.dumps(report,indent=2))
print(json.dumps({"seasons_available":sum("rows" in r for r,_ in results),"seasons_failed":sum("error" in r for r,_ in results),"benchmark_ids":{b["name"]:b["candidate_ids"] for b in bench}},indent=2))
if any(r.get("duplicates") or r.get("missing_keys") for r,_ in results) or any("error" in r for r,_ in results if r["year"]==year): sys.exit(1)
