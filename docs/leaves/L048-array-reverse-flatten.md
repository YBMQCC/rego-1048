# L048-array-reverse-flatten

Implements OPA v1.23.0 builtins `array.reverse` and `array.flatten` in `src/builtins/array-reverse-flatten.js`.

- `array.reverse(arr)`: validates operand 1 is an `array` via `operandOf`, then returns a new frozen array with elements in reverse order without mutating the input.
- `array.flatten(arr)`: validates operand 1 is an `array` via `operandOf`, then flattens one level of nested arrays (`isArray(item)`), preserving scalars, objects, sets, and arrays nested deeper than one level verbatim.
