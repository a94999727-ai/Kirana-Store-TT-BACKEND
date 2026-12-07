
const API = "http://localhost:5000/api/wishlist";

// Fetch Wishlist
export const getWishlistAPI = async () => {
  const response = await fetch(API, {
    method: "GET",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Wishlist fetch failed");
  }

  return data.products || [];
};

// Add Wishlist
export const addToWishlistAPI = async (productId) => {
  const response = await fetch(`${API}/${productId}`, {
    method: "POST",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to add wishlist");
  }

  return data;
};

// Remove Wishlist
export const removeFromWishlistAPI = async (productId) => {
  const response = await fetch(`${API}/${productId}`, {
    method: "DELETE",
    credentials: "include",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to remove wishlist");
  }

  return data;
};
