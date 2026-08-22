import type { Product } from "@/types";
import { chargeableWeightKg, volumetricWeightKg, actualWeightKg } from "@/lib/shipping/weight";

export function combineParcels(products: { product: Product; quantity: number }[]) {
  const lengthCm = Math.max(...products.map((p) => p.product.dimensions.lengthCm));
  const breadthCm = Math.max(...products.map((p) => p.product.dimensions.breadthCm));
  const heightCm = products.reduce(
    (sum, p) => sum + p.product.dimensions.heightCm * p.quantity,
    0,
  );
  const weightGrams = products.reduce(
    (sum, p) => sum + p.product.dimensions.weightGrams * p.quantity,
    0,
  );
  const dimensions = { lengthCm, breadthCm, heightCm, weightGrams };
  return {
    dimensions,
    actualWeightKg: actualWeightKg(dimensions, 1),
    volumetricWeightKg: volumetricWeightKg(dimensions, 1),
    chargeableWeightKg: chargeableWeightKg(dimensions, 1),
  };
}
