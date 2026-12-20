#!/usr/bin/env python3
"""Create an opt-in test SWB without altering the original backup.
Run only after the production /pair routes have been deployed for device testing.
"""
import base64, hashlib, gzip, copy
import argparse, json, re, subprocess, zipfile
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('source', type=Path)
p.add_argument('output', type=Path)
p.add_argument('--endpoint',required=True)
p.add_argument('--backend-deployed',action='store_true')
p.add_argument('--dry-run',action='store_true')
p.add_argument('--scanner-test', action='store_true',help='Offline QR test only, no pairing requests')
a=p.parse_args()
if not a.backend_deployed and not a.dry_run and not a.scanner_test:
    p.error('Deploy the pairing backend before adding the Android menu.')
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
    folder=Path(__file__).parent
    js=(folder/'jsQR.js').read_bytes()
    notice=(folder/'LICENSE').read_bytes()
    if hashlib.sha256(js).hexdigest()!='3325b0888fa4745c4e6940897d8c4f426fbaae76901fcbfe1871a04e90a51655' or hashlib.sha256(notice).hexdigest()!='c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08':
        raise ValueError('Unexpected jsQR build or license')
    packed=base64.b64encode(gzip.compress(b'/* jsQR by Cosmo Wolfe, Apache 2.0 \n'+notice+b'*/\n'+js,mtime=0)).decode()
    decoder='StringBuilder data=new StringBuilder();'+''.join('data.append("'+packed[i:i+16000]+'");' for i in range(0,len(packed),16000))+"""
        try(java.util.zip.GZIPInputStream in=new java.util.zip.GZIPInputStream(new java.io.ByteArrayInputStream(android.util.Base64.decode(data.toString(),2)));java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){
            byte[] buf=new byte[8192];int n;
            while((n=in.read(buf))!=-1)out.write(buf,0,n);
            return out.toString("UTF-8");
        }catch(java.io.IOException e){return "";}
    """
    source=source.replace('throw new IllegalStateException("Bundle jsQR at build time");',decoder)
    if a.scanner_test:
        source=source[:source.index("    private interface Work")]+source[source.index("    public void onScanned"):]
        source=source[:source.index('        com.google.firebase.auth.FirebaseUser user=')]+"""
        android.widget.Toast.makeText(host,"Scanner test only. Code "+fields[5]+". No device linked.",1).show();
    }
"""+source[source.index('    private int dp('):]
        source=source[:source.index('    public void showDevices()')]+"""    public void showDevices(){android.widget.Toast.makeText(host,"Offline scanner test only",1).show();}
}"""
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
        if 'new LinkedDevices(' in code:
            start='public static final class LinkedDevices {'
            first='spaceMenuRow(rows, "lock", "Link a device",'
            second='spaceMenuRow(rows, "lock", "Linked devices",'
            if not (code.count(start)==code.count(second)==1 and code.count(first)<=1):
                raise ValueError('Unrecognized linked devices setup')
            a0=code.index(start)
            if not a0<code.index(end) or not code[a0:code.index(end)].rstrip().endswith('}'):
                raise ValueError('Unexpected helper boundary')
            prefix=code[:a0]
            doc='/** Integration helper. Local QR capture and authenticated device approval. */'
            if prefix.rstrip().endswith(doc):
                a0=prefix.rindex(doc)
                if prefix[:a0].endswith('\n\n'):a0-=2
            code=code[:a0]+code[code.index(end):]
            i0=code.index(first if first in code else second)
            if not i0<=code.index(second)<code.index(needle):
                raise ValueError('Unexpected settings order')
            old=code[i0:code.index(needle)]
            if old.count('spaceMenuRow(')!=1+int(first in old) or '.showDevices();' not in old:
                raise ValueError('Unexpected settings block')
            code=code[:i0]+code[code.index(needle):]
        menu='''spaceMenuRow(rows, "lock", "Link a device", 0xFF62735D, new Runnable() {
            public void run() {
                dialog.dismiss();
                new LinkedDevices(OurSpaceOptionsActivity.this, "ENDPOINT").scan();
            }
        });
        spaceMenuRow(rows, "lock", "Linked devices", 0xFF62735D, new Runnable() {
            public void run() {
                dialog.dismiss();
                new LinkedDevices(OurSpaceOptionsActivity.this, "ENDPOINT").showDevices();
            }
        });
        '''.replace('ENDPOINT',a.endpoint)
        if a.scanner_test:
            menu=menu[:menu.index('        spaceMenuRow(rows, "lock", "Linked devices"')].replace('"Link a device"','"Test QR scanner"')
        else:
            menu=menu[menu.index('spaceMenuRow(rows, "lock", "Linked devices"'):]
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
            for item in z.infolist():out.writestr(copy.copy(item),encrypted if item.filename=='data/logic' else z.read(item.filename))
        with zipfile.ZipFile(a.output) as out:
            assert out.testzip() is None
            assert all(out.read(n)==z.read(n) for n in z.namelist() if n!='data/logic')
    print('Settings insertion and encryption round-trip passed; Android compile still required.')
