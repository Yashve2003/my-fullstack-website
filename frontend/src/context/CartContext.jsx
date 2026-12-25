
import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {
    const [cart, setCart] = useState(() => {
        try {
            const savedCart = localStorage.getItem("mystore_cart");
            const parsedCart = savedCart ? JSON.parse(savedCart) : [];
            return Array.isArray(parsedCart) ? parsedCart : [];
        } catch {
            return [];
        }
    });

    // Automatically save cart whenever it changes
    useEffect(() => {
        localStorage.setItem("mystore_cart", JSON.stringify(cart));
    }, [cart]);

    function addMultipleToCart(orderItems, products) {
        const updatedCart = [...cart];
        const unavailableProducts = [];

        orderItems.forEach((orderItem) => {
            const productId =
                orderItem.product?._id ||
                orderItem.product ||
                orderItem._id;

            const product = products.find(
                (item) => item._id === productId
            );

            if (!product || product.stock <= 0) {
                unavailableProducts.push(
                    product?.name || orderItem.name || "A product"
                );
                return;
            }

            const existingItem = updatedCart.find(
                (item) => item._id === product._id
            );

            const requestedQuantity = Number(orderItem.quantity) || 1;

            if (existingItem) {
                existingItem.quantity = Math.min(
                    existingItem.quantity + requestedQuantity,
                    product.stock
                );
            } else {
                updatedCart.push({
                    ...product,
                    quantity: Math.min(requestedQuantity, product.stock)
                });
            }
        });

        setCart(updatedCart);

        return unavailableProducts;
    }

    return (
        <CartContext.Provider
            value={{ cart, setCart, addMultipleToCart }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}
