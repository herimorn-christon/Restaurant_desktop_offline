import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  Database, 
  Printer, 
  Users, 
  DollarSign,
  Building,
  Phone,
  Mail,
  MapPin,
  Percent,
  CreditCard,
  FileText,
  Shield,
  Plus,
  Edit,
  Trash2,
  Key,
  Download,
  Upload,
  RotateCcw,
  Eye,
  EyeOff
} from 'lucide-react';
import { useDatabase } from '../contexts/DatabaseContext';

interface Setting {
  key: string;
  value: string;
}

interface User {
  id: number;
  username: string;
  role: string;
  full_name: string;
  email: string;
  phone: string;
  active: boolean;
  created_at: string;
}

export const SettingsScreen: React.FC = () => {
  const { query, run } = useDatabase();
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<User[]>([]);
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState({ 
    username: '', 
    password: '', 
    role: 'waiter', 
    full_name: '', 
    email: '', 
    phone: '' 
  });
  const [loading, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    loadSettings();
    loadUsers();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsData = await query('SELECT key, value FROM settings');
      const settingsMap: Record<string, string> = {};
      settingsData.forEach((setting: Setting) => {
        settingsMap[setting.key] = setting.value;
      });
      setSettings(settingsMap);
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadUsers = async () => {
    try {
      const usersData = await query('SELECT id, username, role, full_name, email, phone, active, created_at FROM users ORDER BY created_at DESC');
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const updateSetting = async (key: string, value: string) => {
    try {
      await run('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)', [key, value]);
      setSettings(prev => ({ ...prev, [key]: value }));
    } catch (error) {
      console.error('Error updating setting:', error);
    }
  };

  const saveAllSettings = async () => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        await updateSetting(key, value);
      }
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const addUser = async () => {
    if (!newUser.username || !newUser.password || !newUser.full_name) {
      alert('Please fill in all required fields');
      return;
    }
    
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.createUser(newUser);
        if (result.success) {
          setNewUser({ username: '', password: '', role: 'waiter', full_name: '', email: '', phone: '' });
          setShowAddUser(false);
          loadUsers();
          alert('User added successfully!');
        }
      }
    } catch (error) {
      console.error('Error adding user:', error);
      alert('Error adding user: ' + (error as Error).message);
    }
  };

  const toggleUserStatus = async (id: number, currentStatus: boolean) => {
    try {
      await run('UPDATE users SET active = ? WHERE id = ?', [!currentStatus, id]);
      loadUsers();
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  const deleteUser = async (id: number) => {
    if (confirm('Are you sure you want to delete this user?')) {
      try {
        await run('DELETE FROM users WHERE id = ?', [id]);
        loadUsers();
        alert('User deleted successfully!');
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Error deleting user');
      }
    }
  };

  const resetForm = () => {
    setNewUser({ username: '', password: '', role: 'waiter', full_name: '', email: '', phone: '' });
    setEditingUser(null);
    setShowAddUser(false);
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Building },
    { id: 'billing', label: 'Billing & Tax', icon: DollarSign },
    { id: 'printer', label: 'Printer', icon: Printer },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'database', label: 'Database', icon: Database }
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center">
              <Settings className="h-8 w-8 mr-3 text-blue-400" />
              System Settings
            </h1>
            <p className="text-gray-400 mt-2">Configure your restaurant POS system</p>
          </div>
          <button
            onClick={saveAllSettings}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
          >
            <Save className="h-5 w-5 mr-2" />
            {loading ? 'Saving...' : 'Save All Settings'}
          </button>
        </div>
        
        <div className="flex space-x-8">
          {/* Sidebar */}
          <div className="w-64">
            <nav className="space-y-2">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              {activeTab === 'general' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6 flex items-center">
                    <Building className="h-6 w-6 mr-3 text-blue-400" />
                    Restaurant Information
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <Building className="h-4 w-4 mr-2 text-gray-400" />
                        Restaurant Name
                      </label>
                      <input
                        type="text"
                        value={settings.restaurant_name || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, restaurant_name: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter restaurant name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <Phone className="h-4 w-4 mr-2 text-gray-400" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={settings.restaurant_phone || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, restaurant_phone: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                        Address
                      </label>
                      <textarea
                        value={settings.restaurant_address || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, restaurant_address: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={3}
                        placeholder="Enter complete address"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <Mail className="h-4 w-4 mr-2 text-gray-400" />
                        Email
                      </label>
                      <input
                        type="email"
                        value={settings.restaurant_email || ''}
                        onChange={(e) => setSettings(prev => ({ ...prev, restaurant_email: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter email address"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <CreditCard className="h-4 w-4 mr-2 text-gray-400" />
                        Currency
                      </label>
                      <select
                        value={settings.currency || 'USD'}
                        onChange={(e) => setSettings(prev => ({ ...prev, currency: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="INR">INR (₹)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'billing' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6 flex items-center">
                    <DollarSign className="h-6 w-6 mr-3 text-blue-400" />
                    Billing & Tax Settings
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <Percent className="h-4 w-4 mr-2 text-gray-400" />
                        Tax Rate (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.tax_rate || '8.25'}
                        onChange={(e) => setSettings(prev => ({ ...prev, tax_rate: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <Percent className="h-4 w-4 mr-2 text-gray-400" />
                        Service Charge (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={settings.service_charge || '15.00'}
                        onChange={(e) => setSettings(prev => ({ ...prev, service_charge: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 flex items-center">
                        <FileText className="h-4 w-4 mr-2 text-gray-400" />
                        Invoice Prefix
                      </label>
                      <input
                        type="text"
                        value={settings.invoice_prefix || 'INV-'}
                        onChange={(e) => setSettings(prev => ({ ...prev, invoice_prefix: e.target.value }))}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="INV-"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Auto-apply Service Charge</label>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={settings.auto_service_charge === 'true'}
                          onChange={(e) => setSettings(prev => ({ ...prev, auto_service_charge: e.target.checked.toString() }))}
                          className="mr-2"
                        />
                        <span className="text-gray-300">Automatically add service charge to orders</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'printer' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6 flex items-center">
                    <Printer className="h-6 w-6 mr-3 text-blue-400" />
                    Printer Configuration
                  </h2>
                  <div className="space-y-6">
                    <div className="bg-gray-700 rounded-lg p-4">
                      <h3 className="text-lg font-medium mb-4">Kitchen Printer</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Printer Name</label>
                          <input
                            type="text"
                            value={settings.kitchen_printer_name || ''}
                            onChange={(e) => setSettings(prev => ({ ...prev, kitchen_printer_name: e.target.value }))}
                            className="w-full bg-gray-600 border border-gray-500 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Kitchen Printer"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Auto Print</label>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={settings.auto_print_kitchen === 'true'}
                              onChange={(e) => setSettings(prev => ({ ...prev, auto_print_kitchen: e.target.checked.toString() }))}
                              className="mr-2"
                            />
                            <span className="text-gray-300">Auto print kitchen orders</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-700 rounded-lg p-4">
                      <h3 className="text-lg font-medium mb-4">Receipt Printer</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Printer Name</label>
                          <input
                            type="text"
                            value={settings.receipt_printer_name || ''}
                            onChange={(e) => setSettings(prev => ({ ...prev, receipt_printer_name: e.target.value }))}
                            className="w-full bg-gray-600 border border-gray-500 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Receipt Printer"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Auto Print</label>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={settings.auto_print_receipt === 'true'}
                              onChange={(e) => setSettings(prev => ({ ...prev, auto_print_receipt: e.target.checked.toString() }))}
                              className="mr-2"
                            />
                            <span className="text-gray-300">Auto print receipts</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'users' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold flex items-center">
                      <Users className="h-6 w-6 mr-3 text-blue-400" />
                      User Management
                    </h2>
                    <button
                      onClick={() => setShowAddUser(true)}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add User
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {users.map(user => (
                      <div key={user.id} className="bg-gray-700 rounded-lg p-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="font-medium text-white">{user.full_name || user.username}</h3>
                            <p className="text-sm text-gray-400">@{user.username} • {user.role}</p>
                            <p className="text-xs text-gray-500">
                              {user.email && `${user.email} • `}
                              {user.phone && `${user.phone} • `}
                              Created: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => toggleUserStatus(user.id, user.active)}
                              className={`p-2 rounded ${user.active ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                              title={user.active ? 'Deactivate User' : 'Activate User'}
                            >
                              {user.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button className="text-blue-400 hover:text-blue-300 p-2">
                              <Edit className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => deleteUser(user.id)}
                              className="text-red-400 hover:text-red-300 p-2"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add User Modal */}
                  {showAddUser && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                      <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
                        <h3 className="text-xl font-bold text-white mb-4">Add New User</h3>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium mb-2">Full Name *</label>
                            <input
                              type="text"
                              value={newUser.full_name}
                              onChange={(e) => setNewUser(prev => ({ ...prev, full_name: e.target.value }))}
                              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="Enter full name"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Username *</label>
                            <input
                              type="text"
                              value={newUser.username}
                              onChange={(e) => setNewUser(prev => ({ ...prev, username: e.target.value }))}
                              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="Enter username"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Password *</label>
                            <div className="relative">
                              <input
                                type={showPassword ? "text" : "password"}
                                value={newUser.password}
                                onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Enter password"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Role</label>
                            <select
                              value={newUser.role}
                              onChange={(e) => setNewUser(prev => ({ ...prev, role: e.target.value }))}
                              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="waiter">Waiter</option>
                              <option value="kitchen">Kitchen Staff</option>
                              <option value="cashier">Cashier</option>
                              <option value="manager">Manager</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Email</label>
                            <input
                              type="email"
                              value={newUser.email}
                              onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="Enter email"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">Phone</label>
                            <input
                              type="tel"
                              value={newUser.phone}
                              onChange={(e) => setNewUser(prev => ({ ...prev, phone: e.target.value }))}
                              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="Enter phone number"
                            />
                          </div>
                        </div>
                        <div className="flex space-x-3 mt-6">
                          <button
                            onClick={resetForm}
                            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={addUser}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                          >
                            Add User
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'database' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6 flex items-center">
                    <Database className="h-6 w-6 mr-3 text-blue-400" />
                    Database Management
                  </h2>
                  <div className="space-y-6">
                    <div className="bg-gray-700 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-medium text-white">Backup Database</h3>
                          <p className="text-sm text-gray-400">Create a backup of your restaurant data</p>
                        </div>
                        <Download className="h-6 w-6 text-blue-400" />
                      </div>
                      <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Create Backup
                      </button>
                    </div>
                    
                    <div className="bg-gray-700 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-medium text-white">Restore Database</h3>
                          <p className="text-sm text-gray-400">Restore from a previous backup</p>
                        </div>
                        <Upload className="h-6 w-6 text-yellow-400" />
                      </div>
                      <button className="bg-yellow-600 hover:bg-yellow-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Restore Backup
                      </button>
                    </div>
                    
                    <div className="bg-red-900/20 border border-red-800 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-medium text-white">Reset Database</h3>
                          <p className="text-sm text-red-300">Clear all data and reset to default</p>
                        </div>
                        <RotateCcw className="h-6 w-6 text-red-400" />
                      </div>
                      <button className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Reset Database
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};