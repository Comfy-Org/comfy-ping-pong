// Small wire fixtures, including a sign-extended ten-byte int32.
function uint(n) {
  let v = BigInt.asUintN(64, BigInt(n));
  const a = [];
  while (v > 127n) { a.push(128 + Number(v & 127n)); v >>= 7n; }
  return [...a, Number(v)];
}
const int = (k, n) => [...uint(k * 8), ...uint(n)];
const bytes = (k, ...args) => {
  const a = args.flat();
  return [...uint(k * 8 + 2), ...uint(a.length), ...a];
};
const str = (k, s) => bytes(k, [...Buffer.from(s)]);
function float(k, n) {
  const b = Buffer.alloc(4);
  b.writeFloatLE(n);
  return [k * 8 + 5, ...b];
}
export { int, bytes, str, float };
export function packet(time, ...records) {
  const header = bytes(1, str(1, '2.0'), int(3, time));
  return Uint8Array.from([header, ...records.map(r => bytes(2, r))].flat());
}
