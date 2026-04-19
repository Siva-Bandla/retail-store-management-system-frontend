import API from "./api";

export const isAbsoluteUrl = (value) =>
  typeof value === "string" && /^(https?:\/\/|data:)/i.test(value);

export const getPlaceholderImage = (name) => {
  const label = encodeURIComponent(name || "No Image");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150"><rect width="300" height="150" fill="%23e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%236b7280" font-family="Arial, sans-serif" font-size="18">${label}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const normalizeProductImage = (product) => {
  if (isAbsoluteUrl(product?.imageUrl)) {
    return product.imageUrl;
  }

  if (product?.imageUrl) {
    const baseUrl = API.defaults.baseURL?.replace(/\/$/, "") || "";
    if (product.imageUrl.startsWith("/")) {
      return `${baseUrl}${product.imageUrl}`;
    }
    return `${baseUrl}/${product.imageUrl}`;
  }

  return getPlaceholderImage(product.name);
};

export const fetchProductsByCategory = async (categoryId) => {
  const response = await API.get(`/products/category/${categoryId}`);
  const data = response.data || [];

  return data.map((product) => ({
    ...product,
    imageUrl: normalizeProductImage(product),
  }));
};

export const fetchProducts = async () => {
  const response = await API.get("/products");
  const data = response.data || [];

  return data.map((product) => ({
    ...product,
    imageUrl: normalizeProductImage(product),
  }));
};
