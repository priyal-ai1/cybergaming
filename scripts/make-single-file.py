import re, sys, os
d=sys.argv[1]; out=sys.argv[2]
h=open(os.path.join(d,'index.html')).read()
def js(m):
    c=open(os.path.join(d,m.group(1).lstrip('/'))).read()
    assert '</script' not in c.lower()
    return '<script type="module">'+c+'</script>'
def css(m):
    return '<style>'+open(os.path.join(d,m.group(1).lstrip('/'))).read()+'</style>'
h,n1=re.subn(r'<script type="module" crossorigin src="([^"]+)"></script>',js,h)
h,n2=re.subn(r'<link rel="stylesheet" crossorigin href="([^"]+)">',css,h)
assert n1==1 and n2==1,(n1,n2)
# move inline module script to end of body so #root exists
open(out,'w').write(h)
print(len(h))
