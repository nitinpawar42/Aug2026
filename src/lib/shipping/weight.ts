import type { ProductDimensions } from "@/types";

const VOLUMETRIC_DIVISOR = 5000;

export function gramsToKg(grams: number) {
  return grams / 1000;
}

export function volumetricWeightKg(dimensions: ProductDimensions, quantity = 1) {
  const { lengthCm, breadthCm, heightCm } = dimensions;
  const vol = (lengthCm * breadthCm * heightCm * quantity) / VOLUMETRIC_DIVISOR;
  return Number(vol.toFixed(3));
}

export function actualWeightKg(dimensions: ProductDimensions, quantity = 1) {
  return Number(gramsToKg(dimensions.weightGrams * quantity).toFixed(3));
}

export function chargeableWeightKg(dimensions: ProductDimensions, quantity = 1) {
  return Number(
    Math.max(actualWeightKg(dimensions, quantity), volumetricWeightKg(dimensions, quantity)).toFixed(
      3,
    ),
  );
}

export function parcelSummary(dimensions: ProductDimensions, quantity = 1) {
  return {
    lengthCm: dimensions.lengthCm,
    breadthCm: dimensions.breadthCm,
    heightCm: dimensions.heightCm,
    weightGrams: dimensions.weightGrams * quantity,
    actualWeightKg: actualWeightKg(dimensions, quantity),
    volumetricWeightKg: volumetricWeightKg(dimensions, quantity),
    chargeableWeightKg: chargeableWeightKg(dimensions, quantity),
  };
}
