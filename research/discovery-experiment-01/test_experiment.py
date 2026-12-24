"""Regression checks for experiment 01; finite tests, not a proof."""
import unittest
from itertools import product
from experiment import step, nullspace, dot

def delta(s,t):
    return tuple(y-x for x,y in zip(s,t))

def fit():
    train=list(product(range(3),repeat=3))
    return nullspace([delta(s,step(s)) for s in train])

class DiscoveryTests(unittest.TestCase):
    def test_stratified_holdout(self):
        basis=fit()
        self.assertEqual(len(basis),1)
        v=basis[0]
        self.assertEqual(v,[2,1,1])
        groups=[list(product(range(3,8),repeat=3)),
                [(0,b,c) for b in range(3,8) for c in range(3,8)],
                [(0,0,c) for c in range(3,8)]]
        for group in groups:
            self.assertTrue(group)
            for s in group:
                self.assertEqual(dot(v,delta(s,step(s))),0,s)

    def test_counterexample_search(self):
        v=fit()[0]
        def mutant(s):
            a,b,c=s
            return (a,b+1,c) if a==0 and b>0 else step(s)
        domain=product(range(8),repeat=3)
        counter=next((s for s in domain if dot(v,delta(s,mutant(s)))!=0),None)
        self.assertIsNotNone(counter)
        self.assertEqual(counter,(0,1,0))

    def test_naive_sum_rejected(self):
        self.assertTrue(any(sum(step(s))!=sum(s) for s in product(range(3),repeat=3)))

if __name__=="__main__":
    unittest.main()
