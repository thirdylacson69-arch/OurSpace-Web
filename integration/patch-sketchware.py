#!/usr/bin/env python3
"""Create an opt-in test SWB without altering the original backup.
Run only after the production /pair routes have been verified with real devices.
"""
import argparse, json, re, subprocess, zipfile
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('source', type=Path)
p.add_argument('output', type=Path)
p.add_argument('--endpoint',required=True)
p.add_argument('--backend-verified',action='store_true')
p.add_argument('--dry-run',action='store_true')
a=p.parse_args()
if not a.backend_verified and not a.dry_run:
    p.error('Verify the pairing backend before adding the Android menu.')
if a.endpoint!='https://ourspace-vm.thirdylacson69.workers.dev':
    p.error('Unexpected pairing host.')
if a.source.resolve()==a.output.resolve():p.error('Never overwrite the source.')
key=b'sketchwaresecure'.hex()
def crypt(data,decrypt):
    return subprocess.run(['openssl','enc','-aes-128-cbc',*(['-d'] if decrypt else []),'-K',key,'-iv',key],input=data,check=True,capture_output=True).stdout
def helper():
    source=Path(__file__).with_name('LinkedDevices.java').read_text()
    imports=re.findall(r'^import ([\w.]+);$',source,re.M)
    source=re.sub(r'^(?:package|import) [\w.]+;\n','',source,flags=re.M)
    for name in sorted(imports,key=len,reverse=True):
        simple=name.rsplit('.',1)[-1]
        source=re.sub(r'(?<![\w.])'+simple+r'\b',name,source)
    return source.replace('public final class LinkedDevices','public static final class LinkedDevices',1)
with zipfile.ZipFile(a.source) as z:
    logic=z.read('data/logic')
    lines=crypt(logic,True).decode().splitlines(keepends=True)
    needle='spaceMenuRow(rows, "lock", "Log out", 0xFF9A536C, new Runnable() {'
    end='private void ourSpaceGeneratedContinuation() {'
    count=0
    for i,line in enumerate(lines):
        if not line.startswith('{'):continue
        block=json.loads(line)
        if block.get('opCode')!='addSourceDirectly':continue
        code=block['parameters'][0]
        if needle not in code:continue
        assert code.count(needle)==code.count(end)==1
        assert 'new LinkedDevices(' not in code
        menu='''spaceMenuRow(rows, "lock", "Link a device", 0xFF62735D, new Runnable() {
            public void run() {
                dialog.dismiss();
                new LinkedDevices(OurSpaceOptionsActivity.this, "ENDPOINT").enterCode();
            }
        });
        spaceMenuRow(rows, "lock", "Linked devices", 0xFF62735D, new Runnable() {
            public void run() {
                dialog.dismiss();
                new LinkedDevices(OurSpaceOptionsActivity.this, "ENDPOINT").showDevices();
            }
        });
        '''.replace('ENDPOINT',a.endpoint)
        code=code.replace(needle,menu+needle).replace(end,helper()+'\n'+end)
        block['parameters'][0]=code
        lines[i]=json.dumps(block,ensure_ascii=False,separators=(',',':'))+'\n'
        count+=1
    if count!=1:raise SystemExit('Expected exactly one compatible settings block; no output written.')
    plain=''.join(lines).encode()
    encrypted=crypt(plain,False)
    assert crypt(encrypted,True)==plain
    if not a.dry_run:
        with zipfile.ZipFile(a.output,'x') as out:
            for item in z.infolist():out.writestr(item,encrypted if item.filename=='data/logic' else z.read(item.filename))
        with zipfile.ZipFile(a.output) as out:
            assert out.testzip() is None
            assert all(out.read(n)==z.read(n) for n in z.namelist() if n!='data/logic')
    print('Settings insertion and encryption round-trip passed; Android compile still required.')
