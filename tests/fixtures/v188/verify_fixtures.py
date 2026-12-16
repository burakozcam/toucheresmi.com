"""Synthetic test harness, Python 3 stdlib only. Not a production importer."""
from pathlib import Path
import hashlib, json
ROOT=Path(__file__).resolve().parent
R=json.loads((ROOT/'formats.json').read_text(encoding='utf-8'))
E=json.loads((ROOT/'fixtures/expected.json').read_text(encoding='utf-8'))
F={x['id']:x for x in R['formats']}
C={x['file']:x for x in E['fixtures']}
def parse(file):
    c=C[file]; fmt=F[c['format_id']]; raw=(ROOT/'fixtures'/file).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==c['sha256']
    assert raw.endswith(b'\r\n') and raw.count(b'\r\n')==1
    row=raw[:-2]; assert len(row)==fmt['line_length_bytes']; s=row.decode('cp1254',errors='strict')
    fields={x['id']:s[x['start']-1:x['end']] for x in fmt['fields']}
    physical={x['id']:s[x['start']-1:x['end']] for x in fmt['lessons']}
    assert fields==c['expected']['raw_fields'] and physical==c['expected']['physical_answers']
    grade=fields['grade']; session=fields['session']; assert int(grade)==c['expected']['grade'] and session==c['expected']['session']
    keys={'1':{'turkce','sosyal_inkilap','din','ingilizce'},'2':{'matematik','fen'}}[session]
    active={x['id']:physical[x['id']][:x['question_count_by_grade'][grade]] for x in fmt['lessons'] if x['id'] in keys}
    assert active==c['expected']['active_answers']
    return fmt,fields,physical,active

def encode_example(src,target,provided_parts=None,allow_provisional=False):
    sf,fields,physical,active=parse(src); tf=F[C[target]['format_id']]
    grade=fields['grade']; sess=fields['session']
    if grade!='8' and tf['id'].startswith('ozdebir_') and not allow_provisional: raise ValueError('unverified grade')
    if fields.get('school_code','').strip():raise ValueError('institution mapping not configured')
    if any('*' in v for v in physical.values()) and not tf['answer_special_chars']:raise ValueError('unverified special mark')
    for x in sf['lessons']:
        s=physical[x['id']]; n=x['question_count_by_grade'][grade]
        if x['id'] in active and s[n:].strip():raise ValueError('overflow review required')
        if x['id'] not in active and s.strip():raise ValueError('out-of-session marks')
    row=[' ']*tf['line_length_bytes']
    def put(x,value):
        n=x['length']; assert len(value)<=n,(x['id'],value,n)
        row[x['start']-1:x['end']]=value.ljust(n)
    for x in tf['fields']:
        k=x['id']; value=fields.get(k,'')
        if k=='form_prefix':value='7108'
        elif k=='full_name' and not value: value=fields['given_name'].rstrip()+' '+fields['surname'].rstrip()
        elif k in ('given_name','surname') and not value:
            if provided_parts is None:raise ValueError('name parts required')
            value=provided_parts[k]
        elif k in ('header','opaque_verbal','school_code'):value=''
        put(x,value.rstrip() if k not in ('national_id','student_no') else value)
    for x in tf['lessons']:put(x,active.get(x['id'],''))
    return ''.join(row).encode('cp1254')+b'\r\n'

def main():
    for fmt in F.values():
        if not fmt['verified_layout']:continue
        positions=[i for x in fmt['fields']+fmt['lessons'] for i in range(x['start'],x['end']+1)]
        assert sorted(positions)==list(range(1,fmt['line_length_bytes']+1)),fmt['id']
    for file in C:parse(file)
    done=0; declared_blocks=0
    for test in E['conversion_tests']:
        if test['status'].startswith('blocked'):
            # No guessed layouts; explicit policy cases separately enumerated.
            declared_blocks+=1; continue
        src=test['source']; dst=test['target']; parts={k:test[k] for k in ('given_name','surname')} if 'given_name' in test else None
        out=encode_example(src,dst,parts,allow_provisional='provisional' in test['status'])
        assert out==(ROOT/'fixtures'/dst).read_bytes(),test
        assert parse(src)[3]==parse(dst)[3],test
        done+=1
    # Actual executable rejection tests for unknown grades, missing name split, overflow and special mark.
    rejects=[('muba_6_sayisal.txt','ozdebir_6_sayisal_candidate.txt',None),('muba_8_sayisal.txt','7108_8_sayisal.txt',None),('ozdebir_8_sayisal_star.txt','muba_8_sayisal.txt',None),('muba_8_sozel_overflow.txt','ozdebir_8_sozel.txt',None)]
    for src,dst,parts in rejects:
        try:encode_example(src,dst,parts)
        except ValueError:pass
        else:raise AssertionError((src,dst,'should reject'))
    print(f'PASS: {len(C)} fixtures; {done} byte-exact conversion tests; {len(rejects)} executed rejection tests; {declared_blocks} policy-block cases enumerated (unknown layouts not implemented).')
if __name__=='__main__':main()
