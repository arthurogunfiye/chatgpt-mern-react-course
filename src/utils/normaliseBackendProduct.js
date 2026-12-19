import formatCategoryLabel from './formatCategoryLabels';

export default function normaliseBackendProduct(product) {
  const { id, name, category, price, quantity, discount } = product;

  const formattedCategory = formatCategoryLabel(category);

  const inStock = quantity > 0;

  const validDiscount =
    Number.isFinite(discount) && discount <= 100 && discount > 0 ? discount : 0;

  const onSale = validDiscount > 0;

  return {
    id,
    name: name.trim(),
    price,
    category: formattedCategory,
    quantity,
    inStock,
    onSale,
    discount: validDiscount
  };
}
