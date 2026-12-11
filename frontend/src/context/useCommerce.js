import { useContext } from 'react'
import CommerceContext from './commerceContext.js'

export default function useCommerce() {
  const value = useContext(CommerceContext)
  if (!value) throw new Error('useCommerce doit être utilisé dans CommerceProvider.')
  return value
}
