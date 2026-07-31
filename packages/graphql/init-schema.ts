import { Op } from '#/db'
import type {
  Association,
  AssociationTypes,
  BelongsTo,
  BelongsToMany,
  HasMany,
  HasOne,
} from '#/db/associations'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import type { GraphqlSchemaBuilder } from '#/graphql'
import { getFilterFields, getFilterName } from '#/graphql/get-filter-fields'
import { getOrderByName } from '#/graphql/get-order-by-fields'
import { jmWhereSearch } from '#/graphql/init-schema-search'
import type { InitSchemaConfig } from '#/graphql/parse-fields'
import { parseFields } from '#/graphql/parse-fields'

export type InitSchema = InitSchemaConfig

export const initSchema = <T>(
  sb: GraphqlSchemaBuilder<T>,
  m: Model,
  c?: InitSchema,
) => {
  const db = m.sequelize
  const def = sb
    .addSchema('type', m.name)
    .def(parseFields(m, c))
    .jm({
      sqlTable: db.q(m.name),
      uniqueKey:
        m.primaryKeyAttributes.length > 1
          ? (m.primaryKeyAttributes as string[])
          : m.primaryKeyAttributes[0],
    })
  const filterName = getFilterName(m)
  sb.addSchema('input', filterName).def(getFilterFields(m))
  if (m.sequelize.$options.ignoreAllAssociations === true) {
    return def
  }
  Object.entries(m.$associations).forEach(e => {
    const [type, arr] = e as [AssociationTypes, Association[]]
    arr.forEach(a => {
      if (type === 'belongsTo' || type === 'hasOne') {
        addRelationBelongsToOrHasOne(type, sb, m, a as any)
      }
      if (type === 'hasMany') {
        addRelationHasMany(sb, m, a as any)
      }
      if (type === 'belongsToMany') {
        addRelationBelongsToMany(sb, m, a as any)
      }
    })
  })
  return def
}

const addRelationBelongsToOrHasOne = <T>(
  type: string,
  sb: GraphqlSchemaBuilder<T>,
  m: Model,
  a: BelongsTo | HasOne,
) => {
  const db = m.sequelize
  const nil = `${a.allowNull ? '' : '!'}`
  // TODO
  // always allow null since we dont have delete on cascade
  void nil
  sb.addSchema('type', m.name)
    .def({
      [`${a.as}`]: `${a.to.name}`,
    })
    .jm({
      sqlTable: db.q(m.name),
      fields: {
        [a.as]: {
          sqlJoin: (parentTbl, childTbl) =>
            belongsToOrHasOneAs(type, sb, db, a, parentTbl, childTbl),
        },
      },
    })
}
const belongsToOrHasOneAs = <T>(
  type: string,
  sb: GraphqlSchemaBuilder<T>,
  db: Db,
  a: BelongsTo | HasOne,
  parentTbl: string,
  childTbl: string,
) => {
  const parentId = type === 'hasOne' ? 'id' : a.foreignKey
  const childId = type === 'hasOne' ? a.foreignKey : 'id'
  return db.rawSqlWhere(parentTbl, {
    [parentId]: {
      [Op.eq]: db.qLiteral(childTbl, childId),
    },
  })
}

const addRelationHasMany = <T>(
  sb: GraphqlSchemaBuilder<T>,
  m: Model,
  a: HasMany,
) => {
  const db = m.sequelize
  const filterName = getFilterName(a.to)
  const orderByName = getOrderByName(a.to)
  sb.addSchema('type', m.name)
    .def({
      [`${a.as}(filter: ${filterName}, order: [${orderByName}!], page: Pagination)`]: `[${a.to.name}!]!`,
    })
    .jm({
      fields: {
        [a.as]: {
          sqlDeps: ['id'],
          ignoreTable: true,
          where: jmWhereSearch(sb, m),
        },
      },
    })
  sb.resolver(
    `${m.name}.${a.as}`,
    (parent: any, args: any, ctx: any, info: any) =>
      sb.jm(info, {
        customResolver: true,
        where: {
          [a.foreignKey]: parent.id,
        },
      }),
  )
  sb.addSchema('type', m.name)
    .def({
      [`${a.as}Count(filter: ${filterName})`]: 'Int!',
    })
    .jm({
      fields: {
        [`${a.as}Count`]: {
          sqlExpr: (parentTbl, args) =>
            hasManyCount(sb, db, a, parentTbl, args),
        },
      },
    })
}
const hasManyCount = <T>(
  sb: GraphqlSchemaBuilder<T>,
  db: Db,
  a: HasMany,
  parentTbl: string,
  args: any,
) => {
  const w = db.rawSqlWhere(parentTbl, sb.parseFilter(a.to, args.filter))
  const and = w !== 'TRUE' ? db.sql`AND ${w}` : ''
  return db.sql`(
    SELECT COUNT(*) FROM ${db.q(a.to.name)}
    WHERE ${db.q(a.to.name, a.foreignKey)} = ${db.q(parentTbl, 'id')}
    ${and}
  )`
}

const addRelationBelongsToMany = <T>(
  sb: GraphqlSchemaBuilder<T>,
  m: Model,
  a: BelongsToMany,
) => {
  const db = m.sequelize
  const filterName = getFilterName(a.to)
  const orderByName = getOrderByName(a.to)
  sb.addSchema('type', m.name)
    .def({
      [`${a.as}(filter: ${filterName}, order: [${orderByName}!], page: Pagination)`]: `[${a.to.name}!]!`,
    })
    .jm({
      fields: {
        [a.as]: {
          sqlDeps: ['id'],
          ignoreTable: true,
          where: jmWhereSearch(sb, m),
        },
      },
    })
  sb.resolver(
    `${m.name}.${a.as}`,
    (parent: any, args: any, ctx: any, info: any) =>
      sb.jm(info, {
        customResolver: true,
        where: {
          id: {
            [Op.in]: db.rawSqlSelectLiteral(`${a.through.name}.${a.otherKey}`, {
              [a.foreignKey]: parent.id,
            }),
          },
        },
      }),
  )
  sb.addSchema('type', m.name)
    .def({
      [`${a.as}Count(filter: ${filterName})`]: 'Int!',
    })
    .jm({
      fields: {
        [`${a.as}Count`]: {
          sqlExpr: (parentTbl, args) =>
            belongsToManyCount(sb, db, a, parentTbl, args),
        },
      },
    })
}
const belongsToManyCount = <T>(
  sb: GraphqlSchemaBuilder<T>,
  db: Db,
  a: BelongsToMany,
  parentTbl: string,
  args: any,
) => {
  const w = db.rawSqlWhere(parentTbl, sb.parseFilter(a.to, args.filter))
  const and =
    w !== 'TRUE'
      ? db.sql`AND ${db.q(a.otherKey)} IN (
        SELECT ${db.q(a.to.name, 'id')} FROM ${db.q(a.to.name)}
        WHERE ${w}
      )`
      : ''
  return db.sql`(
    SELECT COUNT(*) FROM ${db.q(a.through.name)}
    WHERE ${db.q(a.through.name, a.foreignKey)} = ${db.q(parentTbl, 'id')}
    ${and}
  )`
}
