
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { MOCK_USERS } from '../constants';

interface LoginViewProps {
  onLogin: (user: User) => void;
  onAddUser?: (user: User) => void; // Optional for quick add
}

const LoginView: React.FC<LoginViewProps> = ({ onLogin, onAddUser }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  // Quick Register State
  const [newName, setNewName] = useState('');
  const [newPin, setNewPin] = useState('');

  const handleNumClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
      setError(false);
    }
  };

  const handleClear = () => {
    setPin('');
    setError(false);
  };

  const handleEnter = () => {
    // If a user is explicitly selected, check only that user
    // If no user selected, find ANY user with that PIN
    const user = selectedUser 
      ? (selectedUser.pin === pin ? selectedUser : null)
      : MOCK_USERS.find(u => u.pin === pin);

    if (user) {
      onLogin(user);
    } else {
      setError(true);
      setPin('');
      setTimeout(() => setError(false), 1000);
    }
  };

  const handleQuickRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddUser) return;
    
    if (newName && newPin.length === 4) {
      const newUser: User = {
        id: Date.now().toString(),
        name: newName,
        pin: newPin,
        role: UserRole.WAITER, // Default to Waiter for quick add
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`
      };
      onAddUser(newUser);
      setIsRegisterOpen(false);
      setNewName('');
      setNewPin('');
      alert(`Utente ${newUser.name} creato! PIN: ${newUser.pin}`);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 flex items-center justify-center p-0 md:p-4">
      <div className="bg-white w-full max-w-5xl h-full md:h-[600px] rounded-none md:rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row relative">
        
        {/* User Selection Side */}
        {/* Mobile: Hidden if user is selected (showing PIN pad instead) */}
        <div className={`flex-1 bg-gray-50 p-6 md:p-12 flex-col ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
          <div className="mb-6 md:mb-8 flex justify-between items-start shrink-0">
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">Benvenuto</h1>
              <p className="text-xs md:text-sm text-gray-500 font-medium">Seleziona il tuo profilo per iniziare.</p>
            </div>
            {onAddUser && (
              <button 
                onClick={() => setIsRegisterOpen(true)}
                className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center hover:bg-blue-200 transition-colors"
                title="Registrazione Rapida"
              >
                <i className="fa-solid fa-plus text-sm"></i>
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-2 gap-3 md:gap-4 overflow-y-auto custom-scrollbar pr-1 md:pr-2 flex-1 content-start">
            {MOCK_USERS.map(user => (
              <button
                key={user.id}
                onClick={() => {
                  setSelectedUser(user);
                  setPin('');
                  setError(false);
                }}
                className={`p-4 rounded-3xl border-2 transition-all flex flex-col items-center gap-2 md:gap-3 ${
                  selectedUser?.id === user.id 
                    ? 'border-blue-500 bg-blue-50 shadow-lg scale-[1.02]' 
                    : 'border-white bg-white shadow-sm hover:border-blue-200'
                }`}
              >
                <img src={user.avatar} alt={user.name} className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-gray-100" />
                <div className="text-center w-full">
                  <p className="font-bold text-gray-900 text-xs md:text-sm line-clamp-1">{user.name}</p>
                  <span className={`text-[8px] md:text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full mt-1 inline-block ${
                    user.role === UserRole.SUPER_ADMIN ? 'bg-purple-100 text-purple-600' :
                    user.role === UserRole.SHOP_MANAGER ? 'bg-blue-100 text-blue-600' :
                    'bg-green-100 text-green-600'
                  }`}>
                    {user.role.replace('_', ' ')}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* PIN Pad Side */}
        {/* Mobile: Hidden if NO user is selected */}
        <div className={`flex-1 p-6 md:p-12 flex-col items-center justify-center bg-white relative ${!selectedUser ? 'hidden md:flex' : 'flex'}`}>
          
          {/* Back Button for Mobile */}
          <button 
             onClick={() => { setSelectedUser(null); setPin(''); setError(false); }}
             className="absolute top-6 left-6 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 md:hidden active:bg-gray-200"
           >
             <i className="fa-solid fa-arrow-left"></i>
           </button>

          <div className="w-full max-w-[320px]">
            <div className="mb-6 md:mb-8 text-center">
               <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
                 {selectedUser ? `Inserisci PIN per ${selectedUser.name}` : 'Inserisci PIN Accesso'}
               </p>
               <div className="flex justify-center gap-4 h-4 mb-2">
                 {[0, 1, 2, 3].map(i => (
                   <div key={i} className={`w-3 h-3 rounded-full transition-all ${
                     pin.length > i 
                      ? (error ? 'bg-red-500' : 'bg-blue-600') 
                      : 'bg-gray-200'
                   }`}></div>
                 ))}
               </div>
               {error && <p className="text-xs font-bold text-red-500 uppercase tracking-widest animate-pulse">Pin Errato</p>}
            </div>

            <div className="grid grid-cols-3 gap-3 md:gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <button
                  key={num}
                  onClick={() => handleNumClick(num.toString())}
                  className="h-16 md:h-16 rounded-2xl bg-gray-50 text-xl font-bold text-gray-900 hover:bg-gray-100 active:bg-blue-50 active:text-blue-600 transition-colors shadow-sm active:scale-95"
                >
                  {num}
                </button>
              ))}
              <button onClick={handleClear} className="h-16 md:h-16 rounded-2xl bg-red-50 text-red-500 font-bold hover:bg-red-100 transition-colors active:scale-95">C</button>
              <button onClick={() => handleNumClick('0')} className="h-16 md:h-16 rounded-2xl bg-gray-50 text-xl font-bold text-gray-900 hover:bg-gray-100 shadow-sm active:scale-95">0</button>
              <button onClick={handleEnter} className="h-16 md:h-16 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 active:scale-95">
                <i className="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Register Modal */}
        {isRegisterOpen && (
          <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white w-full max-w-sm rounded-[32px] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
                <h3 className="text-xl font-black text-gray-900 mb-4">Nuovo Staff</h3>
                <form onSubmit={handleQuickRegister} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome</label>
                    <input 
                      type="text" 
                      required
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-4 mt-1 outline-none focus:ring-2 focus:ring-blue-100"
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">PIN (4 Cifre)</label>
                    <input 
                      type="text" 
                      pattern="\d{4}"
                      maxLength={4}
                      required
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-4 mt-1 outline-none focus:ring-2 focus:ring-blue-100"
                      value={newPin}
                      onChange={e => setNewPin(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setIsRegisterOpen(false)}
                      className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-500 text-xs font-black uppercase tracking-widest"
                    >
                      Annulla
                    </button>
                    <button 
                      type="submit" 
                      className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-200"
                    >
                      Crea
                    </button>
                  </div>
                </form>
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default LoginView;
