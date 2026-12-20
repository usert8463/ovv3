import { Sequelize } from "sequelize";
import config from "../../config.js";

const url = config.DATABASE;
const local = url && /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
const sslOn = process.env.DB_SSL ? !/^(0|false|non)$/i.test(process.env.DB_SSL) : !local;

/**
 * UNE seule connexion partagée par toutes les tables (l'ancienne version en créait ~20,
 * chacune avec son pool). Postgres si DATABASE est défini, sinon SQLite local.
 */
export const sequelize = url
  ? new Sequelize(url, {
      dialect: "postgres",
      logging: false,
      pool: { max: 8, min: 0, idle: 10000, acquire: 30000 },
      dialectOptions: sslOn ? { ssl: { require: true, rejectUnauthorized: false } } : {}
    })
  : new Sequelize({
      dialect: "sqlite",
      storage: process.env.SQLITE_FILE || "./database.db",
      logging: false
    });

export const isSqlite = !url;
