import { CartProvider } from '@/components/supply/cart-context';
import { CartDrawer } from '@/components/supply/cart-drawer';

/** Boutique Supply : le panier (et son tiroir) est partagé par toutes les pages de la rubrique. */
export default function SupplyLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
    </CartProvider>
  );
}
