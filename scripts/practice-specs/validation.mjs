// JSON-only fixtures: parsing and transformation contracts keep edge policies explicit.
export const validation = [
  {
    key: 'query-pair-parser', title: 'Query Pair Parsing', group: 'Validation and serialization',
    policy: c => ({ limit: c.a, keyLength: c.b + 2, duplicate: c.flag ? 'last' : 'first' }),
    contract: p => 'Input is a query-component string, optionally beginning with ?. Split on &, split each pair at its FIRST =, and treat a missing = as an empty value. Decode percent escapes and + as spaces in both parts. Skip malformed escapes, empty keys, and decoded keys longer than ' + p.keyLength + ' UTF-16 units. Return an array of { key, value } for at most ' + p.limit + ' distinct keys, ordered by first appearance. Duplicate keys keep the ' + p.duplicate + ' value, even after the distinct-key limit has been reached.',
    explain: 'Separate structural splitting from decoding: an encoded ampersand is part of a value, not another pair. A duplicate policy and a distinct-key limit solve different problems. Find an existing key before checking capacity so that a later replacement is still possible when the result is full.',
    invariant: 'A percent-encoded delimiter never creates an additional pair.',
    wrong: ['Decode the entire query before splitting on ampersands.', 'A duplicate key always consumes another result slot.', 'An equals sign inside a value starts another pair.'],
    run: (text, p) => {
      const out = [];
      for (const pair of text.replace(/^\?/, '').split('&')) {
        const at = pair.indexOf('=');
        let key, value;
        try {
          key = decodeURIComponent((at < 0 ? pair : pair.slice(0, at)).replace(/\+/g, ' '));
          value = decodeURIComponent((at < 0 ? '' : pair.slice(at + 1)).replace(/\+/g, ' '));
        } catch { continue; }
        if (!key || key.length > p.keyLength) continue;
        const existing = out.find(item => item.key === key);
        if (existing) { if (p.duplicate === 'last') existing.value = value; }
        else if (out.length < p.limit) out.push({ key, value });
      }
      return out;
    },
    anchor: p => ({ input: 'x=1&x=2&y=3', expected: [{ key: 'x', value: p.duplicate === 'last' ? '2' : '1' }, { key: 'y', value: '3' }] }),
    cases: p => ['', '?x=', 'x=a%26b&y=a=b', 'bad=%ZZ&x=hello+world', 'x&=skip&' + 'z'.repeat(p.keyLength + 1) + '=long', Array.from({ length: p.limit + 2 }, (_, i) => 'k' + i + '=' + i).join('&') + '&k0=updated', '__proto__=safe&x=%2B'],
  },
  {
    key: 'simple-delimited-rows', title: 'Simple Delimited Rows', group: 'Validation and serialization',
    policy: c => ({ delimiter: c.flag ? ',' : '|', columns: c.a, rows: c.b }),
    contract: p => 'Input is text containing simple rows separated by LF or CRLF, with cells separated by ' + JSON.stringify(p.delimiter) + '. This format has NO quoting or escaping rules: quote characters are ordinary cell text. Ignore whitespace-only rows and trim each cell. Return at most the first ' + p.rows + ' nonblank rows, each containing exactly ' + p.columns + ' strings. Truncate extra cells and pad missing cells with empty strings.',
    explain: 'Line handling, blank-row removal, cell splitting, and rectangular shaping are separate stages. Apply the row limit after removing blank rows. Empty cells between two delimiters still count as cells, while a wholly blank line does not produce a row.',
    invariant: 'Every returned row has exactly the configured column count.',
    wrong: ['Blank rows consume the nonblank-row limit.', 'Consecutive delimiters collapse into one cell.', 'A quote character activates full CSV quoting rules.'],
    run: (text, p) => text.split(/\r?\n/).filter(line => line.trim() !== '').slice(0, p.rows).map(line => {
      const cells = line.split(p.delimiter).map(cell => cell.trim()).slice(0, p.columns);
      while (cells.length < p.columns) cells.push('');
      return cells;
    }),
    anchor: p => ({ input: ' one ' + p.delimiter + ' two ', expected: [['one', 'two', ...Array(p.columns - 2).fill('')]] }),
    cases: p => ['', '\n \r\n', 'a\nb\nc', ' x ' + p.delimiter + p.delimiter + ' y \r\n z ', Array.from({ length: p.columns + 2 }, (_, i) => String(i)).join(p.delimiter), Array.from({ length: p.rows + 2 }, (_, i) => 'row' + i).join('\n'), '"a' + p.delimiter + 'b"'],
  },
  {
    key: 'record-schema-report', title: 'Record Schema Reports', group: 'Validation and serialization',
    policy: c => ({ maxName: c.a, minAge: c.b, maxAge: c.b + c.a, requireActive: c.flag }),
    contract: p => 'Input is an array of JSON values. A valid record is a non-null, non-array object with its own name and age fields. name must be a string whose trimmed length is between 1 and ' + p.maxName + ' inclusive; age must be an integer in [' + p.minAge + ', ' + p.maxAge + ']. ' + (p.requireActive ? 'It must also have its own active field equal to true.' : 'The active field is ignored.') + ' Extra fields are ignored. Return { valid, rejected } containing zero-based input indices in original order. Do not coerce strings to numbers.',
    explain: 'Validate the outer shape before inspecting fields. Type checks and range checks answer different questions: a numeric-looking string still fails an integer contract. Returning indices preserves the original records and makes each failure traceable without changing the source data.',
    invariant: 'Every input index appears in exactly one of the two result arrays.',
    wrong: ['A numeric-looking age string always passes an integer check.', 'An array is automatically a valid record object.', 'Whitespace-only names count as nonempty names.'],
    run: (xs, p) => {
      const out = { valid: [], rejected: [] };
      xs.forEach((x, index) => {
        const own = key => Object.prototype.hasOwnProperty.call(x, key);
        const good = x !== null && typeof x === 'object' && !Array.isArray(x) &&
          own('name') && typeof x.name === 'string' && x.name.trim().length > 0 && x.name.trim().length <= p.maxName &&
          own('age') && Number.isInteger(x.age) && x.age >= p.minAge && x.age <= p.maxAge &&
          (!p.requireActive || own('active') && x.active === true);
        out[good ? 'valid' : 'rejected'].push(index);
      });
      return out;
    },
    anchor: p => ({ input: [{ name: 'A', age: p.minAge, active: true }, { name: '', age: p.minAge }], expected: { valid: [0], rejected: [1] } }),
    cases: p => [[], [null, 3, 'x', []], [{ name: ' A ', age: p.maxAge, active: true }], [{ name: 'A', age: String(p.minAge), active: true }], [{ name: 'A'.repeat(p.maxName + 1), age: p.minAge, active: true }], [{ name: 'A', age: p.minAge - 1 }, { name: 'B', age: p.maxAge + 1 }, { name: 'C', age: p.minAge + 0.5 }], [{ name: 'A', age: p.minAge, active: false }, { name: 'A', age: p.minAge, extra: 1 }]],
  },
  {
    key: 'own-field-projection', title: 'Own-Field Projection', group: 'Validation and serialization',
    policy: c => ({ valueKey: 'value' + c.a, labelKey: 'label' + c.b, fill: c.flag, fallback: c.b }),
    contract: p => 'Input is an array of JSON objects. For each object return a new object containing only its own id, ' + p.valueKey + ', and ' + p.labelKey + ' fields, in that order. ' + (p.fill ? 'For any missing field insert the numeric fallback ' + p.fallback + '.' : 'Omit a missing field.') + ' Preserve present null, false, zero, and empty-string values exactly. Never copy inherited fields.',
    explain: 'Projection selects fields by name; it does not filter by truthiness. An own-property check distinguishes a missing value from an explicitly stored null or zero. Building a fresh object prevents a view operation from deleting information in the source.',
    invariant: 'A present false, zero, empty string, or null is preserved rather than replaced by a fallback.',
    wrong: ['Falsy values should always be treated as missing.', 'Projection should delete unselected source fields in place.', 'Inherited properties count as explicitly stored fields.'],
    run: (xs, p) => xs.map(x => Object.fromEntries(['id', p.valueKey, p.labelKey].flatMap(key =>
      Object.prototype.hasOwnProperty.call(x, key) ? [[key, x[key]]] : p.fill ? [[key, p.fallback]] : []))),
    anchor: p => ({ input: [{ id: 1, [p.valueKey]: null, [p.labelKey]: 'yes', extra: true }], expected: [{ id: 1, [p.valueKey]: null, [p.labelKey]: 'yes' }] }),
    cases: p => [[], [{}], [{ id: 0, [p.valueKey]: false, [p.labelKey]: '' }], [{ id: 2 }, { [p.valueKey]: 3 }], [{ id: null, extra: 9 }], [JSON.parse('{"__proto__":{"id":99},"other":1}')]],
  },
  {
    key: 'key-alias-migration', title: 'Key Alias Migration', group: 'Validation and serialization',
    policy: c => ({ source: 'old' + c.a, target: 'new' + c.b, preferAlias: c.flag }),
    contract: p => 'Input is a JSON object. Return a new object that renames its own ' + p.source + ' field to ' + p.target + ', removing the old field. If both exist, keep ' + (p.preferAlias ? 'the old field value under the new name' : 'the existing new field value') + '. If the old field is absent, preserve the input fields. Copy all unrelated own fields, including special names such as __proto__, as ordinary data properties.',
    explain: 'A rename policy needs an explicit collision rule. Checking presence instead of truthiness preserves null and false values. Object.fromEntries can create an own __proto__ data field without invoking the legacy prototype setter used by ordinary assignment.',
    invariant: 'The old key is absent from the result whenever it appeared in the input.',
    wrong: ['A null old-field value means the field is absent.', 'A collision may silently discard both values.', 'Unrelated fields should be removed during a rename.'],
    run: (x, p) => {
      const sourcePresent = Object.prototype.hasOwnProperty.call(x, p.source);
      const targetPresent = Object.prototype.hasOwnProperty.call(x, p.target);
      const entries = Object.entries(x).filter(([key]) => key !== p.source && !(sourcePresent && p.preferAlias && key === p.target));
      if (sourcePresent && (!targetPresent || p.preferAlias)) entries.push([p.target, x[p.source]]);
      return Object.fromEntries(entries);
    },
    anchor: p => ({ input: { [p.source]: 'renamed', keep: 1 }, expected: { keep: 1, [p.target]: 'renamed' } }),
    cases: p => [{}, { [p.source]: null }, { [p.target]: false }, { [p.source]: 0, [p.target]: 7 }, { [p.source]: false, [p.target]: null, keep: 'x' }, { ...JSON.parse('{"__proto__":{"polluted":true}}'), [p.source]: 'safe' }],
  },
  {
    key: 'safe-dotted-lookup', title: 'Safe Dotted Lookup', group: 'Validation and serialization',
    policy: c => ({ maxDepth: c.a, fallback: c.b, arrays: c.flag }),
    contract: p => 'Input is { data, path }, where data is a JSON value and path is a dot-separated string. Follow at most ' + p.maxDepth + ' nonempty segments through OWN properties only. Reject __proto__, constructor, and prototype at any segment. ' + (p.arrays ? 'Array traversal is allowed only with canonical nonnegative integer indices (0 or a nonzero digit followed by digits).' : 'Array traversal is forbidden.') + ' An empty path, excessive depth, invalid segment, missing property, or scalar encountered before the end returns ' + p.fallback + '. Return any successfully reached value, including null or false, unchanged.',
    explain: 'Property lookup needs both a traversal guard and a presence check. A falsy final value can be a valid result, while a null intermediate value cannot be traversed. Rejecting dangerous names and inherited properties keeps the path restricted to the supplied JSON structure.',
    invariant: 'A successful lookup of zero, false, or null never uses the fallback.',
    wrong: ['A falsy result must be replaced by the fallback.', 'Inherited properties are always valid traversal steps.', 'Empty path segments can be silently skipped.'],
    run: (input, p) => {
      const parts = input.path.split('.');
      if (!input.path || parts.length > p.maxDepth) return p.fallback;
      let current = input.data;
      for (const key of parts) {
        if (!key || ['__proto__', 'constructor', 'prototype'].includes(key) || current === null || typeof current !== 'object') return p.fallback;
        if (Array.isArray(current) && (!p.arrays || !/^(0|[1-9]\d*)$/.test(key))) return p.fallback;
        if (!Object.prototype.hasOwnProperty.call(current, key)) return p.fallback;
        current = current[key];
      }
      return current;
    },
    anchor: () => ({ input: { data: { a: { b: 0 } }, path: 'a.b' }, expected: 0 }),
    cases: p => [{ data: {}, path: '' }, { data: { a: null }, path: 'a' }, { data: { a: null }, path: 'a.b' }, { data: { a: [false, 2] }, path: 'a.0' }, { data: { a: [1] }, path: 'a.00' }, { data: { constructor: { x: 3 } }, path: 'constructor.x' }, { data: { a: { b: 1 } }, path: 'a..b' }, { data: {}, path: Array(p.maxDepth + 1).fill('x').join('.') }, { data: { a: false }, path: 'a' }],
  },
  {
    key: 'bounded-json-merge', title: 'Bounded Recursive JSON Merge', group: 'Validation and serialization',
    policy: c => ({ arrays: c.flag ? 'concat' : 'replace', arrayLimit: c.a, depth: c.b }),
    contract: p => 'Input is { base, patch }, two JSON values. Merge at root depth 0. At depth ' + p.depth + ' or deeper, replace with a deep copy of patch without further rules. At shallower depths, two non-null non-array objects merge their own keys recursively; keys absent from patch keep a deep copy of base. If patch is an array, ' + (p.arrays === 'concat' ? 'concatenate base then patch when base is also an array, otherwise use patch' : 'use patch regardless of base') + ', retaining only the first ' + p.arrayLimit + ' elements. All other combinations replace base with a deep copy of patch. Object or array contents copied without a paired recursive merge are preserved as supplied.',
    explain: 'Recursive merge is a policy, not a single universal operation. Distinguish paired objects, arrays, scalar replacement, and the depth stop. Recursing only where both sides are objects avoids inventing a merge for incompatible shapes. Build own data properties so special JSON keys remain data.',
    invariant: 'A key missing from the patch retains its original value through a deep copy.',
    wrong: ['Arrays must always merge by numeric index.', 'A scalar patch can never replace an object.', 'The depth limit still recursively merges every descendant.'],
    run: (input, p) => {
      const copy = x => JSON.parse(JSON.stringify(x));
      const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
      const merge = (base, patch, depth) => {
        if (depth >= p.depth) return copy(patch);
        if (object(base) && object(patch)) {
          const keys = [...new Set([...Object.keys(base), ...Object.keys(patch)])];
          return Object.fromEntries(keys.map(key => [key, Object.prototype.hasOwnProperty.call(patch, key) ? merge(base[key], patch[key], depth + 1) : copy(base[key])]));
        }
        if (Array.isArray(patch)) return copy((p.arrays === 'concat' && Array.isArray(base) ? [...base, ...patch] : patch).slice(0, p.arrayLimit));
        return copy(patch);
      };
      return merge(input.base, input.patch, 0);
    },
    anchor: p => ({ input: { base: { keep: 1, nested: { left: 2 } }, patch: { added: 3, nested: { right: 4 } } }, expected: { keep: 1, nested: p.depth === 1 ? { right: 4 } : { left: 2, right: 4 }, added: 3 } }),
    cases: p => [{ base: {}, patch: {} }, { base: { x: 1 }, patch: null }, { base: [1, 2], patch: [3, 4, 5] }, { base: 1, patch: { nested: [1, 2, 3] } }, { base: { x: [1] }, patch: { x: Array(p.arrayLimit + 2).fill(9) } }, { base: { a: { b: { keep: 1 } } }, patch: { a: { b: { next: 2 } } } }, { base: JSON.parse('{"__proto__":{"old":1}}'), patch: JSON.parse('{"__proto__":{"next":2}}') }],
  },
  {
    key: 'scored-tree-pruning', title: 'Scored Tree Pruning', group: 'Validation and serialization',
    policy: c => ({ minimum: c.a, depth: c.b, keepAncestors: c.flag }),
    contract: p => 'Input is null or an acyclic tree of { id, score, children } nodes; children is always an array. A node qualifies when score >= ' + p.minimum + '. Root depth is 0; nodes at depth ' + p.depth + ' retain no children. ' + (p.keepAncestors ? 'Keep a node when it qualifies OR has a retained descendant, preserving the path to that descendant.' : 'Reject an unqualified node together with its entire subtree, even if a descendant would qualify.') + ' Return null if the root is removed; otherwise return new nodes with only id, score, and the pruned children, preserving sibling order.',
    explain: 'Pruning differs from flattening because surviving descendants may need their ancestors to preserve a path. Decide whether an unqualified node is rejected immediately or after visiting its children. A depth cap also needs a precise boundary: the boundary node can survive while its children are omitted.',
    invariant: 'Sibling order is preserved among retained children.',
    wrong: ['Surviving siblings must be sorted by score.', 'The depth limit always removes the boundary node itself.', 'A removed child should be replaced with a null placeholder.'],
    run: (root, p) => {
      const prune = (node, depth) => {
        if (node === null || !p.keepAncestors && node.score < p.minimum) return null;
        const children = depth < p.depth ? node.children.map(child => prune(child, depth + 1)).filter(child => child !== null) : [];
        return node.score >= p.minimum || children.length ? { id: node.id, score: node.score, children } : null;
      };
      return prune(root, 0);
    },
    anchor: p => ({ input: { id: 'root', score: p.minimum, children: [{ id: 'low', score: p.minimum - 1, children: [] }, { id: 'high', score: p.minimum + 1, children: [] }] }, expected: { id: 'root', score: p.minimum, children: [{ id: 'high', score: p.minimum + 1, children: [] }] } }),
    cases: p => {
      let deep = { id: 'tip', score: p.minimum + 1, children: [] };
      for (let i = 0; i < p.depth + 1; i++) deep = { id: 'level' + i, score: p.minimum, children: [deep] };
      return [null, { id: 'low', score: p.minimum - 1, children: [] }, { id: 'equal', score: p.minimum, children: [] }, { id: 'parent', score: 0, children: [{ id: 'high', score: p.minimum + 1, children: [] }] }, { id: 'root', score: p.minimum, children: [{ id: 'z', score: p.minimum + 2, children: [] }, { id: 'a', score: p.minimum + 1, children: [] }] }, deep];
    },
  },
  {
    key: 'preorder-tree-report', title: 'Preorder Tree Reports', group: 'Validation and serialization',
    policy: c => ({ minDepth: c.b - 1, maxDepth: c.a + c.b, scores: c.flag }),
    contract: p => 'Input is an array of acyclic tree roots with { id, score, children }; children is always an array. Traverse each root before its children and preserve root and sibling order. Root depth is 0. Return one record for every visited node whose depth is in [' + p.minDepth + ', ' + p.maxDepth + '] inclusive. Each record has id and depth' + (p.scores ? ', plus score copied from the node.' : ' only; omit score.') + ' Traverse through shallower nodes to reach eligible descendants, but never emit or descend beyond the maximum depth. Repeated IDs remain separate occurrences.',
    explain: 'Preorder traversal emits a node before recursively visiting its children. A minimum display depth must not stop traversal, or eligible descendants become unreachable. Keep depth as a recursion argument, and preserve duplicate IDs because this is an occurrence report, not a set.',
    invariant: 'Every retained parent precedes its retained descendants.',
    wrong: ['Children are emitted before parents in preorder.', 'A node below the minimum display depth blocks all descendants.', 'Repeated IDs must be deduplicated.'],
    run: (roots, p) => {
      const out = [];
      const visit = (node, depth) => {
        if (depth > p.maxDepth) return;
        if (depth >= p.minDepth) out.push(p.scores ? { id: node.id, depth, score: node.score } : { id: node.id, depth });
        if (depth < p.maxDepth) for (const child of node.children) visit(child, depth + 1);
      };
      for (const root of roots) visit(root, 0);
      return out;
    },
    anchor: p => {
      let root = { id: 'leaf', score: 9, children: [] };
      for (let i = p.minDepth - 1; i >= 0; i--) root = { id: 'branch' + i, score: 1, children: [root] };
      return { input: [root], expected: [p.scores ? { id: 'leaf', depth: p.minDepth, score: 9 } : { id: 'leaf', depth: p.minDepth }] };
    },
    cases: p => {
      let chain = { id: 'end', score: -1, children: [] };
      for (let i = p.maxDepth; i >= 0; i--) chain = { id: 'depth' + i, score: i, children: [chain] };
      let branch = { id: 'parent', score: 2, children: [{ id: 'same', score: 3, children: [] }, { id: 'same', score: 4, children: [] }] };
      for (let i = p.minDepth - 1; i >= 0; i--) branch = { id: 'above' + i, score: 0, children: [branch] };
      return [[], [{ id: 'only', score: 0, children: [] }], [chain], [branch], [branch, branch], [{ id: 'a', score: 1, children: [] }, { id: 'b', score: 2, children: [] }]];
    },
  },
  {
    key: 'rolling-integer-checksum', title: 'Rolling Integer Checksums', group: 'Validation and serialization',
    policy: c => ({ multiplier: c.a, modulus: 97 + c.b, seed: c.flag ? 1 : 0 }),
    contract: p => 'Input is an array of at most 100 integers with absolute value <= 1,000,000. Start checksum at ' + p.seed + '. For each integer in order, multiply the current checksum by ' + p.multiplier + ', add the integer, and normalize modulo ' + p.modulus + ' into [0, ' + (p.modulus - 1) + ']. Return the final integer. Empty input returns the seed. This is a small deterministic checksum; different inputs can collide.',
    explain: 'A rolling checksum carries state forward, making element order significant. JavaScript remainder can be negative, so add the modulus and take remainder again to normalize. Reducing after each step keeps intermediate values bounded and makes the empty-input behavior explicit.',
    invariant: 'The result is always a nonnegative integer strictly smaller than the modulus.',
    wrong: ['JavaScript remainder is always nonnegative.', 'Every different input must produce a unique checksum.', 'Reordering inputs can never change a rolling checksum.'],
    run: (xs, p) => xs.reduce((sum, value) => ((sum * p.multiplier + value) % p.modulus + p.modulus) % p.modulus, p.seed),
    anchor: p => ({ input: [1, 2], expected: ((p.seed * p.multiplier + 1) * p.multiplier + 2) % p.modulus }),
    cases: (p, c) => [[], [0], [p.modulus], [-1], [-p.modulus - 1], [1, 2], [2, 1], c.values, [1000000, -1000000]],
  },
];
