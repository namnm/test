# Simple CRUD

<!-- START doctoc -->

- [Setup and running:](#setup-and-running)
- [Highlights](#highlights)

<!-- END doctoc -->

### Setup and running:

```sh
cd /repo/problem5
pnpm i
node .
```

Then open http://localhost:4000/api/altair in browser to see the schema and test CRUD live.

### Highlights

- Rich filtering generated straight from the Sequelize model: equality, `_ne`, `_in`/`_notIn`, comparisons (`_gt`/`_gte`/`_lt`/`_lte`), string ops (`_like`/`_startsWith`/`_endsWith`/`_substring`), `AND`/`OR`/`NOT` combinators, and association / nested-association filters (`_some`/`_none`) that follow `belongsTo`/`hasMany`/`belongsToMany` relations.
- Short, concise API: one `initSchema*` call per model wires full CRUD plus search/filter/order/pagination, no hand-written boilerplate resolvers for the common cases.
- This is a quick implementation I made for demo purpose using my past experience and boilerplate. I also built Rust equivalent of the same idea (association-aware GraphQL/DB codegen) [grand-line](https://github.com/namnm/grand-line), which has more features and more tests covered.
