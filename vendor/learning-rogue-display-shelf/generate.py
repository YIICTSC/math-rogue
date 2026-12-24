#!/usr/bin/env python3
import itertools, json, sys
from collections import Counter
from pathlib import Path
deck=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
assert len(deck)==9
def grade(target,plan):
    a=sum(i==j for i,j in zip(target,plan,strict=True))
    b=sum((Counter(target)&Counter(plan)).values())
    return [a,b-a]
print("struct Shelf { int n,icons,repeat,limit,pattern[4],probes[2][4]; };")
print("static constexpr Shelf shelves[9]={")
def row(values):return "{"+",".join(map(str,values))+"}"
for case in deck:
    n,k,r,limit = (case[t] for t in ('sockets','shapes','repeats','limit'))
    target,probes,count,notes = (case[t] for t in ('target','probes','count','notes'))
    assert n in (3,4) and 3<=k<=6 and 4<=limit<=8
    assert len(probes)==2 and len({tuple(line) for line in [target,*probes]})==3
    assert all(len(line)==n and all(1<=x<=k for x in line) and (r or len(set(line))==n) for line in [target,*probes])
    assert notes==[grade(target,p) for p in probes]
    choices=itertools.product(range(1,k+1),repeat=n) if r else itertools.permutations(range(1,k+1),r=n)
    possible=[t for t in choices if [grade(t,p) for p in probes]==notes]
    assert len(possible)==count and count>=2
    print("{"+",".join(map(str,[n,k,int(r),limit]))+","+row(target)+",{"+",".join(row(p) for p in probes)+"}},")
print("};")
