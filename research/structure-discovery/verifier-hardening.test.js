'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyFinitePolynomialCertificate: verify } = require('./verify-certificate');
const base = () => ({schema:'aksi.finite-polynomial-invariant/v2',scope:'finite-observations-only',maxDegree:1,featureNames:['x'],terms:[{coefficient:'1',featurePowers:[1]}],observations:[['0']]});
test('valid certificate',()=>assert.equal(verify(base()).valid,true));
for (const [name,mutate] of [
 ['names',c=>{c.featureNames=Array(1)}],
 ['terms',c=>{c.terms=Array(1)}],
 ['observations',c=>{c.observations=Array(1)}],
 ['row',c=>{c.observations=[Array(1)]}],
 ['powers',c=>{c.terms[0].featurePowers=Array(1)}],
 ['nonzero residual',c=>{c.observations=[['1']]}],
 ['noncanonical integer',c=>{c.observations=[['00']]}]
]) test(name,()=>{const c=base();mutate(c);assert.equal(verify(c).valid,false)});
