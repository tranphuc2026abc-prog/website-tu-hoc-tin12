#!/usr/bin/env python3
"""Fail closed on unsupported staged files; scan raw bytes without printing secret values."""
import argparse
import hashlib
import json
import re
import stat
import sys
from pathlib import Path

FORBIDDEN = {'docs', 'nguon', 'hoc-lieu-chuan-hoa', 'supabase', 'tests', 'scripts', 'node_modules'}
KEY_SUFFIXES = {'.pem', '.p12', '.key', '.pfx', '.env'}
PUBLIC_SUFFIXES = {'.html', '.js', '.mjs', '.cjs', '.json', '.css', '.txt', '.map',
                   '.svg', '.webmanifest', '.png', '.webp', '.pdf'}
# These archive / WebAssembly files are the sole exceptions to the type allowlist.
# Same pinned distribution hashes as scripts/build_lab_runtime.cjs, independently
# rechecked on the final staged artifact (after copying and any other build steps).
PINNED_RUNTIME = {
    'assets/vendor/lab/python_stdlib.zip': '72894522b791858b9d613ac786b951d8b5094035dcf376313ea24a466810f336',
    'assets/vendor/lab/pyodide.asm.wasm': 'b7e66a19427a55010ac3367c1b6c64b893f9826f783412945fdf0c3337f3bc94',
    'assets/vendor/lab/sql-wasm.wasm': '083460b3e9d428ebbbbaa03918ba55da33d810e0fb3470d4b5d8677b462b2c2b',
}
# Guard memory usage. A larger public asset needs explicit review, not silent skipping.
MAX_FILE_BYTES = 64 * 1024 * 1024
SECRETS = {
    'private-key': re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----'),
    'supabase-secret': re.compile(rb'sb_secret_[\w-]{20,}'),
    'github-token': re.compile(rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})'),
    'aws-access-key': re.compile(rb'(?:AKIA|ASIA)[0-9A-Z]{16}'),
    'google-oauth-secret': re.compile(rb'GOCSPX-[A-Za-z0-9_-]{20,}'),
}
REQUIRED = {
    'index.html', 'course.html', 'matrix.html', 'lab.html', 'curriculum.html',
    'de-thi-tot-nghiep.html', 'data/catalog.js', 'data/catalog-10.js', 'data/catalog-11.js',
}


def scan(root):
    violations = []
    scanned = scanned_bytes = 0
    regular_paths = set()
    if root.is_symlink() or not root.is_dir():
        violations.append(['.', 'unsafe-artifact-root'])
    else:
        for p in sorted(root.rglob('*')):
            rel = p.relative_to(root)
            name = rel.as_posix()
            mode = p.lstat().st_mode
            if stat.S_ISLNK(mode):
                violations.append([name, 'symlink'])
                continue
            if stat.S_ISDIR(mode):
                continue
            if not stat.S_ISREG(mode):
                violations.append([name, 'non-regular-file'])
                continue
            suffix = p.suffix.lower()
            if any(part.casefold() in FORBIDDEN or part.startswith('.') for part in rel.parts) or suffix in KEY_SUFFIXES:
                violations.append([name, 'forbidden-path'])
                continue
            if suffix not in PUBLIC_SUFFIXES and name not in PINNED_RUNTIME:
                violations.append([name, 'unsupported-public-type'])
            if p.stat().st_size > MAX_FILE_BYTES:
                violations.append([name, 'public-file-too-large'])
                continue
            data = p.read_bytes()
            if len(data) > MAX_FILE_BYTES:
                violations.append([name, 'public-file-too-large'])
                continue
            regular_paths.add(name)
            scanned += 1
            scanned_bytes += len(data)
            if name in PINNED_RUNTIME and hashlib.sha256(data).hexdigest() != PINNED_RUNTIME[name]:
                violations.append([name, 'runtime-digest-mismatch'])
            # Scan all regular, in-limit files, even ones already rejected by type.
            # This covers raw ASCII markers in text AND binary payload/metadata;
            # it does not extract compressed/encoded data from PDFs or images.
            for label, regex in SECRETS.items():
                if regex.search(data):
                    violations.append([name, label])
            if b'DRAFT-T12-' in data:
                violations.append([name, 'unapproved-draft'])
    for name in sorted(REQUIRED - regular_paths):
        violations.append([name, 'missing-public-file'])
    return {
        'scope': 'staged public artifact; raw-byte patterns and pinned runtime digests; not a decoded document, history or dependency scan',
        'files_scanned': scanned, 'bytes_scanned': scanned_bytes, 'violations': violations,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    result = scan(args.root)
    report = json.dumps(result, indent=2)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(report + '\n', encoding='utf-8')
    print(report)
    sys.exit(bool(result['violations']))
