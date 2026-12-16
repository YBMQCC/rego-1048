// L048-array-reverse-flatten: array.reverse, array.flatten. Its row is in DESIGN.md "Leaves".
//
// OPA's v1/topdown/array.go:
// - builtinArrayReverse: checks operand 1 is an array, returns a new array with elements in reverse order.
// - builtinArrayFlatten: checks operand 1 is an array, flattens one level of nested arrays (only arrays are
//   expanded; sets, objects and scalars stay intact, and arrays nested deeper than one level remain arrays).

import { operandOf } from '../core/operands.js';
import { defineBuiltin } from '../core/registry.js';
import { arrayOf, isArray } from '../core/value.js';

function arrayReverse([value], { name }) {
  const arr = operandOf(name, 1, value, 'array');
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i += 1) {
    out[i] = arr[arr.length - 1 - i];
  }
  return arrayOf(out);
}

function arrayFlatten([value], { name }) {
  const arr = operandOf(name, 1, value, 'array');
  const out = [];
  for (const item of arr) {
    if (isArray(item)) {
      for (const sub of item) out.push(sub);
    } else {
      out.push(item);
    }
  }
  return arrayOf(out);
}

defineBuiltin('array.reverse', { fn: arrayReverse });
defineBuiltin('array.flatten', { fn: arrayFlatten });
