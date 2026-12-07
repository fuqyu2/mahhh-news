# Reads a binary FBX as data. Nothing from the file is executed.
import struct, zlib, zipfile, numpy as np
def load(src, member=None):
    b=zipfile.ZipFile(src).read(member) if member else open(src,'rb').read()
    assert b.startswith(b'Kaydara FBX Binary'); ver=struct.unpack('<I',b[23:27])[0]; big=ver>=7500
    def prop(o):
        t=chr(b[o]); o+=1
        if t=='Y': return struct.unpack_from('<h',b,o)[0],o+2
        if t=='C': return b[o],o+1
        if t=='I': return struct.unpack_from('<i',b,o)[0],o+4
        if t=='F': return struct.unpack_from('<f',b,o)[0],o+4
        if t=='D': return struct.unpack_from('<d',b,o)[0],o+8
        if t=='L': return struct.unpack_from('<q',b,o)[0],o+8
        if t in 'fdlib':
            n,enc,cl=struct.unpack_from('<III',b,o); o+=12; raw=b[o:o+cl]; o+=cl
            if enc: raw=zlib.decompress(raw)
            return np.frombuffer(raw,dtype={'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'i1'}[t],count=n),o
        if t in 'SR':
            n=struct.unpack_from('<I',b,o)[0]; o+=4; return (b[o:o+n].decode('latin1') if t=='S' else b[o:o+n]),o+n
        raise ValueError(t)
    def node(o):
        if big: end,npr,pl=struct.unpack_from('<QQQ',b,o); o+=24
        else: end,npr,pl=struct.unpack_from('<III',b,o); o+=12
        nl=b[o]; o+=1; name=b[o:o+nl].decode('latin1'); o+=nl
        if end==0: return None,o
        props=[]
        for _ in range(npr): v,o=prop(o); props.append(v)
        kids=[]
        while o<end:
            k,o=node(o)
            if k is None: break
            kids.append(k)
        return (name,props,kids),end
    o=27; top=[]
    while o<len(b)-200:
        n,o=node(o)
        if n is None: break
        top.append(n)
    return top
def kids(n,name): return [k for k in n[2] if k[0]==name]
def find(nodes,name): return [n for n in nodes if n[0]==name]
def nm(s): return s.split('\x00')[0]
def p70(n):
    out={}
    for pp in kids(n,'Properties70'):
        for p in kids(pp,'P'): out[p[1][0]]=p[1][4:]
    return out
def euler(deg):   # FBX XYZ order: X first, then Y, then Z
    x,y,z=np.radians(deg); cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Rz@Ry@Rx
def trs(t,r,s,pre=None):
    M=np.eye(4); R=euler(r)
    if pre is not None: R=euler(pre)@R
    M[:3,:3]=R@np.diag(s); M[:3,3]=t; return M
