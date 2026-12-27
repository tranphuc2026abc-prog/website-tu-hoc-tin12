#!/usr/bin/env python3
"""Scan the exact staged public artifact; never print secret values."""
import argparse, json, re, sys
from pathlib import Path

def scan(root):
    forbidden={'docs','nguon','hoc-lieu-chuan-hoa','supabase','tests','scripts','.git','.github','node_modules'}
    secrets={
      'private-key':re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----'),
      'supabase-secret':re.compile(rb'sb_secret_[\w-]{20,}'),
      'github-token':re.compile(rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})'),
      'aws-access-key':re.compile(rb'(?:AKIA|ASIA)[0-9A-Z]{16}'),
      'google-oauth-secret':re.compile(rb'GOCSPX-[A-Za-z0-9_-]{20,}'),
    }
    violations=[]; scanned=0; scanned_bytes=0
    for p in sorted(root.rglob('*')):
        rel=p.relative_to(root);name=rel.as_posix()
        if p.is_symlink():violations.append([name,'symlink']);continue
        if not p.is_file():continue
        if any(x in forbidden for x in rel.parts) or p.name.startswith('.env') or p.suffix.lower() in ('.pem','.p12','.key','.pfx','.env'):
            violations.append([name,'forbidden-path']);continue
        if p.suffix.lower() not in ('.html','.js','.mjs','.cjs','.json','.css','.txt','.map','.svg','.webmanifest'):continue
        data=p.read_bytes();scanned+=1;scanned_bytes+=len(data)
        for label,regex in secrets.items():
            if regex.search(data):violations.append([name,label])
        # Draft identifiers must never occur anywhere in the public text bundle,
        # including embedded HTML, alternate JS assignment syntax and metadata.
        if b'DRAFT-T12-' in data:
            violations.append([name,'unapproved-draft'])
    required=['index.html','course.html','matrix.html','lab.html','curriculum.html','de-thi-tot-nghiep.html','data/catalog.js','data/catalog-10.js','data/catalog-11.js']
    for p in required:
        if not (root/p).is_file():violations.append([p,'missing-public-file'])
    return {'scope':'staged public artifact only; pattern-based, not a history or dependency scan','files_scanned':scanned,'bytes_scanned':scanned_bytes,'violations':violations}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('root',type=Path);p.add_argument('--report',type=Path);a=p.parse_args()
    if not a.root.is_dir():sys.exit('Staged artifact is missing')
    r=scan(a.root);s=json.dumps(r,indent=2)
    if a.report:
        a.report.parent.mkdir(parents=True,exist_ok=True);a.report.write_text(s+'\n',encoding='utf-8')
    print(s);sys.exit(bool(r['violations']))
