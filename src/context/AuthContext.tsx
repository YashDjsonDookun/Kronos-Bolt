import { createContext, useContext, useState, ReactNode } from 'react';
import { KronosUser, UserRole, ConsultantProfile, BAPerimeter, MOEPerimeter } from '../types';

interface AuthContextValue {
  user: KronosUser | null;
  login: (role: UserRole) => void;
  logout: () => void;
  consultants: ConsultantProfile[];
  getBAsByPerimeter: (perimeter: BAPerimeter) => ConsultantProfile[];
  getMOEsByPerimeter: (perimeter: MOEPerimeter) => ConsultantProfile[];
  addConsultant: (consultant: ConsultantProfile) => void;
}

const DEMO_USERS: Record<UserRole, KronosUser> = {
  'pmo': { id: 'u1', name: 'Olivier Renard', email: 'o.renard@accenture.com', role: 'pmo', perimeter: 'ALL', avatar: 'OR' },
  'moa-lead': { id: 'u2', name: 'Marie Dupont', email: 'm.dupont@accenture.com', role: 'moa-lead', perimeter: 'MOA INTERNATIONAL', avatar: 'MD' },
  'moe-team-lead': { id: 'u5', name: 'Romain Lefèvre', email: 'r.lefevre@accenture.com', role: 'moe-team-lead', perimeter: 'GLE MOE', avatar: 'RL' },
  'business-analyst': { id: 'u3', name: 'Sophie Bernard', email: 's.bernard@accenture.com', role: 'business-analyst', perimeter: 'INTERNATIONAL BA', avatar: 'SB' },
  'moe-consultant': { id: 'u4', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', role: 'moe-consultant', perimeter: 'GLE MOE', avatar: 'JP' },
};

export const CONSULTANT_REGISTRY: ConsultantProfile[] = [
  { id: 'ba1', name: 'Sophie Bernard', email: 's.bernard@accenture.com', role: 'business-analyst', perimeter: 'INTERNATIONAL BA', avatar: 'SB' },
  { id: 'ba2', name: 'Camille Moreau', email: 'c.moreau@accenture.com', role: 'business-analyst', perimeter: 'INTERNATIONAL BA', avatar: 'CM' },
  { id: 'ba3', name: 'Lucas Petit', email: 'l.petit@accenture.com', role: 'business-analyst', perimeter: 'INTELLIMATCH MOA', avatar: 'LP' },
  { id: 'ba4', name: 'Amandine Rolland', email: 'a.rolland@accenture.com', role: 'business-analyst', perimeter: 'INTELLIMATCH MOA', avatar: 'AR' },
  { id: 'ba5', name: 'Thomas Girard', email: 't.girard@accenture.com', role: 'business-analyst', perimeter: 'RDJ CRE MOA', avatar: 'TG' },
  { id: 'moe1', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', role: 'moe-consultant', perimeter: 'GLE MOE', avatar: 'JP' },
  { id: 'moe2', name: 'Fatou Diallo', email: 'f.diallo@accenture.com', role: 'moe-consultant', perimeter: 'GLE MOE', avatar: 'FD' },
  { id: 'moe3', name: 'Nicolas Blanc', email: 'n.blanc@accenture.com', role: 'moe-consultant', perimeter: 'BGC MOE', avatar: 'NB' },
  { id: 'moe4', name: 'Hélène Vidal', email: 'h.vidal@accenture.com', role: 'moe-consultant', perimeter: 'BGC MOE', avatar: 'HV' },
  { id: 'moe5', name: 'Mehdi Azoulay', email: 'm.azoulay@accenture.com', role: 'moe-consultant', perimeter: 'MOTEUR MOE', avatar: 'MA' },
  { id: 'moe6', name: 'Céline Dupuis', email: 'c.dupuis@accenture.com', role: 'moe-consultant', perimeter: 'PARAMETRAGE MOE', avatar: 'CD' },
  { id: 'moe7', name: 'Olivier Mestre', email: 'o.mestre@accenture.com', role: 'moe-consultant', perimeter: 'PSGL MOE', avatar: 'OM' },
  { id: 'moe8', name: 'Sarah Leconte', email: 's.leconte@accenture.com', role: 'moe-consultant', perimeter: 'CRUDIE MOE', avatar: 'SL' },
  { id: 'moe9', name: 'Antoine Faure', email: 'a.faure@accenture.com', role: 'moe-consultant', perimeter: 'IDL MOE', avatar: 'AF' },
  { id: 'moe10', name: 'Julie Renaud', email: 'j.renaud@accenture.com', role: 'moe-consultant', perimeter: 'INTELLIMATCH MOE', avatar: 'JR' },
];

const AuthContext = createContext<AuthContextValue>({
  user: null, login: () => {}, logout: () => {},
  consultants: CONSULTANT_REGISTRY,
  getBAsByPerimeter: () => [],
  getMOEsByPerimeter: () => [],
  addConsultant: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<KronosUser | null>(null);
  const [consultants, setConsultants] = useState<ConsultantProfile[]>(CONSULTANT_REGISTRY);
  const login = (role: UserRole) => setUser(DEMO_USERS[role]);
  const logout = () => setUser(null);
  const getBAsByPerimeter = (p: BAPerimeter) => consultants.filter(c => c.role === 'business-analyst' && c.perimeter === p);
  const getMOEsByPerimeter = (p: MOEPerimeter) => consultants.filter(c => c.role === 'moe-consultant' && c.perimeter === p);
  const addConsultant = (consultant: ConsultantProfile) => setConsultants(prev => [...prev, consultant]);
  return (
    <AuthContext.Provider value={{ user, login, logout, consultants, getBAsByPerimeter, getMOEsByPerimeter, addConsultant }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
