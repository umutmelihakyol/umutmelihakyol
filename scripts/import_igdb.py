#!/usr/bin/env python3
"""Import one IGDB game using Twitch credentials stored as GitHub Actions secrets."""
from __future__ import annotations
import json,os,re,sys,urllib.parse,urllib.request
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];FILE=ROOT/"data"/"games.json"
def request(url,data=None,headers=None):
 req=urllib.request.Request(url,data=data,headers=headers or {})
 with urllib.request.urlopen(req,timeout=30) as r:return json.loads(r.read().decode("utf-8"))
def main():
 cid=os.getenv("TWITCH_CLIENT_ID","").strip();secret=os.getenv("TWITCH_CLIENT_SECRET","").strip();name=os.getenv("GAME_QUERY","").strip()
 if not all((cid,secret,name)):print("Missing IGDB credentials or title.",file=sys.stderr);return 2
 token=request("https://id.twitch.tv/oauth2/token",urllib.parse.urlencode({"client_id":cid,"client_secret":secret,"grant_type":"client_credentials"}).encode(),{"Content-Type":"application/x-www-form-urlencoded"}).get("access_token")
 if not token:raise RuntimeError("Twitch access token not returned")
 q=name.replace('"','\\"');body=f'search "{q}"; fields name,summary,first_release_date,genres.name,platforms.name,cover.url,involved_companies.company.name,involved_companies.developer,involved_companies.publisher; limit 10;'
 results=request("https://api.igdb.com/v4/games",body.encode(),{"Client-ID":cid,"Authorization":"Bearer "+token,"Content-Type":"text/plain"})
 if not results:print("No IGDB result found.",file=sys.stderr);return 3
 x=results[0];title=x.get("name","");slug=re.sub(r"[^a-z0-9]+","-",title.lower()).strip("-") or str(x["id"]);ts=x.get("first_release_date");date=datetime.fromtimestamp(ts,timezone.utc).date().isoformat() if ts else ""
 companies=x.get("involved_companies",[]);cover=x.get("cover",{}).get("url","")
 if cover.startswith("//"):cover="https:"+cover
 if cover.startswith("http://"):cover="https://"+cover[7:]
 if cover:cover=cover.replace("t_thumb","t_cover_big")
 item={"id":f'game-{slug}-{x["id"]}',"type":"games","title":title,"description":x.get("summary",""),"releaseDate":date,"poster":cover,"genres":[v.get("name") for v in x.get("genres",[]) if v.get("name")],"platforms":[v.get("name") for v in x.get("platforms",[]) if v.get("name")],"developer":[v.get("company",{}).get("name") for v in companies if v.get("developer")],"publisher":[v.get("company",{}).get("name") for v in companies if v.get("publisher")],"source":{"provider":"igdb","id":str(x["id"])},"ratings":{},"manualFields":[]}
 data=json.loads(FILE.read_text(encoding="utf-8"));items=data["items"]
 if any(v.get("source",{}).get("provider")=="igdb" and str(v.get("source",{}).get("id"))==str(x["id"]) for v in items):print("Already imported.");return 0
 items.append(item);data["updatedAt"]=datetime.now(timezone.utc).isoformat();FILE.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");print("Imported "+title);return 0
if __name__=="__main__":raise SystemExit(main())
