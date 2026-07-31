/** complexity O(1) */
export const sum_to_n_a = (n: number): number => {
  validate_n(n)
  return (n * (n + 1)) / 2
}

/** complexity O(n) */
export const sum_to_n_b = (n: number): number => {
  validate_n(n)
  let sum = 0
  for (let i = 1; i <= n; i++) {
    sum += i
  }
  return sum
}

/** complexity O(n) */
export const sum_to_n_c = (n: number): number => {
  validate_n(n)
  if (n <= 1) {
    return n
  }
  return n + sum_to_n_c(n - 1)
}

const validate_n = (n: number) => {
  if (n <= 0) {
    throw new Error('Must be greater than 0')
  }
  if (!Number.isInteger(n)) {
    throw new Error('Must be an integer')
  }
}
