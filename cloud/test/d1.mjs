import {DatabaseSync} from 'node:sqlite';

export function testDatabase(filename = ':memory:') {
  const sql = new DatabaseSync(filename);
  sql.exec('PRAGMA foreign_keys = ON');
  class Statement {
    constructor(query) { this.query = query; this.args = []; }
    bind(...args) { this.args = args; return this; }
    async first() { return sql.prepare(this.query).get(...this.args) || null; }
    readRows() {
      const results = sql.prepare(this.query).all(...this.args);
      return {results, meta: {rows_read: results.length, rows_written: 0}};
    }
    writeRows() {
      const result = sql.prepare(this.query).run(...this.args);
      return {success: true, meta: {rows_read: 0, rows_written: +result.changes || 0}};
    }
    async all() { return this.readRows(); }
    async run() { return this.writeRows(); }
  }
  const DB = {
    prepare: query => new Statement(query),
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) {
          const readsRows = /^\s*SELECT\b|\bRETURNING\b/i.test(statement.query);
          results.push(readsRows ? statement.readRows() : statement.writeRows());
        }
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return {DB, sql};
}
