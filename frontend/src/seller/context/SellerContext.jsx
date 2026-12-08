 
import { createContext, useContext } from 'react'

export const SellerContext = createContext(null)

export function useSellerProfile() {
  const context = useContext(SellerContext)
  if (!context) throw new Error('useSellerProfile doit être utilisé dans SellerLayout.')
  return context
}
