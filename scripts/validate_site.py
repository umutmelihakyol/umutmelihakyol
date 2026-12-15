#!/usr/bin/env python3
"""Dependency-free checks for HTML references and catalog JSON."""
from __future__ import annotations
import json,sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote,urlsplit
ROOT=Path(__file__).resolve().parents[1]
REQUIRED={"index.html","games.html","movies.html","series.html","anime.html","detail.html","404.html","admin/index.html"}
class Parser(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.ids=set();self.refs=[];self.lang=None;self.modules=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get("id"):self.ids.add(a["id"])
  if tag=="html":self.lang=a.get("lang")
  if tag=="script" and a.get("src") and a.get("type")=="module":self.modules+=1
  for k in ("href","src"):
   if a.get(k):self.refs.append((k,a[k]))
def main():
 errors=[];pages=sorted(ROOT.rglob("*.html"));known={str(p.relative_to(ROOT)) for p in pages};parsed={}
 for x in sorted(REQUIRED-known):errors.append("Missing page: "+x)
 for page in pages:
  p=Parser()
  try:p.feed(page.read_text(encoding="utf-8"));p.close()
  except Exception as e:errors.append(f"{page.relative_to(ROOT)} parse error: {e}");continue
  if not p.lang:errors.append(f"{page.relative_to(ROOT)} missing lang")
  if not p.modules:errors.append(f"{page.relative_to(ROOT)} missing ES module")
  parsed[page.resolve()]=p
 for page,p in parsed.items():
  for attr,ref in p.refs:
   u=urlsplit(ref)
   if u.scheme or u.netloc or ref.startswith(("mailto:","tel:","javascript:","data:")):continue
   raw=unquote(u.path);target=((ROOT/raw.lstrip("/")) if raw.startswith("/") else (page.parent/raw)).resolve()
   if raw and not target.is_file():errors.append(f"{page.relative_to(ROOT)} {attr} missing: {ref}");continue
   if u.fragment:
    fp=target if raw else page;other=parsed.get(fp.resolve())
    if other and unquote(u.fragment) not in other.ids:errors.append(f"{page.relative_to(ROOT)} missing #{u.fragment}")
 data=ROOT/"data"
 for f in sorted(data.glob("*.json")) if data.exists() else []:
  try:
   o=json.loads(f.read_text(encoding="utf-8"))
   if f.name in {"games.json","movies.json","series.json","anime.json"} and not isinstance(o.get("items"),list):errors.append(f"{f.relative_to(ROOT)} items must be a list")
  except Exception as e:errors.append(f"{f.relative_to(ROOT)} invalid JSON: {e}")
 if errors:print("\n".join("ERROR: "+x for x in errors),file=sys.stderr);return 1
 print(f"Validation passed: {len(pages)} HTML pages and {len(list(data.glob('*.json')))} JSON files.");return 0
if __name__=="__main__":raise SystemExit(main())
