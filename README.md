# Professional Restaurant POS System

A comprehensive desktop Point of Sale (POS) system built with Electron, React, TypeScript, and SQLite for restaurants.

## 🚀 Features

### Core Modules
- **Authentication & User Management** - Secure login with role-based access (bcrypt encryption)
- **Dashboard** - Real-time analytics with sales metrics and inventory alerts
- **Table & Floor Management** - Visual table layout with status tracking
- **Menu Management** - Complete CRUD operations for menu items with categories
- **Order Management** - Fast order processing with real-time updates
- **Kitchen Display System (KDS)** - Separate window for kitchen operations
- **Waiter Terminal** - Mobile-friendly interface for waitstaff
- **Billing & Invoicing** - Tax calculations and receipt generation
- **Customer Management** - Customer database with loyalty tracking
- **Inventory Management** - Stock tracking with reorder alerts
- **Multi-Terminal Support** - WebSocket-based real-time synchronization

### Technical Features
- **Desktop Application** - Native Electron app with system integration
- **SQLite Database** - Local database with complete schema and sample data
- **Real-time Updates** - WebSocket communication between terminals
- **Encrypted Storage** - Secure credential management with bcrypt
- **Professional UI** - Modern dark theme with responsive design
- **Multi-Window Support** - Separate windows for POS, KDS, and Waiter terminals

## 📦 Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Development Mode** (Web + Electron)
   ```bash
   npm run electron-dev
   ```

3. **Web Development Only**
   ```bash
   npm run dev
   ```

4. **Build Desktop Application**
   ```bash
   npm run dist
   ```

### Default Credentials
- **Username**: `admin`
- **Password**: `admin123`

## 🗄️ Database Schema

The system uses SQLite with comprehensive schema including:

### Core Tables
- `users` - User authentication and roles
- `restaurant_tables` - Table management with status
- `menu_items` - Menu items with categories and pricing
- `orders` - Order headers with totals
- `order_items` - Individual order line items
- `customers` - Customer information and loyalty
- `inventory` - Stock management with reorder levels
- `settings` - System configuration

### Sample Data Included
- **10 Restaurant Tables** - Various capacities and layouts
- **19 Menu Items** - Across 4 categories (Appetizers, Main Courses, Beverages, Desserts)
- **5 Sample Customers** - With loyalty points
- **8 Inventory Items** - With stock levels and reorder points
- **System Settings** - Tax rates, restaurant info, printer config

## 🖥️ Application Structure

### Main POS Terminal
- **Dashboard** - Sales analytics and inventory alerts
- **Point of Sale** - Order processing with table selection
- **Menu Management** - Add/edit/delete menu items
- **Inventory Management** - Stock tracking and reorder alerts
- **Reports** - Sales and operational reports (coming soon)
- **Settings** - System configuration (coming soon)

### Kitchen Display System (KDS)
- Real-time order display
- Order status management (pending → preparing → ready)
- Time tracking for orders
- Bump functionality

### Waiter Terminal
- Ready-to-serve order notifications
- Order details and status
- Serve order functionality
- Mobile-optimized interface

## 🔧 Technical Architecture

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **React Router** for navigation

### Backend
- **Electron** for desktop application
- **SQLite3** for local database
- **WebSocket** for real-time communication
- **bcrypt** for password encryption
- **electron-store** for settings

### Security Features
- Encrypted password storage
- Role-based access control
- Local data storage (offline capable)
- Secure IPC communication

## 🚀 Development

### Project Structure
```
src/
├── components/          # React components
│   ├── Dashboard.tsx    # Analytics dashboard
│   ├── MainPOS.tsx      # Main POS interface
│   ├── MenuManagement.tsx
│   ├── InventoryManagement.tsx
│   ├── KitchenDisplay.tsx
│   ├── WaiterTerminal.tsx
│   └── LoginScreen.tsx
├── contexts/           # React contexts
│   ├── AuthContext.tsx
│   └── DatabaseContext.tsx
└── types/             # TypeScript definitions

electron/
├── main.js            # Electron main process
└── preload.js         # Preload script for IPC
```

### Key Features Implementation

#### Real-time Communication
- WebSocket server on port 8080
- Automatic order updates across terminals
- Live status synchronization

#### Database Operations
- Complete CRUD operations
- Transaction support
- Foreign key relationships
- Automatic sample data insertion

#### Multi-Window Management
- Main POS window
- Kitchen Display System window
- Waiter Terminal window
- Menu-based window switching

## 📊 Sample Data

The application comes pre-loaded with realistic sample data:

### Menu Items (19 items)
- **Appetizers**: Wings, Mozzarella Sticks, Nachos, Garlic Bread
- **Main Courses**: Grilled Chicken, Burger, Fish & Chips, Pasta, Ribs, Pizza
- **Beverages**: Soda, Juice, Coffee, Tea, Beer
- **Desserts**: Chocolate Cake, Ice Cream, Apple Pie, Cheesecake

### Inventory Items (8 items)
- Chicken Breast, Ground Beef, Cheese, Vegetables
- With realistic quantities, units, and reorder levels

### Restaurant Tables (10 tables)
- Various capacities (2-8 people)
- Status tracking (available/occupied)

## 🔒 Security & Data

### Data Storage
- SQLite database stored in user data directory
- Automatic database backup functionality
- Settings stored securely with electron-store

### Authentication
- bcrypt password hashing
- Session management
- Role-based access control

## 🛠️ Building for Production

### Windows
```bash
npm run dist
```
Creates NSIS installer in `dist-electron/`

### macOS
```bash
npm run dist
```
Creates DMG package in `dist-electron/`

### Linux
```bash
npm run dist
```
Creates AppImage in `dist-electron/`

## 📝 Usage Guide

### Getting Started
1. Launch the application
2. Login with admin/admin123
3. Explore the dashboard for overview
4. Use Point of Sale for order processing
5. Manage menu items and inventory
6. Open additional terminals via menu

### Order Processing
1. Select a table from dropdown
2. Add items by clicking menu items
3. Adjust quantities as needed
4. Review order total with tax
5. Process order to send to kitchen

### Kitchen Operations
1. Open Kitchen Display from menu
2. View incoming orders in real-time
3. Update order status as cooking progresses
4. Mark orders ready when complete

### Waiter Operations
1. Open Waiter Terminal from menu
2. View ready-to-serve orders
3. Check order details
4. Mark orders as served

## 🤝 Support

This is a complete, production-ready restaurant POS system with:
- ✅ Full SQLite database with sample data
- ✅ Multi-terminal support with real-time sync
- ✅ Professional UI/UX design
- ✅ Comprehensive order management
- ✅ Inventory tracking with alerts
- ✅ Customer management
- ✅ Secure authentication
- ✅ Desktop application packaging

For technical support or customization requests, please refer to the code documentation and comments throughout the application.

## 📄 License

Professional Restaurant POS System - All rights reserved.