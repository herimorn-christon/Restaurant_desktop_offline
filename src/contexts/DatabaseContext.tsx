import React, { createContext, useContext, ReactNode, useState, useEffect } from 'react';

interface DatabaseContextType {
  query: (sql: string, params?: any[]) => Promise<any[]>;
  run: (sql: string, params?: any[]) => Promise<{ lastID: number; changes: number }>;
  isReady: boolean;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};

interface DatabaseProviderProps {
  children: ReactNode;
}

export const DatabaseProvider: React.FC<DatabaseProviderProps> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const checkDatabaseStatus = async () => {
      if (window.electronAPI) {
        try {
          // Set ready immediately to prevent long loading
          setIsReady(true);
        } catch (error) {
          console.error('Error checking database status:', error);
          setIsReady(true); // Set to true even on error
        }
      } else {
        // For web version, set ready immediately
        setIsReady(true);
      }
    };

    checkDatabaseStatus();
  }, []);

  const query = async (sql: string, params: any[] = []): Promise<any[]> => {
    if (window.electronAPI) {
      try {
        return await window.electronAPI.dbQuery(sql, params);
      } catch (error) {
        console.error('Database query error:', error);
        return [];
      }
    }
    return [];
  };

  const run = async (sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> => {
    if (window.electronAPI) {
      try {
        return await window.electronAPI.dbRun(sql, params);
      } catch (error) {
        console.error('Database run error:', error);
        return { lastID: 0, changes: 0 };
      }
    }
    return { lastID: 0, changes: 0 };
  };

  return (
    <DatabaseContext.Provider value={{ query, run, isReady }}>
      {children}
    </DatabaseContext.Provider>
  );
};