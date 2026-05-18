"use client";

import Link from "next/link";
import { Package, ShoppingCart, Users, Plus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyProducts() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
        <Package className="h-8 w-8 text-zinc-300" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 mb-1">No products yet</h3>
      <p className="text-sm text-zinc-500 max-w-xs mb-6">
        Add your first product to start selling. You&apos;ll need a name, price, and at least one image.
      </p>
      <Link href="/account/products/new">
        <Button>
          <Plus className="h-4 w-4 mr-1.5" />
          Add Your First Product
        </Button>
      </Link>
    </div>
  );
}

export function EmptyOrders() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
        <ShoppingCart className="h-8 w-8 text-zinc-300" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 mb-1">No orders yet</h3>
      <p className="text-sm text-zinc-500 max-w-xs mb-6">
        Orders will appear here once customers start purchasing. Share your store to get your first sale.
      </p>
      <Button variant="secondary" disabled>
        <ExternalLink className="h-4 w-4 mr-1.5" />
        Share Your Store
      </Button>
    </div>
  );
}

export function EmptyCustomers() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
        <Users className="h-8 w-8 text-zinc-300" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 mb-1">No customers yet</h3>
      <p className="text-sm text-zinc-500 max-w-xs">
        Customers appear here after they place their first order. Start promoting your store to build your customer base.
      </p>
    </div>
  );
}
