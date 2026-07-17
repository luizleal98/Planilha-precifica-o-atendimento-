import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb, initDatabase } from './db';
import ExcelJS from 'exceljs';
import PdfPrinter from 'pdfmake';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'woundcare-secret-key-12345';

app.use(cors());
app.use(express.json());

// --- Database Auto-Bootstrap on Startup ---
function bootstrapDatabase() {
  const db = getDb();
  try {
    // Check if users table exists and has rows
    const tableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get();
    if (!tableExists) {
      console.log('Database not initialized. Initializing schema now...');
      db.close();
      initDatabase();
      autoSeedDatabase();
    } else {
      const userCount: any = db.prepare('SELECT COUNT(*) as count FROM users').get();
      if (userCount.count === 0) {
        console.log('Database empty. Running auto-seed...');
        db.close();
        autoSeedDatabase();
      } else {
        console.log('Database is already initialized and seeded.');
        db.close();
      }
    }
  } catch (err) {
    console.error('Database bootstrap error:', err);
    try { db.close(); } catch(e){}
  }
}

function autoSeedDatabase() {
  const db = getDb();
  try {
    console.log('Auto-seeding materials, users, and premissas...');

    // 1. Seed parameters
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
    const passwordHashAdmin = bcrypt.hashSync('felipe210492#', 10);
    const passwordHashOthers = bcrypt.hashSync('123456', 10);

    const insertUser = db.prepare(`
      INSERT OR REPLACE INTO users (id, username, password, name, role)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertUser.run('u1', 'luizhenriquedelimaleal@gmail.com', passwordHashAdmin, 'Luiz Henrique de Lima Leal', 'Administrador');
    insertUser.run('u2', 'nurse', passwordHashOthers, 'Enfermeira Mariana', 'Enfermeiro');
    insertUser.run('u3', 'tech', passwordHashOthers, 'Técnico João', 'Técnico');
    insertUser.run('u4', 'assistant', passwordHashOthers, 'Assistente Ana', 'Assistente');
    insertUser.run('u5', 'finance', passwordHashOthers, 'Financeiro Carlos', 'Financeiro');
    insertUser.run('u6', 'visitor', passwordHashOthers, 'Visitante Bruno', 'Somente leitura');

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
    ];
    for (const s of suppliers) {
      insertSupplier.run(s.id, s.name, s.contact, s.phone, s.email);
    }

    // 4. Seed Materials from exported excel json
    const itemsJsonPath = path.join(process.cwd(), '../items_data.json');
    if (fs.existsSync(itemsJsonPath)) {
      const itemsData = JSON.parse(fs.readFileSync(itemsJsonPath, 'utf8'));

      const fields = [
        'id', 'name', 'category', 'subcategory', 'brand', 'manufacturer', 'supplier_id',
        'internal_code', 'barcode', 'lot', 'anvisa_register', 'validity_date', 'unit',
        'price_unit', 'price_avg', 'price_max', 'price_min', 'last_purchase_date', 'preferred_supplier_id',
        'stock_qty', 'stock_min', 'stock_ideal', 'avg_consumption', 'monthly_consumption',
        'location', 'observations', 'link_ml', 'link_amazon', 'link_shopee', 'link_magalu',
        'link_drogasil', 'link_sp', 'link_paguemenos', 'link_fernandes', 'link_cremer',
        'link_polarfix', 'link_missner', 'link_vonder', 'link_medix', 'link_descarpack',
        'link_google', 'specification', 'priority', 'cost_nature', 'product_found',
        'ad_type', 'qty_per_package', 'ad_price', 'qty_estimated_12_atend', 'packages_to_buy',
        'subtotal', 'is_disposable', 'requires_sterilization'
      ];

      const query = `
        INSERT OR REPLACE INTO materials (${fields.join(', ')})
        VALUES (${fields.map(() => '?').join(', ')})
      `;

      const insertMaterial = db.prepare(query);

      let idx = 1;
      for (const item of itemsData) {
        const id = `m_${idx++}`;
        const name = item['Item'];
        const category = item['Categoria'];

        const brand = name.split(' ')[0] || 'Genérico';
        const manufacturer = brand;
        const unit = item['Tipo de anúncio'] === 'Kit' ? 'Kit' : 'Unidade';

        const priceUnit = parseFloat(item['Custo unitário (R$)']) || 0;
        const adPrice = parseFloat(item['Preço do anúncio (R$)']) || 0;
        const qtyPerPkg = parseFloat(item['Quantidade por embalagem']) || 1;
        const qtyEst = parseFloat(item['Quantidade estimada (12 atend.)']) || 0;
        const packagesToBuy = parseFloat(item['Embalagens a comprar']) || 0;
        const subtotal = adPrice * packagesToBuy;

        let stockQty = Math.floor(Math.random() * 5) + 2;
        let stockMin = 2;
        let stockIdeal = 5;

        if (idx % 8 === 0) {
          stockQty = 0;
          stockMin = 3;
          stockIdeal = 8;
        } else if (idx % 12 === 0) {
          stockQty = 1;
          stockMin = 3;
          stockIdeal = 6;
        }

        let validityDate = '2027-12-31';
        if (idx === 5) validityDate = '2026-05-15';
        else if (idx === 10) validityDate = '2026-08-10';
        else if (idx === 15) validityDate = '2026-07-20';

        const linkMl = item['Link do anúncio'] || '';
        const linkGoogle = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(name)}`;
        const linkAmazon = `https://www.amazon.com.br/s?k=${encodeURIComponent(name)}`;
        const linkShopee = `https://shopee.com.br/search?keyword=${encodeURIComponent(name)}`;
        const linkMagalu = `https://busca.magazineluiza.com.br/busca?q=${encodeURIComponent(name)}`;

        insertMaterial.run(
          id, name, category, null, brand, manufacturer, 's_ml',
          `COD-${1000 + idx}`, `789012345${1000 + idx}`, `LOTE-${2026}${idx}`, `ANVISA-${idx * 12345}`, validityDate, unit,
          priceUnit, priceUnit * 1.05, priceUnit * 1.15, priceUnit * 0.92, '2026-07-14', 's_ml',
          stockQty, stockMin, stockIdeal, qtyEst / 12, qtyEst,
          `Prateleira ${String.fromCharCode(65 + (idx % 5))}${idx % 3 + 1}`, null, linkMl, linkAmazon, linkShopee, linkMagalu,
          null, null, null, null, null, null, null, null, null, null,
          linkGoogle, item['Especificação sugerida'], item['Prioridade'], item['Natureza do custo'], item['Produto encontrado'],
          item['Tipo de anúncio'], qtyPerPkg, adPrice, qtyEst, packagesToBuy, subtotal, item['Descartável/Estéril?'], item['Exige esterilização?']
        );
      }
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

    const insertProcMat = db.prepare('INSERT OR IGNORE INTO procedure_materials (procedure_id, material_id, quantity) VALUES (?, ?, ?)');
    insertProcMat.run('proc1', 'm_1', 1);
    insertProcMat.run('proc1', 'm_8', 20);
    insertProcMat.run('proc1', 'm_31', 8);
    insertProcMat.run('proc1', 'm_35', 1);

    insertProcMat.run('proc2', 'm_1', 1);
    insertProcMat.run('proc2', 'm_8', 20);
    insertProcMat.run('proc2', 'm_31', 8);
    insertProcMat.run('proc2', 'm_35', 1);
    insertProcMat.run('proc2', 'm_13', 1);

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

    const insertAlert = db.prepare(`
      INSERT OR IGNORE INTO alerts (id, material_id, type, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertAlert.run('a1', 'm_5', 'Vencido', 'Material Sabonete Líquido de Clorexidina 2% expirou em 2026-05-15.', 'Ativo', '2026-05-15 00:00:00');
    insertAlert.run('a2', 'm_10', 'Próximo do Vencimento', 'Material Curativo Espuma de Poliuretano com Prata vence em menos de 30 dias (2026-08-10).', 'Ativo', '2026-07-14 09:00:00');
    insertAlert.run('a3', 'm_8', 'Abaixo do Mínimo', 'Gaze Estéril 7,5 x 7,5 cm atingiu estoque mínimo (2). Estoque atual: 1.', 'Ativo', '2026-07-10 14:30:00');

    console.log('Seeding finished successfully.');
  } catch (err) {
    console.error('Database auto-seed error:', err);
  } finally {
    db.close();
  }
}

// Call database bootstrap on server startup
bootstrapDatabase();

// --- Authentication Middleware ---
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    name: string;
    role: string;
  };
}

const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Token não fornecido' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      res.status(403).json({ error: 'Token inválido ou expirado' });
      return;
    }
    req.user = user;
    next();
  });
};

const checkRole = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Não autenticado' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Acesso negado: permissão insuficiente' });
      return;
    }
    next();
  };
};

const logAction = (userId: string | undefined, action: string, details: string) => {
  const db = getDb();
  try {
    db.prepare('INSERT INTO logs (id, user_id, action, details) VALUES (?, ?, ?, ?)').run(
      uuidv4(),
      userId || null,
      action,
      details
    );
  } catch (err) {
    console.error('Error logging action:', err);
  } finally {
    db.close();
  }
};

// --- AUTH ENDPOINTS ---
app.post('/api/auth/login', (req: Request, res: Response): void => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Usuário e senha são obrigatórios' });
    return;
  }

  const db = getDb();
  try {
    const user: any = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      res.status(400).json({ error: 'Usuário ou senha incorretos' });
      return;
    }

    const validPass = bcrypt.compareSync(password, user.password);
    if (!validPass) {
      res.status(400).json({ error: 'Usuário ou senha incorretos' });
      return;
    }

    const payload = { id: user.id, username: user.username, name: user.name, role: user.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

    logAction(user.id, 'USER_LOGIN', `Usuário ${user.username} realizou login.`);

    res.json({ token, user: payload });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

// --- PATIENTS CRUD ---
app.get('/api/patients', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const patients = db.prepare('SELECT * FROM patients ORDER BY name').all();
    res.json(patients);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/patients', authenticateToken, checkRole(['Administrador', 'Enfermeiro', 'Assistente']), (req: AuthenticatedRequest, res: Response) => {
  const { name, cpf, phone, email, address, observations } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Nome do paciente é obrigatório' });
    return;
  }
  const db = getDb();
  try {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO patients (id, name, cpf, phone, email, address, observations)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, cpf || null, phone || null, email || null, address || null, observations || null);

    logAction(req.user?.id, 'CREATE_PATIENT', `Cadastrou o paciente ${name} (ID: ${id})`);
    res.status(201).json({ id, name, cpf, phone, email, address, observations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.put('/api/patients/:id', authenticateToken, checkRole(['Administrador', 'Enfermeiro', 'Assistente']), (req: AuthenticatedRequest, res: Response) => {
  const { name, cpf, phone, email, address, observations } = req.body;
  const db = getDb();
  try {
    db.prepare(`
      UPDATE patients
      SET name = ?, cpf = ?, phone = ?, email = ?, address = ?, observations = ?
      WHERE id = ?
    `).run(name, cpf || null, phone || null, email || null, address || null, observations || null, req.params.id);

    logAction(req.user?.id, 'UPDATE_PATIENT', `Atualizou o paciente ${name} (ID: ${req.params.id})`);
    res.json({ id: req.params.id, name, cpf, phone, email, address, observations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.delete('/api/patients/:id', authenticateToken, checkRole(['Administrador', 'Enfermeiro']), (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const patient: any = db.prepare('SELECT name FROM patients WHERE id = ?').get(req.params.id);
    db.prepare('DELETE FROM patients WHERE id = ?').run(req.params.id);
    logAction(req.user?.id, 'DELETE_PATIENT', `Deletou o paciente ${patient?.name || req.params.id}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- SUPPLIERS CRUD ---
app.get('/api/suppliers', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const suppliers = db.prepare('SELECT * FROM suppliers ORDER BY name').all();
    res.json(suppliers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/suppliers', authenticateToken, checkRole(['Administrador', 'Enfermeiro', 'Financeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { name, contact, phone, email } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Nome do fornecedor é obrigatório' });
    return;
  }
  const db = getDb();
  try {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO suppliers (id, name, contact, phone, email)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, name, contact || null, phone || null, email || null);
    logAction(req.user?.id, 'CREATE_SUPPLIER', `Cadastrou o fornecedor ${name}`);
    res.status(201).json({ id, name, contact, phone, email });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- MATERIALS CRUD & STOCK CONTROL ---
app.get('/api/materials', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const materials = db.prepare(`
      SELECT m.*, s.name as supplier_name, ps.name as preferred_supplier_name
      FROM materials m
      LEFT JOIN suppliers s ON m.supplier_id = s.id
      LEFT JOIN suppliers ps ON m.preferred_supplier_id = ps.id
      ORDER BY m.name
    `).all();
    res.json(materials);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/materials', authenticateToken, checkRole(['Administrador', 'Enfermeiro']), (req: AuthenticatedRequest, res: Response) => {
  const {
    name, category, subcategory, brand, manufacturer, supplier_id,
    internal_code, barcode, lot, anvisa_register, validity_date, unit,
    price_unit, price_avg, price_max, price_min, preferred_supplier_id,
    stock_qty, stock_min, stock_ideal, avg_consumption, monthly_consumption,
    location, observations, link_ml, link_amazon, link_shopee, link_magalu,
    link_drogasil, link_sp, link_paguemenos, link_fernandes, link_cremer,
    link_polarfix, link_missner, link_vonder, link_medix, link_descarpack,
    link_google, specification, priority, cost_nature, product_found,
    ad_type, qty_per_package, ad_price, qty_estimated_12_atend, packages_to_buy,
    subtotal, is_disposable, requires_sterilization
  } = req.body;

  if (!name || !category || price_unit === undefined) {
    res.status(400).json({ error: 'Nome, categoria e preço unitário são obrigatórios' });
    return;
  }

  const db = getDb();
  try {
    const id = `m_${Date.now()}`;
    db.prepare(`
      INSERT INTO materials (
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
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `).run(
      id, name, category, subcategory || null, brand || null, manufacturer || null, supplier_id || null,
      internal_code || null, barcode || null, lot || null, anvisa_register || null, validity_date || null, unit || 'Unidade',
      price_unit, price_avg || price_unit, price_max || price_unit, price_min || price_unit, preferred_supplier_id || null,
      stock_qty || 0, stock_min || 0, stock_ideal || 0, avg_consumption || 0, monthly_consumption || 0,
      location || null, observations || null, link_ml || null, link_amazon || null, link_shopee || null, link_magalu || null,
      link_drogasil || null, link_sp || null, link_paguemenos || null, link_fernandes || null, link_cremer || null,
      link_polarfix || null, link_missner || null, link_vonder || null, link_medix || null, link_descarpack || null,
      link_google || null, specification || null, priority || null, cost_nature || null, product_found || null,
      ad_type || null, qty_per_package || 1, ad_price || 0, qty_estimated_12_atend || 0, packages_to_buy || 0,
      subtotal || 0, is_disposable || null, requires_sterilization || null
    );

    logAction(req.user?.id, 'CREATE_MATERIAL', `Cadastrou o material ${name} (ID: ${id})`);
    res.status(201).json({ id, name, category, price_unit });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.put('/api/materials/:id', authenticateToken, checkRole(['Administrador', 'Enfermeiro']), (req: AuthenticatedRequest, res: Response) => {
  const {
    name, category, subcategory, brand, manufacturer, supplier_id,
    internal_code, barcode, lot, anvisa_register, validity_date, unit,
    price_unit, price_avg, price_max, price_min, preferred_supplier_id,
    stock_qty, stock_min, stock_ideal, avg_consumption, monthly_consumption,
    location, observations, link_ml, link_amazon, link_shopee, link_magalu,
    link_drogasil, link_sp, link_paguemenos, link_fernandes, link_cremer,
    link_polarfix, link_missner, link_vonder, link_medix, link_descarpack,
    link_google, specification, priority, cost_nature, product_found,
    ad_type, qty_per_package, ad_price, qty_estimated_12_atend, packages_to_buy,
    subtotal, is_disposable, requires_sterilization
  } = req.body;

  const db = getDb();
  try {
    db.prepare(`
      UPDATE materials SET
        name = ?, category = ?, subcategory = ?, brand = ?, manufacturer = ?, supplier_id = ?,
        internal_code = ?, barcode = ?, lot = ?, anvisa_register = ?, validity_date = ?, unit = ?,
        price_unit = ?, price_avg = ?, price_max = ?, price_min = ?, preferred_supplier_id = ?,
        stock_qty = ?, stock_min = ?, stock_ideal = ?, avg_consumption = ?, monthly_consumption = ?,
        location = ?, observations = ?, link_ml = ?, link_amazon = ?, link_shopee = ?, link_magalu = ?,
        link_drogasil = ?, link_sp = ?, link_paguemenos = ?, link_fernandes = ?, link_cremer = ?,
        link_polarfix = ?, link_missner = ?, link_vonder = ?, link_medix = ?, link_descarpack = ?,
        link_google = ?, specification = ?, priority = ?, cost_nature = ?, product_found = ?,
        ad_type = ?, qty_per_package = ?, ad_price = ?, qty_estimated_12_atend = ?, packages_to_buy = ?,
        subtotal = ?, is_disposable = ?, requires_sterilization = ?
      WHERE id = ?
    `).run(
      name, category, subcategory || null, brand || null, manufacturer || null, supplier_id || null,
      internal_code || null, barcode || null, lot || null, anvisa_register || null, validity_date || null, unit || 'Unidade',
      price_unit, price_avg || price_unit, price_max || price_unit, price_min || price_unit, preferred_supplier_id || null,
      stock_qty || 0, stock_min || 0, stock_ideal || 0, avg_consumption || 0, monthly_consumption || 0,
      location || null, observations || null, link_ml || null, link_amazon || null, link_shopee || null, link_magalu || null,
      link_drogasil || null, link_sp || null, link_paguemenos || null, link_fernandes || null, link_cremer || null,
      link_polarfix || null, link_missner || null, link_vonder || null, link_medix || null, link_descarpack || null,
      link_google || null, specification || null, priority || null, cost_nature || null, product_found || null,
      ad_type || null, qty_per_package || 1, ad_price || 0, qty_estimated_12_atend || 0, packages_to_buy || 0,
      subtotal || 0, is_disposable || null, requires_sterilization || null,
      req.params.id
    );

    logAction(req.user?.id, 'UPDATE_MATERIAL', `Atualizou o material ${name} (ID: ${req.params.id})`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.delete('/api/materials/:id', authenticateToken, checkRole(['Administrador']), (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const mat: any = db.prepare('SELECT name FROM materials WHERE id = ?').get(req.params.id);
    db.prepare('DELETE FROM materials WHERE id = ?').run(req.params.id);
    logAction(req.user?.id, 'DELETE_MATERIAL', `Deletou o material ${mat?.name || req.params.id}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- STOCK TRANSACTIONS (Control & Movements) ---
app.get('/api/stock/transactions', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const txs = db.prepare(`
      SELECT t.*, m.name as material_name, u.name as user_name, p.name as patient_name
      FROM stock_transactions t
      JOIN materials m ON t.material_id = m.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN patients p ON t.patient_id = p.id
      ORDER BY t.date DESC
    `).all();
    res.json(txs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/stock/transactions', authenticateToken, checkRole(['Administrador', 'Enfermeiro', 'Técnico', 'Financeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { material_id, type, quantity, notes, patient_id } = req.body;
  if (!material_id || !type || quantity === undefined) {
    res.status(400).json({ error: 'Material, tipo e quantidade são obrigatórios' });
    return;
  }

  const db = getDb();
  try {
    db.transaction(() => {
      const mat: any = db.prepare('SELECT name, stock_qty, stock_min FROM materials WHERE id = ?').get(material_id);
      if (!mat) throw new Error('Material não encontrado');

      let newQty = mat.stock_qty;
      if (['Entrada', 'Troca', 'Ajuste'].includes(type)) {
        newQty += quantity;
      } else {
        newQty -= quantity;
      }

      if (newQty < 0) {
        throw new Error('Estoque insuficiente para esta saída');
      }

      const id = uuidv4();
      db.prepare(`
        INSERT INTO stock_transactions (id, material_id, type, quantity, user_id, notes, patient_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, material_id, type, quantity, req.user?.id || null, notes || null, patient_id || null);

      db.prepare('UPDATE materials SET stock_qty = ? WHERE id = ?').run(newQty, material_id);

      if (newQty <= mat.stock_min) {
        const alertMsg = `Atenção: O estoque do material "${mat.name}" atingiu o nível crítico de ${newQty} unidade(s) (Mínimo: ${mat.stock_min}).`;
        db.prepare('INSERT OR REPLACE INTO alerts (id, material_id, type, message, status) VALUES (?, ?, ?, ?, ?)')
          .run(uuidv4(), material_id, newQty === 0 ? 'Em Falta' : 'Abaixo do Mínimo', alertMsg, 'Ativo');
      }

      logAction(req.user?.id, 'STOCK_TRANSACTION', `Movimentação de ${type}: ${quantity} ${mat.name}`);
    })();

    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- ALERTS ---
app.get('/api/alerts', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const alerts = db.prepare(`
      SELECT a.*, m.name as material_name, m.stock_qty, m.stock_min, m.validity_date
      FROM alerts a
      LEFT JOIN materials m ON a.material_id = m.id
      WHERE a.status = 'Ativo'
      ORDER BY a.created_at DESC
    `).all();
    res.json(alerts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.put('/api/alerts/:id/resolve', authenticateToken, checkRole(['Administrador', 'Enfermeiro', 'Financeiro']), (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    db.prepare("UPDATE alerts SET status = 'Resolvido' WHERE id = ?").run(req.params.id);
    logAction(req.user?.id, 'RESOLVE_ALERT', `Alerta ID ${req.params.id} resolvido.`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- PROCEDURES CRUD ---
app.get('/api/procedures', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const procedures = db.prepare('SELECT * FROM procedures ORDER BY name').all();
    const result = procedures.map((p: any) => {
      const mats = db.prepare(`
        SELECT pm.quantity, m.id, m.name, m.price_unit, m.category
        FROM procedure_materials pm
        JOIN materials m ON pm.material_id = m.id
        WHERE pm.procedure_id = ?
      `).all(p.id);
      return { ...p, materials: mats };
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/procedures', authenticateToken, checkRole(['Administrador', 'Enfermeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { name, description, avg_time, price_min, price_suggested, price_premium, observations, materials } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Nome do procedimento é obrigatório' });
    return;
  }
  const db = getDb();
  try {
    const id = uuidv4();
    db.transaction(() => {
      db.prepare(`
        INSERT INTO procedures (id, name, description, avg_time, price_min, price_suggested, price_premium, observations)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, description || null, avg_time || null, price_min || 0, price_suggested || 0, price_premium || 0, observations || null);

      if (materials && Array.isArray(materials)) {
        const insertMat = db.prepare('INSERT INTO procedure_materials (procedure_id, material_id, quantity) VALUES (?, ?, ?)');
        for (const m of materials) {
          insertMat.run(id, m.material_id || m.id, m.quantity);
        }
      }
    })();
    logAction(req.user?.id, 'CREATE_PROCEDURE', `Cadastrou o procedimento ${name} (ID: ${id})`);
    res.status(201).json({ id, name });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.put('/api/procedures/:id', authenticateToken, checkRole(['Administrador', 'Enfermeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { name, description, avg_time, price_min, price_suggested, price_premium, observations, materials } = req.body;
  const db = getDb();
  try {
    db.transaction(() => {
      db.prepare(`
        UPDATE procedures
        SET name = ?, description = ?, avg_time = ?, price_min = ?, price_suggested = ?, price_premium = ?, observations = ?
        WHERE id = ?
      `).run(name, description || null, avg_time || null, price_min || 0, price_suggested || 0, price_premium || 0, observations || null, req.params.id);

      db.prepare('DELETE FROM procedure_materials WHERE procedure_id = ?').run(req.params.id);

      if (materials && Array.isArray(materials)) {
        const insertMat = db.prepare('INSERT INTO procedure_materials (procedure_id, material_id, quantity) VALUES (?, ?, ?)');
        for (const m of materials) {
          insertMat.run(req.params.id, m.material_id || m.id, m.quantity);
        }
      }
    })();
    logAction(req.user?.id, 'UPDATE_PROCEDURE', `Atualizou o procedimento ${name} (ID: ${req.params.id})`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.delete('/api/procedures/:id', authenticateToken, checkRole(['Administrador']), (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const proc: any = db.prepare('SELECT name FROM procedures WHERE id = ?').get(req.params.id);
    db.prepare('DELETE FROM procedures WHERE id = ?').run(req.params.id);
    logAction(req.user?.id, 'DELETE_PROCEDURE', `Deletou o procedimento ${proc?.name || req.params.id}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- PURCHASES (Reposition system & Lists) ---
app.get('/api/purchases/suggestions', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const items = db.prepare(`
      SELECT m.*, s.name as supplier_name
      FROM materials m
      LEFT JOIN suppliers s ON m.preferred_supplier_id = s.id
      WHERE m.stock_qty < m.stock_min
    `).all();

    const suggestions = items.map((item: any) => {
      const neededQty = item.stock_ideal - item.stock_qty;
      const packsToBuy = Math.ceil(neededQty / (item.qty_per_package || 1));
      const estimatedCost = packsToBuy * (item.ad_price || 0);
      return {
        ...item,
        needed_qty: neededQty,
        packs_to_buy: packsToBuy,
        estimated_cost: estimatedCost,
      };
    });

    res.json(suggestions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.get('/api/purchases/list', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const itemsBelowMin = db.prepare(`
      SELECT m.id, m.name, m.category, m.stock_qty, m.stock_min, m.stock_ideal, m.qty_per_package, m.ad_price, m.price_unit, m.last_purchase_date,
             s.id as supplier_id, s.name as supplier_name,
             m.link_ml, m.link_amazon, m.link_shopee, m.link_magalu, m.link_google
      FROM materials m
      LEFT JOIN suppliers s ON m.preferred_supplier_id = s.id
      WHERE m.stock_qty < m.stock_min
    `).all();

    const grouped: any = {};
    let totalEstimated = 0;
    let totalItemsCount = 0;

    itemsBelowMin.forEach((item: any) => {
      const supId = item.supplier_id || 'unassigned';
      const supName = item.supplier_name || 'Sem Fornecedor Preferencial';

      if (!grouped[supId]) {
        grouped[supId] = {
          supplier_id: supId,
          supplier_name: supName,
          items: [],
          supplier_total: 0,
        };
      }

      const neededQty = item.stock_ideal - item.stock_qty;
      const packsToBuy = Math.ceil(neededQty / (item.qty_per_package || 1));
      const estCost = packsToBuy * (item.ad_price || 0);

      grouped[supId].items.push({
        ...item,
        needed_qty: neededQty,
        packs_to_buy: packsToBuy,
        estimated_cost: estCost,
      });

      grouped[supId].supplier_total += estCost;
      totalEstimated += estCost;
      totalItemsCount += packsToBuy;
    });

    res.json({
      total_estimated: totalEstimated,
      total_items: totalItemsCount,
      suppliers_lists: Object.values(grouped),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/purchases', authenticateToken, checkRole(['Administrador', 'Financeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { supplier_id, items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Nenhum material incluído na compra' });
    return;
  }

  const db = getDb();
  try {
    const purchaseId = uuidv4();
    db.transaction(() => {
      let totalCost = 0;
      const insertItem = db.prepare('INSERT INTO purchase_items (purchase_id, material_id, quantity, price_paid) VALUES (?, ?, ?, ?)');
      const updateStock = db.prepare('UPDATE materials SET stock_qty = stock_qty + ?, last_purchase_date = CURRENT_TIMESTAMP, price_unit = ? WHERE id = ?');

      for (const item of items) {
        const cost = item.quantity * item.price_paid;
        totalCost += cost;
        insertItem.run(purchaseId, item.material_id, item.quantity, item.price_paid);
        updateStock.run(item.quantity, item.price_paid, item.material_id);

        db.prepare(`
          INSERT INTO stock_transactions (id, material_id, type, quantity, user_id, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(uuidv4(), item.material_id, 'Entrada', item.quantity, req.user?.id, `Compra ID: ${purchaseId}`);
      }

      db.prepare('INSERT INTO purchases (id, supplier_id, status, total_cost) VALUES (?, ?, ?, ?)')
        .run(purchaseId, supplier_id || null, 'Comprado', totalCost);

      db.prepare('INSERT INTO cashflow (id, type, category, amount, description, user_id) VALUES (?, ?, ?, ?, ?, ?)')
        .run(uuidv4(), 'Despesa', 'Compra de Material', totalCost, `Compra de insumos Hospitalares. ID: ${purchaseId}`, req.user?.id);
    })();

    logAction(req.user?.id, 'RECORD_PURCHASE', `Registrou compra ID ${purchaseId} no valor total de R$ ${req.body.total_cost || ''}`);
    res.json({ success: true, purchaseId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- FINANCE & CASHFLOW ---
app.get('/api/finance/summary', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const cash = db.prepare('SELECT * FROM cashflow ORDER BY date DESC').all();

    let revenues = 0;
    let expenses = 0;
    let fixedCosts = 0;
    let variableCosts = 0;
    let taxes = 0;
    let commissions = 0;

    cash.forEach((c: any) => {
      if (c.type === 'Receita') {
        revenues += c.amount;
      } else {
        expenses += c.amount;
        if (c.category === 'Custos Fixos') fixedCosts += c.amount;
        else if (c.category === 'Custos Variáveis') variableCosts += c.amount;
        else if (c.category === 'Imposto') taxes += c.amount;
        else if (c.category === 'Comissão') commissions += c.amount;
      }
    });

    res.json({
      total_revenue: revenues,
      total_expense: expenses,
      net_profit: revenues - expenses,
      categories_breakdown: {
        fixed_costs: fixedCosts,
        variable_costs: variableCosts,
        taxes,
        commissions,
      },
      transactions: cash,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/finance/cashflow', authenticateToken, checkRole(['Administrador', 'Financeiro']), (req: AuthenticatedRequest, res: Response) => {
  const { type, category, amount, date, description, patient_id } = req.body;
  if (!type || !category || amount === undefined) {
    res.status(400).json({ error: 'Tipo, categoria e valor são obrigatórios' });
    return;
  }
  const db = getDb();
  try {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO cashflow (id, type, category, amount, date, description, patient_id, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, type, category, amount, date || null, description || null, patient_id || null, req.user?.id || null);

    logAction(req.user?.id, 'CREATE_CASHFLOW', `Lançamento de ${type} (${category}): R$ ${amount}`);
    res.status(201).json({ id, type, category, amount });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- ANALYTICS, PROJECTIONS & POWER BI LIKE METRICS ---
app.get('/api/analytics', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const materials = db.prepare('SELECT * FROM materials').all();
    const params = db.prepare('SELECT key, value FROM system_parameters').all();

    const paramMap: any = {};
    params.forEach((p: any) => { paramMap[p.key] = p.value; });

    const monthlyAtends = parseFloat(paramMap['atendimentos_por_mes'] || '12');

    // 1. Stock Overview
    let totalStockInvestment = 0;
    let totalStockValue = 0;
    let totalItemsInStock = 0;
    let itemsBelowMinCount = 0;
    let itemsCriticalCount = 0;
    let itemsExpiredCount = 0;
    let itemsNearExpiredCount = 0;

    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);

    materials.forEach((m: any) => {
      totalStockInvestment += (m.price_unit || 0) * (m.stock_qty || 0);
      totalStockValue += (m.price_max || m.price_unit || 0) * (m.stock_qty || 0);
      totalItemsInStock += (m.stock_qty || 0);

      if (m.stock_qty < m.stock_min) {
        itemsBelowMinCount++;
      }
      if (m.stock_qty === 0) {
        itemsCriticalCount++;
      }

      if (m.validity_date) {
        const valDate = new Date(m.validity_date);
        if (valDate < today) {
          itemsExpiredCount++;
        } else if (valDate <= thirtyDaysFromNow) {
          itemsNearExpiredCount++;
        }
      }
    });

    // 2. High turnover items / expensive items
    const sortedByQtyUsed = [...materials].sort((a: any, b: any) => (b.monthly_consumption || 0) - (a.monthly_consumption || 0));
    const sortedByPrice = [...materials].sort((a: any, b: any) => (b.price_unit || 0) - (a.price_unit || 0));
    const sortedBySubtotal = [...materials].sort((a: any, b: any) => (b.subtotal || 0) - (a.subtotal || 0));

    const highTurnover = sortedByQtyUsed.slice(0, 5).map((m: any) => ({ name: m.name, qty: m.monthly_consumption }));
    const mostExpensive = sortedByPrice.slice(0, 5).map((m: any) => ({ name: m.name, price: m.price_unit }));
    const highFinancialImpact = sortedBySubtotal.slice(0, 5).map((m: any) => ({ name: m.name, impact: m.subtotal }));

    // 3. Projections & Analytical forecasts
    let monthlyEssentialTotal = 0;
    let monthlyCondicionalTotal = 0;

    materials.forEach((m: any) => {
      const monthlyCost = (m.monthly_consumption || 0) * (m.price_unit || 0);
      if (m.priority === 'Essencial') {
        monthlyEssentialTotal += m.subtotal || monthlyCost;
      } else {
        monthlyCondicionalTotal += m.subtotal || monthlyCost;
      }
    });

    const monthlyTotalCompleto = monthlyEssentialTotal + monthlyCondicionalTotal;

    const pReinvest = parseFloat(paramMap['percent_reinvestimento'] || '0.4');
    const pProfit = parseFloat(paramMap['percent_lucro'] || '0.4');
    const pExpenses = parseFloat(paramMap['percent_despesas'] || '0.2');

    const costEssentialPerAtend = monthlyEssentialTotal / monthlyAtends;
    const costCompletoPerAtend = monthlyTotalCompleto / monthlyAtends;

    const suggestedPriceEssential = costEssentialPerAtend / pReinvest;
    const suggestedPriceCompleto = costCompletoPerAtend / pReinvest;

    const projectedMonthlyRevenue = suggestedPriceCompleto * monthlyAtends;
    const projectedAnnualRevenue = projectedMonthlyRevenue * 12;

    const projectedMonthlyProfit = (suggestedPriceCompleto * pProfit) * monthlyAtends;
    const projectedAnnualProfit = projectedMonthlyProfit * 12;

    res.json({
      stock_metrics: {
        total_investment: totalStockInvestment,
        total_market_value: totalStockValue,
        total_items_in_stock: totalItemsInStock,
        below_min_count: itemsBelowMinCount,
        critical_count: itemsCriticalCount,
        expired_count: itemsExpiredCount,
        near_expired_count: itemsNearExpiredCount,
      },
      rankings: {
        high_turnover: highTurnover,
        most_expensive: mostExpensive,
        high_financial_impact: highFinancialImpact,
      },
      financial_model: {
        monthly_atends_reference: monthlyAtends,
        cost_nature_breakdown: {
          essential_monthly: monthlyEssentialTotal,
          conditional_monthly: monthlyCondicionalTotal,
          total_monthly_completo: monthlyTotalCompleto,
        },
        unit_costs: {
          essential_per_atend: costEssentialPerAtend,
          completo_per_atend: costCompletoPerAtend,
        },
        pricing_matrix: {
          essential: {
            cost: costEssentialPerAtend,
            reinvest: costEssentialPerAtend,
            profit: costEssentialPerAtend / pReinvest * pProfit,
            expenses: costEssentialPerAtend / pReinvest * pExpenses,
            total_suggested: suggestedPriceEssential,
            total_premium: suggestedPriceEssential * 1.3,
          },
          completo: {
            cost: costCompletoPerAtend,
            reinvest: costCompletoPerAtend,
            profit: costCompletoPerAtend / pReinvest * pProfit,
            expenses: costCompletoPerAtend / pReinvest * pExpenses,
            total_suggested: suggestedPriceCompleto,
            total_premium: suggestedPriceCompleto * 1.3,
          },
        },
        projections: {
          monthly_revenue: projectedMonthlyRevenue,
          annual_revenue: projectedAnnualRevenue,
          monthly_profit: projectedMonthlyProfit,
          annual_profit: projectedAnnualProfit,
          capital_reinvestment_needed_monthly: monthlyTotalCompleto,
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- SYSTEM PARAMETERS API ---
app.get('/api/parameters', authenticateToken, (req: Request, res: Response) => {
  const db = getDb();
  try {
    const params = db.prepare('SELECT * FROM system_parameters').all();
    res.json(params);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.post('/api/parameters', authenticateToken, checkRole(['Administrador']), (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  try {
    const { params } = req.body;
    if (params && Array.isArray(params)) {
      const stmt = db.prepare('INSERT OR REPLACE INTO system_parameters (key, value) VALUES (?, ?)');
      db.transaction(() => {
        for (const p of params) {
          stmt.run(p.key, String(p.value));
        }
      })();
      logAction(req.user?.id, 'UPDATE_PARAMETERS', 'Parâmetros de sistema atualizados.');
      res.json({ success: true });
    } else {
      res.status(400).json({ error: 'Formato inválido de parâmetros' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// --- REPORT EXPORTS (Excel & PDF) ---
app.get('/api/reports/excel/:type', authenticateToken, async (req: Request, res: Response) => {
  const type = req.params.type;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Relatório');

  const db = getDb();
  try {
    if (type === 'estoque') {
      sheet.columns = [
        { header: 'Material ID', key: 'id', width: 12 },
        { header: 'Categoria', key: 'category', width: 25 },
        { header: 'Item', key: 'name', width: 35 },
        { header: 'Estoque Actual', key: 'stock_qty', width: 15 },
        { header: 'Estoque Mín', key: 'stock_min', width: 15 },
        { header: 'Unidade', key: 'unit', width: 12 },
        { header: 'Preço Unitário (R$)', key: 'price_unit', width: 18 },
        { header: 'Validade', key: 'validity_date', width: 15 },
      ];

      const rows = db.prepare('SELECT * FROM materials ORDER BY category, name').all();
      sheet.addRows(rows);
    } else if (type === 'compras') {
      sheet.columns = [
        { header: 'ID Item', key: 'id', width: 12 },
        { header: 'Item', key: 'name', width: 35 },
        { header: 'Preço Anúncio', key: 'ad_price', width: 15 },
        { header: 'Embalagens comprar', key: 'packages_to_buy', width: 18 },
        { header: 'Subtotal Est.', key: 'subtotal', width: 15 },
        { header: 'Fornecedor Pref.', key: 'preferred_supplier_name', width: 25 },
        { header: 'Link Compra', key: 'link_ml', width: 40 },
      ];

      const rows = db.prepare(`
        SELECT m.*, s.name as preferred_supplier_name
        FROM materials m
        LEFT JOIN suppliers s ON m.preferred_supplier_id = s.id
        WHERE m.stock_qty < m.stock_min
      `).all();
      sheet.addRows(rows);
    } else if (type === 'financeiro') {
      sheet.columns = [
        { header: 'ID', key: 'id', width: 12 },
        { header: 'Tipo', key: 'type', width: 12 },
        { header: 'Categoria', key: 'category', width: 20 },
        { header: 'Valor (R$)', key: 'amount', width: 15 },
        { header: 'Data', key: 'date', width: 20 },
        { header: 'Descrição', key: 'description', width: 35 },
      ];

      const rows = db.prepare('SELECT * FROM cashflow ORDER BY date DESC').all();
      sheet.addRows(rows);
    } else {
      res.status(400).json({ error: 'Tipo de relatório inválido' });
      return;
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=relatorio_${type}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

const fonts = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};
const printer = new PdfPrinter(fonts);

app.get('/api/reports/pdf/:type', authenticateToken, (req: Request, res: Response) => {
  const type = req.params.type;
  const db = getDb();

  try {
    const ownerName = 'Luiz Henrique de Lima Leal';
    const ownerCoren = 'COREN-RJ 975106-ENF';
    const ownerPhone = '(24) 99222-7277';
    const ownerEmail = 'luizhenriquedelimaleal@gmail.com';
    const dateStr = new Date().toLocaleDateString('pt-BR');
    const timeStr = new Date().toLocaleTimeString('pt-BR');

    let title = '';
    let tableHeaders: string[] = [];
    let tableRows: any[] = [];

    if (type === 'estoque') {
      title = 'Relatório Geral de Estoque Hospitalar';
      tableHeaders = ['Item', 'Categoria', 'Estoque', 'Mín', 'Vencimento'];
      const rows = db.prepare('SELECT name, category, stock_qty, stock_min, validity_date FROM materials').all();
      tableRows = rows.map((r: any) => [
        r.name,
        r.category,
        r.stock_qty.toString(),
        r.stock_min.toString(),
        r.validity_date || 'N/A',
      ]);
    } else if (type === 'compras') {
      title = 'Sugestão e Plano de Reposição de Insumos';
      tableHeaders = ['Item', 'Qtd Ideal', 'Estoque', 'Packs Compra', 'Custo Est.'];
      const rows = db.prepare(`
        SELECT name, stock_ideal, stock_qty, packages_to_buy, subtotal FROM materials WHERE stock_qty < stock_min
      `).all();
      tableRows = rows.map((r: any) => [
        r.name,
        r.stock_ideal.toString(),
        r.stock_qty.toString(),
        r.packages_to_buy.toString(),
        `R$ ${(r.subtotal || 0).toFixed(2)}`,
      ]);
    } else if (type === 'financeiro') {
      title = 'Relatório Financeiro do Fluxo de Caixa';
      tableHeaders = ['Data', 'Tipo', 'Categoria', 'Valor', 'Descrição'];
      const rows = db.prepare('SELECT date, type, category, amount, description FROM cashflow ORDER BY date DESC').all();
      tableRows = rows.map((r: any) => [
        r.date.substring(0, 10),
        r.type,
        r.category,
        `R$ ${r.amount.toFixed(2)}`,
        r.description || '',
      ]);
    } else {
      res.status(400).json({ error: 'Tipo de PDF inválido' });
      return;
    }

    const docDefinition: any = {
      content: [
        { text: title, style: 'header', alignment: 'center', margin: [0, 0, 0, 15] },
        {
          columns: [
            {
              text: `Profissional Responsável:\n${ownerName}\n${ownerCoren}\nTel: ${ownerPhone}\nEmail: ${ownerEmail}`,
              style: 'meta',
            },
            {
              text: `Data: ${dateStr}\nHora: ${timeStr}\nSistema Wound Care ERP`,
              alignment: 'right',
              style: 'meta',
            },
          ],
          margin: [0, 0, 0, 20],
        },
        {
          table: {
            headerRows: 1,
            widths: tableHeaders.length === 5 ? ['30%', '25%', '15%', '15%', '15%'] : ['20%', '15%', '15%', '15%', '35%'],
            body: [
              tableHeaders.map(h => ({ text: h, style: 'tableHeader' })),
              ...tableRows,
            ],
          },
          margin: [0, 0, 0, 30],
        },
        { text: 'Assinatura Digital do Responsável Técnico:', style: 'subheader', margin: [0, 40, 0, 10] },
        {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 250, y2: 0, lineWidth: 1 }],
          margin: [0, 0, 0, 5],
        },
        { text: `${ownerName}\nEnfermeiro Especialista - ${ownerCoren}`, style: 'meta' },
      ],
      defaultStyle: {
        font: 'Helvetica',
      },
      styles: {
        header: {
          fontSize: 18,
          bold: true,
          color: '#0d5c75',
        },
        subheader: {
          fontSize: 12,
          bold: true,
        },
        meta: {
          fontSize: 10,
          color: '#444444',
          lineHeight: 1.3,
        },
        tableHeader: {
          bold: true,
          fontSize: 11,
          color: 'white',
          fillColor: '#0d5c75',
        },
      },
    };

    const pdfDoc = printer.createPdfKitDocument(docDefinition);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=relatorio_${type}.pdf`);

    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

app.listen(PORT, () => {
  console.log(`Wound Care Server running on port ${PORT}`);
});
