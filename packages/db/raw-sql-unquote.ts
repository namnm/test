import { arrToMap } from '#/utils/arr-to-map'

const sqlUnquoteMap = arrToMap(["'", '`', '"'])

export const rawSqlUnquote = (name: string) =>
  name
    .split('.')
    .map(w =>
      sqlUnquoteMap[w.charAt(0)] && sqlUnquoteMap[w.charAt(w.length - 1)]
        ? w.substr(1, w.length - 2)
        : w,
    )
    .join('.')
