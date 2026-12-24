"""Finite black-box invariant discovery; Python 3, standard library only."""
from fractions import Fraction as F
from itertools import product

def step(s):
    a,b,c=s
    return (a-1,b+2,c) if a>0 else ((a,b-1,c+1) if b>0 else s)

def nullspace(rows):
    a=[list(map(F,r)) for r in rows]; n=len(a[0]); piv=[]; k=0
    for j in range(n):
        p=next((i for i in range(k,len(a)) if a[i][j]),None)
        if p is None: continue
        a[k],a[p]=a[p],a[k]; d=a[k][j]; a[k]=[v/d for v in a[k]]
        for i in range(len(a)):
            if i!=k and a[i][j]:
                d=a[i][j]; a[i]=[x-d*y for x,y in zip(a[i],a[k])]
        piv.append(j); k+=1
        if k==len(a): break
    out=[]
    for j in range(n):
        if j in piv: continue
        v=[F(0)]*n; v[j]=F(1)
        for i,p in enumerate(piv): v[p]=-a[i][j]
        out.append(v)
    return out

def dot(v,s): return sum(x*y for x,y in zip(v,s))
def main():
    train=list(product(range(3),repeat=3))
    diffs=[tuple(y-x for x,y in zip(s,step(s))) for s in train]
    basis=nullspace(diffs)
    print('training states:',len(train),'basis:',[[str(x) for x in v] for v in basis])
    assert len(basis)==1
    v=basis[0]; assert all(x>0 for x in v)
    hold=list(product(range(3,8),repeat=3))
    assert all(dot(v,s)==dot(v,step(s)) for s in hold)
    bad=next((s for s in train if sum(s)!=sum(step(s))),None)
    assert bad is not None
    print('holdout states:',len(hold),'naive sum counterexample:',bad,'->',step(bad))
    perm=lambda s:(s[2],s[0],s[1])
    inv=lambda t:(t[1],t[2],t[0])
    w=perm(v)
    assert all(dot(w,perm(s))==dot(w,perm(step(inv(perm(s))))) for s in hold)
    print('transfer coefficients:',[str(x) for x in w])
    s=(1,0,0); mutant=(0,1,0)
    assert dot(v,s)!=dot(v,mutant)
    print('mutant rejected:',s,'->',mutant)
if __name__=='__main__': main()
