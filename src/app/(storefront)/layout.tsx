import { CartProvider } from "@/components/storefront/CartProvider";
import { StoreFooter } from "@/components/storefront/StoreFooter";
import { StoreHeader } from "@/components/storefront/StoreHeader";
import { SupportWidget } from "@/components/storefront/SupportWidget";

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <CartProvider>
      <div className="solano-storefront flex min-h-dvh flex-col overflow-x-clip bg-[#070709] text-[#F4F2EE]">
        <StoreHeader />
        <main className="flex-1 overflow-x-clip">{children}</main>
        <StoreFooter />
      </div>
      <SupportWidget />
    </CartProvider>
  );
}
