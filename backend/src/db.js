"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDb = getDb;
exports.initDatabase = initDatabase;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const DB_PATH = path.join(__dirname, 'woundcare.db');
function getDb() {
    const db = new better_sqlite3_1.default(DB_PATH);
    db.pragma('foreign_keys = ON');
    return db;
}
function initDatabase() {
    const db = getDb();
    // Create tables
    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Administrador', 'Enfermeiro', 'Técnico', 'Assistente', 'Financeiro', 'Somente leitura')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      cpf TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      observations TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      contact TEXT,
      phone TEXT,
      email TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT,
      brand TEXT,
      manufacturer TEXT,
      supplier_id TEXT,
      internal_code TEXT,
      barcode TEXT,
      lot TEXT,
      anvisa_register TEXT,
      validity_date TEXT,
      unit TEXT NOT NULL,
      price_unit REAL NOT NULL,
      price_avg REAL,
      price_max REAL,
      price_min REAL,
      last_purchase_date TEXT,
      preferred_supplier_id TEXT,
      stock_qty REAL NOT NULL DEFAULT 0,
      stock_min REAL NOT NULL DEFAULT 0,
      stock_ideal REAL NOT NULL DEFAULT 0,
      avg_consumption REAL DEFAULT 0,
      monthly_consumption REAL DEFAULT 0,
      location TEXT,
      observations TEXT,
      link_ml TEXT,
      link_amazon TEXT,
      link_shopee TEXT,
      link_magalu TEXT,
      link_drogasil TEXT,
      link_sp TEXT,
      link_paguemenos TEXT,
      link_fernandes TEXT,
      link_cremer TEXT,
      link_polarfix TEXT,
      link_missner TEXT,
      link_vonder TEXT,
      link_medix TEXT,
      link_descarpack TEXT,
      link_google TEXT,
      specification TEXT,
      priority TEXT,
      cost_nature TEXT,
      product_found TEXT,
      ad_type TEXT,
      qty_per_package REAL,
      ad_price REAL,
      qty_estimated_12_atend REAL,
      packages_to_buy REAL,
      subtotal REAL,
      is_disposable TEXT,
      requires_sterilization TEXT,
      FOREIGN KEY(supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY(preferred_supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS procedures (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      avg_time REAL, -- in minutes
      price_min REAL,
      price_suggested REAL,
      price_premium REAL,
      observations TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS procedure_materials (
      procedure_id TEXT,
      material_id TEXT,
      quantity REAL NOT NULL,
      PRIMARY KEY (procedure_id, material_id),
      FOREIGN KEY(procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
      FOREIGN KEY(material_id) REFERENCES materials(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS stock_transactions (
      id TEXT PRIMARY KEY,
      material_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('Entrada', 'Saída', 'Perda', 'Troca', 'Vencimento', 'Doação', 'Ajuste', 'Inventário', 'Baixa automática')),
      quantity REAL NOT NULL,
      user_id TEXT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      patient_id TEXT,
      FOREIGN KEY(material_id) REFERENCES materials(id),
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY,
      supplier_id TEXT,
      status TEXT NOT NULL CHECK(status IN ('Planejado', 'Comprado', 'Cancelado')),
      total_cost REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT,
      FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      purchase_id TEXT,
      material_id TEXT,
      quantity REAL NOT NULL,
      price_paid REAL NOT NULL,
      PRIMARY KEY (purchase_id, material_id),
      FOREIGN KEY(purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
      FOREIGN KEY(material_id) REFERENCES materials(id)
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      material_id TEXT,
      type TEXT NOT NULL CHECK(type IN ('Vencido', 'Próximo do Vencimento', 'Sem Movimentação', 'Abaixo do Mínimo', 'Crítico', 'Aumento de Preço', 'Consumo Elevado', 'Em Falta')),
      message TEXT NOT NULL,
      status TEXT DEFAULT 'Ativo',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(material_id) REFERENCES materials(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cashflow (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('Receita', 'Despesa')),
      category TEXT NOT NULL, -- e.g., 'Atendimento', 'Compra de Material', 'Imposto', 'Comissão', 'Custos Fixos', 'Custos Variáveis'
      amount REAL NOT NULL,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      description TEXT,
      patient_id TEXT,
      user_id TEXT,
      FOREIGN KEY(patient_id) REFERENCES patients(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      details TEXT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS system_parameters (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
    console.log('Wound Care database initialized successfully.');
    db.close();
}
//# sourceMappingURL=db.js.map