export function validSettings(values) {
  return Array.isArray(values) && values.length === 3
    && [0,1,2].every(i => Number.isInteger(values[i]) && values[i] >= 0 && values[i] <= 2);
}
