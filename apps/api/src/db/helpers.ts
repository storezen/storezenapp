import { pool } from "./index";

function toSnake(str: string): string {
  return str.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

function val(v: unknown): unknown {
  if (v === undefined) return null;
  if (v !== null && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v)) return JSON.stringify(v);
  if (Array.isArray(v)) return JSON.stringify(v);
  return v;
}

export async function insert(
  table: string,
  data: Record<string, unknown>,
) {
  const keys = Object.keys(data);
  const cols = keys.map((k) => `"${toSnake(k)}"`);
  const params = keys.map((_, i) => `$${i + 1}`);
  const values = keys.map((k) => val(data[k]));
  const { rows } = await pool.query(
    `INSERT INTO "${table}" (${cols.join(", ")}) VALUES (${params.join(", ")}) RETURNING *`,
    values,
  );
  return rows[0] ?? null;
}

export async function update(
  table: string,
  data: Record<string, unknown>,
  whereCol: string,
  whereVal: unknown,
) {
  const keys = Object.keys(data);
  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 0;
  for (const k of keys) {
    const v = data[k];
    if (v === undefined) continue;
    sets.push(`"${toSnake(k)}" = $${++i}`);
    values.push(val(v));
  }
  if (!sets.length) return null;
  values.push(whereVal);
  const { rows } = await pool.query(
    `UPDATE "${table}" SET ${sets.join(", ")} WHERE "${whereCol}" = $${i + 1} RETURNING *`,
    values,
  );
  return rows[0] ?? null;
}

export async function del(
  table: string,
  whereCol: string,
  whereVal: unknown,
) {
  const { rows } = await pool.query(
    `DELETE FROM "${table}" WHERE "${whereCol}" = $1 RETURNING *`,
    [whereVal],
  );
  return rows[0] ?? null;
}

export async function delMany(
  table: string,
  whereCol: string,
  whereVals: unknown[],
) {
  if (!whereVals.length) return [];
  const params = whereVals.map((_, i) => `$${i + 1}`).join(", ");
  const { rows } = await pool.query(
    `DELETE FROM "${table}" WHERE "${whereCol}" IN (${params}) RETURNING *`,
    whereVals,
  );
  return rows;
}

export async function insertMany(
  table: string,
  dataArr: Record<string, unknown>[],
) {
  if (!dataArr.length) return [];
  const keys = Object.keys(dataArr[0]!);
  const cols = keys.map((k) => `"${toSnake(k)}"`);
  const rows: unknown[][] = [];
  const flat: unknown[] = [];
  let idx = 0;
  for (const d of dataArr) {
    const row: unknown[] = [];
    for (const k of keys) {
      const v = val(d[k]);
      row.push(v);
      flat.push(v);
    }
    rows.push(row);
    idx++;
  }
  const rowParams = dataArr.map((_, ri) => {
    return `(${keys.map((_, ci) => `$${ri * keys.length + ci + 1}`).join(", ")})`;
  });
  const { rows: result } = await pool.query(
    `INSERT INTO "${table}" (${cols.join(", ")}) VALUES ${rowParams.join(", ")} RETURNING *`,
    flat,
  );
  return result;
}
