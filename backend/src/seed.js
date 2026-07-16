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
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const bcrypt = __importStar(require("bcryptjs"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
async function seed() {
    console.log('Starting Seeding...');
    (0, db_1.initDatabase)();
    const db = (0, db_1.getDb)();
    // 1. Seed System Parameters
    const stmtParam = db.prepare('INSERT OR REPLACE INTO system_parameters (key, value) VALUES (?, ?)');
    stmtParam.run('atendimentos_por_mes', '12');
    stmtParam.run('percent_reinvestimento', '0.40');
    stmtParam.run('percent_lucro', '0.40');
    stmtParam.run('percent_despesas', '0.20');
    stmtParam.run('owner_name', 'Luiz Henrique de Lima Leal');
    stmtParam.run('owner_coren', 'COREN-RJ 975106-ENF');
    stmtParam.run('owner_phone', '(24) 99222-7277');
    stmtParam.run('owner_email', 'luizhenriquedelimaleal@gmail.com');
    // 2. Seed Users
    const passwordHash = await bcrypt.hash('123456', 10);
    const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, username, password, name, role)
    VALUES (?, ?, ?, ?, ?)
  `);
    insertUser.run('u1', 'admin', passwordHash, 'Luiz Henrique de Lima Leal', 'Administrador');
    insertUser.run('u2', 'nurse', passwordHash, 'Enfermeira Mariana', 'Enfermeiro');
    insertUser.run('u3', 'tech', passwordHash, 'Técnico João', 'Técnico');
    insertUser.run('u4', 'assistant', passwordHash, 'Assistente Ana', 'Assistente');
    insertUser.run('u5', 'finance', passwordHash, 'Financeiro Carlos', 'Financeiro');
    insertUser.run('u6', 'visitor', passwordHash, 'Visitante Bruno', 'Somente leitura');
    // 3. Seed Suppliers
    const insertSupplier = db.prepare(`
    INSERT OR IGNORE INTO suppliers (id, name, contact, phone, email)
    VALUES (?, ?, ?, ?, ?)
  `);
    const suppliers = [
        { id: 's_ml', name: 'Mercado Livre', contact: 'Suporte ML', phone: '0800', email: 'vendas@mercadolivre.com' },
        { id: 's_az', name: 'Amazon', contact: 'Suporte Amazon', phone: '0800', email: 'vendas@amazon.com' },
        { id: 's_sh', name: 'Shopee', contact: 'Suporte Shopee', phone: '0800', email: 'vendas@shopee.com' },
        { id: 's_mg', name: 'Magalu', contact: 'Suporte Magalu', phone: '0800', email: 'vendas@magazineluiza.com' },
        { id: 's_dg', name: 'Drogasil', contact: 'Drogasil Matriz', phone: '0800', email: 'contato@drogasil.com' },
        { id: 's_sp', name: 'Drogaria São Paulo', contact: 'DSP Matriz', phone: '0800', email: 'contato@drogariasaopaulo.com' },
        { id: 's_pm', name: 'Pague Menos', contact: 'Pague Menos SAC', phone: '0800', email: 'contato@paguemenos.com' },
        { id: 's_cf', name: 'Cirúrgica Fernandes', contact: 'Fernandes Vendas', phone: '11 3000-0000', email: 'vendas@cirurgicafernandes.com.br' },
        { id: 's_cr', name: 'Cremer', contact: 'Cremer Vendas', phone: '0800', email: 'vendas@cremer.com.br' },
        { id: 's_pf', name: 'Polar Fix', contact: 'Polar Vendas', phone: '0800', email: 'vendas@polarfix.com.br' },
        { id: 's_mi', name: 'Missner', contact: 'Missner Vendas', phone: '0800', email: 'vendas@missner.com.br' },
        { id: 's_vd', name: 'Vonder', contact: 'Vonder Ferramentas', phone: '0800', email: 'vendas@vonder.com.br' },
        { id: 's_md', name: 'Medix', contact: 'Medix Brasil', phone: '0800', email: 'vendas@medixbrasil.com.br' },
        { id: 's_dp', name: 'Descarpack', contact: 'Descarpack Vendas', phone: '0800', email: 'vendas@descarpack.com.br' },
    ];
    for (const s of suppliers) {
        insertSupplier.run(s.id, s.name, s.contact, s.phone, s.email);
    }
    // 4. Seed Materials from exported excel json
    const itemsJsonPath = path.join(__dirname, '../../items_data.json');
    if (fs.existsSync(itemsJsonPath)) {
        console.log('Found items_data.json. Parsing and inserting into materials table...');
        const itemsData = JSON.parse(fs.readFileSync(itemsJsonPath, 'utf8'));
        const insertMaterial = db.prepare(`
      INSERT OR REPLACE INTO materials (
        id, name, category, subcategory, brand, manufacturer, supplier_id,
        internal_code, barcode, lot, anvisa_register, validity_date, unit,
        price_unit, price_avg, price_max, price_min, preferred_supplier_id,
        stock_qty, stock_min, stock_ideal, avg_consumption, monthly_consumption,
        location, observations, link_ml, link_amazon, link_shopee, link_magalu,
        link_drogasil, link_sp, link_paguemenos, link_fernandes, link_cremer,
        link_polarfix, link_missner, link_vonder, link_medix, link_descarpack,
        link_google, specification, priority, cost_nature, product_found,
        ad_type, qty_per_package, ad_price, qty_estimated_12_atend, packages_to_buy,
        subtotal, is_disposable, requires_sterilization
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `);
        let idx = 1;
        for (const item of itemsData) {
            const id = `m_${idx++}`;
            const name = item['Item'];
            const category = item['Categoria'];
            // Assign realistic subcategory/brand/manufacturer based on context or leave empty
            const brand = name.split(' ')[0] || 'Genérico';
            const manufacturer = brand;
            const unit = item['Tipo de anúncio'] === 'Kit' ? 'Kit' : 'Unidade';
            const priceUnit = parseFloat(item['Custo unitário (R$)']) || 0;
            const adPrice = parseFloat(item['Preço do anúncio (R$)']) || 0;
            const qtyPerPkg = parseFloat(item['Quantidade por embalagem']) || 1;
            const qtyEst = parseFloat(item['Quantidade estimada (12 atend.)']) || 0;
            const packagesToBuy = parseFloat(item['Embalagens a comprar']) || 0;
            const subtotal = adPrice * packagesToBuy;
            // Realistic stock details
            let stockQty = Math.floor(Math.random() * 5) + 2; // Default 2-6 units
            let stockMin = 2;
            let stockIdeal = 5;
            // Make a few items below minimum stock to generate Alerts
            if (idx % 8 === 0) {
                stockQty = 0; // Out of stock
                stockMin = 3;
                stockIdeal = 8;
            }
            else if (idx % 12 === 0) {
                stockQty = 1; // Below min
                stockMin = 3;
                stockIdeal = 6;
            }
            // Expired or near expired items
            let validityDate = '2027-12-31';
            if (idx === 5) {
                validityDate = '2026-05-15'; // Expired
            }
            else if (idx === 10) {
                validityDate = '2026-08-10'; // Expired soon
            }
            else if (idx === 15) {
                validityDate = '2026-07-20'; // Expired soon
            }
            // Setup suppliers links
            const linkMl = item['Link do anúncio'] || '';
            const linkGoogle = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(name)}`;
            const linkAmazon = `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;
            const linkShopee = `https://shopee.com.br/search?keyword=${encodeURIComponent(name)}`;
            const linkMagalu = `https://busca.magazineluiza.com.br/busca?q=${encodeURIComponent(name)}`;
            // Insert material
            insertMaterial.run(id, name, category, null, // subcategory
            brand, manufacturer, 's_ml', // supplier_id
            `COD-${1000 + idx}`, // internal_code
            `789012345${1000 + idx}`, // barcode
            `LOTE-${2026}${idx}`, // lot
            `ANVISA-${idx * 12345}`, // anvisa
            validityDate, unit, priceUnit, priceUnit * 1.05, // price_avg
            priceUnit * 1.15, // price_max
            priceUnit * 0.92, // price_min
            '2026-07-14', // last_purchase_date
            's_ml', // preferred_supplier
            stockQty, stockMin, stockIdeal, qtyEst / 12, // avg_consumption
            qtyEst, // monthly_consumption
            `Prateleira ${String.fromCharCode(65 + (idx % 5))}${idx % 3 + 1}`, // location
            null, // observations
            linkMl, linkAmazon, linkShopee, linkMagalu, null, null, null, null, null, null, null, null, null, null, // drugstores / specific suppliers
            linkGoogle, item['Especificação sugerida'], item['Prioridade'], item['Natureza do custo'], item['Produto encontrado'], item['Tipo de anúncio'], qtyPerPkg, adPrice, qtyEst, packagesToBuy, subtotal, item['Descartável/Estéril?'], item['Exige esterilização?']);
        }
    }
    else {
        console.warn('items_data.json not found! Cannot seed initial materials.');
    }
    // 5. Seed Patients
    const insertPatient = db.prepare(`
    INSERT OR IGNORE INTO patients (id, name, cpf, phone, email, address, observations)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
    insertPatient.run('p1', 'João da Silva', '111.222.333-44', '(24) 98888-1111', 'joao.silva@email.com', 'Rua das Flores, 123, Volta Redonda - RJ', 'Paciente hipertenso, diabético, com lesão de pé diabético grau II.');
    insertPatient.run('p2', 'Maria de Souza', '222.333.444-55', '(24) 98888-2222', 'maria.souza@email.com', 'Av. Amaral Peixoto, 450, Barra Mansa - RJ', 'Lesão por pressão na região sacral, estágio III.');
    insertPatient.run('p3', 'Antônio Oliveira', '333.444.555-66', '(24) 98888-3333', 'antonio.oli@email.com', 'Rua 33, Vila Santa Cecília, Volta Redonda - RJ', 'Ferida operatória deiscência cirúrgica abdominal, com moderada exsudação.');
    // 6. Seed Procedures
    const insertProcedure = db.prepare(`
    INSERT OR IGNORE INTO procedures (id, name, description, avg_time, price_min, price_suggested, price_premium, observations)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
    insertProcedure.run('proc1', 'Curativo Essencial', 'Atendimento domiciliar utilizando apenas materiais de natureza essencial.', 45, 113.09, 226.18, 299.00, 'Considera o uso de soro, gazes, luvas de procedimento, avental e coberturas básicas.');
    insertProcedure.run('proc2', 'Curativo Completo Avançado', 'Atendimento domiciliar complexo com uso de coberturas avançadas e instrumentais.', 60, 260.20, 520.40, 650.00, 'Considera coberturas de hidrocolóide, prata, alginato ou hidrogel conforme exsudato.');
    insertProcedure.run('proc3', 'Desbridamento e Limpeza Especial', 'Remoção de tecidos desvitalizados utilizando lâminas, PHMB e coberturas especiais.', 90, 350.00, 700.00, 900.00, 'Exige alto conhecimento técnico do enfermeiro especialista.');
    // Associate some materials to procedures (mock standard recipe)
    const insertProcMat = db.prepare('INSERT OR IGNORE INTO procedure_materials (procedure_id, material_id, quantity) VALUES (?, ?, ?)');
    insertProcMat.run('proc1', 'm_1', 1); // 1 Soro
    insertProcMat.run('proc1', 'm_8', 20); // 20 Gazes
    insertProcMat.run('proc1', 'm_31', 8); // 8 Luvas
    insertProcMat.run('proc1', 'm_35', 1); // 1 Avental
    insertProcMat.run('proc2', 'm_1', 1);
    insertProcMat.run('proc2', 'm_8', 20);
    insertProcMat.run('proc2', 'm_31', 8);
    insertProcMat.run('proc2', 'm_35', 1);
    insertProcMat.run('proc2', 'm_13', 1); // 1 hidrocoloide
    // 7. Seed Transactions, cashflow, alerts
    const insertTx = db.prepare(`
    INSERT OR IGNORE INTO stock_transactions (id, material_id, type, quantity, user_id, date, notes, patient_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
    insertTx.run('t1', 'm_1', 'Entrada', 12, 'u1', '2026-07-01 10:00:00', 'Compra inicial registrada', null);
    insertTx.run('t2', 'm_1', 'Baixa automática', 1, 'u2', '2026-07-10 14:30:00', 'Atendimento paciente João da Silva', 'p1');
    insertTx.run('t3', 'm_8', 'Entrada', 250, 'u1', '2026-07-01 10:00:00', 'Compra inicial registrada', null);
    insertTx.run('t4', 'm_8', 'Baixa automática', 20, 'u2', '2026-07-10 14:30:00', 'Atendimento paciente João da Silva', 'p1');
    insertTx.run('t5', 'm_5', 'Perda', 1, 'u2', '2026-07-12 15:00:00', 'Frasco quebrado acidentalmente', null);
    // Generate Cash Flow Entries
    const insertCash = db.prepare(`
    INSERT OR IGNORE INTO cashflow (id, type, category, amount, date, description, patient_id, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
    insertCash.run('c1', 'Receita', 'Atendimento', 520.40, '2026-07-10 16:00:00', 'Atendimento Domiciliar - Completo', 'p1', 'u2');
    insertCash.run('c2', 'Receita', 'Atendimento', 226.18, '2026-07-11 11:00:00', 'Atendimento Domiciliar - Essencial', 'p2', 'u2');
    insertCash.run('c3', 'Receita', 'Atendimento', 520.40, '2026-07-12 17:30:00', 'Atendimento Domiciliar - Completo', 'p3', 'u2');
    insertCash.run('c4', 'Despesa', 'Compra de Material', 3377.90, '2026-07-01 12:00:00', 'Investimento inicial em estoque (1 mês + instrumentais)', null, 'u1');
    insertCash.run('c5', 'Despesa', 'Custos Fixos', 150.00, '2026-07-05 08:00:00', 'Assinatura Software + Internet', null, 'u1');
    insertCash.run('c6', 'Despesa', 'Custos Variáveis', 60.00, '2026-07-10 18:00:00', 'Transporte combustível (visita p1)', null, 'u2');
    // Generate Alerts based on static conditions
    const insertAlert = db.prepare(`
    INSERT OR IGNORE INTO alerts (id, material_id, type, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
    insertAlert.run('a1', 'm_5', 'Vencido', 'Material Sabonete Líquido de Clorexidina 2% expirou em 2026-05-15.', 'Ativo', '2026-05-15 00:00:00');
    insertAlert.run('a2', 'm_10', 'Próximo do Vencimento', 'Material Curativo Espuma de Poliuretano com Prata vence em menos de 30 dias (2026-08-10).', 'Ativo', '2026-07-14 09:00:00');
    insertAlert.run('a3', 'm_8', 'Abaixo do Mínimo', 'Gaze Estéril 7,5 x 7,5 cm atingiu estoque mínimo (2). Estoque atual: 1.', 'Ativo', '2026-07-10 14:30:00');
    // Logs
    const insertLog = db.prepare(`
    INSERT OR IGNORE INTO logs (id, user_id, action, details, date)
    VALUES (?, ?, ?, ?, ?)
  `);
    insertLog.run('l1', 'u1', 'SYSTEM_INITIALIZATION', 'Banco de dados criado e inicializado com sucesso.', '2026-07-15 09:00:00');
    insertLog.run('l2', 'u1', 'USER_SEED', 'Usuários e permissões padrão configurados no sistema.', '2026-07-15 09:01:00');
    insertLog.run('l3', 'u1', 'MATERIALS_SEED', '61 itens de materiais importados da planilha com preços do Mercado Livre.', '2026-07-15 09:05:00');
    console.log('Seeding completed successfully!');
    db.close();
}
seed().catch(err => {
    console.error('Seeding failed:', err);
});
//# sourceMappingURL=seed.js.map