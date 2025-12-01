import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import {
  ShoppingCart,
  Plus,
  Minus,
  Leaf,
  Trash2,
  Package,
  Search,
  Filter,
  CheckCircle,
} from "lucide-react";
import type { Product, CartItem } from "@shared/schema";
import { midtransConfig } from "@/lib/midtrans";

function ProductCard({ product }: { product: Product }) {
  const { toast } = useToast();
  const { isAuthenticated, accessToken } = useAuthStore();

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      if (!response.ok) throw new Error("Failed to add to cart");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Added to Cart",
        description: `${product.name} has been added to your cart.`,
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to add item to cart.",
      });
    },
  });

  return (
    <Card className="hover-elevate">
      <CardHeader className="pb-3">
        <div className="aspect-square rounded-lg bg-muted flex items-center justify-center mb-3 overflow-hidden">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <Leaf className="w-16 h-16 text-primary/40" />
          )}
        </div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-lg">{product.name}</CardTitle>
            <CardDescription>{product.category}</CardDescription>
          </div>
          {product.isOrganic && (
            <Badge variant="secondary" className="bg-primary/10 text-primary">
              Organic
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {product.description || `Fresh ${product.name} from SAVI greenhouse`}
        </p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold text-primary">
              Rp {parseFloat(product.price).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              per {product.unit || "kg"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm">Stock: {product.stock}</p>
            {product.harvestDate && (
              <p className="text-xs text-muted-foreground">
                Harvest: {new Date(product.harvestDate).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          onClick={() => addToCartMutation.mutate()}
          disabled={
            !isAuthenticated ||
            product.stock === 0 ||
            addToCartMutation.isPending
          }
          data-testid={`button-add-to-cart-${product.id}`}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function CartSidebar() {
  const { toast } = useToast();
  const { accessToken } = useAuthStore();
  const [, setLocation] = useLocation();

  const { data: cartItems, isLoading } = useQuery<
    (CartItem & { product: Product })[]
  >({
    queryKey: ["/api/cart"],
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      const response = await fetch(`/api/cart/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ quantity }),
      });
      if (!response.ok) throw new Error("Failed to update cart");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/cart/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error("Failed to remove item");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Item Removed",
        description: "Item has been removed from your cart.",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ shippingAddress: "Default Address" }),
      });
      if (!response.ok) throw new Error("Failed to checkout");
      return response.json();
    },
    onSuccess: () => {
      // handled in onSuccess below with returned payload
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Checkout Failed",
        description: "Failed to place order. Please try again.",
      });
    },
  });

  // handle redirect after mutation completes
  const doCheckout = async () => {
    try {
      const payload = await checkoutMutation.mutateAsync();
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });

      // If server returned a Midtrans snapToken and client key exists, open Snap popup
      const clientKey = midtransConfig.clientKey;
      const useProd = midtransConfig.isProduction;
      if (payload && payload.snapToken && clientKey) {
        const snapSrc = useProd
          ? "https://app.midtrans.com/snap/snap.js"
          : "https://app.sandbox.midtrans.com/snap/snap.js";

        // dynamically load snap script if needed
        const ensureSnap = () =>
          new Promise<void>((resolve, reject) => {
            if ((window as any).snap) return resolve();
            const script = document.createElement("script");
            script.src = snapSrc;
            script.setAttribute("data-client-key", clientKey);
            script.onload = () => resolve();
            script.onerror = (e) => reject(e);
            document.body.appendChild(script);
          });

        try {
          await ensureSnap();
          (window as any).snap.pay(payload.snapToken, {
            onSuccess: function (result: any) {
              toast({
                title: "Payment successful",
                description: "Thank you for your payment.",
              });
              queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
              queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
            },
            onPending: function (result: any) {
              toast({
                title: "Payment pending",
                description: "Please complete the payment.",
              });
            },
            onError: function (result: any) {
              toast({
                variant: "destructive",
                title: "Payment error",
                description: "Payment failed.",
              });
            },
            onClose: function () {
              // user closed popup
            },
          });
          return;
        } catch (e) {
          console.log("Failed to load snap script", e);
        }
      }

      // If server returned a Midtrans payment URL, redirect user there
      if (payload && payload.paymentUrl) {
        window.location.href = payload.paymentUrl;
        return;
      }

      toast({
        title: "Order Placed",
        description: "Your order has been placed successfully!",
      });
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Checkout Failed",
        description: e?.message || "Failed to place order. Please try again.",
      });
    }
  };

  const total =
    cartItems?.reduce((sum, item) => {
      return sum + parseFloat(item.product?.price || "0") * item.quantity;
    }, 0) || 0;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            Shopping Cart
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="sticky top-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5" />
          Shopping Cart
        </CardTitle>
        <CardDescription>
          {cartItems?.length || 0} items in cart
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!cartItems || cartItems.length === 0 ? (
          <div className="text-center py-6">
            <Package className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Your cart is empty</p>
          </div>
        ) : (
          <>
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
              >
                <div className="w-12 h-12 rounded bg-primary/10 flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {item.product?.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Rp {parseFloat(item.product?.price || "0").toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => {
                      if (item.quantity > 1) {
                        updateQuantityMutation.mutate({
                          id: item.id,
                          quantity: item.quantity - 1,
                        });
                      }
                    }}
                    data-testid={`button-decrease-${item.id}`}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-6 text-center text-sm">
                    {item.quantity}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() =>
                      updateQuantityMutation.mutate({
                        id: item.id,
                        quantity: item.quantity + 1,
                      })
                    }
                    data-testid={`button-increase-${item.id}`}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 text-destructive"
                    onClick={() => removeItemMutation.mutate(item.id)}
                    data-testid={`button-remove-${item.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </>
        )}
      </CardContent>
      {cartItems && cartItems.length > 0 && (
        <CardFooter className="flex-col gap-4">
          <div className="flex items-center justify-between w-full text-lg font-bold">
            <span>Total</span>
            <span className="text-primary">Rp {total.toLocaleString()}</span>
          </div>
          <Button
            className="w-full"
            size="lg"
            onClick={doCheckout}
            disabled={checkoutMutation.isPending}
            data-testid="button-checkout"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            {checkoutMutation.isPending ? "Processing..." : "Checkout"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export default function ShopPage() {
  const [search, setSearch] = useState("");
  const { isAuthenticated } = useAuthStore();

  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const filteredProducts = products?.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <Layout title="Shop">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-80" />
            ))}
          </div>
          <div>
            <Skeleton className="h-64" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Fresh Produce Shop">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Fresh from SAVI Greenhouse</h2>
            <p className="text-muted-foreground">
              Buy quality vegetables harvested by our autonomous robots
            </p>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-products"
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            {filteredProducts?.length === 0 ? (
              <Card className="p-12 text-center">
                <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Products Found</h3>
                <p className="text-muted-foreground">
                  {search
                    ? "Try a different search term."
                    : "No products available at the moment."}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts?.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
          <div className="lg:col-span-1">
            {isAuthenticated ? (
              <CartSidebar />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    Shopping Cart
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center py-6">
                  <p className="text-sm text-muted-foreground mb-4">
                    Please login to add items to your cart
                  </p>
                  <Button asChild>
                    <a href="/login">Login</a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
