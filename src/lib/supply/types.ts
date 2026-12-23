/** Contrat de l'API Supply (montants en centimes de dirham, entiers). */

export type SupplyCategory = { id: string; slug: string; name: string; children: { id: string; slug: string; name: string }[] };

export type SupplyMeta = {
  categories: SupplyCategory[];
  brands: string[];
  seller: { name: string; legalMentions: string; contactEmail?: string | null; contactPhone?: string | null };
  shipping: { freeThresholdCents: number; defaultFeeCents: number | null; cities: { city: string; feeCents: number }[] };
  paymentMethods: { cod: boolean; cmi: boolean };
  quoteValidityDays: number;
};

export type SupplyCard = {
  /** Donnée d'exemple (démo) : badge « Exemple ». */
  isExample?: boolean;
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  image: { small: string; large: string } | null;
  priceFromCents: number | null;
  compareAtCents: number | null;
  multiplePrices: boolean;
  inStock: boolean;
  flash: { percent: number; endsAt: string } | null;
  rating: { avg: number; count: number } | null;
};

export type SupplyCatalog = { items: SupplyCard[]; total: number; page: number; pages: number; /** API injoignable : repli à annoncer « momentanément indisponible » (A05-3). */ unavailable?: boolean };

export type SupplyVariant = {
  id: string;
  sku: string;
  label: string;
  priceCents: number;
  basePriceCents: number;
  compareAtCents: number | null;
  tiers: { minQty: number; unitPriceCents: number }[];
  inStock: boolean;
  lowStock: number | null;
};

export type SupplyProduct = SupplyCard & {
  description: string;
  status: string;
  category: { slug: string; name: string } | null;
  images: { id: string; large: string; small: string; width: number; height: number }[];
  variants: SupplyVariant[];
  reviews: { id: string; rating: number; comment: string | null; createdAt: string; author: string }[];
  wished: boolean;
  canReview: boolean;
};

export type CartProblem = 'unavailable' | 'out_of_stock' | 'insufficient_stock' | null;

export type CartLine = {
  variantId: string;
  slug: string;
  productName: string;
  variantLabel: string;
  sku: string;
  qty: number;
  unitPriceCents: number;
  lineTotalCents: number;
  image: string | null;
  problem: CartProblem;
  maxQty: number;
};

export type Cart = {
  items: CartLine[];
  count: number;
  subtotalCents: number;
  freeShippingThresholdCents: number;
  remainingForFreeShippingCents: number;
  cartToken?: string;
};

/** Ventilation HT / TVA par taux (prix TTC), calculée par l'API. */
export type VatBreakdown = { rates: { rateBp: number; htCents: number; vatCents: number; ttcCents: number }[]; totalHtCents: number; totalVatCents: number; totalTtcCents: number };
export type CheckoutTotals = { subtotalCents: number; discountCents: number; shippingCents: number; totalCents: number; vat?: VatBreakdown; promoCode: string | null; blockingItems: string[] };

export type PaymentForm = { action: string; method: 'POST'; fields: Record<string, string> };

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentState = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';

export type SupplyOrder = {
  code: string;
  status: OrderStatus;
  paymentMethod: 'cod' | 'cmi';
  paymentState: PaymentState;
  createdAt: string;
  contact: { firstName: string; lastName: string; email: string; phone: string };
  shipping: { address: string; city: string; postalCode: string | null; trackingNumber: string | null };
  items: { productName: string; variantLabel: string; sku: string; unitPriceCents: number; qty: number; lineTotalCents: number; productId: string | null }[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  vat?: VatBreakdown;
  totalCents: number;
  promoCode: string | null;
  seller: string;
  cancelReason: string | null;
  history: { status: OrderStatus; note: string | null; at: string }[];
  canCancel: boolean;
  canPay: boolean;
};

export type PlacedOrder = { order: SupplyOrder; payment: { reference: string; form: PaymentForm } | null };

export type MyOrder = { code: string; status: OrderStatus; paymentMethod: 'cod' | 'cmi'; paymentState: PaymentState; totalCents: number; createdAt: string; itemsCount: number };

export type PaymentStatus = {
  reference: string;
  status: 'created' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded';
  amountCents: number;
  payableType: 'supply_order' | 'credit_pack' | 'promotion' | 'academy_registration';
  paidAt: string | null;
  failureReason: string | null;
  order?: { code: string; status: OrderStatus; paymentState: PaymentState; totalCents: number };
  registration?: { status: string; courseTitle: string; courseSlug: string };
  promotion?: { label: string; days: number; status: string; listingTitle: string };
  creditPack?: { label: string; credits: number; status: string };
};
