"""Offline transformation. Never automatically publish rules. Input must be an exported current rules file."""
import json,sys
gate="(auth.token.linkedDeviceId == null || root.child('linkedDevices').child(auth.uid).child(auth.token.linkedDeviceId).child('active').val() == true)"
def patch(node):
    if isinstance(node,dict):
        for k,v in list(node.items()):
            if k in ('.read','.write'):
                if v is False: continue
                if v is True: v='true'
                if not isinstance(v,str): raise ValueError('Unexpected rule type')
                node[k]='auth != null && '+gate+' && ('+v+')'
            elif k!='.validate':patch(v)
data=json.load(open(sys.argv[1]))
rules=data['rules']
# Fail if an existing device path could be overwritten.
if 'linkedDevices' in rules or 'webPairRequests' in rules:raise ValueError('Review existing pairing paths first')
# Reject any permissive ancestor, which would bypass protected metadata.
if rules.get('.read',False) not in (False,'false') or rules.get('.write',False) not in (False,'false'):raise ValueError('Existing root grants require manual audit')
patch(rules)
rules['linkedDevices']={'.read':False,'.write':False}
rules['webPairRequests']={'.read':False,'.write':False}
json.dump(data,sys.stdout,indent=2)
