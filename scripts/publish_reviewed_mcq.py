#!/usr/bin/env python3
"""Publish teacher-approved Tin 12 MCQs from a verified review receipt into the reviewed source bank.

The receipt is re-validated against the exact draft files (digest per question), so a
question is published only in the wording, answer and level that the teacher approved.
Only the public-safe fields go into the bank: no reviewer name, no note. The private
receipt stays with the school; the bank keeps its SHA-256 so the decision can be traced.

    python scripts/publish_reviewed_mcq.py --receipt review.json \
        --draft docs/audit/TIN12_MC_DRAFT_PILOT.json docs/audit/TIN12_MC_DRAFT_PART_A.json \
                docs/audit/TIN12_MC_DRAFT_PART_B.json docs/audit/TIN12_MC_DRAFT_PART_C.json

Then rebuild: python scripts/build_all_grades.py nguon
"""
import argparse, hashlib, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_reviewed_mcq import load_drafts, stage  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BANK = ROOT / 'nguon' / 'ngan-hang-cau-hoi' / 'TIN12_REVIEWED_MCQ.json'
NOTICE = ('Câu trắc nghiệm Tin 12 đã được giáo viên thẩm định qua biên bản có mã băm từng câu. '
          'Chỉ ghi bằng scripts/publish_reviewed_mcq.py; không sửa tay.')
ID_RX = re.compile(r'DRAFT-T12-B(\d{2})-MC-([A-Z]\d{3})')
TEST_REVIEWER = re.compile(r'test', re.I)


def public_id(draft_id):
    m = ID_RX.fullmatch(draft_id)
    if not m:
        raise ValueError('Invalid draft ID: ' + draft_id)
    # Never carry the DRAFT- prefix into public data: the artifact guard rejects it.
    return 'ICT12_B%s-RV-%s' % (m.group(1), m.group(2))


def record(candidate, receipt_sha):
    q, d = candidate['draft'], candidate['decision']
    return {
        'id': public_id(q['id']),
        'lesson': q['lesson'],
        'type': 'mcq',
        'level': q['cognitive_level'],
        'q': q['q'],
        'opts': [{'k': o['k'], 'x': o['x']} for o in q['opts']],
        'ans': q['ans'],
        'exp': q['exp'],
        'src': 'Thẩm định giáo viên · ' + q['id'][6:] + ' v' + str(q['version']),
        'review': {
            'draft_version': q['version'],
            'digest': d['digest'],
            'reviewed_on': d['reviewed_at'][:10],
            'receipt_sha256': receipt_sha,
        },
    }


def load_bank(path):
    if not path.exists():
        return {'schema': 1, 'notice': NOTICE, 'questions': []}
    bank = json.loads(path.read_text(encoding='utf-8'))
    if bank.get('schema') != 1 or not isinstance(bank.get('questions'), list):
        raise ValueError('Invalid reviewed bank')
    return bank


def merge(bank, new_records):
    by_id = {r['id']: r for r in bank['questions']}
    added = replaced = unchanged = 0
    for r in new_records:
        old = by_id.get(r['id'])
        if old is None:
            added += 1
        elif old['review']['digest'] == r['review']['digest']:
            unchanged += 1
            continue
        elif old['review']['draft_version'] > r['review']['draft_version']:
            raise ValueError('Refusing to replace a newer approved version: ' + r['id'])
        else:
            replaced += 1
        by_id[r['id']] = r
    bank = {'schema': 1, 'notice': NOTICE, 'questions': sorted(by_id.values(), key=lambda x: x['id'])}
    return bank, {'added': added, 'replaced': replaced, 'unchanged': unchanged}


def publish(drafts, receipt_bytes, bank_path):
    receipt = json.loads(receipt_bytes.decode('utf-8'))
    staged = stage(drafts, receipt)
    real_bank = bank_path.resolve() == DEFAULT_BANK.resolve()
    if real_bank and any(TEST_REVIEWER.search(c['decision']['reviewer']) for c in staged['candidates']):
        raise ValueError('Refusing test receipts for the real reviewed bank')
    sha = hashlib.sha256(receipt_bytes).hexdigest()
    records = [record(c, sha) for c in staged['candidates']]
    bank, counts = merge(load_bank(bank_path), records)
    return bank, counts, staged['decisions_count']


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--draft', nargs='+', required=True, type=Path)
    p.add_argument('--receipt', required=True, type=Path)
    p.add_argument('--bank', type=Path, default=DEFAULT_BANK)
    p.add_argument('--dry-run', action='store_true')
    a = p.parse_args()
    try:
        bank, counts, decisions = publish(load_drafts(a.draft), a.receipt.read_bytes(), a.bank)
        if not a.dry_run:
            a.bank.parent.mkdir(parents=True, exist_ok=True)
            a.bank.write_text(json.dumps(bank, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print('Decisions:', decisions, '| bank:', counts, '| total approved:', len(bank['questions']),
              '(dry run)' if a.dry_run else '')
    except (ValueError, OSError, TypeError, KeyError) as e:
        sys.exit(str(e))


if __name__ == '__main__':
    main()
