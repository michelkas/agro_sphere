export function getArticleImages(article) {
  const images = article?.image ? [article.image] : []
  if (Array.isArray(article?.images)) {
    images.push(...article.images.map((image) => image?.image).filter(Boolean))
  }

  return [...new Set(images)]
}

export function toCatalogProduct(article) {
  const discount = Number(article?.discount_percentage ?? 0)

  return {
    id: article?.id ?? article?.reference ?? article?.name,
    title: article?.name ?? 'Article sans nom',
    category: article?.category_name,
    price: article?.discounted_price ?? article?.unit_price,
    oldPrice: discount > 0 ? article?.unit_price : null,
    currency: 'CDF',
    unit: article?.unit_measure,
    images: getArticleImages(article),
    description: article?.description,
    available: article?.can_be_purchased ?? article?.is_available ?? true,
    isOwner: article?.is_owner === true,
    isMarketplaceArticle: true,
    details: [
      article?.reference && { label: 'Référence', value: article.reference },
      article?.seller && { label: 'Producteur', value: article.seller },
      article?.unit_measure && { label: 'Unité', value: article.unit_measure },
    ].filter(Boolean),
  }
}
