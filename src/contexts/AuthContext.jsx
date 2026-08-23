import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [viewRole, setViewRole] = useState(() => {
    try {
      return localStorage.getItem('viewRole') || null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // Sign in function
  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // Sign out function
  function logout() {
    setUserProfile(null);
    return signOut(auth);
  }

  // Reset password function
  function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }


  // Get user profile from Firestore
  async function getUserProfile(uid) {
    try {
      const userDocRef = doc(db, 'users', uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        return userDoc.data();
      }
      // Create minimal default profile when missing (bootstrapping)
      const defaultProfile = {
        email: auth.currentUser?.email || '',
        role: 'admin',
        complexId: 'demo-complex',
        displayName: auth.currentUser?.displayName || 'Demo Admin',
        createdAt: serverTimestamp(),
      };
      await setDoc(userDocRef, defaultProfile, { merge: true });
      return defaultProfile;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        // Fetch user profile data
        const profile = await getUserProfile(user.uid);

        // For superadmin without an assigned complex, select one to enable UI queries
        let finalProfile = profile;
        try {
          if (finalProfile?.role === 'superadmin' && !finalProfile?.complexId) {
            let selectedId = localStorage.getItem('activeComplexId');
            if (!selectedId) {
              const snapshot = await getDocs(collection(db, 'complexes'));
              selectedId = snapshot.docs[0]?.id || null;
              if (selectedId) {
                localStorage.setItem('activeComplexId', selectedId);
              }
            }
            if (selectedId) {
              finalProfile = { ...finalProfile, complexId: selectedId };
            }
          }
        } catch (e) {
          console.error('Error selecting active complex for superadmin:', e);
        }

        setUserProfile(finalProfile);

        // If user is not superadmin, clear any viewRole override
        if (finalProfile?.role !== 'superadmin') {
          try {
            const storedViewRole = localStorage.getItem('viewRole');
            if (storedViewRole) {
              localStorage.removeItem('viewRole');
              setViewRole(null);
            }
          } catch (e) {
            console.warn('No se pudo limpiar viewRole de localStorage:', e);
            setViewRole(null);
          }
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userProfile,
    effectiveRole: viewRole || userProfile?.role || null,
    // ID del conjunto activo (perfil o localStorage) para consumo estable en UI
    activeComplexId: (userProfile?.complexId || (typeof window !== 'undefined' ? localStorage.getItem('activeComplexId') : null) || null),
    // Perfil completo: residente requiere tower/apartment además de complexId; otros roles requieren complexId
    isProfileComplete: (() => {
      const role = viewRole || userProfile?.role || null;
      const complexId = (userProfile?.complexId || (typeof window !== 'undefined' ? localStorage.getItem('activeComplexId') : null) || null);
      if (!role) return false;
      if (role === 'resident') {
        return !!(complexId && userProfile?.tower && userProfile?.apartment);
      }
      if (role === 'superadmin') {
        // Superadmin puede operar con complexId seleccionado
        return !!complexId;
      }
      // admin, instructor, portero
      return !!complexId;
    })(),
    login,
    logout,
    resetPassword,
    getUserProfile,
    setActiveComplexId: (complexId) => {
      try {
        if (!complexId) return;
        localStorage.setItem('activeComplexId', complexId);
        setUserProfile(prev => prev ? { ...prev, complexId } : prev);
      } catch (e) {
        console.error('Error setting active complex:', e);
      }
    },
    setViewRole: (role) => {
      try {
        if (!userProfile || userProfile.role !== 'superadmin') return;
        if (role) {
          localStorage.setItem('viewRole', role);
        } else {
          localStorage.removeItem('viewRole');
        }
        setViewRole(role || null);
      } catch (e) {
        console.error('Error setting view role:', e);
      }
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
