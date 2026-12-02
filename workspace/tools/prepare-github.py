#!/usr/bin/env python3
"""Prepare five local commits on existing GitHub histories. Never pushes."""
import argparse, json, os, shutil, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination',type=Path,help='New empty directory for the five clones')
parser.add_argument('--remote-base',default='https://github.com/PsiGuardian',help='Remote URL prefix (or local test remote directory)')
args=parser.parse_args(); dest=args.destination.resolve()
if dest.exists() and any(dest.iterdir()): raise SystemExit('Destination must be empty.')
if dest==ROOT or ROOT in dest.parents: raise SystemExit('Destination must be outside source workspace.')
dest.mkdir(parents=True,exist_ok=True)
def git(path,*cmd): return subprocess.check_output(['git','-C',str(path),*cmd],text=True).strip()
def ignore(directory,names):
 return [n for n in names if n in {'.git','node_modules','__pycache__','.env','ArtLab-private'} or n.startswith('.env.') or n.endswith(('.apk','.aab','.pem','.key','.p12'))]
def copy(src,dst): shutil.copytree(src,dst,dirs_exist_ok=True,ignore=ignore)
refs={}
for name,folder in [('ZETA','ZETA'),('HYDROS','HYDROS'),('MORPHOS','MORPHOS'),('ARKHE','ARKHE'),('COUPLING','Coupling')]:
 path=dest/folder; url=f'{args.remote_base.rstrip("/")}/{name}.git'
 subprocess.run(['git','clone','--branch','main','--single-branch',url,str(path)],check=True)
 existing=set(git(path,'ls-files').splitlines())
 if existing-{'LICENSE','DIRECTION.md'}: raise SystemExit(f'{name}: non-bootstrap history, manual review required; no overwrite.')
 retained={n:(path/n).read_bytes() for n in existing}
 copy(ROOT/folder,path)
 for n,v in retained.items(): (path/n).write_bytes(v)
 if name=='COUPLING':
  support=path/'workspace';support.mkdir(exist_ok=True)
  for n in ['docs','labs','tools']: copy(ROOT/n,support/n)
  for n in ['README.md','CHANGELOG.md','AGENTS.md','LICENSE','GITHUB.md','.gitignore','lancer.sh','workspace.json','release-lock.json']:
   shutil.copy2(ROOT/n,support/n)
  (support/'pins.json').write_text(json.dumps({'schema':1,'dependencies':refs},indent=2)+'\n')
  shutil.copy2(ROOT/'tools/assemble-github.py',support/'assemble.py')
  workflow=path/'.github/workflows';workflow.mkdir(parents=True,exist_ok=True)
  (workflow/'integration.yml').write_text('''name: Pinned workspace integration
on: [push, pull_request]
permissions:
  contents: read
jobs:
  integration:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          path: Coupling
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: python3 Coupling/workspace/assemble.py
      - run: node tools/versions.mjs --check
      - run: node tools/test-workspace.mjs
''')
 # Force inclusion of pre-existing runtime vendor assets: they are needed by the lock and tests.
 # No push: inspect staged content and all third-party provenance before publishing.
 git(path,'add','-f','-A'); git(path,'commit','-m','Import RESILIENTIA baseline and contributor documentation')
 refs[folder]={'repository':f'PsiGuardian/{name}','url':url,'sha':git(path,'rev-parse','HEAD')}
 print(name,refs[folder]['sha'],flush=True)
(dest/'publication-pins.json').write_text(json.dumps(refs,indent=2)+'\n')
print('Five local commits prepared. Nothing pushed. Review each commit and asset rights before git push origin main.')
