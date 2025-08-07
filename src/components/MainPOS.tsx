import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  Users, 
  Settings, 
  LogOut, 
  Plus, 
  Minus,
  Trash2,
  CreditCard,
  Monitor,
  UserCheck,
  Home,
  Package,
  BarChart3,
  Menu as MenuIcon,
  ClipboardList,
  ChefHat,
  Utensils
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useDatabase } from '../contexts/DatabaseContext';
import { Dashboard } from './Dashboard';
import { MenuManagement } from './MenuManagement';
import { InventoryManagement } from './InventoryManagement';
import { ReportsScreen } from './ReportsScreen';
import { SettingsScreen } from './SettingsScreen';
import { CustomerManagement } from './CustomerManagement';

interface MenuItem {
  id: number;
  name: string;
  price: number;
  category: string;
  description: string;
  available: boolean;
}

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

interface Table {
  id: number;
  table_number: string;
  capacity: number;
  status: string;
}

export const MainPOS: React.FC = () => {
  const { user, logout } = useAuth();
  const { query, run } = useDatabase();
  const [activeView, setActiveView] = useState('dashboard');
  const [currentOrder, setCurrentOrder] = useState<OrderItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    if (activeView === 'pos') {
      loadMenuItems();
      loadTables();
    }
  }, [activeView]);

  const loadMenuItems = async () => {
    try {
      const items = await query('SELECT * FROM menu_items WHERE available = 1');
      setMenuItems(items);
      const uniqueCategories = ['All', ...new Set(items.map(item => item.category))];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error loading menu items:', error);
    }
  };

  const loadTables = async () => {
    try {
      const tablesData = await query('SELECT * FROM restaurant_tables ORDER BY table_number');
      setTables(tablesData);
    } catch (error) {
      console.error('Error loading tables:', error);
    }
  };

  const addToOrder = (item: MenuItem) => {
    const existingItem = currentOrder.find(orderItem => orderItem.id === item.id);
    if (existingItem) {
      setCurrentOrder(currentOrder.map(orderItem =>
        orderItem.id === item.id
          ? { ...orderItem, quantity: orderItem.quantity + 1 }
          : orderItem
      ));
    } else {
      setCurrentOrder([...currentOrder, {
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: 1
      }]);
    }
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      setCurrentOrder(currentOrder.filter(item => item.id !== id));
    } else {
      setCurrentOrder(currentOrder.map(item =>
        item.id === id ? { ...item, quantity } : item
      ));
    }
  };

  const removeFromOrder = (id: number) => {
    setCurrentOrder(currentOrder.filter(item => item.id !== id));
  };

  const calculateTotal = () => {
    const subtotal = currentOrder.reduce((total, item) => total + (item.price * item.quantity), 0);
    const tax = subtotal * 0.0825; // 8.25% tax
    return {
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      total: (subtotal + tax).toFixed(2)
    };
  };

  const processOrder = async () => {
    if (!selectedTable || currentOrder.length === 0) return;

    try {
      const totals = calculateTotal();
      
      // Create order
      const orderResult = await run(
        'INSERT INTO orders (table_id, waiter_id, status, subtotal, tax_amount, total_amount) VALUES (?, ?, ?, ?, ?, ?)',
        [selectedTable.id, user?.id, 'pending', totals.subtotal, totals.tax, totals.total]
      );

      // Add order items
      for (const item of currentOrder) {
        await run(
          'INSERT INTO order_items (order_id, menu_item_id, quantity, price) VALUES (?, ?, ?, ?)',
          [orderResult.lastID, item.id, item.quantity, item.price]
        );
      }

      // Update table status
      await run('UPDATE restaurant_tables SET status = ? WHERE id = ?', ['occupied', selectedTable.id]);

      // Clear current order
      setCurrentOrder([]);
      setSelectedTable(null);
      loadTables();

      alert('Order placed successfully!');
    } catch (error) {
      console.error('Error processing order:', error);
      alert('Error processing order');
    }
  };

  const openKitchenDisplay = async () => {
    if (window.electronAPI) {
      await window.electronAPI.openKitchenDisplay();
    } else {
      window.open('/kds', '_blank', 'width=1200,height=800');
    }
  };

  const openWaiterTerminal = async () => {
    if (window.electronAPI) {
      await window.electronAPI.openWaiterTerminal();
    } else {
      window.open('/waiter', '_blank', 'width=800,height=600');
    }
  };

  const filteredMenuItems = selectedCategory === 'All' 
    ? menuItems 
    : menuItems.filter(item => item.category === selectedCategory);

  const totals = calculateTotal();

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'pos', label: 'Point of Sale', icon: ShoppingCart },
    { id: 'menu', label: 'Menu Management', icon: MenuIcon },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'menu':
        return <MenuManagement />;
      case 'customers':
        return <CustomerManagement />;
      case 'inventory':
        return <InventoryManagement />;
      case 'reports':
        return <ReportsScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return (
          <div className="flex h-full">
            {/* Menu Section */}
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-4 text-white flex items-center">
                  <Utensils className="h-6 w-6 mr-3 text-blue-400" />
                  Menu Items
                </h2>
                <div className="flex flex-wrap gap-2 mb-6">
                  {categories.map(category => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-full font-medium transition-all duration-200 ${
                        selectedCategory === category
                          ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform scale-105'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredMenuItems.map(item => (
                  <div
                    key={item.id}
                    className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 hover:from-gray-700 hover:to-gray-800 transition-all duration-300 cursor-pointer border border-gray-700 hover:border-blue-500 hover:shadow-xl transform hover:scale-105"
                    onClick={() => addToOrder(item)}
                  >
                    <div className="mb-3">
                      <h3 className="font-bold text-lg mb-2 text-white truncate">{item.name}</h3>
                      <p className="text-gray-400 text-sm mb-3 line-clamp-2">{item.description}</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold text-green-400">${item.price.toFixed(2)}</span>
                      <span className="text-xs text-white bg-blue-600 px-3 py-1 rounded-full font-medium">
                        {item.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {filteredMenuItems.length === 0 && (
                <div className="text-center py-12">
                  <MenuIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-400 mb-2">No items found</h3>
                  <p className="text-gray-500">Try selecting a different category</p>
                </div>
              )}
            </div>

            {/* Order Section */}
            <div className="w-96 bg-gradient-to-b from-gray-800 to-gray-900 border-l border-gray-700 flex flex-col">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-bold mb-4 flex items-center text-white">
                  <ShoppingCart className="h-6 w-6 mr-3 text-green-400" />
                  Current Order
                </h2>

                {/* Table Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-gray-300">Select Table</label>
                  <select
                    value={selectedTable?.id || ''}
                    onChange={(e) => {
                      const table = tables.find(t => t.id === parseInt(e.target.value));
                      setSelectedTable(table || null);
                    }}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Choose a table...</option>
                    {tables.filter(table => table.status === 'available').map(table => (
                      <option key={table.id} value={table.id}>
                        Table {table.table_number} (Seats {table.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Order Items */}
              <div className="flex-1 overflow-y-auto p-6">
                {currentOrder.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400">No items in order</p>
                    <p className="text-gray-500 text-sm mt-2">Click menu items to add them</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentOrder.map(item => (
                      <div key={item.id} className="bg-gray-700 rounded-lg p-4 border border-gray-600">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-medium text-white flex-1 pr-2">{item.name}</h4>
                          <button
                            onClick={() => removeFromOrder(item.id)}
                            className="text-red-400 hover:text-red-300 p-1 hover:bg-red-900/20 rounded"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-green-400 font-bold">${item.price.toFixed(2)}</span>
                          <div className="flex items-center space-x-3 bg-gray-600 rounded-lg p-1">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="p-1 hover:bg-gray-500 rounded text-white"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-8 text-center text-white font-medium">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="p-1 hover:bg-gray-500 rounded text-white"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Summary */}
              {currentOrder.length > 0 && (
                <div className="p-6 border-t border-gray-700 bg-gray-800">
                  <div className="space-y-2 mb-4 text-white">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>${totals.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax (8.25%):</span>
                      <span>${totals.tax}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg border-t border-gray-600 pt-2">
                      <span>Total:</span>
                      <span className="text-green-400">${totals.total}</span>
                    </div>
                  </div>
                  <button
                    onClick={processOrder}
                    disabled={!selectedTable}
                    className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center shadow-lg"
                  >
                    <CreditCard className="h-5 w-5 mr-2" />
                    Process Order
                  </button>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex">
      {/* Compact Static Sidebar */}
      <div className="w-64 bg-gradient-to-b from-gray-800 to-gray-900 border-r border-gray-700 flex flex-col fixed h-full">
        <div className="p-4 border-b border-gray-700">
          <h1 className="text-lg font-bold text-white mb-3 flex items-center">
            <ChefHat className="h-5 w-5 mr-2 text-blue-400" />
            Restaurant POS
          </h1>
          <div className="flex items-center space-x-2 p-2 bg-gray-700 rounded-lg">
            <UserCheck className="h-4 w-4 text-blue-400" />
            <div>
              <span className="text-white font-medium text-sm">{user?.full_name || user?.username}</span>
              <p className="text-gray-400 text-xs">{user?.role}</p>
            </div>
          </div>
        </div>
        
        <nav className="px-3 py-4 space-y-1 flex-1">
          {sidebarItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg font-medium transition-all duration-200 text-sm ${
                  activeView === item.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 space-y-2">
          <button 
            onClick={openKitchenDisplay}
            className="w-full p-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-lg transition-all duration-200 flex items-center justify-center font-medium text-sm shadow-lg"
            title="Open Kitchen Display"
          >
            <Monitor className="h-4 w-4 mr-2" />
            Kitchen
          </button>
          <button 
            onClick={openWaiterTerminal}
            className="w-full p-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg transition-all duration-200 flex items-center justify-center font-medium text-sm shadow-lg"
            title="Open Waiter Terminal"
          >
            <ClipboardList className="h-4 w-4 mr-2" />
            Waiter
          </button>
          <button 
            onClick={logout}
            className="w-full p-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 rounded-lg transition-all duration-200 flex items-center justify-center font-medium text-sm shadow-lg"
            title="Logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col ml-64">
        {renderContent()}
      </div>
    </div>
  );
};