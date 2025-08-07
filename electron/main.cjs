const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';
const Database = require('sqlite3').Database;
const bcrypt = require('bcrypt');
const WebSocket = require('ws');
const Store = require('electron-store');
const fs = require('fs');

// Initialize electron store for settings
const store = new Store();

let mainWindow;
let kdsWindow;
let waiterWindow;
let settingsWindow;
let wss;

// Database setup
let db;
let dbInitialized = false;

function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'restaurant_pos.db');
  console.log('Database path:', dbPath);
  
  db = new Database(dbPath, (err) => {
    if (err) {
      console.error('Database connection error:', err);
      dbInitialized = true;
    } else {
      console.log('Connected to SQLite database');
      dbInitialized = true;
      createTablesAsync();
    }
  });
}

async function createTablesAsync() {
  try {
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        full_name TEXT,
        email TEXT,
        phone TEXT,
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS restaurant_tables (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_number TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        status TEXT DEFAULT 'available',
        section TEXT DEFAULT 'main',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        category TEXT NOT NULL,
        available BOOLEAN DEFAULT 1,
        prep_time INTEGER DEFAULT 15,
        allergens TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        loyalty_points INTEGER DEFAULT 0,
        total_visits INTEGER DEFAULT 0,
        total_spent REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_id INTEGER,
        customer_id INTEGER,
        waiter_id INTEGER,
        status TEXT DEFAULT 'pending',
        subtotal REAL NOT NULL,
        tax_amount REAL NOT NULL,
        discount_amount REAL DEFAULT 0,
        tip_amount REAL DEFAULT 0,
        total_amount REAL NOT NULL,
        payment_method TEXT,
        payment_status TEXT DEFAULT 'pending',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME
      )`,
      `CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        menu_item_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        price REAL NOT NULL,
        notes TEXT,
        status TEXT DEFAULT 'pending',
        started_at DATETIME,
        completed_at DATETIME
      )`,
      `CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_name TEXT NOT NULL,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL,
        cost_per_unit REAL NOT NULL,
        reorder_level REAL DEFAULT 0,
        supplier TEXT,
        category TEXT DEFAULT 'general',
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        value TEXT NOT NULL,
        category TEXT DEFAULT 'general',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS shifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        end_time DATETIME,
        total_sales REAL DEFAULT 0,
        total_orders INTEGER DEFAULT 0,
        status TEXT DEFAULT 'active'
      )`,
      `CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        method TEXT NOT NULL,
        status TEXT DEFAULT 'completed',
        transaction_id TEXT,
        processed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    for (const tableSQL of tables) {
      await new Promise((resolve, reject) => {
        db.run(tableSQL, (err) => {
          if (err) {
            console.error('Error creating table:', err);
            resolve();
          } else {
            resolve();
          }
        });
      });
    }

    await insertMinimalSampleData();
    console.log('Database setup complete');
  } catch (error) {
    console.error('Database setup error:', error);
  }
}

async function insertMinimalSampleData() {
  const userCount = await new Promise((resolve) => {
    db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
      resolve(row ? row.count : 0);
    });
  });

  if (userCount > 0) {
    console.log('Sample data already exists');
    return;
  }

  // Insert users with proper bcrypt hashing
  const users = [
    ['admin', 'admin123', 'admin', 'System Administrator'],
    ['manager', 'manager123', 'manager', 'Restaurant Manager'],
    ['waiter1', 'waiter123', 'waiter', 'John Doe'],
    ['kitchen1', 'kitchen123', 'kitchen', 'Chef Mike'],
    ['cashier1', 'cashier123', 'cashier', 'Jane Smith']
  ];

  for (const [username, password, role, fullName] of users) {
    const hashedPassword = await bcrypt.hash(password, 10);
    await new Promise((resolve) => {
      db.run('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)', 
        [username, hashedPassword, role, fullName], resolve);
    });
  }

  // Insert tables
  const tables = [
    ['T1', 4, 'main'], ['T2', 2, 'main'], ['T3', 6, 'main'], 
    ['T4', 4, 'patio'], ['T5', 8, 'private'], ['T6', 4, 'main'],
    ['T7', 2, 'bar'], ['T8', 6, 'main'], ['T9', 4, 'patio'], ['T10', 10, 'private']
  ];
  
  for (const [tableNumber, capacity, section] of tables) {
    await new Promise((resolve) => {
      db.run('INSERT INTO restaurant_tables (table_number, capacity, section) VALUES (?, ?, ?)', 
        [tableNumber, capacity, section], resolve);
    });
  }

  // Insert comprehensive menu items
  const menuItems = [
    // Appetizers
    ['Chicken Wings', 'Crispy buffalo wings with ranch dip', 12.99, 'Appetizers', 15, 'None'],
    ['Mozzarella Sticks', 'Golden fried mozzarella with marinara sauce', 8.99, 'Appetizers', 10, 'Dairy'],
    ['Nachos Supreme', 'Loaded nachos with cheese, jalapeños, and sour cream', 11.99, 'Appetizers', 12, 'Dairy'],
    ['Garlic Bread', 'Fresh baked bread with garlic butter', 6.99, 'Appetizers', 8, 'Gluten'],
    ['Calamari Rings', 'Crispy fried squid rings with aioli', 13.99, 'Appetizers', 12, 'Seafood'],
    
    // Main Courses
    ['Grilled Chicken', 'Herb-seasoned grilled chicken breast', 18.99, 'Main Courses', 25, 'None'],
    ['Beef Burger', 'Juicy beef patty with lettuce, tomato, and fries', 15.99, 'Main Courses', 20, 'Gluten'],
    ['Fish & Chips', 'Beer-battered fish with crispy fries', 16.99, 'Main Courses', 22, 'Seafood, Gluten'],
    ['Pasta Alfredo', 'Creamy fettuccine alfredo with parmesan', 14.99, 'Main Courses', 18, 'Dairy, Gluten'],
    ['BBQ Ribs', 'Slow-cooked ribs with BBQ sauce', 22.99, 'Main Courses', 30, 'None'],
    ['Vegetarian Pizza', 'Fresh vegetables on thin crust', 13.99, 'Main Courses', 20, 'Dairy, Gluten'],
    ['Salmon Fillet', 'Grilled Atlantic salmon with herbs', 24.99, 'Main Courses', 25, 'Seafood'],
    
    // Beverages
    ['Coca Cola', 'Classic soft drink', 2.99, 'Beverages', 2, 'None'],
    ['Fresh Orange Juice', 'Freshly squeezed orange juice', 4.99, 'Beverages', 3, 'None'],
    ['Coffee', 'Premium roasted coffee', 3.99, 'Beverages', 5, 'None'],
    ['Green Tea', 'Organic green tea', 2.99, 'Beverages', 4, 'None'],
    ['Beer', 'Cold draft beer', 5.99, 'Beverages', 2, 'Alcohol'],
    ['House Wine', 'Red or white wine', 7.99, 'Beverages', 2, 'Alcohol'],
    
    // Desserts
    ['Chocolate Cake', 'Rich chocolate layer cake', 7.99, 'Desserts', 5, 'Dairy, Gluten'],
    ['Ice Cream Sundae', 'Vanilla ice cream with toppings', 5.99, 'Desserts', 3, 'Dairy'],
    ['Apple Pie', 'Homemade apple pie with cinnamon', 6.99, 'Desserts', 5, 'Gluten'],
    ['Cheesecake', 'New York style cheesecake', 8.99, 'Desserts', 5, 'Dairy, Gluten']
  ];

  for (const [name, description, price, category, prepTime, allergens] of menuItems) {
    await new Promise((resolve) => {
      db.run('INSERT INTO menu_items (name, description, price, category, prep_time, allergens) VALUES (?, ?, ?, ?, ?, ?)', 
        [name, description, price, category, prepTime, allergens], resolve);
    });
  }

  // Insert inventory items
  const inventoryItems = [
    ['Chicken Breast', 50, 'lbs', 4.50, 10, 'Fresh Foods Co', 'meat'],
    ['Ground Beef', 30, 'lbs', 5.99, 8, 'Fresh Foods Co', 'meat'],
    ['Mozzarella Cheese', 20, 'lbs', 3.99, 5, 'Dairy Direct', 'dairy'],
    ['Fresh Vegetables', 25, 'lbs', 2.50, 10, 'Farm Fresh', 'produce'],
    ['Flour', 100, 'lbs', 0.89, 20, 'Baking Supply', 'dry goods'],
    ['Cooking Oil', 15, 'gallons', 12.99, 3, 'Restaurant Supply', 'oils'],
    ['Coffee Beans', 10, 'lbs', 8.99, 2, 'Coffee Roasters', 'beverages'],
    ['Beer Kegs', 5, 'kegs', 89.99, 1, 'Beverage Dist', 'alcohol']
  ];

  for (const [name, quantity, unit, cost, reorder, supplier, category] of inventoryItems) {
    await new Promise((resolve) => {
      db.run('INSERT INTO inventory (item_name, quantity, unit, cost_per_unit, reorder_level, supplier, category) VALUES (?, ?, ?, ?, ?, ?, ?)', 
        [name, quantity, unit, cost, reorder, supplier, category], resolve);
    });
  }

  // Insert default settings
  const defaultSettings = [
    ['restaurant_name', 'Professional Restaurant', 'general'],
    ['restaurant_phone', '(555) 123-4567', 'general'],
    ['restaurant_address', '123 Main Street, City, State 12345', 'general'],
    ['tax_rate', '8.25', 'billing'],
    ['service_charge', '15.00', 'billing'],
    ['currency', 'USD', 'billing'],
    ['auto_print_kitchen', 'true', 'printer'],
    ['auto_print_receipt', 'true', 'printer']
  ];

  for (const [key, value, category] of defaultSettings) {
    await new Promise((resolve) => {
      db.run('INSERT INTO settings (key, value, category) VALUES (?, ?, ?)', 
        [key, value, category], resolve);
    });
  }

  console.log('Comprehensive sample data inserted');
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      preload: path.join(__dirname, 'preload.cjs')
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    title: 'Restaurant POS System',
    show: false
  });

  if (isDev) {
    console.log('Loading development server at http://localhost:5173');
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    console.log('Loading production build from dist folder');
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    console.log('Main window is ready and shown');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Failed to load URL:', validatedURL, 'Error:', errorDescription);
    if (isDev) {
      console.log('Development server might not be ready yet. Retrying in 2 seconds...');
      setTimeout(() => {
        mainWindow.loadURL('http://localhost:5173');
      }, 2000);
    }
  });
}

function createKDSWindow() {
  kdsWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
    title: 'Kitchen Display System',
    show: false
  });

  if (isDev) {
    kdsWindow.loadURL('http://localhost:5173/kds');
  } else {
    kdsWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  kdsWindow.once('ready-to-show', () => {
    kdsWindow.show();
  });

  kdsWindow.on('closed', () => {
    kdsWindow = null;
  });
}

function createWaiterWindow() {
  waiterWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
    title: 'Waiter Terminal',
    show: false
  });

  if (isDev) {
    waiterWindow.loadURL('http://localhost:5173/waiter');
  } else {
    waiterWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  waiterWindow.once('ready-to-show', () => {
    waiterWindow.show();
  });

  waiterWindow.on('closed', () => {
    waiterWindow = null;
  });
}

function setupWebSocketServer() {
  wss = new WebSocket.Server({ port: 8080 });
  
  wss.on('connection', (ws) => {
    console.log('Client connected to WebSocket');
    
    ws.on('message', (message) => {
      const data = JSON.parse(message);
      wss.clients.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(data));
        }
      });
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
    });
  });
}

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Order',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.send('new-order');
            }
          }
        },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            // Open settings window
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Windows',
      submenu: [
        {
          label: 'Main POS',
          click: () => {
            if (mainWindow) {
              mainWindow.focus();
            } else {
              createMainWindow();
            }
          }
        },
        {
          label: 'Kitchen Display',
          click: () => {
            if (kdsWindow) {
              kdsWindow.focus();
            } else {
              createKDSWindow();
            }
          }
        },
        {
          label: 'Waiter Terminal',
          click: () => {
            if (waiterWindow) {
              waiterWindow.focus();
            } else {
              createWaiterWindow();
            }
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC handlers
ipcMain.handle('db-query', async (event, query, params = []) => {
  if (!dbInitialized) {
    throw new Error('Database not initialized yet');
  }
  
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Database query error:', err);
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
});

ipcMain.handle('db-run', async (event, query, params = []) => {
  if (!dbInitialized) {
    throw new Error('Database not initialized yet');
  }
  
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err) {
      if (err) {
        console.error('Database run error:', err);
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
});

ipcMain.handle('authenticate-user', async (event, username, password) => {
  if (!dbInitialized) {
    throw new Error('Database not initialized yet');
  }
  
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE username = ? AND active = 1', [username], async (err, row) => {
      if (err) {
        reject(err);
      } else if (row) {
        try {
          const isValid = await bcrypt.compare(password, row.password);
          if (isValid) {
            resolve({ 
              success: true, 
              user: { 
                id: row.id, 
                username: row.username, 
                role: row.role,
                full_name: row.full_name 
              } 
            });
          } else {
            resolve({ success: false, message: 'Invalid credentials' });
          }
        } catch (bcryptError) {
          console.error('Bcrypt error:', bcryptError);
          resolve({ success: false, message: 'Authentication error' });
        }
      } else {
        resolve({ success: false, message: 'User not found or inactive' });
      }
    });
  });
});

ipcMain.handle('create-user', async (event, userData) => {
  if (!dbInitialized) {
    throw new Error('Database not initialized yet');
  }
  
  try {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (username, password, role, full_name, email, phone) VALUES (?, ?, ?, ?, ?, ?)',
        [userData.username, hashedPassword, userData.role, userData.full_name, userData.email, userData.phone],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ success: true, id: this.lastID });
          }
        }
      );
    });
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('check-db-status', async (event) => {
  return dbInitialized;
});

ipcMain.handle('open-kitchen-display', async (event) => {
  if (kdsWindow) {
    kdsWindow.focus();
  } else {
    createKDSWindow();
  }
});

ipcMain.handle('open-waiter-terminal', async (event) => {
  if (waiterWindow) {
    waiterWindow.focus();
  } else {
    createWaiterWindow();
  }
});

app.whenReady().then(() => {
  console.log('Electron app is ready');
  initDatabase();
  createMainWindow();
  createMenu();
  setupWebSocketServer();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (wss) {
      wss.close();
    }
    if (db) {
      db.close();
    }
    app.quit();
  }
});

app.on('before-quit', () => {
  if (wss) {
    wss.close();
  }
  if (db) {
    db.close();
  }
});