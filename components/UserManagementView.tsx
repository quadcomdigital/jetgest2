
import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface UserManagementViewProps {
  users: User[];
  onAddUser: (u: User) => void;
  onUpdateUser?: (u: User) => void; // New prop for updates
  onDeleteUser: (id: string) => void;
  currentUserId: string;
}

const UserManagementView: React.FC<UserManagementViewProps> = ({ users, onAddUser, onUpdateUser, onDeleteUser, currentUserId }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [formData, setFormData] = useState<Partial<User>>({
    name: '',
    pin: '',
    role: UserRole.WAITER,
  });

  const openAdd = () => {
    setEditingUser(null);
    setFormData({ name: '', pin: '', role: UserRole.WAITER });
    setIsModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setFormData({ name: user.name, pin: user.pin, role: user.role });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingUser && onUpdateUser) {
        const updatedUser: User = {
            ...editingUser,
            name: formData.name || editingUser.name,
            pin: formData.pin || editingUser.pin,
            role: formData.role || editingUser.role
        };
        onUpdateUser(updatedUser);
    } else {
        const newUser: User = {
            id: Date.now().toString(),
            name: formData.name || 'New User',
            pin: formData.pin || '0000',
            role: formData.role || UserRole.WAITER,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`
        };
        onAddUser(newUser);
    }
    
    setIsModalOpen(false);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Gestione Staff</h1>
            <p className="text-gray-500 font-medium">Gestisci accessi e ruoli del personale.</p>
          </div>
          <button 
            onClick={openAdd}
            className="bg-[#2563eb] text-white px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl flex items-center gap-2"
          >
            <i className="fa-solid fa-user-plus"></i> Nuovo Membro
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {users.map(user => (
            <div key={user.id} className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-50 flex flex-col items-center text-center relative group">
               <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                    onClick={() => openEdit(user)}
                    className="w-8 h-8 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center hover:bg-blue-100 transition-colors"
                  >
                    <i className="fa-solid fa-pen text-xs"></i>
                  </button>
                  {user.id !== currentUserId && (
                    <button 
                      onClick={() => onDeleteUser(user.id)}
                      className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors"
                    >
                      <i className="fa-solid fa-trash text-xs"></i>
                    </button>
                  )}
               </div>
              
              <div className="w-20 h-20 rounded-full bg-gray-50 mb-4 p-1">
                <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full" />
              </div>
              
              <h3 className="text-lg font-black text-gray-900">{user.name}</h3>
              <p className="text-xs font-bold text-gray-400 mt-1 mb-4">PIN: {user.pin}</p>
              
              <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                user.role === UserRole.SUPER_ADMIN ? 'bg-purple-100 text-purple-600' :
                user.role === UserRole.SHOP_MANAGER ? 'bg-blue-100 text-blue-600' :
                'bg-green-100 text-green-600'
              }`}>
                {user.role.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl relative z-10 p-10 animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-8">{editingUser ? 'Modifica Utente' : 'Aggiungi Staff'}</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome</label>
                <input 
                  type="text" 
                  required
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">PIN (4 Cifre)</label>
                <input 
                  type="text" 
                  pattern="\d{4}"
                  maxLength={4}
                  required
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100"
                  value={formData.pin}
                  onChange={e => setFormData({...formData, pin: e.target.value})}
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Ruolo</label>
                <select 
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 appearance-none"
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
                >
                  <option value={UserRole.WAITER}>Waiter</option>
                  <option value={UserRole.SHOP_MANAGER}>Shop Manager</option>
                  <option value={UserRole.SUPER_ADMIN}>Super Admin</option>
                </select>
              </div>
              <button 
                type="submit"
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all mt-4"
              >
                {editingUser ? 'Salva Modifiche' : 'Crea Utente'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementView;
