/**
 * Formats a numeric value into a localized currency string.
 * @param {number} value - The numeric value to format.
 * @param {string} currencyCode - The ISO 4217 currency code (e.g., 'USD', 'PHP', 'EUR').
 * @returns {string} The formatted currency string.
 */
export const formatCurrency = (value, currencyCode = 'USD') => {
  if (value === null || value === undefined || isNaN(value)) {
    return value;
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currencyCode,
    }).format(value);
  } catch (error) {
    // Fallback if currency code is invalid or not supported
    console.warn(`Error formatting currency: ${currencyCode}`, error);
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  }
};
