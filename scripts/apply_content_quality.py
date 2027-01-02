#!/usr/bin/env python3
"""Apply reviewed-for-structure, teacher-pending corrections to existing candidates.

Source archives stay unchanged. Fail on missing IDs or changed expected inputs
instead of silently overwriting later edits. This does not approve draft banks.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'nguon/qa'
STATUS = 'needs-teacher-review'
REVISION = 'G5-20261227'
SECTION_KEYS = ('obj', 'key', 'terms', 'ex', 'steps', 'err', 'rem')


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                     separators=(',', ':')).encode()).hexdigest()


def read_js(path, marker=']='):
    prefix, payload = path.read_text(encoding='utf-8').split(marker, 1)
    return prefix + marker, json.loads(payload.rstrip(';\n'))


def serialize(prefix, data):
    return prefix + encode(data) + ';\n'


def manifest(path, root_key):
    result = json.loads(path.read_text(encoding='utf-8'))
    if result.get('schema') != 1 or result.get('review_status') != STATUS:
        raise ValueError(f'{path}: unsupported or unreviewed provenance missing')
    return result[root_key]


def patch_record(record, change, lesson):
    """Compare every changed property (and original stem), accepting exact reapplication."""
    label = f'{lesson}/{record["id"]}'
    if record['type'] != change['type'] or record.get('lesson') != lesson:
        raise ValueError(f'{label}: lesson/type mismatch')
    before, after = change['expected'], change['set']
    if not set(after) <= set(before) or set(after) & {'id', 'lesson', 'type', 'st', 'src'}:
        raise ValueError(f'{label}: unsafe patch fields')
    old_matches = all(record.get(k) == v for k, v in before.items())
    new_matches = all(record.get(k) == after.get(k, v) for k, v in before.items())
    if not (old_matches or new_matches):
        raise ValueError(f'{label}: source drift; re-review before applying correction')
    record.update(after, qa_revision=REVISION, qa_status=STATUS)
    return record


def patch_lesson(lesson, change, lid):
    new_sections = change['sections']
    if set(new_sections) != set(SECTION_KEYS) or any(not new_sections[k] for k in SECTION_KEYS):
        raise ValueError(f'{lid}: missing pedagogical section')
    if digest(lesson['sec']) != change['expected_sections_sha256'] and lesson['sec'] != new_sections:
        raise ValueError(f'{lid}: lesson source drift; re-review before applying correction')
    if lesson.get('terms') not in ([], change['terms']):
        raise ValueError(f'{lid}: existing glossary changed; re-review before applying correction')
    if not all(t.get('t') and t.get('d') for t in change['terms']):
        raise ValueError(f'{lid}: incomplete glossary')
    lesson['sec'] = {k: new_sections[k] for k in SECTION_KEYS}
    lesson['terms'] = change['terms']
    # All authored blocks use lists of text items; searchable text includes
    # each section and the flashcard definitions (including common terms).
    lesson['txt'] = '\n'.join(item['x'] for k in SECTION_KEYS
                              for block in lesson['sec'][k] for item in block['i'])
    lesson.update(qa_revision=REVISION, qa_status=STATUS)
    return lesson


def patch_lesson12(lesson, pairs, lid):
    """Apply the same conceptual corrections to lesson, terms and search text."""
    def replace(value, old, new):
        if isinstance(value, str):
            return value.replace(old, new)
        if isinstance(value, list):
            return [replace(v, old, new) for v in value]
        if isinstance(value, dict):
            return {k: replace(v, old, new) for k, v in value.items()}
        return value

    for before, after in pairs:
        if before in after:
            raise ValueError(f'{lid}: non-idempotent text replacement')
        # Compare decoded text rather than escaped JSON (quoted strings, etc.).
        if replace([lesson['sec'], lesson['terms']], before, '') == [lesson['sec'], lesson['terms']]:
            if replace([lesson['sec'], lesson['terms']], after, '') == [lesson['sec'], lesson['terms']]:
                raise ValueError(f'{lid}: lesson source drift; text not found: {before}')
        lesson = replace(lesson, before, after)
    lesson.update(qa_revision=REVISION, qa_status=STATUS)
    return lesson


def apply(data_dir=ROOT / 'data', manifest_dir=MANIFEST):
    changes = manifest(manifest_dir / 'G5_QUESTIONS.json', 'questions')
    lessons = manifest(manifest_dir / 'G5_LESSONS.json', 'lessons')
    lessons12 = manifest(manifest_dir / 'G5_LESSONS.json', 'lesson12_text')
    pending = {}
    count = 0
    # Compute and validate every change before writing any output.
    for lid, edits in changes.items():
        path = data_dir / 'questions' / f'{lid}.js'
        prefix, questions = read_js(path)
        by_id = {q['id']: q for q in questions}
        if len(by_id) != len(questions) or not set(edits) <= set(by_id):
            raise ValueError(f'{lid}: duplicate or missing question ID')
        for qid, change in edits.items():
            patch_record(by_id[qid], change, lid)
            count += 1
        pending[path] = serialize(prefix, questions)
    for lid, change in lessons.items():
        path = data_dir / 'lessons' / f'{lid}.js'
        prefix, lesson = read_js(path)
        pending[path] = serialize(prefix, patch_lesson(lesson, change, lid))

    for lid, pairs in lessons12.items():
        path = data_dir / 'lessons' / f'{lid}.js'
        prefix, lesson = read_js(path)
        pending[path] = serialize(prefix, patch_lesson12(lesson, pairs, lid))

    # Derive a stable grade version from all served lesson/question content.
    # Do not hash previous dataVersion (otherwise every repeat changes it).
    for grade in sorted({int(lid[3:5]) for lid in set(changes) | set(lessons)}):
        hash_obj = hashlib.sha256()
        for kind in ('lessons', 'questions'):
            for path in sorted((data_dir / kind).glob(f'ICT{grade}_B*.js')):
                hash_obj.update(f'{kind}/{path.name}\0'.encode())
                value = pending.get(path)
                hash_obj.update(value.encode() if value is not None else path.read_bytes())
        path = data_dir / ('catalog.js' if grade == 12 else f'catalog-{grade}.js')
        prefix, catalog = read_js(path, '.cat=')
        catalog['dataVersion'] = f'g{grade}-qa-' + hash_obj.hexdigest()[:20]
        pending[path] = serialize(prefix, catalog)
    for path, raw in pending.items():
        path.write_text(raw, encoding='utf-8')
    return {'questions': count, 'lessons': len(lessons) + len(lessons12)}


if __name__ == '__main__':
    print('Content QA overlay:', apply())
