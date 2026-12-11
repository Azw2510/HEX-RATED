import csv, io, json, sqlite3, urllib.request, hashlib, sys, os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
year=int(sys.argv[1])
out=Path("career-output"); out.mkdir(exist_ok=True)
tmp=out/"career.tmp.sqlite"; tmp.unlink(missing_ok=True)
def fetch(y):
    url=f"https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_{y}.csv"
    with urllib.request.urlopen(url,timeout=90) as f: raw=f.read()
    reader=csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    required={"player_id","season","week","season_type","position","fantasy_points_ppr"}
    if not required.issubset(reader.fieldnames or []): raise ValueError(f"{y}: missing columns")
    rows=[]
    for r in reader:
        if r["season_type"]!="REG" or r["position"] not in ("QB","RB","WR","TE"): continue
        if int(r["season"])!=y or not r["player_id"] or not 1<=int(r["week"])<=18: raise ValueError(f"{y}: invalid key")
        rows.append((r["player_id"],y,int(r["week"]),r["position"],json.dumps(r,separators=(",",":"))))
    if not rows: raise ValueError(f"{y}: empty season")
    return y,url,hashlib.sha256(raw).hexdigest(),rows
db=sqlite3.connect(tmp)
try:
    db.executescript("CREATE TABLE player_week(player_id TEXT NOT NULL,season INTEGER NOT NULL,week INTEGER NOT NULL,position TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(player_id,season,week)); CREATE TABLE source_manifest(season INTEGER PRIMARY KEY,url TEXT NOT NULL,sha256 TEXT NOT NULL,row_count INTEGER NOT NULL);")
    with ThreadPoolExecutor(max_workers=4) as pool:
        for y,url,digest,rows in pool.map(fetch,range(1999,year+1)):
            db.executemany("INSERT INTO player_week VALUES(?,?,?,?,?)",rows)
            db.execute("INSERT INTO source_manifest VALUES(?,?,?,?)",(y,url,digest,len(rows)))
    db.commit()
    assert db.execute("PRAGMA integrity_check").fetchone()[0]=="ok"
    counts=db.execute("SELECT COUNT(*),COUNT(DISTINCT player_id),COUNT(DISTINCT season) FROM player_week").fetchone()
    assert counts[2]==year-1999+1
    print(json.dumps(dict(zip(("player_weeks","players","seasons"),counts))))
finally: db.close()
os.replace(tmp,out/"career.sqlite")
