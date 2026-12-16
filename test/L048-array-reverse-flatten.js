// L048-array-reverse-flatten: array.reverse and array.flatten (DESIGN.md "Leaves").

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rego } from '../src/index.js';

const run = (modules, query, extra = {}) => rego({ modules, query, ...extra });
const bound = (text, value) =>
  `[{"bindings":{"x":${value}},"expressions":[{"text":${JSON.stringify(text)},"value":true}]}]`;

test('array.reverse reverses arrays of any element types without mutating input', () => {
  const mod = ['package test\np := array.reverse(input.a)\nq := input.a'];
  assert.equal(run(mod, 'x := data.test.p', { input: '{"a":[1,2,3]}' }), bound('x := data.test.p', '[3,2,1]'));
  assert.equal(run(mod, 'x := data.test.q', { input: '{"a":[1,2,3]}' }), bound('x := data.test.q', '[1,2,3]'));
  assert.equal(run(mod, 'x := data.test.p', { input: '{"a":[]}' }), bound('x := data.test.p', '[]'));
  assert.equal(run(mod, 'x := data.test.p', { input: '{"a":[42]}' }), bound('x := data.test.p', '[42]'));
  assert.equal(
    run(mod, 'x := data.test.p', { input: '{"a":[null,true,1.0,"hi",[1,2],{"k":"v"}]}' }),
    bound('x := data.test.p', '[{"k":"v"},[1,2],"hi",1.0,true,null]'),
  );
  assert.equal(
    run(['package test\np := array.reverse([{1, 2}, [3, 4]])'], 'x := data.test.p'),
    bound('x := data.test.p', '[[3,4],[1,2]]'),
  );
});

test('array.flatten flattens exactly one level of nested arrays', () => {
  const mod = ['package test\np := array.flatten(input.a)'];
  assert.equal(run(mod, 'x := data.test.p', { input: '{"a":[]}' }), bound('x := data.test.p', '[]'));
  assert.equal(run(mod, 'x := data.test.p', { input: '{"a":[[],[]]}' }), bound('x := data.test.p', '[]'));
  assert.equal(
    run(mod, 'x := data.test.p', { input: '{"a":[[1,2],[3],[4,5]]}' }),
    bound('x := data.test.p', '[1,2,3,4,5]'),
  );
  assert.equal(
    run(mod, 'x := data.test.p', { input: '{"a":[[[1],[2,3,[]]],[[4,5]]]}' }),
    bound('x := data.test.p', '[[1],[2,3,[]],[4,5]]'),
  );
  assert.equal(
    run(mod, 'x := data.test.p', { input: '{"a":[null,false,1.0,"s",{"a":1},[2,[3]]]}' }),
    bound('x := data.test.p', '[null,false,1.0,"s",{"a":1},2,[3]]'),
  );
  // Sets inside arrays must not be flattened.
  assert.equal(
    run(['package test\np := array.flatten([{1, 2}, [3, 4]])'], 'x := data.test.p'),
    bound('x := data.test.p', '[[1,2],3,4]'),
  );
});

test('output argument form works for both builtins', () => {
  assert.equal(
    run([], 'array.reverse([1, 2, 3], x)'),
    bound('array.reverse([1, 2, 3], x)', '[3,2,1]'),
  );
  assert.equal(
    run([], 'array.flatten([[1], 2, [3, 4]], x)'),
    bound('array.flatten([[1], 2, [3, 4]], x)', '[1,2,3,4]'),
  );
  assert.equal(run([], 'array.reverse([1, 2], [1, 2])'), '[]');
});

test('runtime type errors are undefined in non-strict mode and eval_type_error in strict mode', () => {
  const rev = ['package test\np := array.reverse(input.v)'];
  const flat = ['package test\np := array.flatten(input.v)'];
  const cases = [
    ['{"v":42}', 'number'],
    ['{"v":"abc"}', 'string'],
    ['{"v":{"a":1}}', 'object'],
    ['{"v":true}', 'boolean'],
    ['{"v":null}', 'null'],
  ];
  for (const [input, got] of cases) {
    assert.equal(run(rev, 'x := data.test.p', { input, strict: false }), '[]');
    assert.throws(
      () => run(rev, 'x := data.test.p', { input, strict: true }),
      (err) => err.name === 'RegoError'
        && err.code === 'eval_type_error'
        && err.message === `array.reverse: operand 1 must be array but got ${got}`,
    );
    assert.equal(run(flat, 'x := data.test.p', { input, strict: false }), '[]');
    assert.throws(
      () => run(flat, 'x := data.test.p', { input, strict: true }),
      (err) => err.name === 'RegoError'
        && err.code === 'eval_type_error'
        && err.message === `array.flatten: operand 1 must be array but got ${got}`,
    );
  }
  // Set operand passed dynamically via a partial set rule.
  const setMod = ['package test\ns contains 1\np := array.flatten(s)\nq := array.reverse(s)'];
  assert.throws(
    () => run(setMod, 'x := data.test.p', { strict: true }),
    (err) => err.name === 'RegoError' && err.code === 'rego_type_error',
  );
  // Set operand passed dynamically via a heterogeneous array indexed by input.
  const dynSet = [
    'package test\nvals := [[1], {1, 2}]\np := array.flatten(vals[input.i])\nq := array.reverse(vals[input.i])',
  ];
  assert.equal(run(dynSet, 'x := data.test.p', { input: '{"i":1}', strict: false }), '[]');
  assert.throws(
    () => run(dynSet, 'x := data.test.p', { input: '{"i":1}', strict: true }),
    (err) => err.name === 'RegoError'
      && err.code === 'eval_type_error'
      && err.message === 'array.flatten: operand 1 must be array but got set',
  );
  assert.throws(
    () => run(dynSet, 'x := data.test.q', { input: '{"i":1}', strict: true }),
    (err) => err.name === 'RegoError'
      && err.code === 'eval_type_error'
      && err.message === 'array.reverse: operand 1 must be array but got set',
  );
});
