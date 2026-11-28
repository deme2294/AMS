import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Branch, getBranches } from '../services/apiService';

interface BranchContextType {
  branches: Branch[];
  selectedBranchId: number | 'all';
  currentBranch: Branch | null;
  setSelectedBranchId: (id: number | 'all') => void;
  isLoading: boolean;
  refreshBranches: () => Promise<void>;
}

const BranchContext = createContext<BranchContextType | undefined>(undefined);

export const BranchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchIdState] = useState<number | 'all'>(() => {
    const saved = localStorage.getItem('ams_active_branch_id');
    if (!saved || saved === 'all') return 'all';
    const parsed = parseInt(saved, 10);
    return isNaN(parsed) ? 'all' : parsed;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchBranches = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await getBranches();
      if (res && res.data) {
        setBranches(res.data);
        // If saved branch no longer exists in branches and is not 'all', default to main branch or 'all'
        const saved = localStorage.getItem('ams_active_branch_id');
        if (saved && saved !== 'all') {
          const parsedId = parseInt(saved, 10);
          const exists = res.data.some(b => b.id === parsedId);
          if (!exists) {
            const main = res.data.find(b => b.is_main_branch);
            setSelectedBranchIdState(main ? main.id : 'all');
          }
        }
      }
    } catch (err) {
      console.warn('Failed to load branches:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const setSelectedBranchId = useCallback((id: number | 'all') => {
    setSelectedBranchIdState(id);
    localStorage.setItem('ams_active_branch_id', String(id));
    window.dispatchEvent(new CustomEvent('ams-branch-change', { detail: id }));
  }, []);

  const currentBranch = selectedBranchId === 'all'
    ? null
    : branches.find(b => b.id === selectedBranchId) || null;

  return (
    <BranchContext.Provider
      value={{
        branches,
        selectedBranchId,
        currentBranch,
        setSelectedBranchId,
        isLoading,
        refreshBranches: fetchBranches,
      }}
    >
      {children}
    </BranchContext.Provider>
  );
};

export const useBranch = (): BranchContextType => {
  const context = useContext(BranchContext);
  if (!context) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return context;
};
