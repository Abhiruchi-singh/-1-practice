import React, { createContext, useMemo } from 'react';
import {
  getAuthHeader,
  getImageUploadUrl,
  getPrmotoApiBaseUrl,
} from '../config/apiEndpoints.js';

export const MyContext = createContext({
  baseUrl: '',
  config: { headers: { 'Content-Type': 'application/json', Authorization: '' } },
  uploadUrl: '',
});

export default function MyProvider({ children }) {
  const baseUrl = getPrmotoApiBaseUrl();
  const authHeader = getAuthHeader();
  const uploadUrl = getImageUploadUrl();

  const value = useMemo(
    () => ({
      baseUrl,
      uploadUrl,
      config: {
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
      },
    }),
    [baseUrl, authHeader, uploadUrl],
  );

  return <MyContext.Provider value={value}>{children}</MyContext.Provider>;
}
