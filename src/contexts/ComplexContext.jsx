import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';
import { getSubdomainSlug, getSlugFromQuery } from '../utils/subdomain';

const ComplexContext = createContext();

export function useComplex() {
  return useContext(ComplexContext);
}

export function ComplexProvider({ children }) {
  const [complexData, setComplexData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { userProfile } = useAuth();

  // Get complex data from Firestore
  async function getComplexData(complexId) {
    try {
      const complexDoc = await getDoc(doc(db, 'complexes', complexId));
      if (complexDoc.exists()) {
        return { id: complexDoc.id, ...complexDoc.data() };
      }
      return null;
    } catch (error) {
      console.error('Error fetching complex data:', error);
      return null;
    }
  }

  // Public brand fetch by slug via Cloud Function
  async function getPublicBrandBySlug(slug) {
    try {
      if (!slug) return null;
      const res = await fetch(`/api/public/brand/${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error(`Brand fetch failed: ${res.status}`);
      const data = await res.json();
      // Expecting shape: { brand: { name, logoUrl, primaryColor, slug, id? } }
      const brand = data?.brand || null;
      if (!brand) return null;
      return {
        id: brand.id || null,
        name: brand.name || '',
        logoUrl: brand.logoUrl || '',
        primaryColor: brand.primaryColor || '#4A90E2',
        slug: brand.slug || slug,
      };
    } catch (error) {
      console.error('Error fetching public brand by slug:', error);
      return null;
    }
  }

  useEffect(() => {
    async function fetchComplexData() {
      const localActive = (typeof window !== 'undefined' ? localStorage.getItem('activeComplexId') : null);
      const cid = (userProfile && userProfile.complexId) ? userProfile.complexId : (localActive || null);
      if (cid) {
        const complex = await getComplexData(cid);
        setComplexData(complex);
      } else {
        // No complexId available; attempt subdomain-based brand detection for public views
        const fromQuery = getSlugFromQuery();
        const fromSubdomain = getSubdomainSlug(typeof window !== 'undefined' ? window.location.hostname : '');
        const slug = fromQuery || fromSubdomain || null;
        if (slug) {
          const brand = await getPublicBrandBySlug(slug);
          setComplexData(brand);
        } else {
          setComplexData(null);
        }
      }
      setLoading(false);
    }

    fetchComplexData();
  }, [userProfile]);

  async function refreshComplexData() {
    if (userProfile?.complexId) {
      const complex = await getComplexData(userProfile.complexId);
      setComplexData(complex);
    }
  }

  const value = {
    complexData,
    getComplexData,
    getPublicBrandBySlug,
    setComplexData,
    refreshComplexData,
  };

  return (
    <ComplexContext.Provider value={value}>
      {!loading && children}
    </ComplexContext.Provider>
  );
}
