const { Pool } = require("pg");
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "dailycart",
  password: "Srushti",
  port: 5432,
});

module.exports = pool;